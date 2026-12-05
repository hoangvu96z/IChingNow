import React, { useState, useEffect, useMemo, useCallback, useRef } from 'react';
import {
  Chart,
  LineController,
  LineElement,
  PointElement,
  LinearScale,
  CategoryScale,
  Filler,
  Tooltip,
} from 'chart.js';
import SaveToNoteNowButton from '../../../shared/src/components/SaveToNoteNowButton.jsx';
import { usePlan } from '../hooks/usePlan.js';
import { GIO_SINH_OPTIONS } from '../utils/lunarConverter.js';
import {
  saveProfile,
  profileToBirthInputPayload,
  extractProfileDraftFromInputData,
  getDefaultSelfProfile,
} from '../utils/tuviProfiles.js';
import {
  ANNUAL_FORMULA_VERSION,
  ANNUAL_SERIES,
  buildChartKey,
  getCurrentLunarContext,
  buildAnnual12MonthForecast,
  buildSpotlightPair,
  normalizeBirthInputForAnnual,
} from '../utils/tuviAnnualEngine.js';
import { buildAnnualAiPrompt, parseAnnualAiResponse } from '../utils/buildAnnualAiPrompt.js';
import {
  lookupAnnualForecast,
  upsertAnnualForecast,
  saveAnnualAiResult,
  getDefaultTuviProfile,
  saveDefaultTuviProfile,
  fetchTuviAiConfig,
  requestAnnualAiInterpretation,
  readLocalAnnualCache,
  writeLocalAnnualCache,
  readLocalDefaultProfile,
  writeLocalDefaultProfile,
} from '../services/tuviAnnualApi.js';
import './TuViAnnualPage.css';

Chart.register(
  LineController,
  LineElement,
  PointElement,
  LinearScale,
  CategoryScale,
  Filler,
  Tooltip,
);

const AXIS_LABELS = [
  { id: 'overall', label: 'Tổng quan', color: '#f59e0b' },
  { id: 'career', label: 'Sự nghiệp', color: '#8b5cf6' },
  { id: 'wealth', label: 'Tài lộc', color: '#10b981' },
  { id: 'love', label: 'Tình duyên', color: '#ec4899' },
  { id: 'health', label: 'Sức khỏe', color: '#06b6d4' },
  { id: 'social', label: 'Quý nhân', color: '#3b82f6' },
];

const annualHighlightPlugin = {
  id: 'annualHighlightPlugin',
  beforeDatasetsDraw(chart, _args, pluginOptions) {
    const { ctx, chartArea, scales } = chart;
    if (!chartArea || !scales?.x) return;
    const { top, bottom } = chartArea;
    const xScale = scales.x;
    const { currentIdx, selectedIdx, isDark } = pluginOptions || {};

    if (typeof currentIdx === 'number' && currentIdx >= 0) {
      const xCenter = xScale.getPixelForValue(currentIdx);
      const halfBand = 22;
      ctx.save();
      ctx.fillStyle = isDark ? 'rgba(245, 158, 11, 0.14)' : 'rgba(245, 158, 11, 0.11)';
      ctx.beginPath();
      if (typeof ctx.roundRect === 'function') {
        ctx.roundRect(xCenter - halfBand, top + 2, halfBand * 2, bottom - top - 4, 8);
      } else {
        ctx.rect(xCenter - halfBand, top + 2, halfBand * 2, bottom - top - 4);
      }
      ctx.fill();

      ctx.font = '700 10px Inter, system-ui, sans-serif';
      ctx.textAlign = 'center';
      ctx.fillStyle = isDark ? '#fcd34d' : '#b45309';
      ctx.fillText('Hiện tại', xCenter, top + 14);
      ctx.restore();
    }

    if (typeof selectedIdx === 'number' && selectedIdx >= 0) {
      const xSel = xScale.getPixelForValue(selectedIdx);
      ctx.save();
      ctx.strokeStyle = isDark ? 'rgba(167, 139, 250, 0.7)' : 'rgba(126, 34, 206, 0.55)';
      ctx.lineWidth = 1.5;
      ctx.setLineDash([4, 4]);
      ctx.beginPath();
      ctx.moveTo(xSel, top);
      ctx.lineTo(xSel, bottom);
      ctx.stroke();
      ctx.restore();
    }
  },
};

function hexToRgba(hex, alpha) {
  const clean = String(hex || '').replace('#', '');
  if (clean.length !== 6) return `rgba(245, 158, 11, ${alpha})`;
  const r = parseInt(clean.slice(0, 2), 16);
  const g = parseInt(clean.slice(2, 4), 16);
  const b = parseInt(clean.slice(4, 6), 16);
  return `rgba(${r}, ${g}, ${b}, ${alpha})`;
}

function AnnualChartJsChart({
  months = [],
  visibleSeries = ['overall', 'career', 'wealth'],
  selectedMonth,
  currentLunarMonth,
  nextLunarMonth,
  onSelectMonth,
}) {
  const canvasRef = useRef(null);
  const chartInstanceRef = useRef(null);
  const onSelectMonthRef = useRef(onSelectMonth);
  onSelectMonthRef.current = onSelectMonth;

  const [isDark, setIsDark] = useState(() =>
    typeof document !== 'undefined' &&
    document.documentElement.getAttribute('data-theme') === 'dark',
  );

  useEffect(() => {
    if (typeof document === 'undefined' || typeof MutationObserver === 'undefined') {
      return undefined;
    }
    const el = document.documentElement;
    const syncTheme = () => setIsDark(el.getAttribute('data-theme') === 'dark');
    syncTheme();
    const observer = new MutationObserver(syncTheme);
    observer.observe(el, { attributes: true, attributeFilter: ['data-theme'] });
    return () => observer.disconnect();
  }, []);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas || !months.length) return undefined;

    if (chartInstanceRef.current) {
      chartInstanceRef.current.destroy();
      chartInstanceRef.current = null;
    }

    const activeConfigs = ANNUAL_SERIES.filter((s) => visibleSeries.includes(s.id));
    let minScore = 100;
    for (const m of months) {
      for (const s of activeConfigs) {
        const val = Number(m.scores100?.[s.id] ?? 60);
        if (val < minScore) minScore = val;
      }
    }
    const yMin = Math.max(0, Math.floor((minScore - 10) / 10) * 10);

    const currentIdx = months.findIndex((m) => m.month === currentLunarMonth);
    const selectedIdx = months.findIndex((m) => m.month === selectedMonth);

    const ctx = canvas.getContext('2d');
    const overallGrad = ctx
      ? (() => {
          const grad = ctx.createLinearGradient(0, 12, 0, 290);
          grad.addColorStop(0, isDark ? 'rgba(245, 158, 11, 0.28)' : 'rgba(245, 158, 11, 0.22)');
          grad.addColorStop(1, 'rgba(245, 158, 11, 0.0)');
          return grad;
        })()
      : 'rgba(245, 158, 11, 0.14)';

    const gridColor = isDark ? 'rgba(148, 163, 184, 0.16)' : 'rgba(148, 163, 184, 0.28)';
    const tickColor = isDark ? '#cbd5e1' : '#475569';
    const selectedTickColor = isDark ? '#c4b5fd' : '#6b21a8';

    const datasets = activeConfigs.map((serie) => {
      const isOverall = serie.id === 'overall';
      return {
        label: serie.label,
        serieId: serie.id,
        data: months.map((m) => m.scores100[serie.id]),
        borderColor: serie.color,
        backgroundColor: isOverall ? overallGrad : hexToRgba(serie.color, 0.08),
        fill: isOverall,
        tension: 0.4,
        cubicInterpolationMode: 'monotone',
        borderWidth: isOverall ? 3 : 2.2,
        pointRadius: months.map((m) =>
          m.month === selectedMonth ? 6 : isOverall ? 4 : 3,
        ),
        pointHoverRadius: 7,
        pointBorderWidth: 2,
        pointBorderColor: isDark ? '#141428' : '#ffffff',
        pointBackgroundColor: isOverall
          ? months.map((m) =>
              m.posture === 'expand'
                ? '#10b981'
                : m.posture === 'defend'
                  ? '#ef4444'
                  : '#f59e0b',
            )
          : serie.color,
        order: isOverall ? 1 : 2,
      };
    });

    const chart = new Chart(canvas, {
      type: 'line',
      data: {
        labels: months.map((m) => {
          const sub =
            m.month === currentLunarMonth
              ? `${m.palaceChiName} · Nay`
              : m.month === nextLunarMonth
                ? `${m.palaceChiName} · Tới`
                : m.palaceChiName;
          return [`T${m.month}`, sub];
        }),
        datasets,
      },
      options: {
        responsive: true,
        maintainAspectRatio: false,
        interaction: {
          mode: 'index',
          intersect: false,
        },
        onHover: (event, elements) => {
          const target = event?.native?.target;
          if (target) {
            target.style.cursor = elements?.length ? 'pointer' : 'default';
          }
        },
        onClick: (event) => {
          const pts = chart.getElementsAtEventForMode(
            event,
            'index',
            { intersect: false },
            true,
          );
          if (pts?.length > 0) {
            const clickedMonth = months[pts[0].index];
            if (clickedMonth && onSelectMonthRef.current) {
              onSelectMonthRef.current(clickedMonth.month);
            }
          }
        },
        plugins: {
          legend: { display: false },
          annualHighlightPlugin: {
            currentIdx,
            selectedIdx,
            isDark,
          },
          tooltip: {
            backgroundColor: isDark ? 'rgba(15, 23, 42, 0.94)' : 'rgba(255, 255, 255, 0.97)',
            titleColor: isDark ? '#f8fafc' : '#111827',
            bodyColor: isDark ? '#e2e8f0' : '#334155',
            footerColor: isDark ? '#fcd34d' : '#92400e',
            borderColor: isDark ? 'rgba(167, 139, 250, 0.4)' : '#cbd5e1',
            borderWidth: 1,
            padding: 12,
            cornerRadius: 10,
            displayColors: true,
            boxPadding: 5,
            callbacks: {
              title(items) {
                const idx = items?.[0]?.dataIndex ?? 0;
                const m = months[idx];
                if (!m) return '';
                return `Tháng ${m.month} ÂL (${m.canChiMonth}) · ${m.solarRangeLabel}`;
              },
              label(ctxItem) {
                const idx = ctxItem.dataIndex;
                const m = months[idx];
                const sId = ctxItem.dataset?.serieId || 'overall';
                const stars = m?.ratings?.[sId] ?? (ctxItem.parsed.y / 20).toFixed(1);
                return ` ${ctxItem.dataset.label}: ${ctxItem.parsed.y}đ (${stars}★)`;
              },
              afterBody(items) {
                const idx = items?.[0]?.dataIndex ?? 0;
                const m = months[idx];
                if (!m) return [];
                return [
                  '',
                  `${m.postureLabel} · LNg.Mệnh: ${m.palaceChiName} (${m.natalPalaceRole})`,
                ];
              },
            },
          },
        },
        scales: {
          x: {
            grid: {
              display: false,
            },
            border: {
              color: gridColor,
            },
            ticks: {
              font: {
                family: 'Inter, system-ui, sans-serif',
                size: 11.5,
                weight: '600',
              },
              color(ctxTick) {
                return ctxTick.index === selectedIdx ? selectedTickColor : tickColor;
              },
              padding: 6,
            },
          },
          y: {
            min: yMin,
            max: 100,
            border: {
              display: false,
            },
            grid: {
              color: gridColor,
              tickLength: 0,
            },
            ticks: {
              stepSize: 10,
              color: tickColor,
              font: {
                family: 'Inter, system-ui, sans-serif',
                size: 11,
                weight: '600',
              },
              padding: 8,
              callback(value) {
                return `${value}đ`;
              },
            },
          },
        },
      },
      plugins: [annualHighlightPlugin],
    });

    chartInstanceRef.current = chart;
    return () => {
      chart.destroy();
      chartInstanceRef.current = null;
    };
  }, [months, visibleSeries, selectedMonth, currentLunarMonth, nextLunarMonth, isDark]);

  return (
    <div className="tv-annual-chart-canvas-wrap" role="region" aria-label="Biểu đồ vận hạn 12 tháng Âm lịch">
      <canvas ref={canvasRef} />
    </div>
  );
}

function GuidanceListSection({ shouldDo = [], avoid = [], compact = false, aiMonth }) {
  const doItems = compact ? shouldDo.slice(0, 2) : shouldDo;
  const avoidItems = compact ? avoid.slice(0, 2) : avoid;

  return (
    <div className={compact ? 'tv-guidance-list' : 'tv-guidance-two-cols'}>
      <div className="tv-guidance-list">
        <div className="tv-guidance-block-title is-do">
          <span aria-hidden="true">✅</span> Việc nên làm / Tận dụng
        </div>
        {doItems.map((item, idx) => (
          <div key={idx} className="tv-guidance-item is-do">
            <strong>{item.title}</strong>
            {!compact && <p>{item.detail}</p>}
            <span className="tv-guidance-evidence">Căn cứ: {item.evidence}</span>
          </div>
        ))}
        {aiMonth?.shouldDo?.length > 0 && !compact && (
          <div className="tv-guidance-item is-do">
            <strong>✨ Gợi ý AI cá nhân hóa</strong>
            <p>{aiMonth.shouldDo.join(' · ')}</p>
          </div>
        )}
      </div>

      <div className="tv-guidance-list">
        <div className="tv-guidance-block-title is-avoid">
          <span aria-hidden="true">⛔</span> Nên hạn chế / Tránh né
        </div>
        {avoidItems.map((item, idx) => (
          <div key={idx} className="tv-guidance-item is-avoid">
            <strong>{item.title}</strong>
            {!compact && <p>{item.detail}</p>}
            <span className="tv-guidance-evidence">Căn cứ: {item.evidence}</span>
          </div>
        ))}
        {aiMonth?.avoid?.length > 0 && !compact && (
          <div className="tv-guidance-item is-avoid">
            <strong>✨ Lưu ý AI cần tránh</strong>
            <p>{aiMonth.avoid.join(' · ')}</p>
          </div>
        )}
      </div>
    </div>
  );
}

function buildEditorDefaults(sourceInput) {
  if (sourceInput) {
    try {
      const draft = extractProfileDraftFromInputData(sourceInput);
      return {
        name: draft.name || 'Bản thân',
        gender: draft.gender === 0 ? 0 : 1,
        calendarType: draft.calendarType || 'solar',
        day: draft.day || 15,
        month: draft.month || 8,
        year: draft.year || 1995,
        isLeapMonth: Boolean(draft.isLeapMonth),
        hourValue: draft.hourValue ?? 0,
        saveAsDefault: true,
      };
    } catch {
      // Fallback below
    }
  }
  return {
    name: 'Bản thân',
    gender: 1,
    calendarType: 'solar',
    day: 15,
    month: 8,
    year: 1995,
    isLeapMonth: false,
    hourValue: 6,
    saveAsDefault: true,
  };
}

export default function TuViAnnualPage({
  savedProfiles = [],
  activeInputData = null,
  onProfilesChange,
  onOpenMonthInChart,
  isAuthenticated = false,
  user = null,
  onLogin,
}) {
  const scopeKey = isAuthenticated && user?.id ? String(user.id) : '';
  const currentLunar = useMemo(() => getCurrentLunarContext(new Date()), []);
  const { remaining, planLabel, fetchQuota } = usePlan(isAuthenticated);

  const [targetYear, setTargetYear] = useState(currentLunar.lunarYear);
  const [selectedMonth, setSelectedMonth] = useState(currentLunar.lunarMonth);
  const [visibleSeries, setVisibleSeries] = useState(['overall', 'career', 'wealth']);
  const [activeBirthInput, setActiveBirthInput] = useState(() => {
    if (activeInputData) return activeInputData;
    const defLocal = readLocalDefaultProfile(scopeKey);
    if (defLocal) return defLocal;
    const defSelf = getDefaultSelfProfile(undefined, scopeKey);
    if (defSelf) {
      try {
        return profileToBirthInputPayload(defSelf);
      } catch {
        // Ignore invalid local profile
      }
    }
    if (savedProfiles.length > 0) {
      try {
        return profileToBirthInputPayload(savedProfiles[0]);
      } catch {
        // Ignore
      }
    }
    return null;
  });

  const [showEditor, setShowEditor] = useState(() => !activeBirthInput);
  const [editorForm, setEditorForm] = useState(() => buildEditorDefaults(activeBirthInput));
  const [formError, setFormError] = useState('');

  // DB sync & AI state
  const [serverRecordId, setServerRecordId] = useState(null);
  const [syncStatus, setSyncStatus] = useState(''); // '' | 'syncing' | 'synced' | 'local' | 'error'
  const [syncMessage, setSyncMessage] = useState('');
  const [aiResult, setAiResult] = useState(null);
  const [aiMeta, setAiMeta] = useState(null);
  const [aiBusy, setAiBusy] = useState(false);
  const [aiError, setAiError] = useState('');
  const [aiConfig, setAiConfig] = useState({ models: ['combo1'], configured: null });
  const [aiModel, setAiModel] = useState('combo1');
  const [copyMessage, setCopyMessage] = useState('');
  const abortRef = useRef(null);

  // Sync activeInputData if user navigates from chart
  useEffect(() => {
    if (activeInputData) {
      setActiveBirthInput(activeInputData);
      setEditorForm(buildEditorDefaults(activeInputData));
      setShowEditor(false);
    }
  }, [activeInputData]);

  // Load default birth profile from DB when authenticated & no active chart passed
  useEffect(() => {
    let cancelled = false;
    if (!isAuthenticated || activeInputData) return undefined;
    getDefaultTuviProfile()
      .then((res) => {
        if (cancelled) return;
        if (res?.profile) {
          writeLocalDefaultProfile(scopeKey, res.profile);
          setActiveBirthInput((prev) => prev || res.profile);
          setEditorForm(buildEditorDefaults(res.profile));
          setShowEditor(false);
        }
      })
      .catch(() => {
        // Silent fallback to local profile
      });
    return () => {
      cancelled = true;
    };
  }, [isAuthenticated, activeInputData, scopeKey]);

  // Load AI config
  useEffect(() => {
    fetchTuviAiConfig().then((cfg) => {
      setAiConfig(cfg);
      if (cfg.models?.length) setAiModel(cfg.models[0]);
    });
  }, []);

  // Compute deterministic annual forecast
  const forecastBundle = useMemo(() => {
    if (!activeBirthInput) return null;
    try {
      const normalized = normalizeBirthInputForAnnual(activeBirthInput);
      const forecast = buildAnnual12MonthForecast(normalized, targetYear);
      const spotlight =
        targetYear === currentLunar.lunarYear
          ? buildSpotlightPair(normalized, new Date())
          : null;
      return { forecast, spotlight, normalized, error: '' };
    } catch (err) {
      return { forecast: null, spotlight: null, normalized: null, error: err.message };
    }
  }, [activeBirthInput, targetYear, currentLunar.lunarYear]);

  const forecast = forecastBundle?.forecast || null;
  const spotlight = forecastBundle?.spotlight || null;

  // Lookup / Persist forecast in DB (or local cache) whenever chartKey + targetYear changes
  useEffect(() => {
    if (!forecast) return undefined;
    let cancelled = false;
    const { chartKey } = forecast;

    const cachedLocal = readLocalAnnualCache(scopeKey, chartKey, targetYear);
    if (cachedLocal?.aiResult) {
      setAiResult(cachedLocal.aiResult);
      setAiMeta({
        model: cachedLocal.aiModel || null,
        generatedAt: cachedLocal.aiGeneratedAt || null,
      });
    } else {
      setAiResult(null);
      setAiMeta(null);
    }
    setServerRecordId(cachedLocal?.id || null);

    if (!isAuthenticated) {
      writeLocalAnnualCache(scopeKey, chartKey, targetYear, {
        chartKey,
        targetYear,
        formulaVersion: forecast.formulaVersion,
        deterministicResult: forecast,
        aiResult: cachedLocal?.aiResult || null,
        aiModel: cachedLocal?.aiModel || null,
        aiGeneratedAt: cachedLocal?.aiGeneratedAt || null,
      });
      setSyncStatus('local');
      setSyncMessage('Lưu tạm trên thiết bị (Đăng nhập để lưu DB dùng mọi nơi)');
      return undefined;
    }

    setSyncStatus('syncing');
    setSyncMessage('Đang đồng bộ dữ liệu năm...');

    (async () => {
      try {
        const lookupRes = await lookupAnnualForecast(chartKey, targetYear);
        if (cancelled) return;
        const existing = lookupRes?.forecast;
        if (existing) {
          setServerRecordId(existing.id);
          if (existing.aiResult) {
            setAiResult(existing.aiResult);
            setAiMeta({ model: existing.aiModel, generatedAt: existing.aiGeneratedAt });
          }
          // Refresh deterministic result only if formulaVersion upgraded
          if (existing.formulaVersion !== ANNUAL_FORMULA_VERSION) {
            const up = await upsertAnnualForecast({
              chartKey,
              targetYear,
              formulaVersion: forecast.formulaVersion,
              birthProfile: forecast.birthProfile,
              deterministicResult: forecast,
            });
            if (!cancelled && up?.forecast) {
              setServerRecordId(up.forecast.id);
              writeLocalAnnualCache(scopeKey, chartKey, targetYear, up.forecast);
            }
          } else {
            writeLocalAnnualCache(scopeKey, chartKey, targetYear, existing);
          }
          setSyncStatus('synced');
          setSyncMessage(`Đã lưu DB cho năm ${targetYear} · Dùng lại suốt năm`);
        } else {
          const createdRes = await upsertAnnualForecast({
            chartKey,
            targetYear,
            formulaVersion: forecast.formulaVersion,
            birthProfile: forecast.birthProfile,
            deterministicResult: forecast,
          });
          if (cancelled) return;
          if (createdRes?.forecast) {
            setServerRecordId(createdRes.forecast.id);
            writeLocalAnnualCache(scopeKey, chartKey, targetYear, createdRes.forecast);
          }
          setSyncStatus('synced');
          setSyncMessage(`Đã lưu lá số năm ${targetYear} vào DB`);
        }
      } catch (err) {
        if (cancelled) return;
        setSyncStatus('error');
        setSyncMessage(err.message || 'Chưa đồng bộ được DB');
      }
    })();

    return () => {
      cancelled = true;
    };
  }, [forecast, targetYear, isAuthenticated, scopeKey]);

  const handleSelectProfile = useCallback((prof) => {
    if (!prof) return;
    setFormError('');
    try {
      const payload = profileToBirthInputPayload(prof);
      setActiveBirthInput(payload);
      setEditorForm(buildEditorDefaults(payload));
      setShowEditor(false);
    } catch (err) {
      setFormError(err.message || 'Không thể nạp hồ sơ này.');
    }
  }, []);

  const handleApplyBirthEditor = async (e) => {
    e.preventDefault();
    setFormError('');
    try {
      const draft = {
        name: editorForm.name.trim() || 'Bản thân',
        gender: Number(editorForm.gender) === 0 ? 0 : 1,
        calendarType: editorForm.calendarType,
        isLunar: editorForm.calendarType === 'lunar',
        day: Number(editorForm.day),
        month: Number(editorForm.month),
        year: Number(editorForm.year),
        isLeapMonth: editorForm.calendarType === 'lunar' && Boolean(editorForm.isLeapMonth),
        hourValue: Number(editorForm.hourValue),
        hourIndex: Number(editorForm.hourValue),
        isDefaultSelf: Boolean(editorForm.saveAsDefault),
        relation: editorForm.saveAsDefault ? 'self' : 'other',
      };
      const normalized = normalizeBirthInputForAnnual(draft);
      setActiveBirthInput(normalized);
      setShowEditor(false);

      if (editorForm.saveAsDefault) {
        writeLocalDefaultProfile(scopeKey, normalized);
        const { profiles } = saveProfile(draft, undefined, scopeKey);
        if (onProfilesChange) onProfilesChange(profiles);
        if (isAuthenticated) {
          saveDefaultTuviProfile(normalized).catch(() => {});
        }
      }
    } catch (err) {
      setFormError(err.message || 'Thông tin ngày sinh chưa hợp lệ.');
    }
  };

  const handleSetCurrentAsDefault = async () => {
    if (!forecast?.birthProfile) return;
    const bp = forecast.birthProfile;
    const payload = activeBirthInput || bp;
    writeLocalDefaultProfile(scopeKey, payload);
    const draft = extractProfileDraftFromInputData(payload, {
      isDefaultSelf: true,
      relation: 'self',
    });
    const { profiles } = saveProfile(draft, undefined, scopeKey);
    if (onProfilesChange) onProfilesChange(profiles);
    if (isAuthenticated) {
      try {
        await saveDefaultTuviProfile(payload);
        setSyncMessage('Đã đặt làm lá số mặc định của tài khoản');
      } catch {
        // Keep local default
      }
    }
  };

  const toggleSeries = (id) => {
    setVisibleSeries((prev) => {
      if (prev.includes(id)) {
        if (prev.length <= 1) return prev;
        return prev.filter((item) => item !== id);
      }
      return [...prev, id];
    });
  };

  const handleGenerateAi = async () => {
    if (!forecast || aiBusy) return;
    if (!isAuthenticated) {
      if (onLogin) onLogin();
      return;
    }

    setAiBusy(true);
    setAiError('');
    const abort = new AbortController();
    abortRef.current = abort;

    try {
      const prompt = buildAnnualAiPrompt(forecast);
      const rawContent = await requestAnnualAiInterpretation({
        prompt,
        model: aiModel,
        signal: abort.signal,
      });

      const parsed = parseAnnualAiResponse(rawContent);
      if (!parsed.ok) {
        throw new Error(parsed.error || 'AI trả về định dạng chưa hợp lệ.');
      }

      let targetId = serverRecordId;
      if (!targetId) {
        const up = await upsertAnnualForecast({
          chartKey: forecast.chartKey,
          targetYear: forecast.targetYear,
          formulaVersion: forecast.formulaVersion,
          birthProfile: forecast.birthProfile,
          deterministicResult: forecast,
        });
        targetId = up?.forecast?.id || null;
        if (targetId) setServerRecordId(targetId);
      }

      if (targetId) {
        const saved = await saveAnnualAiResult(targetId, {
          aiResult: parsed.data,
          aiModel,
        });
        if (saved?.forecast) {
          writeLocalAnnualCache(scopeKey, forecast.chartKey, forecast.targetYear, saved.forecast);
        }
      }

      setAiResult(parsed.data);
      setAiMeta({ model: aiModel, generatedAt: new Date().toISOString() });
      setSyncStatus('synced');
      setSyncMessage(`Đã lưu luận giải AI năm ${forecast.targetYear} vào DB`);
      fetchQuota();
    } catch (err) {
      if (!abort.signal.aborted) {
        setAiError(err.message || 'Không thể tạo luận giải AI lúc này.');
      }
    } finally {
      abortRef.current = null;
      setAiBusy(false);
    }
  };

  const handleCopyPrompt = async () => {
    if (!forecast) return;
    const prompt = buildAnnualAiPrompt(forecast);
    try {
      await navigator.clipboard.writeText(prompt);
      setCopyMessage('Đã copy prompt 12 tháng — dán vào Gemini hoặc ChatGPT để xem miễn phí!');
      setTimeout(() => setCopyMessage(''), 4000);
    } catch {
      setCopyMessage('Không copy tự động được. Vui lòng thử lại.');
    }
  };

  const selectedMonthData = useMemo(() => {
    if (!forecast?.months?.length) return null;
    return forecast.months.find((m) => m.month === selectedMonth) || forecast.months[0];
  }, [forecast, selectedMonth]);

  const yearOptions = useMemo(() => {
    const base = currentLunar.lunarYear;
    const minY = forecast?.birthProfile?.lunarYear || base - 20;
    const list = [];
    for (let y = Math.max(minY, base - 5); y <= base + 5; y++) {
      list.push(y);
    }
    return list;
  }, [currentLunar.lunarYear, forecast?.birthProfile?.lunarYear]);

  const noteNowPayloadBuilder = useCallback(() => {
    if (!forecast || !selectedMonthData) return null;
    const bp = forecast.birthProfile || {};
    const summaryLines = [
      `Đương số: ${bp.name} (${bp.gender === 0 ? 'Nữ' : 'Nam'}) · Âm lịch ${bp.lunarDay}/${bp.lunarMonth}/${bp.lunarYear} giờ ${bp.hourBranch}`,
      `Tổng quan năm ${forecast.targetYear} (${forecast.yearCanChi}): ${forecast.annualOverallScore100}/100 (${forecast.annualPostureLabel})`,
      `Tháng ${selectedMonthData.month} Âm lịch (${selectedMonthData.canChiMonth} · ${selectedMonthData.solarRangeLabel}): ${selectedMonthData.scores100.overall}/100 (${selectedMonthData.postureLabel})`,
      `LNg.Mệnh tại ${selectedMonthData.palaceChiName} (${selectedMonthData.natalPalaceRole}) · LNg.Lộc: ${selectedMonthData.activeSihua.Loc.star} · LNg.Kỵ: ${selectedMonthData.activeSihua.Ky.star}`,
    ];
    const checklistItems = [
      ...selectedMonthData.shouldDo.map((d) => ({
        text: `NÊN LÀM: ${d.title} (${d.evidence})`,
        checked: false,
      })),
      ...selectedMonthData.avoid.map((a) => ({
        text: `HẠN CHẾ / TRÁNH: ${a.title} (${a.evidence})`,
        checked: false,
      })),
    ];
    return {
      title: `Tử Vi Năm ${forecast.targetYear} · Tháng ${selectedMonthData.month} ÂL (${bp.name})`,
      sourceAppLabel: 'TuViNow · Tử Vi Cả Năm',
      question: `Vận hạn Tháng ${selectedMonthData.month} Âm lịch (${selectedMonthData.canChiMonth} · ${selectedMonthData.solarRangeLabel})`,
      summaryLines,
      checklistItems,
      tags: ['tuvi-nam', `nam-${forecast.targetYear}`, `thang-${selectedMonthData.month}`],
      bgColor: 'indigo',
    };
  }, [forecast, selectedMonthData]);

  const activeChartKey = forecast?.chartKey || '';

  return (
    <div className="tv-annual-page">
      {/* ===== 1. TOPBAR & CHỌN HỒ SƠ / NĂM ===== */}
      <section className="tv-annual-card tv-annual-topbar" aria-label="Cấu hình Tử Vi Năm">
        <div className="tv-annual-title-row">
          <div>
            <h2>
              <span aria-hidden="true">📅</span> Tử Vi Cả Năm &amp; Biểu Đồ 12 Tháng
            </h2>
            <p className="tv-annual-subtitle">
              Hôm nay là <strong>Ngày {currentLunar.lunarDay} Tháng {currentLunar.lunarMonth} Âm lịch{currentLunar.isLeapMonth ? ' (Nhuận)' : ''}</strong> · Năm {currentLunar.yearCanChi} ({currentLunar.lunarYear})
            </p>
          </div>
          <div className="tv-annual-sync-badges">
            {activeChartKey && (
              <span className="tv-annual-pill-badge" title="Mã định danh lá số theo ngày giờ sinh & giới tính">
                🪪 {activeChartKey}
              </span>
            )}
            {syncMessage && (
              <span className={`tv-annual-pill-badge ${syncStatus === 'synced' ? 'is-synced' : ''}`}>
                {syncStatus === 'synced' ? '☁️' : syncStatus === 'syncing' ? '⏳' : '💾'} {syncMessage}
              </span>
            )}
          </div>
        </div>

        <div className="tv-annual-controls-bar">
          <div className="tv-annual-profile-pills">
            {savedProfiles.map((prof) => {
              let profKey = '';
              try {
                profKey = buildChartKey(profileToBirthInputPayload(prof));
              } catch {
                profKey = '';
              }
              const isAct = profKey && profKey === activeChartKey;
              return (
                <button
                  key={prof.id}
                  type="button"
                  className={`tv-annual-profile-chip ${isAct ? 'is-active' : ''}`}
                  onClick={() => handleSelectProfile(prof)}
                >
                  <span>{prof.isDefaultSelf ? '⭐' : '👤'}</span>
                  <span>{prof.name}</span>
                </button>
              );
            })}
            <button
              type="button"
              className="tv-annual-action-btn"
              onClick={() => setShowEditor((v) => !v)}
            >
              {showEditor ? 'Đóng chỉnh sửa' : '✏️ Nhập / Đổi ngày sinh'}
            </button>
            {forecast && (
              <button
                type="button"
                className="tv-annual-action-btn"
                onClick={handleSetCurrentAsDefault}
                title="Đặt lá số này làm mặc định cho tài khoản của bạn"
              >
                ⭐ Đặt làm mặc định
              </button>
            )}
          </div>

          <div className="tv-annual-year-bar">
            {[currentLunar.lunarYear - 1, currentLunar.lunarYear, currentLunar.lunarYear + 1].map((yr) => (
              <button
                key={yr}
                type="button"
                className={`tv-annual-year-btn ${targetYear === yr ? 'is-active' : ''}`}
                onClick={() => setTargetYear(yr)}
              >
                {yr}
              </button>
            ))}
            <select
              className="tv-annual-year-select"
              aria-label="Chọn năm xem"
              value={targetYear}
              onChange={(e) => setTargetYear(Number(e.target.value))}
            >
              {yearOptions.map((yr) => (
                <option key={yr} value={yr}>
                  Năm {yr}
                </option>
              ))}
            </select>
          </div>
        </div>

        {showEditor && (
          <form className="tv-annual-birth-editor" onSubmit={handleApplyBirthEditor}>
            <div className="tv-annual-birth-grid">
              <label className="tv-annual-field">
                Họ tên
                <input
                  type="text"
                  value={editorForm.name}
                  onChange={(e) => setEditorForm((f) => ({ ...f, name: e.target.value }))}
                  placeholder="Tên đương số"
                />
              </label>
              <label className="tv-annual-field">
                Giới tính (bắt buộc định danh)
                <select
                  value={editorForm.gender}
                  onChange={(e) => setEditorForm((f) => ({ ...f, gender: Number(e.target.value) }))}
                >
                  <option value={1}>Nam</option>
                  <option value={0}>Nữ</option>
                </select>
              </label>
              <label className="tv-annual-field">
                Loại lịch
                <select
                  value={editorForm.calendarType}
                  onChange={(e) => setEditorForm((f) => ({ ...f, calendarType: e.target.value }))}
                >
                  <option value="solar">Dương lịch</option>
                  <option value="lunar">Âm lịch</option>
                </select>
              </label>
              <label className="tv-annual-field">
                Ngày sinh
                <input
                  type="number"
                  min={1}
                  max={31}
                  value={editorForm.day}
                  onChange={(e) => setEditorForm((f) => ({ ...f, day: e.target.value }))}
                />
              </label>
              <label className="tv-annual-field">
                Tháng sinh
                <input
                  type="number"
                  min={1}
                  max={12}
                  value={editorForm.month}
                  onChange={(e) => setEditorForm((f) => ({ ...f, month: e.target.value }))}
                />
              </label>
              <label className="tv-annual-field">
                Năm sinh
                <input
                  type="number"
                  min={1900}
                  max={2100}
                  value={editorForm.year}
                  onChange={(e) => setEditorForm((f) => ({ ...f, year: e.target.value }))}
                />
              </label>
              <label className="tv-annual-field">
                Giờ sinh (12 canh giờ)
                <select
                  value={editorForm.hourValue}
                  onChange={(e) => setEditorForm((f) => ({ ...f, hourValue: Number(e.target.value) }))}
                >
                  {GIO_SINH_OPTIONS.map((opt) => (
                    <option key={opt.value} value={opt.value}>
                      {opt.label}
                    </option>
                  ))}
                </select>
              </label>
            </div>

            {editorForm.calendarType === 'lunar' && (
              <label className="tv-annual-checkbox-label">
                <input
                  type="checkbox"
                  checked={editorForm.isLeapMonth}
                  onChange={(e) => setEditorForm((f) => ({ ...f, isLeapMonth: e.target.checked }))}
                />
                Sinh vào tháng nhuận Âm lịch
              </label>
            )}

            {formError && (
              <div role="alert" style={{ color: 'var(--star-ham)', fontSize: '0.86rem' }}>
                ⚠ {formError}
              </div>
            )}

            <div className="tv-annual-editor-footer">
              <label className="tv-annual-checkbox-label">
                <input
                  type="checkbox"
                  checked={editorForm.saveAsDefault}
                  onChange={(e) => setEditorForm((f) => ({ ...f, saveAsDefault: e.target.checked }))}
                />
                Lưu làm lá số mặc định của tôi
              </label>
              <button type="submit" className="tv-annual-action-btn is-primary">
                Tính Tử Vi 12 Tháng
              </button>
            </div>
          </form>
        )}
      </section>

      {forecastBundle?.error && (
        <section className="tv-annual-card" role="alert">
          <p style={{ color: 'var(--star-ham)' }}>⚠ {forecastBundle.error}</p>
        </section>
      )}

      {!forecast && !forecastBundle?.error && (
        <section className="tv-annual-card tv-annual-empty-prompt">
          <p>Nhập ngày sinh, giờ sinh và giới tính ở phía trên để xem biểu đồ Tử Vi 12 tháng.</p>
        </section>
      )}

      {forecast && (
        <>
          {/* ===== 2. TIÊU ĐIỂM THÁNG HIỆN TẠI & THÁNG TIẾP THEO ===== */}
          {spotlight ? (
            <section className="tv-annual-card" aria-label="Lời khuyên tháng hiện tại và tháng tiếp theo">
              <div className="tv-annual-section-head">
                <div>
                  <h3>
                    <span aria-hidden="true">🎯</span> Tháng Hiện Tại &amp; Tháng Tiếp Theo
                  </h3>
                  <p className="tv-annual-section-sub">
                    Theo dõi nhanh việc nên ưu tiên và việc cần hạn chế / tránh né trong tháng này &amp; chuẩn bị cho tháng tới
                  </p>
                </div>
              </div>

              <div className="tv-spotlight-grid">
                {[
                  {
                    key: 'curr',
                    kicker: '📍 Tháng hiện tại (Đang diễn ra)',
                    data: spotlight.currentMonthData,
                    yr: currentLunar.lunarYear,
                    isCurrent: true,
                    aiM: aiResult?.months?.[String(spotlight.currentMonthData.month)],
                  },
                  {
                    key: 'next',
                    kicker: spotlight.nextMonthCrossesYear
                      ? `⏭️ Tháng tiếp theo (Sang năm ${currentLunar.nextMonth.lunarYear})`
                      : '⏭️ Tháng tiếp theo (Chuẩn bị trước)',
                    data: spotlight.nextMonthData,
                    yr: currentLunar.nextMonth.lunarYear,
                    isCurrent: false,
                    aiM: !spotlight.nextMonthCrossesYear
                      ? aiResult?.months?.[String(spotlight.nextMonthData.month)]
                      : null,
                  },
                ].map(({ key, kicker, data, yr, isCurrent, aiM }) => (
                  <article
                    key={key}
                    className={`tv-spotlight-card is-posture-${data.posture} ${isCurrent ? 'is-current' : ''}`}
                  >
                    <div className="tv-spotlight-card-top">
                      <div>
                        <span className="tv-spotlight-kicker">{kicker}</span>
                        <h4>
                          Tháng {data.month} Âm lịch / {yr} · {data.canChiMonth}
                        </h4>
                        <div className="tv-spotlight-meta">
                          {data.solarRangeLabel} · LNg.Mệnh tại {data.palaceChiName} ({data.natalPalaceRole})
                        </div>
                      </div>
                      <div className="tv-spotlight-score-box">
                        <div className="tv-spotlight-score-num">
                          {data.scores100.overall}
                          <span>/100</span>
                        </div>
                        <div className="tv-spotlight-meta">{data.tierLabel}</div>
                      </div>
                    </div>

                    <span className={`tv-posture-pill is-${data.posture}`}>
                      {data.postureLabel}
                    </span>

                    <GuidanceListSection
                      shouldDo={data.shouldDo}
                      avoid={data.avoid}
                      compact
                    />

                    {aiM?.advice && (
                      <p style={{ fontSize: '0.84rem', color: 'var(--text-primary)', fontStyle: 'italic' }}>
                        ✨ AI: {aiM.advice}
                      </p>
                    )}

                    <div>
                      <button
                        type="button"
                        className="tv-annual-action-btn"
                        onClick={() => {
                          if (yr !== targetYear) setTargetYear(yr);
                          setSelectedMonth(data.month);
                        }}
                      >
                        Xem chi tiết Tháng {data.month} ↓
                      </button>
                    </div>
                  </article>
                ))}
              </div>
            </section>
          ) : (
            <section className="tv-annual-card">
              <div className="tv-annual-section-head">
                <div>
                  <h3>
                    <span aria-hidden="true">🎯</span> Bạn đang xem năm {targetYear}
                  </h3>
                  <p className="tv-annual-section-sub">
                    Chuyển về năm {currentLunar.lunarYear} để xem tiêu điểm Tháng {currentLunar.lunarMonth} Âm lịch hiện tại và tháng kế tiếp.
                  </p>
                </div>
                <button
                  type="button"
                  className="tv-annual-action-btn is-primary"
                  onClick={() => {
                    setTargetYear(currentLunar.lunarYear);
                    setSelectedMonth(currentLunar.lunarMonth);
                  }}
                >
                  Về Tháng {currentLunar.lunarMonth}/{currentLunar.lunarYear} hiện tại
                </button>
              </div>
            </section>
          )}

          {/* ===== 3. TỔNG QUAN CẢ NĂM & AI ENRICHMENT ===== */}
          <section className="tv-annual-card" aria-label="Tổng quan cả năm">
            <div className="tv-annual-section-head">
              <div>
                <h3>
                  <span aria-hidden="true">🏛️</span> Tổng Quan Năm {forecast.targetYear} ({forecast.yearCanChi})
                </h3>
                <p className="tv-annual-section-sub">
                  {forecast.birthProfile.name} · {forecast.age} tuổi âm · Lưu Niên Đẩu Quân khởi T1 tại cung {forecast.douJunChiName}
                </p>
              </div>
            </div>

            <div className="tv-annual-hero-grid">
              <div className="tv-annual-score-panel">
                <div className="tv-annual-big-score-row">
                  <div>
                    <div className="tv-annual-big-num">
                      {forecast.annualOverallScore100}
                      <span> / 100 điểm ({forecast.annualOverallStars}★)</span>
                    </div>
                  </div>
                  <span className={`tv-posture-pill is-${forecast.annualPosture}`}>
                    {forecast.annualPostureLabel}
                  </span>
                </div>

                <div className="tv-annual-meta-tags">
                  <span className="tv-annual-meta-tag">
                    🌀 Lưu Thái Tuế: <strong>{forecast.luuThaiTueCung}</strong>
                  </span>
                  {forecast.tieuHanCung && (
                    <span className="tv-annual-meta-tag">
                      🎯 Tiểu Hạn: <strong>{forecast.tieuHanCung}</strong>
                    </span>
                  )}
                  {forecast.activeDaXian && (
                    <span className="tv-annual-meta-tag">
                      ⛰️ {forecast.activeDaXian.label}
                    </span>
                  )}
                  {forecast.leapMonthNumber > 0 && (
                    <span className="tv-annual-meta-tag">
                      🌓 Năm có tháng {forecast.leapMonthNumber} nhuận
                    </span>
                  )}
                </div>

                <div className="tv-sihua-strip">
                  <span className="tv-sihua-chip">
                    🍀 LN.Lộc: <strong>{forecast.liuNianSihua.Loc.star}</strong> ({forecast.liuNianSihua.Loc.palace})
                  </span>
                  <span className="tv-sihua-chip">
                    👑 LN.Quyền: <strong>{forecast.liuNianSihua.Quyen.star}</strong> ({forecast.liuNianSihua.Quyen.palace})
                  </span>
                  <span className="tv-sihua-chip">
                    🎓 LN.Khoa: <strong>{forecast.liuNianSihua.Khoa.star}</strong> ({forecast.liuNianSihua.Khoa.palace})
                  </span>
                  <span className="tv-sihua-chip">
                    ⚠️ LN.Kỵ: <strong>{forecast.liuNianSihua.Ky.star}</strong> ({forecast.liuNianSihua.Ky.palace})
                  </span>
                </div>
              </div>

              <div className="tv-annual-peaks-panel">
                <div className="tv-annual-rank-box">
                  <h4>🌟 Top 3 Tháng Thuận Lợi Nhất</h4>
                  <div className="tv-annual-rank-pills">
                    {forecast.topMonths.map((m) => (
                      <button
                        key={`top-${m.month}`}
                        type="button"
                        className="tv-annual-rank-pill"
                        onClick={() => setSelectedMonth(m.month)}
                      >
                        🚀 T{m.month} ({m.scores100.overall}đ · {m.canChiMonth})
                      </button>
                    ))}
                  </div>
                </div>

                <div className="tv-annual-rank-box">
                  <h4>🛡️ Top 3 Tháng Cần Thận Trọng / Giữ Nhịp</h4>
                  <div className="tv-annual-rank-pills">
                    {forecast.cautionMonths.map((m) => (
                      <button
                        key={`caut-${m.month}`}
                        type="button"
                        className="tv-annual-rank-pill"
                        onClick={() => setSelectedMonth(m.month)}
                      >
                        ⚠️ T{m.month} ({m.scores100.overall}đ · {m.canChiMonth})
                      </button>
                    ))}
                  </div>
                </div>
              </div>
            </div>

            {/* AI Annual Summary Cache Box */}
            <div className="tv-annual-ai-box">
              <div className="tv-annual-ai-head">
                <div>
                  <strong>
                    <span aria-hidden="true">✨</span> Phân Tích Chuyên Sâu Cả Năm Bằng AI (Cache DB dùng lại suốt năm)
                  </strong>
                  <div style={{ fontSize: '0.82rem', color: 'var(--text-secondary)', marginTop: 2 }}>
                    {aiResult
                      ? `Đã lưu luận giải AI${aiMeta?.model ? ` (${aiMeta.model})` : ''} · Không tốn thêm lượt khi xem lại.`
                      : isAuthenticated
                        ? `Chỉ tốn 1 lượt (${remaining} lượt còn lại · ${planLabel}) để AI tổng hợp cho cả 12 tháng.`
                        : 'Đăng nhập để dùng AI luận giải và lưu DB cả năm, hoặc copy prompt miễn phí sang Gemini.'}
                  </div>
                </div>
                <div className="tv-annual-ai-actions">
                  {aiConfig.models.length > 1 && (
                    <select
                      className="tv-annual-year-select"
                      value={aiModel}
                      disabled={aiBusy}
                      onChange={(e) => setAiModel(e.target.value)}
                      aria-label="Chọn model AI"
                    >
                      {aiConfig.models.map((m) => (
                        <option key={m} value={m}>
                          {m}
                        </option>
                      ))}
                    </select>
                  )}
                  <button
                    type="button"
                    className="tv-annual-action-btn is-primary"
                    onClick={handleGenerateAi}
                    disabled={aiBusy}
                  >
                    {aiBusy
                      ? 'Đang phân tích 12 tháng...'
                      : aiResult
                        ? '🔄 Tạo lại luận giải AI (1 lượt)'
                        : isAuthenticated
                          ? '✨ Phân tích AI cả năm (1 lượt)'
                          : '🔑 Đăng nhập để chạy AI'}
                  </button>
                  <button
                    type="button"
                    className="tv-annual-action-btn"
                    onClick={handleCopyPrompt}
                  >
                    📋 Copy Prompt Gemini (Miễn phí)
                  </button>
                </div>
              </div>

              {copyMessage && (
                <div role="status" style={{ fontSize: '0.84rem', color: 'var(--accent-cyan)' }}>
                  ✓ {copyMessage}
                </div>
              )}

              {aiError && (
                <div role="alert" style={{ fontSize: '0.85rem', color: 'var(--star-ham)' }}>
                  ⚠ {aiError}
                </div>
              )}

              {aiResult && (
                <>
                  {aiResult.yearHeadline && (
                    <div style={{ fontSize: '1.02rem', fontWeight: 700, color: 'var(--text-primary)' }}>
                      “{aiResult.yearHeadline}”
                    </div>
                  )}
                  {aiResult.yearOverview && (
                    <p style={{ fontSize: '0.9rem', lineHeight: 1.55, color: 'var(--text-secondary)' }}>
                      {aiResult.yearOverview}
                    </p>
                  )}
                  {(aiResult.keyOpportunities?.length > 0 || aiResult.keyWarnings?.length > 0) && (
                    <div className="tv-annual-ai-cols">
                      <div className="tv-annual-ai-list">
                        <h5>🚀 Cơ hội trọng tâm năm {forecast.targetYear}</h5>
                        <ul>
                          {aiResult.keyOpportunities.map((item, idx) => (
                            <li key={idx}>{item}</li>
                          ))}
                        </ul>
                      </div>
                      <div className="tv-annual-ai-list">
                        <h5>🛡️ Lưu ý tránh né trong năm {forecast.targetYear}</h5>
                        <ul>
                          {aiResult.keyWarnings.map((item, idx) => (
                            <li key={idx}>{item}</li>
                          ))}
                        </ul>
                      </div>
                    </div>
                  )}
                </>
              )}
            </div>
          </section>

          {/* ===== 4. BIỂU ĐỒ 12 THÁNG TƯƠNG TÁC ===== */}
          <section className="tv-annual-card" aria-label="Biểu đồ 12 tháng">
            <div className="tv-annual-section-head">
              <div>
                <h3>
                  <span aria-hidden="true">📈</span> Biểu Đồ Vận Trình 12 Tháng Năm {forecast.targetYear}
                </h3>
                <p className="tv-annual-section-sub">
                  Bấm vào từng tháng trên biểu đồ để xem chi tiết việc nên làm &amp; hạn chế của tháng đó
                </p>
              </div>
              <div className="tv-annual-series-bar" role="group" aria-label="Bật tắt trục chỉ số">
                {ANNUAL_SERIES.map((s) => {
                  const on = visibleSeries.includes(s.id);
                  return (
                    <button
                      key={s.id}
                      type="button"
                      className={`tv-annual-series-chip ${on ? 'is-on' : ''}`}
                      style={{ '--chip-color': s.color }}
                      aria-pressed={on}
                      onClick={() => toggleSeries(s.id)}
                    >
                      <span
                        className="tv-annual-series-dot"
                        style={{ backgroundColor: s.color }}
                        aria-hidden="true"
                      />
                      <span>{s.label}</span>
                    </button>
                  );
                })}
              </div>
            </div>

            <AnnualChartJsChart
              months={forecast.months}
              visibleSeries={visibleSeries}
              selectedMonth={selectedMonthData?.month}
              currentLunarMonth={targetYear === currentLunar.lunarYear ? currentLunar.lunarMonth : null}
              nextLunarMonth={
                targetYear === currentLunar.lunarYear && currentLunar.lunarMonth < 12
                  ? currentLunar.lunarMonth + 1
                  : null
              }
              onSelectMonth={setSelectedMonth}
            />
          </section>

          {/* ===== 5. LƯỚI 12 THÁNG & CHI TIẾT THÁNG ĐANG CHỌN ===== */}
          <section className="tv-annual-card" aria-label="Lưới 12 tháng và chi tiết tháng">
            <div className="tv-annual-section-head">
              <div>
                <h3>
                  <span aria-hidden="true">🗓️</span> Chi Tiết Từng Tháng Âm Lịch (T1 – T12)
                </h3>
                <p className="tv-annual-section-sub">
                  Chọn một tháng bên dưới để xem điểm 6 phương diện, Tứ Hóa và hướng dẫn hành động
                </p>
              </div>
              <div className="tv-annual-color-legend" aria-label="Chú thích màu sắc tháng">
                <span className="tv-legend-pill is-expand">🟢 Cát (≥75đ)</span>
                <span className="tv-legend-pill is-steady">🟡 Bình hòa (55–74đ)</span>
                <span className="tv-legend-pill is-defend">🔴 Hung / Hạn chế (&lt;55đ)</span>
              </div>
            </div>

            <div className="tv-months-heatmap-grid">
              {forecast.months.map((m) => {
                const isSelected = m.month === selectedMonthData?.month;
                const isCurrent =
                  targetYear === currentLunar.lunarYear && m.month === currentLunar.lunarMonth;
                return (
                  <button
                    key={m.month}
                    type="button"
                    className={`tv-month-tile is-posture-${m.posture} ${isSelected ? 'is-selected' : ''} ${isCurrent ? 'is-current-lunar' : ''}`}
                    onClick={() => setSelectedMonth(m.month)}
                  >
                    <div className="tv-month-tile-top">
                      <span className="tv-month-tile-title">
                        Tháng {m.month} {m.posture === 'expand' ? '🚀' : m.posture === 'defend' ? '🛡️' : '⚖️'}
                      </span>
                      <span className="tv-month-tile-score" style={{ color: m.tierColor }}>
                        {m.scores100.overall}đ
                      </span>
                    </div>
                    <div className="tv-month-tile-meta">
                      {m.canChiMonth} · {m.solarRangeLabel}
                    </div>
                    <div className="tv-month-tile-meta">
                      LNg.Mệnh: {m.palaceChiName} ({m.natalPalaceRole})
                    </div>
                    <div className="tv-month-tile-flags">
                      {isCurrent && <span className="tv-mini-flag is-now">Hiện tại</span>}
                      {m.overlaps.songLoc && <span className="tv-mini-flag">Song Lộc</span>}
                      {m.overlaps.kyTrungKy && <span className="tv-mini-flag is-warn">Kỵ Trùng Kỵ</span>}
                      {m.hasLeapVariant && <span className="tv-mini-flag">Có nhuận</span>}
                    </div>
                  </button>
                );
              })}
            </div>

            {selectedMonthData && (
              <div className="tv-month-detail-panel">
                <div className="tv-month-detail-head">
                  <div>
                    <h4 style={{ fontSize: '1.18rem', color: 'var(--text-primary)' }}>
                      Tháng {selectedMonthData.month} Âm lịch ({selectedMonthData.canChiMonth}) ·{' '}
                      <span style={{ color: selectedMonthData.tierColor }}>
                        {selectedMonthData.scores100.overall}/100 ({selectedMonthData.tierLabel})
                      </span>
                    </h4>
                    <p className="tv-spotlight-meta">
                      Dương lịch: {selectedMonthData.solarRangeLabel}
                      {selectedMonthData.hasLeapVariant && selectedMonthData.leapSolarRangeLabel
                        ? ` (Tháng ${selectedMonthData.month} nhuận: ${selectedMonthData.leapSolarRangeLabel})`
                        : ''}{' '}
                      · Cung LNg.Mệnh tại <strong>{selectedMonthData.palaceChiName}</strong> ({selectedMonthData.natalPalaceRole})
                    </p>
                  </div>

                  <div className="tv-month-detail-actions">
                    <span className={`tv-posture-pill is-${selectedMonthData.posture}`}>
                      {selectedMonthData.postureLabel}
                    </span>
                    {onOpenMonthInChart && (
                      <button
                        type="button"
                        className="tv-annual-action-btn"
                        onClick={() =>
                          onOpenMonthInChart(activeBirthInput, forecast.targetYear, selectedMonthData.month)
                        }
                      >
                        🔮 Xem tháng này trên lá số
                      </button>
                    )}
                    <SaveToNoteNowButton
                      buildPayload={noteNowPayloadBuilder}
                      isAuthenticated={isAuthenticated}
                      compact
                    />
                  </div>
                </div>

                {/* 6 Axis Progress Bars */}
                <div className="tv-axis-bars-grid">
                  {AXIS_LABELS.map((ax) => {
                    const val = selectedMonthData.scores100[ax.id] ?? 60;
                    return (
                      <div key={ax.id} className="tv-axis-bar-card">
                        <div className="tv-axis-bar-top">
                          <span>{ax.label}</span>
                          <span>{val}/100</span>
                        </div>
                        <div className="tv-axis-track">
                          <div
                            className="tv-axis-fill"
                            style={{ width: `${val}%`, backgroundColor: ax.color }}
                          />
                        </div>
                      </div>
                    );
                  })}
                </div>

                {/* Sihua & Extra Stars Strip */}
                <div className="tv-sihua-strip">
                  <span className="tv-sihua-chip">
                    LNg.Lộc: <strong>{selectedMonthData.activeSihua.Loc.star}</strong> ({selectedMonthData.activeSihua.Loc.natalPalace})
                  </span>
                  <span className="tv-sihua-chip">
                    LNg.Quyền: <strong>{selectedMonthData.activeSihua.Quyen.star}</strong> ({selectedMonthData.activeSihua.Quyen.natalPalace})
                  </span>
                  <span className="tv-sihua-chip">
                    LNg.Khoa: <strong>{selectedMonthData.activeSihua.Khoa.star}</strong> ({selectedMonthData.activeSihua.Khoa.natalPalace})
                  </span>
                  <span className="tv-sihua-chip">
                    LNg.Kỵ: <strong>{selectedMonthData.activeSihua.Ky.star}</strong> ({selectedMonthData.activeSihua.Ky.natalPalace})
                  </span>
                  <span className="tv-sihua-chip">
                    LNg.Lộc Tồn: <strong>{selectedMonthData.extraStars.locTonChiName}</strong> · LNg.Mã: <strong>{selectedMonthData.extraStars.thienMaChiName}</strong>
                  </span>
                </div>

                {/* Full Should Do vs Avoid */}
                <GuidanceListSection
                  shouldDo={selectedMonthData.shouldDo}
                  avoid={selectedMonthData.avoid}
                  aiMonth={aiResult?.months?.[String(selectedMonthData.month)]}
                />

                {aiResult?.months?.[String(selectedMonthData.month)]?.advice && (
                  <div className="tv-guidance-item" style={{ borderLeftColor: 'var(--accent-purple)' }}>
                    <strong>
                      ✨ Lời khuyên AI cho Tháng {selectedMonthData.month}
                      {aiResult.months[String(selectedMonthData.month)].theme
                        ? ` — ${aiResult.months[String(selectedMonthData.month)].theme}`
                        : ''}
                    </strong>
                    <p>{aiResult.months[String(selectedMonthData.month)].advice}</p>
                  </div>
                )}
              </div>
            )}
          </section>
        </>
      )}
    </div>
  );
}

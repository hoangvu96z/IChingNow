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
  clearLocalAnnualPiiStorage,
  clearMemoryAnnualCache,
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
  const selectedMonthRef = useRef(selectedMonth);
  selectedMonthRef.current = selectedMonth;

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
    const activeSelectedMonth = selectedMonthRef.current;
    const selectedIdx = months.findIndex((m) => m.month === activeSelectedMonth);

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
        data: months.map((m) => Number(m.scores100?.[serie.id] ?? 60)),
        borderColor: serie.color,
        backgroundColor: isOverall ? overallGrad : hexToRgba(serie.color, 0.08),
        fill: isOverall,
        tension: 0.4,
        cubicInterpolationMode: 'monotone',
        borderWidth: isOverall ? 3 : 2.2,
        pointRadius: months.map((m) =>
          m.month === activeSelectedMonth ? 6 : isOverall ? 4 : 3,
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
        animation: false,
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
                return ` ${ctxItem.dataset.label}: ${ctxItem.parsed.y}/100`;
              },
              afterBody(items) {
                const idx = items?.[0]?.dataIndex ?? 0;
                const m = months[idx];
                if (!m) return [];
                return [
                  '',
                  `${m.postureLabel} · Trọng tâm: ${m.focusDomainLabel || m.natalPalaceRole}`,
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
  }, [months, visibleSeries, currentLunarMonth, nextLunarMonth, isDark]);

  useEffect(() => {
    const chart = chartInstanceRef.current;
    if (!chart || !months.length) return;
    const selectedIdx = months.findIndex((m) => m.month === selectedMonth);
    chart.options.plugins.annualHighlightPlugin = {
      currentIdx: months.findIndex((m) => m.month === currentLunarMonth),
      selectedIdx,
      isDark,
    };
    chart.data.datasets.forEach((ds) => {
      const baseRadius = ds.serieId === 'overall' ? 4 : 3;
      ds.pointRadius = months.map((m) => (m.month === selectedMonth ? 6 : baseRadius));
    });
    chart.update('none');
  }, [months, selectedMonth, currentLunarMonth, isDark]);

  return (
    <div className="tv-annual-chart-canvas-wrap" role="region" aria-label="Biểu đồ vận hạn 12 tháng Âm lịch">
      <canvas ref={canvasRef} />
    </div>
  );
}

function GuidanceListSection({ shouldDo = [], avoid = [], compact = false, aiMonth }) {
  const doItems = compact ? shouldDo.slice(0, 3) : shouldDo;
  const avoidItems = compact ? avoid.slice(0, 2) : avoid;

  return (
    <div className={compact ? 'tv-guidance-list' : 'tv-guidance-two-cols'}>
      <div className="tv-guidance-list">
        <div className="tv-guidance-block-title is-do">
          <span aria-hidden="true">✅</span> Việc nên ưu tiên
        </div>
        {doItems.map((item, idx) => (
          <div key={idx} className="tv-guidance-item is-do">
            <div className="tv-guidance-item-head">
              {item.domain && <span className="tv-guidance-domain-badge is-do">{item.domain}</span>}
              <strong>{item.title}</strong>
            </div>
            {item.detail && <p>{item.detail}</p>}
          </div>
        ))}
        {aiMonth?.shouldDo?.length > 0 && !compact && (
          <div className="tv-guidance-item is-do">
            <strong>✨ Gợi ý AI</strong>
            <p>{aiMonth.shouldDo.join(' · ')}</p>
          </div>
        )}
      </div>

      <div className="tv-guidance-list">
        <div className="tv-guidance-block-title is-avoid">
          <span aria-hidden="true">⛔</span> Điều nên hạn chế
        </div>
        {avoidItems.map((item, idx) => (
          <div key={idx} className="tv-guidance-item is-avoid">
            <div className="tv-guidance-item-head">
              {item.domain && <span className="tv-guidance-domain-badge is-avoid">{item.domain}</span>}
              <strong>{item.title}</strong>
            </div>
            {item.detail && <p>{item.detail}</p>}
          </div>
        ))}
        {aiMonth?.avoid?.length > 0 && !compact && (
          <div className="tv-guidance-item is-avoid">
            <strong>✨ Lưu ý AI</strong>
            <p>{aiMonth.avoid.join(' · ')}</p>
          </div>
        )}
      </div>
    </div>
  );
}

function tryNormalizeCandidate(raw) {
  if (!raw || typeof raw !== 'object') return null;
  try {
    // SavedProfile object (stores day/month/year/hourValue/calendarType without lunarYear)
    if (raw.lunarYear === undefined && (raw.hourValue !== undefined || raw.relation !== undefined)) {
      return normalizeBirthInputForAnnual(profileToBirthInputPayload(raw));
    }
    // Live draft from BirthInputForm (solar mode sets lunarYear=year without converting)
    if (
      (raw.calendarType === 'solar' || raw.isLunar === false) &&
      raw.yearCanIndex === undefined &&
      raw.solarInput
    ) {
      const { lunarYear: _ly, lunarMonth: _lm, lunarDay: _ld, ...rest } = raw;
      return normalizeBirthInputForAnnual(rest);
    }
    return normalizeBirthInputForAnnual(raw);
  } catch {
    return null;
  }
}

function tryBuildChartKey(raw) {
  const norm = tryNormalizeCandidate(raw);
  if (!norm) return '';
  try {
    return buildChartKey(norm);
  } catch {
    return '';
  }
}

export function resolveBestAvailableBirthInput({
  activeInputData = null,
  formDraftData = null,
  savedProfiles = [],
  history = [],
  scopeKey = '',
} = {}) {
  const fromActive = tryNormalizeCandidate(activeInputData);
  if (fromActive) return fromActive;

  if (formDraftData?.hasUserName === true) {
    const fromDraft = tryNormalizeCandidate(formDraftData);
    if (fromDraft) return fromDraft;
  }

  const profiles = Array.isArray(savedProfiles) ? savedProfiles : [];
  const defaultProf = profiles.find((p) => p?.isDefaultSelf);
  const fromDefaultProf = tryNormalizeCandidate(defaultProf);
  if (fromDefaultProf) return fromDefaultProf;

  const fromLocalDef = tryNormalizeCandidate(readLocalDefaultProfile(scopeKey));
  if (fromLocalDef) return fromLocalDef;

  const fromSelfStorage = tryNormalizeCandidate(getDefaultSelfProfile(undefined, scopeKey));
  if (fromSelfStorage) return fromSelfStorage;

  if (profiles.length > 0) {
    const fromFirstProf = tryNormalizeCandidate(profiles[0]);
    if (fromFirstProf) return fromFirstProf;
  }

  const validReadings = (Array.isArray(history) ? history : []).filter(
    (r) => r && !r._decryptionError && (!r.type || r.type === 'tuvi-laso') && r?.data?.inputData,
  );
  const favReading = validReadings.find((r) => r?.data?.favorite === true);
  if (favReading) {
    const fromFav = tryNormalizeCandidate(favReading.data.inputData);
    if (fromFav) return fromFav;
  }
  for (const row of validReadings) {
    const fromRow = tryNormalizeCandidate(row.data.inputData);
    if (fromRow) return fromRow;
  }

  if (scopeKey) {
    const fromGuestSelf = tryNormalizeCandidate(getDefaultSelfProfile(undefined, ''));
    if (fromGuestSelf) return fromGuestSelf;
    const fromGuestLocal = tryNormalizeCandidate(readLocalDefaultProfile(''));
    if (fromGuestLocal) return fromGuestLocal;
  }

  return null;
}

function buildEditorDefaults(sourceInput, saveAsDefault = true) {
  if (sourceInput) {
    try {
      const draft = extractProfileDraftFromInputData(sourceInput);
      return {
        name: draft.name || '',
        gender: draft.gender === 0 ? 0 : 1,
        calendarType: draft.calendarType || 'solar',
        day: draft.day || 15,
        month: draft.month || 8,
        year: draft.year || 1995,
        isLeapMonth: Boolean(draft.isLeapMonth),
        hourValue: draft.hourValue ?? 0,
        saveAsDefault: Boolean(saveAsDefault),
      };
    } catch {
      // Fallback below
    }
  }
  return {
    name: '',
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
  formDraftData = null,
  history = [],
  historyLoading = false,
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
  const [activeBirthInput, setActiveBirthInput] = useState(() =>
    resolveBestAvailableBirthInput({
      activeInputData,
      formDraftData,
      savedProfiles,
      history,
      scopeKey,
    }),
  );
  const [defaultProfileInput, setDefaultProfileInput] = useState(
    () => readLocalDefaultProfile(scopeKey) || null,
  );
  const [defaultProfileLoaded, setDefaultProfileLoaded] = useState(() => !isAuthenticated);

  const [showEditor, setShowEditor] = useState(() => !activeBirthInput && !isAuthenticated);
  const [editorForm, setEditorForm] = useState(() => buildEditorDefaults(activeBirthInput, true));
  const [formError, setFormError] = useState('');

  // DB sync & AI state
  const [serverRecordId, setServerRecordId] = useState(null);
  const [aiResult, setAiResult] = useState(null);
  const [aiBusy, setAiBusy] = useState(false);
  const [aiError, setAiError] = useState('');
  const [aiConfig, setAiConfig] = useState({ models: ['combo1'], configured: null });
  const [aiModel, setAiModel] = useState('combo1');
  const [copyMessage, setCopyMessage] = useState('');
  const [activeDomainTab, setActiveDomainTab] = useState('overall');
  const [showAllDomains, setShowAllDomains] = useState(false);
  const [activeAiDomainTab, setActiveAiDomainTab] = useState('overall');
  const [showAllAiDomains, setShowAllAiDomains] = useState(false);
  const [showAiPromptDrawer, setShowAiPromptDrawer] = useState(false);
  const domainTabRefs = useRef({});
  const aiDomainTabRefs = useRef({});
  const abortRef = useRef(null);
  const savedProfilesRef = useRef(savedProfiles);
  savedProfilesRef.current = savedProfiles;
  const onProfilesChangeRef = useRef(onProfilesChange);
  onProfilesChangeRef.current = onProfilesChange;

  const savedDefaultProfile = useMemo(
    () => (Array.isArray(savedProfiles) ? savedProfiles.find((p) => p?.isDefaultSelf) || null : null),
    [savedProfiles],
  );

  const defaultChartKey = useMemo(
    () =>
      tryBuildChartKey(savedDefaultProfile) ||
      tryBuildChartKey(defaultProfileInput) ||
      tryBuildChartKey(readLocalDefaultProfile(scopeKey)),
    [savedDefaultProfile, defaultProfileInput, scopeKey],
  );

  // Sync from Lá số cá nhân (active chart, typed form draft, saved profiles, or history)
  useEffect(() => {
    if (activeInputData) {
      const norm = tryNormalizeCandidate(activeInputData);
      if (norm) {
        setActiveBirthInput(norm);
        setEditorForm(buildEditorDefaults(norm, true));
        setShowEditor(false);
        return;
      }
    }
    if (!activeBirthInput) {
      const resolved = resolveBestAvailableBirthInput({
        activeInputData: null,
        formDraftData,
        savedProfiles,
        history,
        scopeKey,
      });
      if (resolved) {
        setActiveBirthInput(resolved);
        setEditorForm(buildEditorDefaults(resolved, true));
        setShowEditor(false);
      }
    }
  }, [activeInputData, activeBirthInput, formDraftData, savedProfiles, history, scopeKey]);

  // Load default birth profile from DB when authenticated
  useEffect(() => {
    let cancelled = false;
    if (!isAuthenticated) {
      clearMemoryAnnualCache();
      setDefaultProfileLoaded(true);
      setDefaultProfileInput(readLocalDefaultProfile(scopeKey) || null);
      return undefined;
    }

    clearLocalAnnualPiiStorage();
    setDefaultProfileLoaded(false);
    const localDef = readLocalDefaultProfile(scopeKey);
    if (localDef) {
      setDefaultProfileInput(localDef);
    }

    getDefaultTuviProfile()
      .then((res) => {
        if (cancelled) return;
        const normProf = res?.profile ? tryNormalizeCandidate(res.profile) : null;
        if (normProf) {
          writeLocalDefaultProfile(scopeKey, normProf);
          setDefaultProfileInput(normProf);

          const profKey = tryBuildChartKey(normProf);
          const alreadyInSaved = savedProfilesRef.current.some(
            (p) => tryBuildChartKey(p) === profKey,
          );
          if (!alreadyInSaved) {
            try {
              const hasDefaultInSaved = savedProfilesRef.current.some((p) => p?.isDefaultSelf);
              const draft = extractProfileDraftFromInputData(normProf, {
                isDefaultSelf: !hasDefaultInSaved,
                relation: 'self',
              });
              const { profiles } = saveProfile(draft, undefined, scopeKey);
              if (onProfilesChangeRef.current) onProfilesChangeRef.current(profiles);
            } catch {
              // Ignore local profile sync errors
            }
          }

          setActiveBirthInput((prev) => prev || normProf);
          setShowEditor(false);
        }
      })
      .catch(() => {
        // Silent fallback to local profile
      })
      .finally(() => {
        if (!cancelled) setDefaultProfileLoaded(true);
      });

    return () => {
      cancelled = true;
    };
  }, [isAuthenticated, scopeKey]);

  // Open editor only after auth default profile & history finish loading with nothing found
  useEffect(() => {
    if (!activeBirthInput && (!isAuthenticated || (defaultProfileLoaded && !historyLoading))) {
      setShowEditor(true);
    }
  }, [activeBirthInput, isAuthenticated, defaultProfileLoaded, historyLoading]);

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
    } else {
      setAiResult(null);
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
      return undefined;
    }

    (async () => {
      try {
        const lookupRes = await lookupAnnualForecast(chartKey, targetYear);
        if (cancelled) return;
        const existing = lookupRes?.forecast;
        if (existing) {
          setServerRecordId(existing.id);
          if (existing.aiResult) {
            setAiResult(existing.aiResult);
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
            if (!defaultChartKey) {
              writeLocalDefaultProfile(scopeKey, forecast.birthProfile);
              setDefaultProfileInput(forecast.birthProfile);
            }
          }
        }
      } catch {
        // Keep local forecast & cache silently when network/DB is unavailable
      }
    })();

    return () => {
      cancelled = true;
    };
  }, [forecast, targetYear, isAuthenticated, scopeKey, defaultChartKey]);

  const handleSelectProfile = useCallback((prof) => {
    if (!prof) return;
    setFormError('');
    try {
      const payload = profileToBirthInputPayload(prof);
      setActiveBirthInput(payload);
      setEditorForm(buildEditorDefaults(payload, Boolean(prof.isDefaultSelf)));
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
      const shouldBeDefault = Boolean(editorForm.saveAsDefault) || !defaultChartKey;
      setActiveBirthInput(normalized);
      setShowEditor(false);

      if (shouldBeDefault) {
        draft.isDefaultSelf = true;
        draft.relation = 'self';
        writeLocalDefaultProfile(scopeKey, normalized);
        setDefaultProfileInput(normalized);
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
    setDefaultProfileInput(payload);
    const draft = extractProfileDraftFromInputData(payload, {
      isDefaultSelf: true,
      relation: 'self',
    });
    const { profiles } = saveProfile(draft, undefined, scopeKey);
    if (onProfilesChange) onProfilesChange(profiles);
    if (isAuthenticated) {
      try {
        await saveDefaultTuviProfile(payload);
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

  const externalAiPrompt = useMemo(
    () => (forecast ? buildAnnualAiPrompt(forecast, { outputMode: 'markdown' }) : ''),
    [forecast],
  );

  const handleCopyPrompt = async () => {
    if (!forecast || !externalAiPrompt) return;
    try {
      await navigator.clipboard.writeText(externalAiPrompt);
      setCopyMessage('Đã sao chép Prompt chuẩn Tử Vi — dán vào Gemini, ChatGPT hoặc Claude để xem luận giải theo từng chủ đề.');
      setTimeout(() => setCopyMessage(''), 4500);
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
  const isCurrentDefault = Boolean(activeChartKey && defaultChartKey && activeChartKey === defaultChartKey);
  const hasActiveInSaved = useMemo(
    () =>
      Boolean(activeChartKey) &&
      savedProfiles.some((prof) => tryBuildChartKey(prof) === activeChartKey),
    [savedProfiles, activeChartKey],
  );
  const isInitialHydrating =
    !forecast && isAuthenticated && (!defaultProfileLoaded || historyLoading);

  return (
    <div className="tv-annual-page">
      {/* ===== 1. TOPBAR & CHỌN HỒ SƠ / NĂM ===== */}
      <section className="tv-annual-card tv-annual-topbar" aria-label="Cấu hình Tử Vi Năm">
        <div className="tv-annual-title-row">
          <div>
            <h2>
              <span aria-hidden="true">📅</span> {forecast ? `Tử Vi Năm ${forecast.targetYear}` : 'Tử Vi Cả Năm'}
            </h2>
            <p className="tv-annual-subtitle">
              Hôm nay: <strong>Ngày {currentLunar.lunarDay} tháng {currentLunar.lunarMonth}{currentLunar.isLeapMonth ? ' nhuận' : ''} Âm lịch</strong> · Năm {currentLunar.yearCanChi} ({currentLunar.lunarYear})
              {' · '}
              <span
                className="tv-annual-security-badge"
                title="Thông tin ngày sinh và lá số được mã hóa AES-256-GCM khi lưu trữ và ECDH-P256 khi truyền tải"
              >
                🔒 Mã hóa AES-256
              </span>
            </p>
          </div>
        </div>

        <div className="tv-annual-controls-bar">
          <div className="tv-annual-profile-pills">
            {savedProfiles.map((prof) => {
              const profKey = tryBuildChartKey(prof);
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
            {forecast && !hasActiveInSaved && (
              <span className="tv-annual-profile-chip is-active">
                <span>{isCurrentDefault ? '⭐' : '👤'}</span>
                <span>{forecast.birthProfile.name}</span>
              </span>
            )}
            {forecast && (
              <button
                type="button"
                className="tv-annual-action-btn"
                onClick={() => {
                  setShowEditor((v) => {
                    const next = !v;
                    if (next) {
                      setEditorForm(buildEditorDefaults(activeBirthInput, isCurrentDefault || !defaultChartKey));
                    }
                    return next;
                  });
                }}
              >
                {showEditor ? 'Đóng' : '✏️ Đổi ngày sinh'}
              </button>
            )}
            {forecast && !isCurrentDefault && (
              <button
                type="button"
                className="tv-annual-action-btn"
                onClick={handleSetCurrentAsDefault}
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
            {Math.abs(targetYear - currentLunar.lunarYear) > 1 && (
              <button
                type="button"
                className="tv-annual-year-btn"
                onClick={() => {
                  setTargetYear(currentLunar.lunarYear);
                  setSelectedMonth(currentLunar.lunarMonth);
                }}
              >
                Về năm nay
              </button>
            )}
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
                  placeholder="Nhập họ tên..."
                />
              </label>
              <label className="tv-annual-field">
                Giới tính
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
                Giờ sinh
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
                Lưu làm lá số mặc định
              </label>
              <button type="submit" className="tv-annual-action-btn is-primary">
                Xem Tử Vi 12 Tháng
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

      {isInitialHydrating && (
        <section className="tv-annual-card tv-annual-empty-prompt" role="status">
          <p>Đang tải lá số của bạn...</p>
        </section>
      )}

      {forecast && (
        <>
          {/* ===== 2. TIÊU ĐIỂM THÁNG HIỆN TẠI & THÁNG TIẾP THEO ===== */}
          {spotlight && (
            <section className="tv-annual-card" aria-label="Lời khuyên tháng hiện tại và tháng tiếp theo">
              <div className="tv-annual-section-head">
                <h3>
                  <span aria-hidden="true">🎯</span> Tháng Hiện Tại &amp; Tháng Tiếp Theo
                </h3>
              </div>

              <div className="tv-spotlight-grid">
                {[
                  {
                    key: 'curr',
                    kicker: '📍 Tháng hiện tại',
                    data: spotlight.currentMonthData,
                    yr: currentLunar.lunarYear,
                    isCurrent: true,
                    aiM: aiResult?.months?.[String(spotlight.currentMonthData.month)],
                  },
                  {
                    key: 'next',
                    kicker: spotlight.nextMonthCrossesYear
                      ? `⏭️ Tháng tiếp theo · Năm ${currentLunar.nextMonth.lunarYear}`
                      : '⏭️ Tháng tiếp theo',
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
                          {data.solarRangeLabel} · Trọng tâm: {data.focusDomainLabel || data.natalPalaceRole}
                        </div>
                      </div>
                      <div className="tv-spotlight-score-box">
                        <div className="tv-spotlight-score-num">
                          {data.scores100.overall}
                          <span>/100</span>
                        </div>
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
          )}

          {/* ===== 3. TỔNG QUAN CẢ NĂM & AI ENRICHMENT ===== */}
          <section className="tv-annual-card" aria-label="Tổng quan cả năm">
            <div className="tv-annual-section-head">
              <div>
                <h3>
                  <span aria-hidden="true">🏛️</span> Tổng Quan Năm {forecast.targetYear} ({forecast.yearCanChi})
                </h3>
                <p className="tv-annual-section-sub">
                  {forecast.birthProfile.name} · {forecast.birthProfile.gender === 0 ? 'Nữ' : 'Nam'} · {forecast.age} tuổi âm
                </p>
              </div>
            </div>

            <div className="tv-annual-hero-grid">
              <div className="tv-annual-score-panel">
                <div className="tv-annual-big-score-row">
                  <div>
                    <div className="tv-annual-big-num">
                      {forecast.annualOverallScore100}
                      <span>/100</span>
                    </div>
                    {forecast.annualOverallStars !== undefined && (
                      <div style={{ fontSize: '0.88rem', fontWeight: 600, color: 'var(--text-secondary)', marginTop: 2 }}>
                        {Number(forecast.annualOverallStars).toFixed(1)} / 5.0 ★ · {forecast.annualTier?.tierLabel || ''}
                      </div>
                    )}
                  </div>
                  <span className={`tv-posture-pill is-${forecast.annualPosture}`}>
                    {forecast.annualPostureLabel}
                  </span>
                </div>

                {forecast.yearHumanSummary && (
                  <div className="tv-human-year-summary">
                    {forecast.yearHumanSummary.overviewText && <p>{forecast.yearHumanSummary.overviewText}</p>}
                    {forecast.yearHumanSummary.opportunityText && <p>{forecast.yearHumanSummary.opportunityText}</p>}
                    {forecast.yearHumanSummary.cautionText && <p>{forecast.yearHumanSummary.cautionText}</p>}
                  </div>
                )}

                <details className="tv-score-basis-drawer">
                  <summary>📖 Xem căn cứ tính điểm &amp; sao chiếu theo sách Tử Vi</summary>
                  <div className="tv-score-basis-body">
                    {Array.isArray(forecast.methodologyReasons) && forecast.methodologyReasons.length > 0 && (
                      <ul className="tv-basis-reasons-list">
                        {forecast.methodologyReasons.map((reason, idx) => (
                          <li key={idx}>{reason}</li>
                        ))}
                      </ul>
                    )}
                    {Array.isArray(forecast.scoreBreakdown) && forecast.scoreBreakdown.length > 0 && (
                      <div className="tuvi-breakdown-rows">
                        {forecast.scoreBreakdown.map((item, idx) =>
                          typeof item === 'string' ? (
                            <div key={idx} className="tuvi-breakdown-row">
                              <div><strong>{item}</strong></div>
                            </div>
                          ) : (
                            <div key={idx} className={`tuvi-breakdown-row is-${item.tone || 'neutral'}`}>
                              <div>
                                <strong>{item.label}</strong>
                                {item.source && <span className="tuvi-breakdown-source">{item.source}</span>}
                              </div>
                              {item.value && <span className="tuvi-breakdown-val">{item.value}</span>}
                            </div>
                          ),
                        )}
                      </div>
                    )}
                    <div className="tv-annual-meta-tags">
                      <span className="tv-annual-meta-tag">
                        Cung Lưu Thái Tuế: <strong>{forecast.luuThaiTueCung}</strong>
                      </span>
                      {forecast.tieuHanCung && (
                        <span className="tv-annual-meta-tag">
                          Cung Tiểu Hạn: <strong>{forecast.tieuHanCung}{forecast.tieuHanRole ? ` (${forecast.tieuHanRole})` : ''}</strong>
                        </span>
                      )}
                      {forecast.activeDaXian && (
                        <span className="tv-annual-meta-tag">
                          Đại Hạn: <strong>{forecast.activeDaXian.label}</strong>
                        </span>
                      )}
                      <span className="tv-annual-meta-tag">
                        Khởi Đẩu Quân: <strong>Tháng 1 tại {forecast.douJunChiName}</strong>
                      </span>
                      {forecast.leapMonthNumber > 0 && (
                        <span className="tv-annual-meta-tag">
                          Tháng nhuận: <strong>Tháng {forecast.leapMonthNumber} nhuận</strong>
                        </span>
                      )}
                    </div>
                    <div className="tv-sihua-strip">
                      <span className="tv-sihua-chip">
                        Hóa Lộc năm: <strong>{forecast.liuNianSihua.Loc.star}</strong> ({forecast.liuNianSihua.Loc.palace})
                      </span>
                      <span className="tv-sihua-chip">
                        Hóa Quyền năm: <strong>{forecast.liuNianSihua.Quyen.star}</strong> ({forecast.liuNianSihua.Quyen.palace})
                      </span>
                      <span className="tv-sihua-chip">
                        Hóa Khoa năm: <strong>{forecast.liuNianSihua.Khoa.star}</strong> ({forecast.liuNianSihua.Khoa.palace})
                      </span>
                      <span className="tv-sihua-chip">
                        Hóa Kỵ năm: <strong>{forecast.liuNianSihua.Ky.star}</strong> ({forecast.liuNianSihua.Ky.palace})
                      </span>
                    </div>
                  </div>
                </details>
              </div>

              <div className="tv-annual-peaks-panel">
                <div className="tv-annual-rank-box">
                  <h4>🌟 Tháng thuận lợi nhất</h4>
                  <div className="tv-annual-rank-pills">
                    {forecast.topMonths.map((m) => (
                      <button
                        key={`top-${m.month}`}
                        type="button"
                        className="tv-annual-rank-pill"
                        onClick={() => setSelectedMonth(m.month)}
                      >
                        🚀 Tháng {m.month} · {m.scores100.overall}đ
                      </button>
                    ))}
                  </div>
                </div>

                <div className="tv-annual-rank-box">
                  <h4>🛡️ Tháng cần thận trọng</h4>
                  <div className="tv-annual-rank-pills">
                    {forecast.cautionMonths.map((m) => (
                      <button
                        key={`caut-${m.month}`}
                        type="button"
                        className="tv-annual-rank-pill"
                        onClick={() => setSelectedMonth(m.month)}
                      >
                        ⚠️ Tháng {m.month} · {m.scores100.overall}đ
                      </button>
                    ))}
                  </div>
                </div>
              </div>
            </div>

            {/* AI Annual Summary */}
            <div className="tv-annual-ai-box">
              <div className="tv-annual-ai-head">
                <div>
                  <strong>
                    <span aria-hidden="true">✨</span> Luận Giải Chuyên Sâu Cả Năm Bằng AI
                  </strong>
                  {!aiResult && (
                    <div style={{ fontSize: '0.82rem', color: 'var(--text-secondary)', marginTop: 2 }}>
                      {isAuthenticated
                        ? remaining > 500
                          ? `Tổng hợp bức tranh cả năm và lời khuyên hành động thực tế cho từng tháng (${planLabel}).`
                          : `Tổng hợp bức tranh cả năm và lời khuyên hành động thực tế cho từng tháng (${remaining} lượt còn lại · ${planLabel}).`
                        : 'Đăng nhập để luận giải tự động bằng AI, hoặc chép nội dung để hỏi thêm.'}
                    </div>
                  )}
                </div>
                <div className="tv-annual-ai-actions">
                  {aiConfig.models.filter((m) => m !== 'combo1').length > 1 && (
                    <select
                      className="tv-annual-year-select"
                      value={aiModel}
                      disabled={aiBusy}
                      onChange={(e) => setAiModel(e.target.value)}
                      aria-label="Chọn chế độ luận giải AI"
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
                      ? 'Đang luận giải...'
                      : aiResult
                        ? '🔄 Luận giải lại'
                        : isAuthenticated
                          ? '✨ Luận giải AI'
                          : '🔑 Đăng nhập để dùng AI'}
                  </button>
                  <button
                    type="button"
                    className="tv-annual-action-btn"
                    onClick={handleCopyPrompt}
                  >
                    📋 Chép Prompt chuẩn hỏi AI
                  </button>
                  <button
                    type="button"
                    className="tv-annual-action-btn"
                    aria-expanded={showAiPromptDrawer}
                    onClick={() => setShowAiPromptDrawer((prev) => !prev)}
                  >
                    {showAiPromptDrawer ? '🔼 Ẩn Prompt mẫu' : '👁️ Xem Prompt chuẩn'}
                  </button>
                </div>
              </div>

              {showAiPromptDrawer && externalAiPrompt && (
                <div className="tv-ai-prompt-drawer">
                  <div className="tv-ai-prompt-drawer-head">
                    <div>
                      <strong>📜 Prompt Chuẩn Chuyên Gia Tử Vi (dùng cho Gemini / ChatGPT / Claude)</strong>
                      <div className="tv-ai-prompt-drawer-sub">
                        Đã đóng gói sẵn Bản Mệnh, Đại Hạn, Tứ Hóa, 6 trục cung Lưu Niên &amp; 12 tháng Âm lịch ({externalAiPrompt.length.toLocaleString('vi-VN')} ký tự).
                      </div>
                    </div>
                    <button
                      type="button"
                      className="tv-annual-action-btn is-primary"
                      onClick={handleCopyPrompt}
                    >
                      📋 Sao chép toàn bộ
                    </button>
                  </div>
                  <pre className="tv-ai-prompt-pre">{externalAiPrompt}</pre>
                </div>
              )}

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

                  {(() => {
                    const aiDomainsMeta = Array.isArray(forecast.annualDomainGuidance) && forecast.annualDomainGuidance.length > 0
                      ? forecast.annualDomainGuidance
                      : [
                          { id: 'overall', icon: '🧭', shortLabel: 'Tổng thể', label: 'Tổng thể định hướng' },
                          { id: 'career', icon: '💼', shortLabel: 'Công việc', label: 'Công việc & Sự nghiệp' },
                          { id: 'wealth', icon: '💰', shortLabel: 'Tài chính', label: 'Tài chính & Tích sản' },
                          { id: 'love', icon: '❤️', shortLabel: 'Tình duyên', label: 'Tình duyên & Gia đạo' },
                          { id: 'health', icon: '🌿', shortLabel: 'Sức khỏe', label: 'Sức khỏe & Tinh thần' },
                          { id: 'social', icon: '🤝', shortLabel: 'Quý nhân', label: 'Quý nhân & Quan hệ' },
                        ];
                    const insightsMap = aiResult.domainInsights || {};
                    const adviceMap = aiResult.domainAdvice || {};
                    const hasStructuredInsights = Object.keys(insightsMap).length > 0;
                    const hasLegacyAdvice = !hasStructuredInsights && Object.keys(adviceMap).length > 0;

                    if (!hasStructuredInsights && !hasLegacyAdvice) {
                      return (
                        <div className="tv-ai-legacy-notice">
                          <div>
                            💡 Bản luận giải đã lưu trước đây chỉ mới tóm tắt chung cả năm. Hãy bấm <strong>🔄 Luận giải lại</strong> để AI phân tích chi tiết cả 6 chủ đề (Công việc, Tài chính, Tình duyên, Sức khỏe, Quý nhân, Tổng thể) theo cung sao Lưu Niên.
                          </div>
                          {!aiBusy && (
                            <button
                              type="button"
                              className="tv-annual-action-btn is-primary"
                              onClick={handleGenerateAi}
                            >
                              🔄 Cập nhật luận giải 6 chủ đề
                            </button>
                          )}
                        </div>
                      );
                    }

                    const currentAiMeta = aiDomainsMeta.find((d) => d.id === activeAiDomainTab) || aiDomainsMeta[0];

                    const handleAiTabKeyDown = (e, currentIndex) => {
                      let nextIdx = null;
                      if (e.key === 'ArrowRight') nextIdx = (currentIndex + 1) % aiDomainsMeta.length;
                      else if (e.key === 'ArrowLeft') nextIdx = (currentIndex - 1 + aiDomainsMeta.length) % aiDomainsMeta.length;
                      else if (e.key === 'Home') nextIdx = 0;
                      else if (e.key === 'End') nextIdx = aiDomainsMeta.length - 1;
                      if (nextIdx !== null) {
                        e.preventDefault();
                        const nextDom = aiDomainsMeta[nextIdx];
                        setActiveAiDomainTab(nextDom.id);
                        aiDomainTabRefs.current[nextDom.id]?.focus?.();
                      }
                    };

                    const renderAiDomainPanel = (domMeta, isTabbed = false) => {
                      const ins = insightsMap[domMeta.id];
                      const flatText = adviceMap[domMeta.id];
                      if (!ins && !flatText) return null;
                      return (
                        <div
                          key={domMeta.id}
                          role={isTabbed ? 'tabpanel' : undefined}
                          aria-labelledby={isTabbed ? `tv-ai-domain-tab-${domMeta.id}` : undefined}
                          tabIndex={isTabbed ? 0 : undefined}
                          className="tv-ai-domain-card"
                        >
                          <div className="tv-ai-domain-card-head">
                            <strong>
                              <span aria-hidden="true">{domMeta.icon}</span> {domMeta.label}
                            </strong>
                            {typeof domMeta.score100 === 'number' && (
                              <span className="tv-ai-domain-score-chip">
                                {domMeta.score100}/100 · {Number(domMeta.stars).toFixed(1)}★
                              </span>
                            )}
                          </div>
                          {ins ? (
                            <>
                              {ins.headline && <div className="tv-ai-domain-headline">{ins.headline}</div>}
                              {ins.analysis && <p className="tv-ai-domain-analysis">{ins.analysis}</p>}
                              {(ins.shouldDo?.length > 0 || ins.avoid?.length > 0) && (
                                <div className="tv-ai-domain-cols">
                                  {ins.shouldDo?.length > 0 && (
                                    <div className="tv-ai-domain-sublist is-do">
                                      <h6>✅ Nên làm</h6>
                                      <ul>
                                        {ins.shouldDo.map((s, idx) => (
                                          <li key={idx}>{s}</li>
                                        ))}
                                      </ul>
                                    </div>
                                  )}
                                  {ins.avoid?.length > 0 && (
                                    <div className="tv-ai-domain-sublist is-avoid">
                                      <h6>⛔ Nên tránh</h6>
                                      <ul>
                                        {ins.avoid.map((s, idx) => (
                                          <li key={idx}>{s}</li>
                                        ))}
                                      </ul>
                                    </div>
                                  )}
                                </div>
                              )}
                              {ins.timing && (
                                <div className="tv-ai-domain-timing">
                                  ⏱️ <strong>Thời điểm:</strong> {ins.timing}
                                </div>
                              )}
                            </>
                          ) : (
                            <p className="tv-ai-domain-analysis">{flatText}</p>
                          )}
                        </div>
                      );
                    };

                    return (
                      <div className="tv-ai-domains-section">
                        <div className="tv-ai-domains-head">
                          <h5>🔮 Luận Giải AI Chi Tiết Theo Từng Chủ Đề</h5>
                          <button
                            type="button"
                            className="tv-annual-action-btn"
                            aria-pressed={showAllAiDomains}
                            onClick={() => setShowAllAiDomains((prev) => !prev)}
                          >
                            {showAllAiDomains ? '📑 Thu gọn theo tab' : '📋 Xem cả 6 chủ đề'}
                          </button>
                        </div>

                        {!showAllAiDomains ? (
                          <>
                            <div
                              className="tv-domain-tablist"
                              role="tablist"
                              aria-label="Chủ đề luận giải AI"
                            >
                              {aiDomainsMeta.map((dom, idx) => {
                                const isSel = dom.id === currentAiMeta.id;
                                return (
                                  <button
                                    key={dom.id}
                                    ref={(el) => {
                                      aiDomainTabRefs.current[dom.id] = el;
                                    }}
                                    id={`tv-ai-domain-tab-${dom.id}`}
                                    type="button"
                                    role="tab"
                                    aria-selected={isSel}
                                    tabIndex={isSel ? 0 : -1}
                                    className={`tv-domain-tab ${isSel ? 'is-active' : ''}`}
                                    onClick={() => setActiveAiDomainTab(dom.id)}
                                    onKeyDown={(e) => handleAiTabKeyDown(e, idx)}
                                  >
                                    <span aria-hidden="true">{dom.icon}</span>
                                    <span>{dom.shortLabel}</span>
                                  </button>
                                );
                              })}
                            </div>
                            {renderAiDomainPanel(currentAiMeta, true)}
                          </>
                        ) : (
                          <div className="tv-ai-domains-all-grid">
                            {aiDomainsMeta.map((dom) => renderAiDomainPanel(dom, false))}
                          </div>
                        )}
                      </div>
                    );
                  })()}
                </>
              )}
            </div>
          </section>

          {/* ===== 3B. KIM CHỈ NAM HÀNH ĐỘNG THEO 6 CHỦ ĐỀ CẢ NĂM ===== */}
          {Array.isArray(forecast.annualDomainGuidance) && forecast.annualDomainGuidance.length > 0 && (() => {
            const domains = forecast.annualDomainGuidance;
            const currentDomain = domains.find((d) => d.id === activeDomainTab) || domains[0];

            const handleSelectDomainTab = (domainId) => {
              setActiveDomainTab(domainId);
              const el = domainTabRefs.current[domainId];
              if (el && typeof el.scrollIntoView === 'function') {
                el.scrollIntoView({ block: 'nearest', inline: 'nearest' });
              }
            };

            const handleTabKeyDown = (e, currentIndex) => {
              let nextIdx = null;
              if (e.key === 'ArrowRight') nextIdx = (currentIndex + 1) % domains.length;
              else if (e.key === 'ArrowLeft') nextIdx = (currentIndex - 1 + domains.length) % domains.length;
              else if (e.key === 'Home') nextIdx = 0;
              else if (e.key === 'End') nextIdx = domains.length - 1;
              if (nextIdx !== null) {
                e.preventDefault();
                const targetDom = domains[nextIdx];
                handleSelectDomainTab(targetDom.id);
                const targetBtn = domainTabRefs.current[targetDom.id];
                if (targetBtn && typeof targetBtn.focus === 'function') {
                  targetBtn.focus();
                }
              }
            };

            const jumpToMonthDetail = (monthNum) => {
              setSelectedMonth(monthNum);
              if (typeof document !== 'undefined') {
                const target = document.getElementById('tv-month-detail-anchor');
                if (target && typeof target.scrollIntoView === 'function') {
                  target.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
                }
              }
            };

            const renderDomainCard = (dom, isTabbed = false) => {
              const aiInsight = aiResult?.domainInsights?.[dom.id];
              const aiDomainNote = aiResult?.domainAdvice?.[dom.id];
              return (
                <div
                  key={dom.id}
                  role={isTabbed ? 'tabpanel' : undefined}
                  aria-labelledby={isTabbed ? `tv-domain-tab-${dom.id}` : undefined}
                  tabIndex={isTabbed ? 0 : undefined}
                  className={`tv-domain-panel is-posture-${dom.posture}`}
                >
                  <div className="tv-domain-panel-head">
                    <div>
                      <h4 className="tv-domain-panel-title">
                        <span aria-hidden="true">{dom.icon}</span> {dom.label}
                      </h4>
                      <div className="tv-domain-panel-score-meta">
                        <strong>{dom.score100}/100</strong> ({Number(dom.stars).toFixed(1)}★ · {dom.tierLabel})
                      </div>
                    </div>
                    <span className={`tv-posture-pill is-${dom.posture}`}>
                      {dom.postureLabel}
                    </span>
                  </div>

                  <div className="tv-domain-summary-box">
                    <p className="tv-domain-headline">{dom.headline}</p>
                    <p className="tv-domain-summary-text">{dom.summary}</p>
                    {aiInsight?.analysis ? (
                      <div className="tv-domain-ai-insight-inline">
                        <div>
                          <strong>✨ Phân tích AI ({dom.shortLabel}):</strong>{' '}
                          {aiInsight.headline ? `${aiInsight.headline} ` : ''}
                          {aiInsight.analysis}
                        </div>
                        {aiInsight.timing && (
                          <div className="tv-domain-ai-timing">⏱️ {aiInsight.timing}</div>
                        )}
                      </div>
                    ) : aiDomainNote ? (
                      <p className="tv-domain-ai-note">✨ Góc nhìn AI: {aiDomainNote}</p>
                    ) : null}
                  </div>

                  <div className="tv-guidance-two-cols">
                    <div className="tv-guidance-list">
                      <div className="tv-guidance-block-title is-do">
                        <span aria-hidden="true">✅</span> Việc nên chủ động làm trong năm
                      </div>
                      {(dom.shouldDo || []).map((item, idx) => (
                        <div key={idx} className="tv-guidance-item is-do">
                          <strong>{item.title}</strong>
                          <p>{item.detail}</p>
                        </div>
                      ))}
                    </div>

                    <div className="tv-guidance-list">
                      <div className="tv-guidance-block-title is-avoid">
                        <span aria-hidden="true">⛔</span> Điều cần kiêng dè / quản trị rủi ro
                      </div>
                      {(dom.avoid || []).map((item, idx) => (
                        <div key={idx} className="tv-guidance-item is-avoid">
                          <strong>{item.title}</strong>
                          <p>{item.detail}</p>
                        </div>
                      ))}
                    </div>
                  </div>

                  <div className="tv-domain-panel-footer">
                    <div className="tv-domain-months-row">
                      <div className="tv-domain-month-group">
                        <span className="tv-domain-month-label">🌟 Tháng thuận lợi nhất cho {dom.shortLabel.toLowerCase()}:</span>
                        {(dom.bestMonths || []).map((bm) => (
                          <button
                            key={`best-${dom.id}-${bm.month}`}
                            type="button"
                            className="tv-annual-rank-pill"
                            onClick={() => jumpToMonthDetail(bm.month)}
                          >
                            Tháng {bm.month} · {bm.score100}đ
                          </button>
                        ))}
                      </div>
                      <div className="tv-domain-month-group">
                        <span className="tv-domain-month-label">🌿 Tháng cần giữ nhịp:</span>
                        {(dom.watchMonths || []).map((wm) => (
                          <button
                            key={`watch-${dom.id}-${wm.month}`}
                            type="button"
                            className="tv-annual-rank-pill"
                            onClick={() => jumpToMonthDetail(wm.month)}
                          >
                            Tháng {wm.month} · {wm.score100}đ
                          </button>
                        ))}
                      </div>
                    </div>
                    <div className="tv-domain-basis-caption">
                      📖 Căn cứ: {dom.classicalBasis}
                    </div>
                  </div>
                </div>
              );
            };

            return (
              <section className="tv-annual-card" aria-label="Kim chỉ nam hành động theo 6 chủ đề">
                <div className="tv-annual-section-head">
                  <div>
                    <h3>
                      <span aria-hidden="true">🧭</span> Kim Chỉ Nam Hành Động Năm {forecast.targetYear} Theo 6 Chủ Đề
                    </h3>
                    <p className="tv-annual-section-sub">
                      Lời khuyên chi tiết từng khía cạnh (Tổng thể, Công việc, Tài chính, Tình duyên, Sức khỏe, Quý nhân) để áp dụng thực tế suốt năm.
                    </p>
                  </div>
                  <button
                    type="button"
                    className="tv-annual-action-btn"
                    aria-pressed={showAllDomains}
                    onClick={() => setShowAllDomains((prev) => !prev)}
                  >
                    {showAllDomains ? '📑 Xem theo từng tab' : '📋 Xem tất cả 6 chủ đề'}
                  </button>
                </div>

                {!showAllDomains ? (
                  <>
                    <div
                      className="tv-domain-tablist"
                      role="tablist"
                      aria-label="Chọn chủ đề hành động trong năm"
                    >
                      {domains.map((dom, idx) => {
                        const isSel = dom.id === currentDomain.id;
                        return (
                          <button
                            key={dom.id}
                            ref={(el) => {
                              domainTabRefs.current[dom.id] = el;
                            }}
                            id={`tv-domain-tab-${dom.id}`}
                            type="button"
                            role="tab"
                            aria-selected={isSel}
                            tabIndex={isSel ? 0 : -1}
                            className="tv-domain-tab"
                            onClick={() => handleSelectDomainTab(dom.id)}
                            onKeyDown={(e) => handleTabKeyDown(e, idx)}
                          >
                            <span aria-hidden="true">{dom.icon}</span>
                            <span>{dom.shortLabel}</span>
                            <span className="tv-domain-tab-score">{dom.score100}đ</span>
                          </button>
                        );
                      })}
                    </div>
                    {renderDomainCard(currentDomain, true)}
                  </>
                ) : (
                  <div className="tv-domain-all-grid">
                    {domains.map((dom) => renderDomainCard(dom, false))}
                  </div>
                )}
              </section>
            );
          })()}

          {/* ===== 4. BIỂU ĐỒ 12 THÁNG TƯƠNG TÁC ===== */}
          <section className="tv-annual-card" aria-label="Biểu đồ 12 tháng">
            <div className="tv-annual-section-head">
              <h3>
                <span aria-hidden="true">📈</span> Biểu Đồ Vận Trình 12 Tháng
              </h3>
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
              <h3>
                <span aria-hidden="true">🗓️</span> Chi Tiết 12 Tháng Âm Lịch
              </h3>
              <div className="tv-annual-color-legend" aria-label="Chú thích màu sắc tháng">
                <span className="tv-legend-pill is-expand">🟢 Cát</span>
                <span className="tv-legend-pill is-steady">🟡 Bình hòa</span>
                <span className="tv-legend-pill is-defend">🟠 Cần lưu ý</span>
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
                      Trọng tâm: {m.focusDomainLabel || m.natalPalaceRole}
                    </div>
                    <div className="tv-month-tile-flags">
                      {isCurrent && <span className="tv-mini-flag is-now">Hiện tại</span>}
                      {m.overlaps.songLoc && <span className="tv-mini-flag">Tài lộc sáng</span>}
                      {m.overlaps.kyTrungKy && <span className="tv-mini-flag is-warn">Cần thận trọng</span>}
                      {m.hasLeapVariant && <span className="tv-mini-flag">Có nhuận</span>}
                    </div>
                  </button>
                );
              })}
            </div>

            {selectedMonthData && (
              <div id="tv-month-detail-anchor" className="tv-month-detail-panel">
                <div className="tv-month-detail-head">
                  <div>
                    <h4 style={{ fontSize: '1.18rem', color: 'var(--text-primary)' }}>
                      Tháng {selectedMonthData.month} Âm lịch ({selectedMonthData.canChiMonth}) ·{' '}
                      <span style={{ color: selectedMonthData.tierColor }}>
                        {selectedMonthData.scores100.overall}/100
                      </span>
                    </h4>
                    <p className="tv-spotlight-meta">
                      Dương lịch: {selectedMonthData.solarRangeLabel}
                      {selectedMonthData.hasLeapVariant && selectedMonthData.leapSolarRangeLabel
                        ? ` (Tháng ${selectedMonthData.month} nhuận: ${selectedMonthData.leapSolarRangeLabel})`
                        : ''}{' '}
                      · Trọng tâm: <strong>{selectedMonthData.focusDomainLabel || selectedMonthData.natalPalaceRole}</strong>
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

                {/* 5-Topic Domain Breakdown for Selected Month */}
                {Array.isArray(selectedMonthData.domainTips) && selectedMonthData.domainTips.length > 0 && (
                  <div className="tv-month-domain-tips-wrap">
                    <div className="tv-month-domain-tips-head">
                      📌 Lời Khuyên Theo Từng Chủ Đề Trong Tháng {selectedMonthData.month}
                    </div>
                    <div className="tv-month-domain-tips-grid">
                      {selectedMonthData.domainTips.map((tip) => (
                        <div key={tip.id} className={`tv-month-domain-tip-card is-${tip.posture}`}>
                          <div className="tv-month-domain-tip-top">
                            <span>
                              <span aria-hidden="true">{tip.icon}</span> {tip.label}
                            </span>
                            <strong>{tip.score100}/100</strong>
                          </div>
                          <p className="tv-month-tip-do">
                            <strong>Nên:</strong> {tip.doText}
                          </p>
                          <p className="tv-month-tip-avoid">
                            <strong>Lưu ý:</strong> {tip.avoidText}
                          </p>
                          <div className="tv-month-tip-basis">{tip.basis}</div>
                        </div>
                      ))}
                    </div>
                  </div>
                )}

                {/* Full Should Do vs Avoid */}
                <GuidanceListSection
                  shouldDo={selectedMonthData.shouldDo}
                  avoid={selectedMonthData.avoid}
                  aiMonth={aiResult?.months?.[String(selectedMonthData.month)]}
                />

                <details className="tv-score-basis-drawer">
                  <summary>📖 Xem căn cứ sao chiếu &amp; cách tính điểm Tháng {selectedMonthData.month}</summary>
                  <div className="tv-score-basis-body">
                    {Array.isArray(selectedMonthData.methodologyReasons) && selectedMonthData.methodologyReasons.length > 0 && (
                      <ul className="tv-basis-reasons-list">
                        {selectedMonthData.methodologyReasons.map((reason, idx) => (
                          <li key={idx}>{reason}</li>
                        ))}
                      </ul>
                    )}
                    {Array.isArray(selectedMonthData.scoreBreakdown) && selectedMonthData.scoreBreakdown.length > 0 && (
                      <div className="tuvi-breakdown-rows">
                        {selectedMonthData.scoreBreakdown.map((item, idx) =>
                          typeof item === 'string' ? (
                            <div key={idx} className="tuvi-breakdown-row">
                              <div><strong>{item}</strong></div>
                            </div>
                          ) : (
                            <div key={idx} className={`tuvi-breakdown-row is-${item.tone || 'neutral'}`}>
                              <div>
                                <strong>{item.label}</strong>
                                {item.source && <span className="tuvi-breakdown-source">{item.source}</span>}
                              </div>
                              {item.value && <span className="tuvi-breakdown-val">{item.value}</span>}
                            </div>
                          ),
                        )}
                      </div>
                    )}
                    <div className="tv-sihua-strip">
                      <span className="tv-sihua-chip">
                        Cung tháng: <strong>{selectedMonthData.palaceChiName} ({selectedMonthData.natalPalaceRole})</strong>
                      </span>
                      <span className="tv-sihua-chip">
                        Hóa Lộc tháng: <strong>{selectedMonthData.activeSihua.Loc.star}</strong> ({selectedMonthData.activeSihua.Loc.natalPalace})
                      </span>
                      <span className="tv-sihua-chip">
                        Hóa Quyền tháng: <strong>{selectedMonthData.activeSihua.Quyen.star}</strong> ({selectedMonthData.activeSihua.Quyen.natalPalace})
                      </span>
                      <span className="tv-sihua-chip">
                        Hóa Khoa tháng: <strong>{selectedMonthData.activeSihua.Khoa.star}</strong> ({selectedMonthData.activeSihua.Khoa.natalPalace})
                      </span>
                      <span className="tv-sihua-chip">
                        Hóa Kỵ tháng: <strong>{selectedMonthData.activeSihua.Ky.star}</strong> ({selectedMonthData.activeSihua.Ky.natalPalace})
                      </span>
                      <span className="tv-sihua-chip">
                        Lộc Tồn tháng: <strong>{selectedMonthData.extraStars.locTonChiName}</strong> · Thiên Mã tháng: <strong>{selectedMonthData.extraStars.thienMaChiName}</strong>
                      </span>
                    </div>
                  </div>
                </details>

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

import { EvidenceProvider } from './context/EvidenceContext.jsx';
import React, { useState, useEffect, useCallback, useRef } from 'react';
import { useAuth } from './context/useAuth.js';
import { useReadingsApi } from './hooks/useReadingsApi.js';
import CastingForm from './components/CastingForm.jsx';
import MethodPicker from './components/MethodPicker.jsx';
import QuickCastPanel from './components/QuickCastPanel.jsx';
import ManualLineStepper from './components/ManualLineStepper.jsx';
import HexagramPreview from './components/HexagramPreview.jsx';
import LucHaoCombinedTabCard from './components/LucHaoCombinedTabCard.jsx';
import ResultMetadata from './components/ResultMetadata.jsx';
import PlainTextExportCard from './components/PlainTextExportCard.jsx';
import MaiHoaPanel from './components/MaiHoaPanel.jsx';
import MaiHoaResultCard from './components/MaiHoaResultCard.jsx';
import HistoryList from './components/HistoryList.jsx';
import HistoryManagementModal from './components/HistoryManagementModal.jsx';
import AiInterpretationPanel from './components/AiInterpretationPanel.jsx';
import IChingShareCard from './components/IChingShareCard.jsx';
import AppHeader from './components/AppHeader.jsx';
import SpiritualJournal from '@shared/components/SpiritualJournal.jsx';
import GuidedTour from '@shared/components/GuidedTour.jsx';
import AppFooter from '@shared/components/AppFooter.jsx';
import { ichingTheme } from '@shared/themes/iching.js';
import { trackPageVisit } from '@shared/utils/analytics.js';

import { useStreak } from '@shared/utils/useStreak.js';
import GameShell from './game/GameShell.jsx';
import KnowledgeFeed from './components/KnowledgeFeed.jsx';
import ManualHexagramInput from './components/ManualHexagramInput.jsx';
import HexagramAtlasModal from './components/HexagramAtlasModal.jsx';
import CalmMindGuideModal from './components/CalmMindGuideModal.jsx';
import OutcomeVerificationCard from './components/OutcomeVerificationCard.jsx';
import SaveToNoteNowButton from '../../shared/src/components/SaveToNoteNowButton.jsx';
import { buildIChingNoteNowPayload } from './utils/noteNowPayload.js';
import { buildResult, lineValueToLine, formatUniqueCreatedAt } from './logic/buildHexagram.js';
import { buildMaiHoaPlainText, buildPlainTextResult } from './logic/buildPlainText.js';
import { copyToClipboard, downloadTxt, downloadJson } from './logic/clipboard.js';
import { useLanguage } from './context/useLanguage.js';
import { vi } from './data/translations/vi.js';
import { en } from './data/translations/en.js';
import CombinedReadingModal from '@shared/components/CombinedReading/CombinedReadingModal.jsx';

function CanChiInfoBar({ canChi }) {
  const { t, language } = useLanguage();
  if (!canChi) return null;

  const getCanChiLabel = (can, chi) => {
    if (!can || !chi) return '';
    return `${t(`stem.${can}`, can)} ${t(`branch.${chi}`, chi)}`;
  };

  const items = [
    { label: t('canchi.bar_hour', 'Giờ'),   value: getCanChiLabel(canChi.gioCan, canChi.gioChi) },
    { label: t('canchi.bar_day', 'Ngày'),  value: getCanChiLabel(canChi.ngayCan, canChi.ngayChi) },
    { label: t('canchi.bar_month', 'Tháng'), value: getCanChiLabel(canChi.thangCan, canChi.thangChi) },
    { label: t('canchi.bar_year', 'Năm'),   value: getCanChiLabel(canChi.namCan, canChi.namChi) },
  ].filter(i => i.value && !i.value.includes('?'));

  let lunarTrans = canChi.lunarDate || '';
  if (language === 'en' && lunarTrans) {
    lunarTrans = lunarTrans
      .replace('Ngày', 'Day')
      .replace('Tháng', 'Month')
      .replace('Năm', 'Year')
      .replace('tháng', 'month')
      .replace('ngày', 'day')
      .replace('năm', 'year')
      .replace('(Nhuận)', '(Leap)');
    // Translate Vietnamese stems/branches to English PinYin
    Object.keys(vi).forEach(key => {
      if (key.startsWith('stem.') || key.startsWith('branch.')) {
        const viVal = vi[key];
        const enVal = en[key];
        lunarTrans = lunarTrans.replace(new RegExp(`\\b${viVal}\\b`, 'g'), enVal);
      }
    });
  }

  return (
    <div style={{ display: 'flex', flexWrap: 'wrap', gap: '6px 20px', alignItems: 'center' }}>
      <span style={{ fontSize: '0.75rem', fontWeight: 700, color: 'var(--color-gold)', letterSpacing: '0.08em', textTransform: 'uppercase' }}>
        {t('canchi.bar_title', 'Can Chi')}
      </span>
      {items.map(({ label, value }) => (
        <span key={label} style={{ fontSize: '0.875rem' }}>
          <span style={{ color: 'var(--color-ink-muted)', marginRight: 3 }}>{label}:</span>
          <span style={{ fontWeight: 600, fontFamily: "'Noto Serif', serif" }}>{value}</span>
        </span>
      ))}
      {canChi.khongVong?.length > 0 && (
        <span style={{ fontSize: '0.8125rem', marginLeft: 4 }}>
          <span style={{ color: 'var(--color-ink-muted)', marginRight: 3 }}>{t('canchi.bar_tuan_khong', 'Tuần Không')}:</span>
          <span style={{ fontWeight: 700, color: 'var(--color-gold)', fontFamily: "'Noto Serif', serif" }}>
            {canChi.khongVong.map(v => t(`branch.${v}`, v)).join(', ')}
          </span>
        </span>
      )}
      {lunarTrans && (
        <span style={{ fontSize: '0.75rem', color: 'var(--color-ink-muted)', marginLeft: 'auto' }}>
          {t('canchi.bar_lunar', 'Âm lịch')}: {lunarTrans}
        </span>
      )}
    </div>
  );
}

function getDefaultForm() {
  const _now = new Date();
  // Lấy thời gian UTC+7 (Việt Nam)
  const vnNow = new Date(_now.getTime() + (_now.getTimezoneOffset() * 60000) + (3600000 * 7));
  const pad = n => String(n).padStart(2, '0');
  return {
    question:      '',
    caster:        '',
    castDate:      `${vnNow.getFullYear()}-${pad(vnNow.getMonth()+1)}-${pad(vnNow.getDate())}`,
    castTime:      `${pad(vnNow.getHours())}:${pad(vnNow.getMinutes())}`,
    useSolarTerm:  false,
    solarTermId:   '',
    solarTerm:     null,
    movingMindDate:'',
    movingMindTime:{ enabled: false, hourBranch: '' },
    lucHaoAlgorithm: 'three-coin',
  };
}

/** Card xuất kết quả cho Mai Hoa — mở miễn phí cho mọi người dùng, khuyên dùng Google Gemini */
function MaiHoaExportCard({ result }) {
  const { t, language } = useLanguage();
  const [copiedPrompt, setCopiedPrompt] = useState(false);
  const [copied,  setCopied]  = useState(false);
  const [copiedJ, setCopiedJ] = useState(false);

  const hasResult = !!result;
  const text      = hasResult ? buildMaiHoaPlainText(result, language) : '';
  const isEn      = language === 'en';
  const aiPrompt  = hasResult
    ? (isEn
      ? `You are a Plum Blossom Numerology (Mai Hoa Dich So) master. Analyze this reading objectively and give clear, practical advice:\n\n${text}\n\nPlease examine Ti/Yong (The/Dung) Five Elements interactions, seasonal timing, and concrete recommendations.`
      : `Bạn là bậc thầy Mai Hoa Dịch Số. Hãy luận giải sâu sắc, khách quan quẻ dưới đây:\n\n${text}\n\nYêu cầu: Phân tích quan hệ Thể – Dụng (Ngũ Hành sinh khắc), Quẻ Chủ – Hỗ – Biến, thời vận và đưa ra lời khuyên hành động cụ thể.`)
    : '';

  async function handleCopyPrompt() {
    if (!hasResult) return;
    await copyToClipboard(aiPrompt);
    setCopiedPrompt(true);
    setTimeout(() => setCopiedPrompt(false), 2500);
  }
  async function handleCopyText() {
    if (!hasResult) return;
    await copyToClipboard(text);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  }
  async function handleCopyJson() {
    if (!hasResult) return;
    await copyToClipboard(JSON.stringify(result, null, 2));
    setCopiedJ(true);
    setTimeout(() => setCopiedJ(false), 2000);
  }
  function handleDownloadTxt() {
    if (!hasResult) return;
    const ts = new Date().toISOString().slice(0, 10);
    downloadTxt(text, `mai-hoa-${ts}.txt`);
  }
  function handleDownloadJson() {
    if (!hasResult) return;
    const ts = new Date().toISOString().slice(0, 10);
    downloadJson(result, `mai-hoa-${ts}.json`);
  }

  return (
    <div className="terminal-card">
      <div
        style={{
          padding: '10px 14px',
          background: 'linear-gradient(90deg, rgba(16,185,129,0.14), rgba(59,130,246,0.12))',
          borderBottom: '1px solid rgba(52,211,153,0.28)',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          flexWrap: 'wrap',
          gap: 8,
        }}
      >
        <span style={{ fontSize: '0.82rem', lineHeight: 1.45, color: 'var(--color-terminal-text, #e2e8f0)' }}>
          {isEn
            ? '⭐ Best experience: Copy this AI Prompt and paste into Google Gemini for deep interpretation (free for everyone).'
            : '⭐ Quan trọng: Hãy bấm Copy Prompt cho AI và dán vào Google Gemini (khuyên dùng) để được luận giải sâu nhất — miễn phí cho mọi người dùng.'}
        </span>
        <div style={{ display: 'flex', alignItems: 'center', gap: 8, flexWrap: 'wrap' }}>
          <button
            type="button"
            id="btn-maihoa-copy-ai-prompt"
            onClick={handleCopyPrompt}
            disabled={!hasResult}
            style={{
              padding: '7px 14px',
              borderRadius: 8,
              border: 'none',
              background: copiedPrompt ? '#16a34a' : 'linear-gradient(135deg, #f59e0b 0%, #d97706 100%)',
              color: copiedPrompt ? '#ffffff' : '#0f172a',
              fontSize: '0.82rem',
              fontWeight: 800,
              cursor: hasResult ? 'pointer' : 'not-allowed',
              opacity: hasResult ? 1 : 0.45,
              whiteSpace: 'nowrap',
            }}
          >
            {copiedPrompt
              ? (isEn ? '✓ Copied AI Prompt!' : '✓ Đã copy Prompt AI!')
              : (isEn ? '✨ Copy Prompt for AI (Gemini)' : '✨ Copy Prompt cho AI (Gemini)')}
          </button>
          <a
            href="https://gemini.google.com/"
            target="_blank"
            rel="noopener noreferrer"
            style={{
              padding: '6px 11px',
              borderRadius: 8,
              background: '#1d4ed8',
              color: '#ffffff',
              fontSize: '0.78rem',
              fontWeight: 700,
              textDecoration: 'none',
              whiteSpace: 'nowrap',
            }}
          >
            {isEn ? 'Open Gemini ↗' : 'Mở Gemini ↗'}
          </a>
        </div>
      </div>
      <div className="terminal-header" style={{ justifyContent: 'space-between', flexWrap: 'wrap', gap: 8 }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
          <div className="terminal-dot" style={{ background: '#ff5f56' }} />
          <div className="terminal-dot" style={{ background: '#ffbd2e' }} />
          <div className="terminal-dot" style={{ background: '#27c93f' }} />
          <span style={{ marginLeft: 8, color: '#94a3b8', fontSize: '0.8125rem', fontFamily: 'monospace' }}>
            {t('export.header', 'plaintext — kết quả lập quẻ')}
          </span>
        </div>
        <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
          {[
            { label: copied  ? t('export.copied_text', '✓ Đã copy') : t('export.copy_text', '⎘ Copy text'), onClick: handleCopyText,  bg: copied  ? '#27c93f' : 'rgba(246,201,14,0.15)', color: copied  ? 'white' : 'var(--color-terminal-accent)' },
            { label: t('export.download_txt', '↓ .txt'),                               onClick: handleDownloadTxt, bg: 'transparent', color: '#94a3b8', border: '1px solid rgba(113,128,150,0.4)' },
            { label: copiedJ ? t('export.copied_json', '✓ JSON')    : t('export.copy_json', '⎘ JSON'),      onClick: handleCopyJson,   bg: copiedJ ? '#27c93f' : 'rgba(39,201,63,0.1)',   color: copiedJ ? 'white' : '#27c93f' },
            { label: t('export.download_json', '↓ .json'),                              onClick: handleDownloadJson, bg: 'transparent', color: '#27c93f', border: '1px solid rgba(39,201,63,0.3)' },
          ].map(({ label, onClick, bg, color, border }) => (
            <button key={label} type="button" onClick={onClick} disabled={!hasResult} style={{
              padding: '5px 12px', borderRadius: 6, border: border || 'none',
              background: bg, color, fontSize: '0.8125rem', fontWeight: 600,
              cursor: hasResult ? 'pointer' : 'not-allowed', opacity: hasResult ? 1 : 0.4,
              transition: 'all 0.2s', fontFamily: 'monospace',
            }}>{label}</button>
          ))}
        </div>
      </div>
      <div className="terminal-body">
        {hasResult ? (
          <span style={{ color: 'var(--color-terminal-text)', whiteSpace: 'pre-wrap' }}>{text}</span>
        ) : (
          <span style={{ color: '#64748b', fontStyle: 'italic', whiteSpace: 'pre-wrap' }}>
            {t('export.empty_result', '// Chưa có kết quả.\n// Hãy gieo quẻ để xem kết quả ở đây.')}
          </span>
        )}
      </div>
    </div>
  );
}

/**
 * Render kết quả cho cả 2 loại phương pháp (coin cast + Mai Hoa)
 */
function ResultSection({ mode, result, maiHoaResult, onChangeMethod, activeReadingId, updateReadingData, onUpdateVerification, onOpenAtlas }) {
  const { user, isAuthenticated, login } = useAuth();
  const isMaiHoa = mode.startsWith('mai-hoa');
  const source = isMaiHoa ? maiHoaResult : result;
  const { aiConversation: _conversation, verification: _ver, ...identity } = source || {};
  return <EvidenceProvider key={`${user?.id || 'guest'}:${JSON.stringify(identity)}`} result={source}>
    {isMaiHoa
      ? <MaiHoaResultSection result={maiHoaResult} isAuthenticated={isAuthenticated} onLogin={login} onChangeMethod={onChangeMethod} activeReadingId={activeReadingId} updateReadingData={updateReadingData} onUpdateVerification={onUpdateVerification} onOpenAtlas={onOpenAtlas} />
      : <CoinCastResultSection result={result} isAuthenticated={isAuthenticated} onLogin={login} onChangeMethod={onChangeMethod} activeReadingId={activeReadingId} updateReadingData={updateReadingData} onUpdateVerification={onUpdateVerification} onOpenAtlas={onOpenAtlas} />}
  </EvidenceProvider>;
}

function CoinCastResultSection({ result, isAuthenticated, onLogin, onChangeMethod, activeReadingId, updateReadingData, onUpdateVerification, onOpenAtlas }) {
  const { t, language } = useLanguage();
  const [showCombinedModal, setShowCombinedModal] = useState(false);
  if (!result) return null;
  const plainText = buildPlainTextResult(result, language);

  return (
    <>
      {/* Quẻ Preview */}
      <section className="card" data-tour="iching-result" style={{ padding: 20 }}>
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 16, gap: '10px', flexWrap: 'wrap' }}>
          <div className="section-title" style={{ margin: 0 }}>{t('result.hex_title', 'Kết quả quẻ')}</div>
          <div style={{ display: 'flex', alignItems: 'center', gap: 8, flexWrap: 'wrap', minInlineSize: 0 }}>
            {onOpenAtlas && result.primaryHexagram?.id && (
              <button
                type="button"
                className="btn-ghost iching-touch-control"
                onClick={() => onOpenAtlas(result.primaryHexagram.id)}
                style={{
                  padding: '7px 12px',
                  borderRadius: 999,
                  fontSize: '0.8rem',
                  fontWeight: 700,
                  border: '1px solid rgba(184,134,11,0.35)',
                  background: 'rgba(184,134,11,0.08)',
                  color: 'var(--color-ink)',
                }}
              >
                <span aria-hidden="true">📖</span> Tra cứu quẻ #{result.primaryHexagram.id}
              </button>
            )}
            <SaveToNoteNowButton
              buildPayload={() => buildIChingNoteNowPayload(result)}
              isAuthenticated={isAuthenticated}
              language={language}
              compact
            />
            {/* Nút kết hợp Tử Vi — nổi bật */}
            <button
              type="button"
              className="iching-touch-control"
              onClick={() => setShowCombinedModal(true)}
              style={{
                background: 'linear-gradient(135deg, #7c3aed 0%, #4f46e5 50%, #b8860b 100%)',
                border: 'none',
                borderRadius: '24px',
                color: '#fff',
                padding: '9px 18px',
                fontSize: '13px',
                fontWeight: 700,
                fontFamily: "'Inter', sans-serif",
                cursor: 'pointer',
                display: 'flex',
                alignItems: 'center',
                gap: '7px',
                whiteSpace: 'nowrap',
                flexShrink: 0,
                boxShadow: '0 0 0 3px rgba(124,58,237,0.18), 0 4px 18px rgba(124,58,237,0.35)',
                transition: 'all 0.2s',
                animation: 'tuvi-btn-pulse 2.5s ease-in-out infinite',
              }}
              onMouseEnter={e => {
                e.currentTarget.style.transform = 'translateY(-2px) scale(1.04)';
                e.currentTarget.style.boxShadow = '0 0 0 4px rgba(124,58,237,0.28), 0 8px 28px rgba(124,58,237,0.5)';
                e.currentTarget.style.animation = 'none';
              }}
              onMouseLeave={e => {
                e.currentTarget.style.transform = '';
                e.currentTarget.style.boxShadow = '0 0 0 3px rgba(124,58,237,0.18), 0 4px 18px rgba(124,58,237,0.35)';
                e.currentTarget.style.animation = 'tuvi-btn-pulse 2.5s ease-in-out infinite';
              }}
            >
              <span aria-hidden="true" style={{ fontSize: '15px' }}>🌟</span>
              {t('combined.btn_label', 'Kết hợp Tử Vi')}
            </button>
          </div>
        </div>
        <div className="animate-in">
          <HexagramPreview result={result} />
        </div>
      </section>

      <IChingShareCard result={result} language={language} />

      {/* Combined Reading Modal — tự điền câu hỏi và quẻ đã lập từ result */}
      <CombinedReadingModal
        isOpen={showCombinedModal}
        onClose={() => setShowCombinedModal(false)}
        chartResult={null}
        inputData={null}
        initialQuestion={result.question || ''}
        initialHexResult={result}
        sourceApp="iching"
        language={language}
        isAuthenticated={isAuthenticated}
        onLogin={onLogin}
      />

      {/* Combined Tabbed Section: Bảng Lục Hào & Luận Giải Cơ Bản (2 Tabs, Default: Bảng Lục Hào) */}
      <LucHaoCombinedTabCard result={result} />

      {/* Can Chi Info */}
      {result.canChi && (
        <section className="card animate-in" style={{ padding: '14px 20px' }}>
          <CanChiInfoBar canChi={result.canChi} />
        </section>
      )}

      {/* Metadata */}
      <section className="card animate-in" style={{ padding: 20 }}>
        <div className="section-title" style={{ marginBottom: 12 }}>{t('result.metadata_title', 'Thông tin lần lập quẻ')}</div>
        <ResultMetadata result={result} />
      </section>

      {/* Nút Đổi phương pháp gieo (Nằm ngay dưới Thông tin lần lập quẻ) */}
      {onChangeMethod && (
        <div style={{ display: 'flex', justifyContent: 'center', margin: '0 0 10px' }}>
          <button
            type="button"
            onClick={onChangeMethod}
            style={{
              display: 'inline-flex',
              alignItems: 'center',
              justifyContent: 'center',
              gap: 8,
              padding: '10px 24px',
              borderRadius: 24,
              background: 'rgba(184, 134, 11, 0.12)',
              border: '1.5px solid var(--color-gold, #b8860b)',
              color: 'var(--color-gold, #b8860b)',
              fontSize: '0.875rem',
              fontWeight: 700,
              cursor: 'pointer',
              boxShadow: '0 4px 14px rgba(184, 134, 11, 0.15)',
              transition: 'all 0.2s ease',
            }}
          >
            {t('nav.change_method', '← Đổi phương pháp gieo')}
          </button>
        </div>
      )}

      {/* Luận giải bằng AI (Ưu tiên đưa lên trên xuất kết quả) */}
      <AiInterpretationPanel result={result} mode="coin" plainTextResult={plainText} readingId={activeReadingId} onSaveAiConversation={updateReadingData} />

      {/* Nhật Ký Nghiệm Lý (Outcome Verification) */}
      <OutcomeVerificationCard
        readingId={activeReadingId}
        result={result}
        onSaveVerification={onUpdateVerification}
      />

      {/* Plaintext Export */}
      <section className="animate-in" id="iching-export-section" data-tour="iching-export">
        <div style={{ fontSize: '0.75rem', color: 'var(--color-ink-muted)', marginBottom: 8, fontWeight: 600, letterSpacing: '0.08em', textTransform: 'uppercase' }}>
          {t('result.export_title', '📋 Xuất kết quả')}
        </div>
        <PlainTextExportCard result={result} />
      </section>
    </>
  );
}

function MaiHoaResultSection({ result, isAuthenticated, onLogin, onChangeMethod, activeReadingId, updateReadingData, onUpdateVerification, onOpenAtlas }) {
  const { t, language } = useLanguage();
  const [showCombinedModal, setShowCombinedModal] = useState(false);
  if (!result) return null;
  const plainText = buildMaiHoaPlainText(result, language);

  const getSubModeLabel = () => {
    if (result.subMode === 'time') {
      return t('maihoa.time_title', 'Ngày giờ động tâm').replace('🕐 ', '');
    } else {
      return t('maihoa.serial_title', 'Số seri tiền').replace('💵 ', '');
    }
  };

  return (
    <>
      <section className="card" data-tour="iching-result" style={{ padding: 20 }}>
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 16, gap: '10px', flexWrap: 'wrap' }}>
          <div className="section-title" style={{ margin: 0 }}>
            {t('maihoa.result_card_title', 'Kết quả quẻ Mai Hoa')}
          </div>
          <div style={{ display: 'flex', alignItems: 'center', gap: 8, flexWrap: 'wrap', minInlineSize: 0 }}>
            {onOpenAtlas && result.primaryHexagram?.id && (
              <button
                type="button"
                className="btn-ghost iching-touch-control"
                onClick={() => onOpenAtlas(result.primaryHexagram.id)}
                style={{
                  padding: '7px 12px',
                  borderRadius: 999,
                  fontSize: '0.8rem',
                  fontWeight: 700,
                  border: '1px solid rgba(184,134,11,0.35)',
                  background: 'rgba(184,134,11,0.08)',
                  color: 'var(--color-ink)',
                }}
              >
                <span aria-hidden="true">📖</span> Tra cứu quẻ #{result.primaryHexagram.id}
              </button>
            )}
            <SaveToNoteNowButton
              buildPayload={() => buildIChingNoteNowPayload(result)}
              isAuthenticated={isAuthenticated}
              language={language}
              compact
            />
            {/* Nút kết hợp Tử Vi — Mai Hoa */}
            <button
              type="button"
              className="iching-touch-control"
              onClick={() => setShowCombinedModal(true)}
              style={{
                background: 'linear-gradient(135deg, #7c3aed 0%, #4f46e5 50%, #b8860b 100%)',
                border: 'none',
                borderRadius: '24px',
                color: '#fff',
                padding: '9px 18px',
                fontSize: '13px',
                fontWeight: 700,
                fontFamily: "'Inter', sans-serif",
                cursor: 'pointer',
                display: 'flex',
                alignItems: 'center',
                gap: '7px',
                whiteSpace: 'nowrap',
                flexShrink: 0,
                boxShadow: '0 0 0 3px rgba(124,58,237,0.18), 0 4px 18px rgba(124,58,237,0.35)',
                transition: 'all 0.2s',
                animation: 'tuvi-btn-pulse 2.5s ease-in-out infinite',
              }}
              onMouseEnter={e => {
                e.currentTarget.style.transform = 'translateY(-2px) scale(1.04)';
                e.currentTarget.style.boxShadow = '0 0 0 4px rgba(124,58,237,0.28), 0 8px 28px rgba(124,58,237,0.5)';
                e.currentTarget.style.animation = 'none';
              }}
              onMouseLeave={e => {
                e.currentTarget.style.transform = '';
                e.currentTarget.style.boxShadow = '0 0 0 3px rgba(124,58,237,0.18), 0 4px 18px rgba(124,58,237,0.35)';
                e.currentTarget.style.animation = 'tuvi-btn-pulse 2.5s ease-in-out infinite';
              }}
            >
              <span aria-hidden="true" style={{ fontSize: '15px' }}>🌟</span>
              {t('combined.btn_label', 'Kết hợp Tử Vi')}
            </button>
          </div>
        </div>
        <div className="animate-in">
          <MaiHoaResultCard result={result} />
        </div>
      </section>

      <IChingShareCard result={result} language={language} />

      {/* Combined Reading Modal cho Mai Hoa */}
      <CombinedReadingModal
        isOpen={showCombinedModal}
        onClose={() => setShowCombinedModal(false)}
        chartResult={null}
        inputData={null}
        initialQuestion={result.question || ''}
        initialHexResult={result}
        sourceApp="iching"
        language={language}
        isAuthenticated={isAuthenticated}
        onLogin={onLogin}
      />

      {/* Câu hỏi + thời gian */}
      <section className="card animate-in" style={{ padding: 20 }}>
        <div className="section-title" style={{ marginBottom: 12 }}>{t('result.metadata_title', 'Thông tin lần lập quẻ')}</div>
        <div style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
          {result.question && (
            <div style={{ display: 'flex', gap: 12, padding: '5px 0', borderBottom: '1px solid rgba(184,134,11,0.1)' }}>
              <span style={{ minWidth: 110, fontSize: '0.8125rem', fontWeight: 600, color: 'var(--color-ink-muted)', flexShrink: 0 }}>
                {t('meta.question', 'Việc cần xem')}
              </span>
              <span style={{ fontSize: '0.875rem', fontFamily: "'Noto Serif', serif" }}>{result.question}</span>
            </div>
          )}
          <div style={{ display: 'flex', gap: 12, padding: '5px 0', borderBottom: '1px solid rgba(184,134,11,0.1)' }}>
            <span style={{ minWidth: 110, fontSize: '0.8125rem', fontWeight: 600, color: 'var(--color-ink-muted)', flexShrink: 0 }}>
              {t('meta.method', 'Phương pháp')}
            </span>
            <span style={{ fontSize: '0.875rem', fontFamily: "'Noto Serif', serif" }}>
              {getSubModeLabel()}
            </span>
          </div>
          <div style={{ display: 'flex', gap: 12, padding: '5px 0' }}>
            <span style={{ minWidth: 110, fontSize: '0.8125rem', fontWeight: 600, color: 'var(--color-ink-muted)', flexShrink: 0 }}>
              {t('meta.cast_time', 'Thời gian lập')}
            </span>
            <span style={{ fontSize: '0.875rem', fontFamily: "'Noto Serif', serif" }}>
              {(() => {
                const safeStr = typeof result.createdAt === 'string' ? result.createdAt.replace(' ', 'T') : result.createdAt;
                const d = new Date(safeStr);
                return isNaN(d.getTime()) ? result.createdAt : (language === 'en' ? d.toLocaleString('en-US') : d.toLocaleString('vi-VN'));
              })()}
            </span>
          </div>
        </div>
      </section>

      {/* Nút Đổi phương pháp gieo (Nằm ngay dưới Thông tin lần lập quẻ) */}
      {onChangeMethod && (
        <div style={{ display: 'flex', justifyContent: 'center', margin: '0 0 10px' }}>
          <button
            type="button"
            onClick={onChangeMethod}
            style={{
              display: 'inline-flex',
              alignItems: 'center',
              justifyContent: 'center',
              gap: 8,
              padding: '10px 24px',
              borderRadius: 24,
              background: 'rgba(184, 134, 11, 0.12)',
              border: '1.5px solid var(--color-gold, #b8860b)',
              color: 'var(--color-gold, #b8860b)',
              fontSize: '0.875rem',
              fontWeight: 700,
              cursor: 'pointer',
              boxShadow: '0 4px 14px rgba(184, 134, 11, 0.15)',
              transition: 'all 0.2s ease',
            }}
          >
            {t('nav.change_method', '← Đổi phương pháp gieo')}
          </button>
        </div>
      )}

      {/* Luận giải bằng AI (Ưu tiên đưa lên trên xuất kết quả) */}
      <AiInterpretationPanel result={result} mode={result.subMode} plainTextResult={plainText} readingId={activeReadingId} onSaveAiConversation={updateReadingData} />

      {/* Nhật Ký Nghiệm Lý (Outcome Verification) */}
      <OutcomeVerificationCard
        readingId={activeReadingId}
        result={result}
        onSaveVerification={onUpdateVerification}
      />

      {/* Xuất kết quả Mai Hoa */}
      <section className="animate-in" id="iching-export-section" data-tour="iching-export">
        <div style={{ fontSize: '0.75rem', color: 'var(--color-ink-muted)', marginBottom: 8, fontWeight: 600, letterSpacing: '0.08em', textTransform: 'uppercase' }}>
          {t('result.export_title', '📋 Xuất kết quả')}
        </div>
        <MaiHoaExportCard result={result} />
      </section>
    </>
  );
}

function ThemeToggleButton({ theme, onToggle, language }) {
  const isLight = theme === 'light';
  const titleText = language === 'en'
    ? (isLight ? 'Switch to Dark mode' : 'Switch to Light mode')
    : (isLight ? 'Chuyển sang giao diện tối' : 'Chuyển sang giao diện sáng');
  const ariaText = language === 'en'
    ? (isLight ? 'Switch to Dark mode' : 'Switch to Light mode')
    : (isLight ? 'Bật chế độ tối' : 'Bật chế độ sáng');
  return (
    <button
      className="theme-toggle"
      onClick={onToggle}
      title={titleText}
      aria-label={ariaText}
      type="button"
    >
      <span aria-hidden="true">{isLight ? '🌙' : '☀️'}</span>
    </button>
  );
}

export default function App() {
  const { t, language, setLanguage } = useLanguage();
  const [theme, setTheme] = useState(() => localStorage.getItem('iching_theme') || 'light');
  const { streak, recordActivity } = useStreak('iching');

  useEffect(() => {
    document.documentElement.setAttribute('data-theme', theme);
    localStorage.setItem('iching_theme', theme);
  }, [theme]);

  const toggleTheme = useCallback(() => {
    setTheme((prev) => {
      const next = prev === 'light' ? 'dark' : 'light';
      document.documentElement.setAttribute('data-theme', next);
      localStorage.setItem('iching_theme', next);
      return next;
    });
  }, []);
  const [showGame, setShowGame] = useState(false);
  const [showKnowledge, setShowKnowledge] = useState(false);
  const [showAtlas, setShowAtlas] = useState(false);
  const [showCalmGuide, setShowCalmGuide] = useState(false);
  const [showGuide, setShowGuide] = useState(false);
  const [atlasInitialHexId, setAtlasInitialHexId] = useState(1);
  const [manualSeedLineValues, setManualSeedLineValues] = useState(null);
  const [formData,         setFormData]         = useState(getDefaultForm());
  const [mode,             setMode]             = useState('quick');
  const [lines,            setLines]            = useState([]);
  const [result,           setResult]           = useState(null);
  const [maiHoaResult,     setMaiHoaResult]     = useState(null);
  const [hasPickedMethod,  setHasPickedMethod]  = useState(false);
  const [isManageModalOpen, setIsManageModalOpen] = useState(false);
  const [readingSaveError, setReadingSaveError] = useState('');

  const handleStartDailyCast = useCallback((dailyQuestion) => {
    setFormData(prev => ({
      ...prev,
      question: dailyQuestion,
    }));
    if (!hasPickedMethod) {
      setMode('quick');
      setLines([]);
      setResult(null);
      setMaiHoaResult(null);
      setHasPickedMethod(true);
    }
  }, [hasPickedMethod]);

  // ─── Analytics ────────────────────────────────────────────────────────────
  useEffect(() => {
    trackPageVisit('iching');
  }, []);

  // ─── Auth + Readings API ──────────────────────────────────────────────────
  const { isAuthenticated, user, login } = useAuth();
  const [isJournalOpen, setIsJournalOpen] = useState(false);
  const {
    history,
    historyLoaded,
    loadHistory,
    saveReading,
    deleteMultipleReadings,
    clearHistory: handleClearHistory,
    updateReadingData,
    updateVerification,
  } = useReadingsApi(isAuthenticated, user?.id);

  // Track reading ID đang active (để lưu AI conversation & Nghiệm Lý)
  const [activeReadingId, setActiveReadingId] = useState(null);
  const autoSavedKeyRef = useRef(null);

  const handleUpdateVerification = useCallback(
    async (readingId, verificationObj, createdAtKey) => {
      const normalized = await updateVerification(readingId, verificationObj, createdAtKey);
      if (!activeReadingId) {
        const found = history.find(
          (h) =>
            (readingId && String(h.id) === String(readingId)) ||
            (createdAtKey &&
              (h.data?.createdAt === createdAtKey || h.timestamp === createdAtKey))
        );
        if (found?.id && !String(found.id).startsWith('local')) {
          setActiveReadingId(found.id);
        }
      }
      setResult((prev) =>
        prev && (!createdAtKey || prev.createdAt === createdAtKey)
          ? { ...prev, verification: normalized }
          : prev
      );
      setMaiHoaResult((prev) =>
        prev && (!createdAtKey || prev.createdAt === createdAtKey)
          ? { ...prev, verification: normalized }
          : prev
      );
      return normalized;
    },
    [updateVerification, activeReadingId, history]
  );

  const handleOpenAtlas = useCallback((hexId = 1) => {
    setAtlasInitialHexId(Number(hexId) || 1);
    setShowAtlas(true);
  }, []);

  // Tải lịch sử khi mount hoặc khi auth state thay đổi
  useEffect(() => {
    loadHistory();
  }, [loadHistory, isAuthenticated]);

  const hasResult = !!(result || maiHoaResult);

  // Tự động lưu Lục Hào vào lịch sử (Chỉ khi quẻ mới được lập, chưa có activeReadingId)
  useEffect(() => {
    const castKey = result?.createdAt || null;
    if (result && !activeReadingId && castKey && autoSavedKeyRef.current !== castKey) {
      autoSavedKeyRef.current = castKey;
      setReadingSaveError('');
      saveReading(result, 'luc-hao').then((saved) => {
        if (saved?.id) {
          setActiveReadingId(saved.id);
          const url = new URL(window.location.href);
          url.searchParams.set('id', saved.id);
          window.history.pushState({ id: saved.id }, '', url.toString());
        }
      }).catch((err) => {
        autoSavedKeyRef.current = null;
        setReadingSaveError(err.message || 'Không thể lưu bản ghi.');
      });
    }
  }, [result, activeReadingId, saveReading]);

  // Tự động lưu Mai Hoa vào lịch sử (Chỉ khi quẻ mới được lập, chưa có activeReadingId)
  useEffect(() => {
    const castKey = maiHoaResult?.createdAt || null;
    if (maiHoaResult && !activeReadingId && castKey && autoSavedKeyRef.current !== castKey) {
      autoSavedKeyRef.current = castKey;
      setReadingSaveError('');
      saveReading(maiHoaResult, 'mai-hoa').then((saved) => {
        if (saved?.id) {
          setActiveReadingId(saved.id);
          const url = new URL(window.location.href);
          url.searchParams.set('id', saved.id);
          window.history.pushState({ id: saved.id }, '', url.toString());
        }
      }).catch((err) => {
        autoSavedKeyRef.current = null;
        setReadingSaveError(err.message || 'Không thể lưu bản ghi.');
      });
    }
  }, [maiHoaResult, activeReadingId, saveReading]);

  const handleSelectHistoryItem = useCallback((item) => {
    if (!item) return;
    if (item._decryptionError) {
      setReadingSaveError('Không thể giải mã dữ liệu lịch sử cũ với tài khoản hiện tại. Bản ghi được giữ nguyên và không thể mở để ghi đè.');
      return;
    }
    setReadingSaveError('');

    if (item.type === 'luc-hao') {
      setResult(item.data);
      setMaiHoaResult(null);
    } else {
      setMaiHoaResult(item.data);
      setResult(null);
    }
    setMode(item.mode);
    setHasPickedMethod(true);
    
    const targetId = item._remoteId || item.id || null;
    setActiveReadingId(targetId);

    if (targetId) {
      const url = new URL(window.location.href);
      url.searchParams.set('id', targetId);
      window.history.pushState({ id: targetId }, '', url.toString());
    }

    // Phục hồi lại dữ liệu form
    if (item.data) {
      const safeStr = typeof item.data.createdAt === 'string' ? item.data.createdAt.replace(' ', 'T') : item.data.createdAt;
      const dt = new Date(safeStr);
      const pad = n => String(n).padStart(2, '0');
      setFormData((prev) => ({
        question:      item.data.question || '',
        caster:        item.data.caster || '',
        castDate:      isNaN(dt.getTime()) ? (item.data.castDate || prev.castDate) : `${dt.getFullYear()}-${pad(dt.getMonth()+1)}-${pad(dt.getDate())}`,
        castTime:      isNaN(dt.getTime()) ? (item.data.castTime || prev.castTime) : `${pad(dt.getHours())}:${pad(dt.getMinutes())}`,
        useSolarTerm:  item.data.useSolarTerm || false,
        solarTermId:   item.data.solarTermId || '',
        solarTerm:     item.data.solarTerm || null,
        movingMindDate: item.data.movingMindDate || '',
        movingMindTime: item.data.movingMindTime || { enabled: false, hourBranch: '' },
      }));
    }

    setTimeout(() => {
      window.scrollTo({ top: 380, behavior: 'smooth' });
    }, 100);
  }, []);

  const hasAutoLoadedUrlRef = useRef(false);

  // Tự động load quẻ khi có ?id=xxx trên URL (chỉ chạy 1 lần khi khởi tạo)
  useEffect(() => {
    if (!historyLoaded || !history || history.length === 0) return;
    if (hasAutoLoadedUrlRef.current) return;

    const params = new URLSearchParams(window.location.search);
    const urlId = params.get('id');
    if (urlId) {
      const found = history.find(h => String(h.id) === String(urlId) || String(h._remoteId) === String(urlId));
      if (found) {
        hasAutoLoadedUrlRef.current = true;
        handleSelectHistoryItem(found);
      }
    }
  }, [historyLoaded, history, handleSelectHistoryItem]);

  // handleClearHistory đã được cung cấp từ useReadingsApi hook ở trên

  // Mỗi khi lines thay đổi đủ 6, build result
  function computeResult(newLines, currentMode) {
    if (newLines.length < 6) { setResult(null); return; }
    const createdAt = formatUniqueCreatedAt(formData.castDate, formData.castTime);
    const r = buildResult({
      formData: { ...formData, createdAt },
      lines: newLines,
      mode: currentMode,
    });
    setResult(r);
    recordActivity();
  }

  // Quick cast callback
  function handleQuickResult(newLines) {
    setActiveReadingId(null);
    setLines(newLines);
    computeResult(newLines, 'quick');
  }

  // Manual step: one line added
  function handleLineAdded(line) {
    if (lines.length === 0) setActiveReadingId(null);
    const next = [...lines, line];
    setLines(next);
    computeResult(next, mode);
  }

  // Reset (chỉ xoá lines + result, giữ mode để user gieo lại)
  function handleReset() {
    autoSavedKeyRef.current = null;
    setActiveReadingId(null);
    setLines([]);
    setResult(null);
  }

  // Reset Mai Hoa
  function handleMaiHoaReset() {
    autoSavedKeyRef.current = null;
    setMaiHoaResult(null);
  }

  // User chọn method từ MethodPicker → sang casting panel
  function handleMethodPick(newMode) {
    if (newMode !== 'manual-input') setManualSeedLineValues(null);
    setMode(newMode);
    setLines([]);
    setResult(null);
    setMaiHoaResult(null);
    setHasPickedMethod(true);
  }

  // Hoàn tất nhập quẻ thực tế / sổ tay
  function handleManualInputComplete(newLines, overrides = {}) {
    const mergedForm = {
      ...formData,
      ...(overrides.castDate ? { castDate: overrides.castDate } : {}),
      ...(overrides.castTime ? { castTime: overrides.castTime } : {}),
      ...(overrides.question ? { question: overrides.question } : {}),
    };
    setFormData(mergedForm);
    setActiveReadingId(null);
    setMaiHoaResult(null);
    setLines(newLines);
    const createdAt = formatUniqueCreatedAt(mergedForm.castDate, mergedForm.castTime);
    const r = buildResult({
      formData: { ...mergedForm, createdAt },
      lines: newLines,
      mode: 'manual-input',
    });
    setResult(r);
    recordActivity();
  }

  // Từ Atlas 64 quẻ: lập bàn Lục Hào ngay với quẻ tĩnh
  function handleCastFromAtlas(detail) {
    if (!detail?.lineValuesStatic) return;
    const newLines = detail.lineValuesStatic.map((v, idx) => lineValueToLine(v, idx + 1));
    const mergedForm = {
      ...formData,
      question: formData.question.trim() || `Tra cứu & lập bàn quẻ #${detail.id} ${detail.nameVi}`,
    };
    setFormData(mergedForm);
    setMode('manual-input');
    setHasPickedMethod(true);
    setActiveReadingId(null);
    setMaiHoaResult(null);
    setLines(newLines);
    const createdAt = formatUniqueCreatedAt(mergedForm.castDate, mergedForm.castTime);
    const r = buildResult({
      formData: { ...mergedForm, createdAt },
      lines: newLines,
      mode: 'manual-input',
    });
    setResult(r);
    recordActivity();
  }

  // Từ Atlas 64 quẻ: mở trong Sổ Tay để chọn thêm hào động
  function handleOpenAtlasInManual(detail) {
    if (!detail?.lineValuesStatic) return;
    setManualSeedLineValues([...detail.lineValuesStatic]);
    setMode('manual-input');
    setLines([]);
    setResult(null);
    setMaiHoaResult(null);
    setHasPickedMethod(true);
  }

  // Quay lại màn hình chọn method (giữ form để đổi method khác không phải nhập lại)
  function handleChangeMethod() {
    setLines([]);
    setResult(null);
    setMaiHoaResult(null);
    setHasPickedMethod(false);
  }

  // Lập quẻ mới hoàn toàn: clear cả form lẫn state, quay về trang chủ
  function handleFullReset() {
    autoSavedKeyRef.current = null;
    setFormData(getDefaultForm());
    setLines([]);
    setResult(null);
    setMaiHoaResult(null);
    setHasPickedMethod(false);
    setMode('quick');
    setActiveReadingId(null);
    setIsManageModalOpen(false);
    if (window.location.search) {
      window.history.pushState({}, '', window.location.pathname);
    }
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }

  const canCast = formData.question.trim().length > 0;

  return (
    <div style={{ minHeight: '100vh', background: 'var(--color-paper)', fontFamily: "'Be Vietnam Pro', sans-serif" }}>

      {/* ===== HEADER ===== */}
      <AppHeader
        appId="iching"
        colors={ichingTheme}
        onLogoClick={handleFullReset}
        useAuthHook={useAuth}
        onOpenJournal={() => setIsJournalOpen(true)}
        onOpenGuide={() => setShowGuide(true)}
        guideLabel={language === 'en' ? 'Guide' : 'Hướng dẫn'}
        logo={
          <div
            aria-hidden="true"
            style={{
              width: 34,
              height: 34,
              borderRadius: '50%',
              background: 'radial-gradient(circle at 30% 30%, rgba(212, 160, 23, 0.28), rgba(26, 10, 6, 0.92))',
              border: '1.5px solid #d4a017',
              boxShadow: '0 0 12px rgba(212, 160, 23, 0.25)',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              flexShrink: 0,
            }}
          >
            <svg width="20" height="20" viewBox="0 0 24 24" fill="none" aria-hidden="true">
              <circle cx="12" cy="12" r="10" stroke="#d4a017" strokeWidth="1.75" />
              <path
                d="M12 2a10 10 0 0 1 0 20 5 5 0 0 1 0-10 5 5 0 0 0 0-10z"
                fill="#d4a017"
                fillOpacity="0.9"
              />
              <circle cx="12" cy="7" r="1.6" fill="#1a0a06" />
              <circle cx="12" cy="17" r="1.6" fill="#d4a017" />
            </svg>
          </div>
        }
        title="易 IChingNow"
        subtitle={t('app.subtitle', 'Lập Quẻ Kinh Dịch')}
        onLanguageToggle={() => setLanguage(language === 'vi' ? 'en' : 'vi')}
        languageLabel={language === 'vi' ? 'VI' : 'EN'}
        themeToggle={<ThemeToggleButton theme={theme} onToggle={toggleTheme} language={language} />}
        primaryAction={
          (result || maiHoaResult) ? (
            <button
              onClick={handleFullReset}
              style={{
                background: 'rgba(212,160,23,0.12)',
                border: '1px solid rgba(212,160,23,0.4)',
                borderRadius: 8,
                color: '#f5d78e',
                padding: '7px 14px',
                cursor: 'pointer',
                fontSize: '0.875rem',
                display: 'flex',
                alignItems: 'center',
                gap: 6,
                whiteSpace: 'nowrap',
                width: '100%',
                justifyContent: 'center',
              }}
            >
              {t('nav.new_hexagram', '🔄 Lập quẻ mới')}
            </button>
          ) : null
        }
      />

      {/* ===== MAIN LAYOUT ===== */}
      <main style={{ maxWidth: 1280, margin: '0 auto', padding: '24px 16px' }}>
        <div style={{ display: 'flex', flexDirection: 'column', gap: 24 }}>

          {readingSaveError && (
            <div role="alert" style={{ padding: '10px 14px', borderRadius: 8, border: '1px solid rgba(192,57,43,0.35)', background: 'rgba(192,57,43,0.08)', color: 'var(--color-vermillion)' }}>
              {readingSaveError}
            </div>
          )}
          
          {/* ── Thanh công cụ gọn: Streak · Game · Kiến thức · Gieo nhanh ── */}
          <div className="iching-toolbar-row" style={{
            display: 'flex', alignItems: 'center', gap: 8, flexWrap: 'wrap',
            padding: '8px 0',
          }}>
            {/* Streak */}
            <span style={{
              display: 'inline-flex', alignItems: 'center', gap: 4,
              padding: '5px 12px', borderRadius: 20,
              background: 'rgba(184,134,11,0.08)', border: '1px solid rgba(184,134,11,0.25)',
              fontSize: '0.8rem', fontWeight: 700, color: 'var(--color-gold, #b8860b)',
              whiteSpace: 'nowrap',
            }}>
              🔥 {streak} {language === 'vi' ? 'ngày' : 'days'}
            </span>

            {/* Game */}
            <button
              type="button" id="open-game"
              onClick={() => setShowGame(true)}
              style={{
                display: 'inline-flex', alignItems: 'center', gap: 5,
                padding: '5px 12px', borderRadius: 20, cursor: 'pointer',
                background: 'rgba(184,134,11,0.08)', border: '1px solid rgba(184,134,11,0.25)',
                fontSize: '0.8rem', fontWeight: 700, color: 'var(--color-ink, #2c2621)',
                whiteSpace: 'nowrap', transition: 'all 0.2s',
              }}
            >
              🎮 {language === 'vi' ? 'Luyện Dịch' : 'Practice'}
            </button>

            {/* Kiến thức */}
            <button
              type="button" id="open-knowledge"
              className="iching-touch-control"
              onClick={() => setShowKnowledge(true)}
              style={{
                display: 'inline-flex', alignItems: 'center', gap: 5,
                padding: '5px 12px', borderRadius: 20, cursor: 'pointer',
                background: 'rgba(184,134,11,0.08)', border: '1px solid rgba(184,134,11,0.25)',
                fontSize: '0.8rem', fontWeight: 700, color: 'var(--color-ink, #2c2621)',
                whiteSpace: 'nowrap', transition: 'all 0.2s',
              }}
            >
              <span aria-hidden="true">🎓</span> {language === 'vi' ? 'Kiến thức' : 'Learn'}
            </button>

            {/* Từ Điển 64 Quẻ */}
            <button
              type="button" id="open-hexagram-atlas"
              className="iching-touch-control"
              onClick={() => handleOpenAtlas(result?.primaryHexagram?.id || maiHoaResult?.primaryHexagram?.id || 1)}
              style={{
                display: 'inline-flex', alignItems: 'center', gap: 5,
                padding: '5px 12px', borderRadius: 20, cursor: 'pointer',
                background: 'rgba(192,57,43,0.09)', border: '1px solid rgba(192,57,43,0.3)',
                fontSize: '0.8rem', fontWeight: 700, color: 'var(--color-vermillion)',
                whiteSpace: 'nowrap', transition: 'all 0.2s',
              }}
            >
              <span aria-hidden="true">📖</span> {language === 'vi' ? 'Tra cứu 64 Quẻ' : '64-Hex Atlas'}
            </button>

            {/* Cách tịnh tâm */}
            <button
              type="button" id="open-calm-guide"
              className="iching-touch-control"
              onClick={() => setShowCalmGuide(true)}
              style={{
                display: 'inline-flex', alignItems: 'center', gap: 5,
                padding: '5px 12px', borderRadius: 20, cursor: 'pointer',
                background: 'rgba(26,107,74,0.1)', border: '1px solid rgba(26,107,74,0.35)',
                fontSize: '0.8rem', fontWeight: 700, color: 'var(--color-jade, #1a6b4a)',
                whiteSpace: 'nowrap', transition: 'all 0.2s',
              }}
            >
              <span aria-hidden="true">🧘</span> {language === 'vi' ? 'Cách tịnh tâm' : 'Calm Mind Guide'}
            </button>

            {/* Spacer */}
            <div className="iching-toolbar-spacer" style={{ flex: 1 }} />

            {/* Gieo nhanh hôm nay */}
            {!result && !maiHoaResult && (
              <button
                type="button" id="daily-cast-quick"
                onClick={() => handleStartDailyCast(
                  language === 'vi' ? 'Định hướng và vận trình ngày hôm nay' : 'Guidance and energy for today'
                )}
                style={{
                  display: 'inline-flex', alignItems: 'center', gap: 5,
                  padding: '5px 12px', borderRadius: 20, cursor: 'pointer',
                  background: 'var(--color-gold, #8a6104)', border: '1px solid var(--color-gold, #8a6104)',
                  fontSize: '0.8rem', fontWeight: 700, color: 'var(--color-on-gold, #fff)',
                  whiteSpace: 'nowrap', transition: 'all 0.2s',
                  boxShadow: '0 2px 8px rgba(184,134,11,0.3)',
                }}
              >
                ☯ {language === 'vi' ? 'Gieo quẻ hôm nay' : 'Daily Reading'}
              </button>
            )}
          </div>

          {/* Modals */}
          {showGame && <GameShell onExit={() => setShowGame(false)} />}
          {showKnowledge && <KnowledgeFeed onExit={() => setShowKnowledge(false)} />}
          <HexagramAtlasModal
            isOpen={showAtlas}
            onClose={() => setShowAtlas(false)}
            initialHexId={atlasInitialHexId}
            onCastHexagram={handleCastFromAtlas}
            onOpenInManualInput={handleOpenAtlasInManual}
          />
          <CalmMindGuideModal
            isOpen={showCalmGuide}
            onClose={() => setShowCalmGuide(false)}
          />

          {/* 1. Form nhập liệu (Ở TRÊN CÙNG / GIỮA) */}
          <section className="card" data-tour="iching-form" style={{ padding: 24 }}>
            <div className="section-title" style={{ marginBottom: 16 }}>
              {t('form.title', 'Thông tin lập quẻ')}
            </div>
            <CastingForm
              formData={formData}
              onChange={setFormData}
              showLucHaoOptions={hasPickedMethod && !mode.startsWith('mai-hoa') && mode !== 'manual-input'}
            />
          </section>

          {/* 2. Chọn phương pháp / Bảng gieo / Kết quả */}
          {/* ─── STATE 1: Chưa chọn phương pháp → MethodPicker ─── */}
          {!hasPickedMethod && !hasResult && (
            <section className="card" data-tour="iching-method" style={{ padding: 24 }}>
              <MethodPicker
                onPick={handleMethodPick}
                onOpenAtlas={() => handleOpenAtlas(1)}
                questionEmpty={!canCast}
              />
            </section>
          )}

          {/* ─── STATE 2A: Nhập Quẻ Thực Tế / Sổ Tay ─── */}
          {hasPickedMethod && !hasResult && mode === 'manual-input' && (
            <div data-tour="iching-method">
              <ManualHexagramInput
                key={manualSeedLineValues ? manualSeedLineValues.join('-') : 'default-manual'}
                formData={formData}
                initialLineValues={manualSeedLineValues}
                onComplete={handleManualInputComplete}
                onCancel={handleChangeMethod}
              />
            </div>
          )}

          {/* ─── STATE 2B: Đã chọn phương pháp gieo khác nhưng chưa gieo → Casting Panel ─── */}
          {hasPickedMethod && !hasResult && mode !== 'manual-input' && (
            <section className="card animate-in" data-tour="iching-method" style={{ padding: 24 }}>
              <div
                style={{
                  display: 'flex',
                  justifyContent: 'space-between',
                  alignItems: 'center',
                  flexWrap: 'wrap',
                  gap: '8px 12px',
                  marginBottom: 12,
                }}
              >
                <div
                  className="section-title"
                  style={{
                    margin: 0,
                    fontSize: mode === 'mai-hoa-serial' ? 'clamp(1rem, 4.5vw, 1.25rem)' : undefined,
                  }}
                >
                  {mode === 'quick'          && `⚡ ${t('picker.luc_hao', 'LỤC HÀO')}: ${t('method.quick.title', 'Gieo nhanh')}`}
                  {mode === 'manual-step'    && `🪙 ${t('picker.luc_hao', 'LỤC HÀO')}: ${t('method.manual.title', 'Gieo từng hào')}`}
                  {mode === 'mouse-entropy'  && `🖱️ ${t('picker.luc_hao', 'LỤC HÀO')}: ${t('method.mouse.title', 'Chuột ngẫu nhiên')}`}
                  {mode === 'mai-hoa-time'   && t('maihoa.time_title', '🕐 Mai Hoa — Ngày giờ động tâm')}
                  {mode === 'mai-hoa-serial' && t('maihoa.serial_title', '💵 Mai Hoa — Số seri tiền')}
                </div>
                <button
                  type="button"
                  id="btn-change-casting-method"
                  onClick={handleChangeMethod}
                  style={{
                    background: 'rgba(184, 134, 11, 0.08)',
                    border: '1px solid rgba(184, 134, 11, 0.28)',
                    borderRadius: 8,
                    padding: '6px 12px',
                    fontSize: '0.8125rem',
                    fontWeight: 600,
                    color: 'var(--color-gold, #b8860b)',
                    cursor: 'pointer',
                    display: 'inline-flex',
                    alignItems: 'center',
                    gap: 6,
                    transition: 'all 0.2s ease',
                  }}
                >
                  {t('nav.change_method', '← Đổi phương pháp')}
                </button>
              </div>

              {mode === 'quick' ? (
                <QuickCastPanel
                  onResult={handleQuickResult}
                  disabled={!canCast}
                  algorithm={formData.lucHaoAlgorithm}
                  question={formData.question}
                />
              ) : mode === 'manual-step' || mode === 'mouse-entropy' ? (
                <ManualLineStepper
                  completedLines={lines}
                  onLineAdded={handleLineAdded}
                  onReset={handleReset}
                  disabled={!canCast}
                  algorithm={formData.lucHaoAlgorithm}
                  question={formData.question}
                  castingMode={mode}
                />
              ) : (
                /* mode === 'mai-hoa-time' | 'mai-hoa-serial' */
                <MaiHoaPanel
                  mode={mode}
                  question={formData.question}
                  onResult={(res) => {
                    setActiveReadingId(null);
                    setMaiHoaResult(res);
                    recordActivity();
                  }}
                  onReset={handleMaiHoaReset}
                />
              )}

              {!canCast && !mode.startsWith('mai-hoa') && (
                <div style={{
                  marginTop: 10,
                  padding: '8px 12px',
                  background: 'rgba(192,57,43,0.08)',
                  borderRadius: 6,
                  fontSize: '0.8125rem',
                  color: 'var(--color-vermillion)',
                  border: '1px solid rgba(192,57,43,0.2)',
                }}>
                  {t('panel.need_question_warning', '⚠ Hãy nhập việc cần xem ở bên trên trước khi gieo quẻ')}
                </div>
              )}
            </section>
          )}

          {/* ─── STATE 3: Đã có kết quả ─── */}
          {hasResult && (
            <ResultSection
              mode={mode}
              result={result}
              maiHoaResult={maiHoaResult}
              onChangeMethod={handleChangeMethod}
              activeReadingId={activeReadingId}
              updateReadingData={updateReadingData}
              onUpdateVerification={handleUpdateVerification}
              onOpenAtlas={handleOpenAtlas}
            />
          )}

          {/* Nút "Đổi phương pháp" nếu đang ở state casting trước khi có kết quả */}
          {hasPickedMethod && !hasResult && mode !== 'manual-input' && (
            <div style={{ display: 'flex', justifyContent: 'center', marginTop: 4 }}>
              <button
                type="button"
                onClick={handleChangeMethod}
                style={{
                  display: 'inline-flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  gap: 8,
                  padding: '10px 24px',
                  borderRadius: 24,
                  background: 'rgba(184, 134, 11, 0.12)',
                  border: '1.5px solid var(--color-gold, #b8860b)',
                  color: 'var(--color-gold, #b8860b)',
                  fontSize: '0.875rem',
                  fontWeight: 700,
                  cursor: 'pointer',
                  boxShadow: '0 4px 14px rgba(184, 134, 11, 0.15)',
                  transition: 'all 0.2s ease',
                }}
              >
                {t('nav.change_method', '← Đổi phương pháp gieo')}
              </button>
            </div>
          )}

          {/* 3. Lịch sử gieo quẻ (Ở CUỐI CÙNG) */}
          <HistoryList
            history={history}
            onSelect={handleSelectHistoryItem}
            onOpenManageModal={() => setIsManageModalOpen(true)}
            currentActiveData={result || maiHoaResult}
          />

          {/* Modal Quản lý lịch sử */}
          <HistoryManagementModal
            isOpen={isManageModalOpen}
            onClose={() => setIsManageModalOpen(false)}
            history={history}
            onSelect={handleSelectHistoryItem}
            onDeleteMultiple={deleteMultipleReadings}
            onClearAll={handleClearHistory}
            onUpdateVerification={handleUpdateVerification}
            onUpdateFavorite={(id, favorite) => updateReadingData(id, { favorite })}
          />
        </div>
      </main>

      {/* ===== FOOTER ===== */}
      <AppFooter
        appId="iching"
        showApps={false}
        colors={ichingTheme}
        tagline={t('footer.text', '易 IChingNow — Công cụ lập quẻ Kinh Dịch. Chỉ lập quẻ, không luận giải')}
      />

      <SpiritualJournal
        key={user?.id || 'anonymous'}
        isOpen={isJournalOpen}
        onClose={() => setIsJournalOpen(false)}
        isAuthenticated={isAuthenticated}
        userId={user?.id}
        onLogin={login}
        currentApp="iching"
      />

      <GuidedTour
        isOpen={showGuide}
        onClose={() => setShowGuide(false)}
        accentColor={ichingTheme.accent}
        language={language}
        title={language === 'en' ? 'IChingNow Quick Guide' : 'Hướng dẫn gieo quẻ Kinh Dịch'}
        footerAction={{
          label: language === 'en' ? '🧘 Calm Mind Guide' : '🧘 Cách tịnh tâm',
          onClick: () => setShowCalmGuide(true),
        }}
        steps={
          language === 'en'
            ? [
                {
                  id: 'step-form',
                  selector: '[data-tour="iching-form"]',
                  title: '1. Calm your mind & enter 1 clear question',
                  body: 'Take 3 slow breaths, think of ONE clear question, type it into the question box (adjust date/time if needed), then scroll down.',
                  tip: 'Tap "🧘 Calm Mind Guide" below (or in the toolbar) for step-by-step calming & banknote selection tips.',
                },
                {
                  id: 'step-method',
                  selector: '[data-tour="iching-method"]',
                  title: '2. Which casting method should you choose?',
                  body: 'Pick the method that best matches your situation:',
                  bullets: [
                    {
                      label: '🪙 Line-by-Line / 🖱️ Mouse / ⚡ Quick (Lục Hào)',
                      text: 'Best for important matters needing deep analysis & timing (career, wealth, love, health). Line-by-Line/Mouse give highest focus; Quick is fastest.',
                    },
                    {
                      label: '🕐 Mai Hoa — Date & Time',
                      text: 'Best when an event suddenly happens or a question flashes right now for an instant trend check.',
                    },
                    {
                      label: '💵 Mai Hoa — Banknote Serial',
                      text: 'Hold a few banknotes, focus on your question, intuitively draw 1 note, and enter 2–8 serial digits.',
                    },
                    {
                      label: '📜 Manual Input',
                      text: 'Enter results already cast with 3 physical coins.',
                    },
                  ],
                  fallbackNote: 'You already have a hexagram result open. Click "New Hexagram" at the top to switch casting methods.',
                },
                {
                  id: 'step-result',
                  selector: '[data-tour="iching-result"]',
                  title: '3. Read Primary / Changed Hexagram & Lines',
                  body: 'Scroll through the hexagram preview and 6-line table (Yong Shen, Six Spirits, Void, Moving lines) right below.',
                  fallbackNote: 'After casting, your hexagram and 6-line table will appear here.',
                },
                {
                  id: 'step-export',
                  selector: '[data-tour="iching-export"]',
                  badge: '⭐ Recommended',
                  title: '4. Copy Prompt for AI (Best with Google Gemini)',
                  body: 'Scroll to the bottom "Export Results" box and click "Copy Prompt for AI (Gemini)" — unlocked free for all users without login!',
                  tip: 'Paste the copied prompt into Google Gemini for the deepest and most accurate Six-Lines interpretation.',
                  ctaLink: { label: 'Open Google Gemini', href: 'https://gemini.google.com/' },
                  fallbackNote: 'After casting, scroll to the bottom Export card to copy the full AI prompt.',
                },
                {
                  id: 'step-ai',
                  selector: '[data-tour="iching-ai"]',
                  badge: 'Reference only',
                  title: '5. Built-in AI panel notice',
                  body: 'The built-in AI button is currently unstable and for reference only. Prefer copying the prompt in Step 4 into Google Gemini.',
                  fallbackNote: 'When viewing a result, prefer the bottom Copy Prompt card over the built-in AI panel.',
                },
              ]
            : [
                {
                  id: 'step-form',
                  selector: '[data-tour="iching-form"]',
                  title: '1. Tịnh tâm & nhập 1 việc cần xem',
                  body: 'Hít thở chậm 3 nhịp, nghĩ rõ trong đầu 1 câu hỏi duy nhất rồi nhập vào ô "Việc cần xem" (chỉnh ngày/giờ nếu cần) và cuộn xuống dưới.',
                  tip: 'Bấm nút "🧘 Cách tịnh tâm" ở góc dưới hộp này (hoặc trên thanh công cụ) để xem hướng dẫn tịnh tâm & chọn tờ tiền.',
                },
                {
                  id: 'step-method',
                  selector: '[data-tour="iching-method"]',
                  title: '2. Nên chọn phương pháp gieo nào?',
                  body: 'Chọn đúng phương pháp theo nhu cầu hiện tại của bạn:',
                  bullets: [
                    {
                      label: '🪙 Gieo từng hào / 🖱️ Chuột / ⚡ Gieo nhanh (Lục Hào)',
                      text: 'Dùng cho việc quan trọng cần luận sâu & xem Ứng Kỳ (công việc, tài lộc, tình cảm, sức khỏe). Gieo từng hào hoặc Chuột giúp tập trung cao nhất; Gieo nhanh khi đang vội.',
                    },
                    {
                      label: '🕐 Mai Hoa — Ngày giờ động tâm',
                      text: 'Dùng khi vừa bất chợt khởi tâm hỏi hoặc gặp việc đột xuất muốn xem nhanh xu hướng tức thời.',
                    },
                    {
                      label: '💵 Mai Hoa — Số seri tiền',
                      text: 'Tịnh tâm nghĩ câu hỏi, rút theo trực giác 1 tờ tiền bất kỳ rồi nhập 2–8 số seri trên tờ tiền đó.',
                    },
                    {
                      label: '📜 Nhập quẻ thực tế',
                      text: 'Dùng khi bạn đã gieo bằng 3 đồng xu thật ngoài đời.',
                    },
                  ],
                  fallbackNote: 'Bạn đang xem kết quả quẻ. Bấm "Lập quẻ mới" hoặc "Đổi phương pháp" nếu muốn gieo lại.',
                },
                {
                  id: 'step-result',
                  selector: '[data-tour="iching-result"]',
                  title: '3. Xem Quẻ Chủ – Quẻ Biến & Bảng Lục Hào',
                  body: 'Sau khi gieo, xem hình quẻ, bảng Lục Hào (Thế/Ứng, Dụng Thần, Tuần Không, Hào động) và có thể bấm vào từng hào để tra cứu.',
                  fallbackNote: 'Sau khi gieo quẻ xong, phần kết quả chi tiết sẽ hiện ngay tại đây.',
                },
                {
                  id: 'step-export',
                  selector: '[data-tour="iching-export"]',
                  badge: '⭐ Quan trọng nhất',
                  title: '4. Copy Prompt cho AI (Khuyên dùng Gemini)',
                  body: 'Cuộn xuống cuối trang tới hộp Xuất kết quả, bấm "✨ Copy Prompt cho AI (Gemini)". Mở miễn phí cho mọi người dùng không cần đăng nhập!',
                  tip: '💡 Mẹo chuẩn nhất: Dán thẳng prompt vừa copy vào Google Gemini để AI phân tích Lục Hào & Ứng Kỳ sâu sát nhất.',
                  ctaLink: { label: 'Mở Google Gemini', href: 'https://gemini.google.com/' },
                  fallbackNote: 'Sau khi gieo quẻ, cuộn xuống cuối trang để bấm nút Copy Prompt cho AI (Gemini).',
                },
                {
                  id: 'step-ai',
                  selector: '[data-tour="iching-ai"]',
                  badge: 'Chỉ tham khảo',
                  title: '5. Lưu ý về nút AI luận giải trực tiếp',
                  body: 'Tính năng AI luận giải tích hợp trên web hiện chưa hoạt động thật sự tốt và chỉ mang tính tham khảo. Bạn nên dùng nút Copy Prompt ở bước 4 sang Google Gemini.',
                  fallbackNote: 'Khi xem kết quả quẻ, ưu tiên dùng mục Copy Prompt ở cuối trang thay cho AI trực tiếp.',
                },
              ]
        }
      />

      {/* Responsive grid styles */}
      <style>{`
        @media (max-width: 900px) {
          .main-grid {
            grid-template-columns: 1fr !important;
          }
        }
      `}</style>
    </div>
  );
}

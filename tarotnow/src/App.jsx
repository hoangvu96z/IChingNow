import React, { useState, useEffect, useCallback, useRef } from 'react';
import { useAuth } from './context/AuthContext.jsx';
import { useReadingsApi } from './hooks/useReadingsApi.js';
import {
  drawTarotCards,
  SPREADS,
  DEFAULT_SPREAD_ID,
  CONTEXTS,
  getCardMeaning,
  analyzeSpreadPatterns,
  composeSpreadSummary,
  normalizeSpreadId
} from './utils/tarotLogic';
import Card3D from './components/Card3D';
import DeckPile from './components/DeckPile';
import WeightControls from './components/WeightControls';
import PromptExporter from './components/PromptExporter';
import ManualPickMode from './components/ManualPickMode';
import AiInterpretationPanel from './components/AiInterpretationPanel';
import AppHeader from './components/AppHeader.jsx';
import SpiritualJournal from '@shared/components/SpiritualJournal.jsx';
import GuidedTour from '@shared/components/GuidedTour.jsx';
import AppFooter from '@shared/components/AppFooter.jsx';
import { tarotTheme } from '@shared/themes/tarot.js';
import { useEcosystemTheme } from '@shared/hooks/useEcosystemTheme.js';
import { trackPageVisit } from '@shared/utils/analytics.js';
import HistoryManagementModal from './components/HistoryManagementModal.jsx';
import DailyCardPull from './components/DailyCardPull.jsx';
import SpreadSelector from './components/SpreadSelector.jsx';
import SpreadLayoutVisualizer from './components/SpreadLayoutVisualizer.jsx';
import TarotLearnModal from './components/TarotLearnModal.jsx';
import ElementalDignitiesPanel from './components/ElementalDignitiesPanel.jsx';
import CustomSpreadBuilder from './components/CustomSpreadBuilder.jsx';
import PhysicalSpreadInput from './components/PhysicalSpreadInput.jsx';
import PersonalTarotInsightsModal from './components/PersonalTarotInsightsModal.jsx';
import TarotReflectionCard from './components/TarotReflectionCard.jsx';
import { formatReadingTimestamp } from './utils/tarotAnalytics.js';
import { saveGuestTarotReadings } from './utils/readingMapping.js';
import { buildTarotNoteNowPayload } from './utils/noteNowPayload.js';
import SaveToNoteNowButton from '../../shared/src/components/SaveToNoteNowButton.jsx';
import {
  resolveCustomSpreadPositions,
  resizeCustomPositions,
} from './utils/customSpreadUtils.js';
import { useLanguage } from './context/LanguageContext';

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
  const { theme, toggleTheme } = useEcosystemTheme('tarotnow_theme', 'light');
  const [tarotCards, setTarotCards] = useState([]);
  const [activeMode, setActiveMode] = useState('random'); // 'random' | 'manual'
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  // Core settings state
  const [question, setQuestion] = useState('');
  const [drawCount, setDrawCount] = useState(() => {
    if (typeof window === 'undefined') return 3;
    const preset = SPREADS.find((s) => s.id === new URLSearchParams(window.location.search).get('spread'));
    return preset && preset.id !== 'custom' ? preset.count : 3;
  });
  const [customPositions, setCustomPositions] = useState(['', '', '']);
  const [customSpreadTitle, setCustomSpreadTitle] = useState('');
  const [reversedEnabled, setReversedEnabled] = useState(true);
  const [reversedRate, setReversedRate] = useState(0.5);
  const [weights, setWeights] = useState({
    major: 20,
    cups: 20,
    pentacles: 20,
    swords: 20,
    wands: 20
  });
  const [interpretationContext, setInterpretationContext] = useState('general');

  // Runtime draw state
  const [drawnCards, setDrawnCards] = useState([]);
  const [currentDrawnQuestion, setCurrentDrawnQuestion] = useState('');
  const [isShuffling, setIsShuffling] = useState(false);
  // Deep link support: ?spread=tet-year-ahead (e.g. from the HuyenHocApp Tết 2027 hub)
  const [activeSpread, setActiveSpread] = useState(() => {
    if (typeof window === 'undefined') return DEFAULT_SPREAD_ID;
    const requested = new URLSearchParams(window.location.search).get('spread');
    return requested ? normalizeSpreadId(requested) : DEFAULT_SPREAD_ID;
  });
  const [isDrawing, setIsDrawing] = useState(false);
  const [selectedModalCard, setSelectedModalCard] = useState(null);
  const [isManageModalOpen, setIsManageModalOpen] = useState(false);
  const [isInsightsModalOpen, setIsInsightsModalOpen] = useState(false);
  const [isJournalOpen, setIsJournalOpen] = useState(false);
  const [showGuide, setShowGuide] = useState(false);
  const resultsAnchorRef = useRef(null);
  const inFlightSaveRef = useRef(null);

  // ─── Auth + Readings API ──────────────────────────────────────────────────
  const { isAuthenticated, user, login } = useAuth();
  const {
    history,
    setHistory,
    historyLoaded,
    loadHistory,
    saveReading,
    deleteMultipleReadings,
    clearHistory,
    updateReadingData,
    updateReadingReflection,
  } = useReadingsApi(isAuthenticated, user?.id, { inFlightSaveRef });

  const handleUpdateFavorite = useCallback(async (id, partial) => {
    if (isAuthenticated) {
      return updateReadingData(id, partial);
    }
    setHistory((prev) => {
      const next = prev.map((item) => {
        const isMatch =
          String(item.id) === String(id) ||
          (item._remoteId && String(item._remoteId) === String(id));
        if (!isMatch) return item;
        return {
          ...item,
          ...partial,
          data: item.data ? { ...item.data, ...partial } : { ...partial },
        };
      });
      saveGuestTarotReadings(next);
      return next;
    });
  }, [isAuthenticated, updateReadingData, setHistory]);

  // Track active reading ID for AI conversation persistence
  const [activeReadingId, setActiveReadingId] = useState(null);
  const [savedConversation, setSavedConversation] = useState(null);

  // Active reflection state for the currently displayed reading
  const [activeReflectionNote, setActiveReflectionNote] = useState('');
  const [activeVerificationStatus, setActiveVerificationStatus] = useState('pending');
  const [activeReflectionUpdatedAt, setActiveReflectionUpdatedAt] = useState(null);

  const handleSelectHistoryItem = useCallback((item) => {
    if (!item) return;
    if (item._decryptionError) {
      setValidationError('Không thể giải mã dữ liệu trải bài cũ với tài khoản hiện tại. Bản ghi được giữ nguyên và không thể mở để ghi đè.');
      return;
    }
    setValidationError('');

    const restoredQuestion = item.question || item.data?.question || '';
    setQuestion(restoredQuestion);
    setCurrentDrawnQuestion(restoredQuestion);

    const restoredSpread = normalizeSpreadId(item.spread || item.data?.activeSpread || item.spreadId || '1-card');
    setActiveSpread(restoredSpread);

    const restoredCtx = item.interpretationContext || item.data?.interpretationContext || 'general';
    if (CONTEXTS.some((c) => c.id === restoredCtx)) {
      setInterpretationContext(restoredCtx);
    }

    let cardsList = [];
    if (Array.isArray(item.data?.drawnCards) && item.data.drawnCards.length > 0) {
      cardsList = item.data.drawnCards;
    } else if (Array.isArray(item.cards) && item.cards.length > 0) {
      cardsList = item.cards.map((cHist, idx) => {
        const fullCard = tarotCards.find((tc) => tc.id === cHist.id);
        return fullCard
          ? {
              ...fullCard,
              orientation: cHist.orientation || 'upright',
              drawPosition: idx + 1,
            }
          : cHist;
      });
    }

    const savedCustomPos = item.customPositions || item.data?.customPositions;
    if (restoredSpread === 'custom') {
      const targetLen = cardsList.length || 3;
      setDrawCount(targetLen);
      setCustomPositions(
        Array.isArray(savedCustomPos)
          ? resizeCustomPositions(savedCustomPos, targetLen)
          : resizeCustomPositions([], targetLen)
      );
      setCustomSpreadTitle(item.spreadName || item.data?.spreadName || '');
    } else {
      const preset = SPREADS.find((s) => s.id === restoredSpread);
      if (preset) setDrawCount(preset.count);
    }

    setDrawnCards(cardsList);
    const targetId = item._remoteId || item.id || null;
    setActiveReadingId(targetId);
    setSavedConversation(item.data?.aiConversation || null);

    // Populate active reflection notes and verification status
    setActiveReflectionNote(item.reflectionNote || item.data?.reflectionNote || '');
    setActiveVerificationStatus(item.verificationStatus || item.data?.verificationStatus || 'pending');
    setActiveReflectionUpdatedAt(item.reflectionUpdatedAt || item.data?.reflectionUpdatedAt || null);

    if (targetId) {
      const url = new URL(window.location.href);
      url.searchParams.set('id', targetId);
      window.history.pushState({ id: targetId }, '', url.toString());
    }

    if (String(restoredSpread).startsWith('manual') || item.manualPick || item.data?.manualPick) {
      setActiveMode('manual');
    } else if (item.physicalLogged || item.data?.physicalLogged) {
      setActiveMode('physical');
    } else {
      setActiveMode('random');
    }

    setTimeout(() => {
      window.scrollTo({ top: 380, behavior: 'smooth' });
    }, 100);
  }, [tarotCards]);

  const handleSaveReflection = useCallback(async (id, payload) => {
    let resolvedId = id || activeReadingId;
    if (inFlightSaveRef.current) {
      try {
        const saved = await inFlightSaveRef.current;
        if (saved?.id) {
          resolvedId = saved.id;
          setActiveReadingId(saved.id);
        }
      } catch (err) {
        console.warn('In-flight save reading failed:', err);
      }
    }
    await updateReadingReflection(resolvedId, payload);
    setActiveReflectionNote(payload.reflectionNote);
    setActiveVerificationStatus(payload.verificationStatus);
    setActiveReflectionUpdatedAt(payload.reflectionUpdatedAt);
  }, [activeReadingId, updateReadingReflection]);

  // Tải lịch sử khi mount hoặc khi auth state thay đổi
  useEffect(() => {
    loadHistory();
  }, [loadHistory, isAuthenticated]);

  // Track page visit analytics
  useEffect(() => {
    trackPageVisit('tarot');
  }, []);

  const hasAutoLoadedUrlRef = useRef(false);

  // Auto-load quẻ/trải bài từ URL search param ?id=xxx khi history sẵn sàng (chỉ chạy 1 lần khi khởi tạo)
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

  // Validation messages
  const [validationError, setValidationError] = useState('');

  const { t, language, setLanguage } = useLanguage();

  // 1. Fetch card metadata database on mount and language switch
  useEffect(() => {
    const filename = language === 'en' ? 'cards_en.json' : 'cards.json';
    setLoading(true);
    fetch(import.meta.env.BASE_URL + 'data/' + filename)
      .then(res => {
        if (!res.ok) throw new Error("Could not load cards.json");
        return res.json();
      })
      .then(data => {
        setTarotCards(data);
        setLoading(false);
      })
      .catch(err => {
        console.error(err);
        setError(language === 'en' 
          ? "Error loading Tarot data. Please check assets path." 
          : "Lỗi nạp dữ liệu Tarot. Vui lòng kiểm tra lại đường dẫn assets."
        );
        setLoading(false);
      });
  }, [language]);

  // 1b. Automatically translate drawn cards when card deck shifts language
  useEffect(() => {
    if (drawnCards.length > 0 && tarotCards.length > 0) {
      setDrawnCards(prev => prev.map(oldCard => {
        const newCard = tarotCards.find(c => c.id === oldCard.id);
        if (newCard) {
          return {
            ...newCard,
            orientation: oldCard.orientation,
            drawPosition: oldCard.drawPosition
          };
        }
        return oldCard;
      }));
    }
  }, [tarotCards]);

  // 1c. Automatically translate active modal card
  useEffect(() => {
    if (selectedModalCard && tarotCards.length > 0) {
      const newCard = tarotCards.find(c => c.id === selectedModalCard.id);
      if (newCard) {
        setSelectedModalCard({
          ...newCard,
          orientation: selectedModalCard.orientation
        });
      }
    }
  }, [tarotCards]);

  // History persistence now handled by useReadingsApi hook (API or localStorage)

  // Adjust preset configurations
  const handleSpreadPresetChange = (presetId) => {
    setActiveSpread(presetId);
    const preset = SPREADS.find(s => s.id === presetId);
    if (preset && preset.id !== 'custom') {
      setDrawCount(preset.count);
    } else if (presetId === 'custom') {
      setCustomPositions(prev => resizeCustomPositions(prev, drawCount));
    }
  };

  const handleCustomDrawCountChange = (nextCount) => {
    const parsed = Math.max(1, Math.min(10, Number.parseInt(nextCount, 10) || 3));
    setDrawCount(parsed);
    setCustomPositions(prev => resizeCustomPositions(prev, parsed));
  };

  // Perform shuffle animation
  const handleShuffle = () => {
    setIsShuffling(true);
    // Clear current draw while shuffling to show card stack
    setDrawnCards([]);
    setTimeout(() => {
      setIsShuffling(false);
    }, 1200);
  };

  // Draw cards
  const handleDraw = () => {
    setValidationError('');

    // Input validations
    if (!question.trim()) {
      setValidationError(t('form.draw_error_empty', 'Vui lòng nhập câu hỏi của bạn trước khi rút bài!'));
      return;
    }
    if (question.trim().length < 5) {
      setValidationError(t('form.draw_error_short', 'Câu hỏi quá ngắn (tối thiểu 5 ký tự) để AI có thể luận giải ý nghĩa!'));
      return;
    }

    const totalWeight = Object.values(weights).reduce((a, b) => a + b, 0);
    if (totalWeight <= 0) {
      setValidationError(t('form.draw_error_weight', 'Tổng trọng số các nhóm phải lớn hơn 0!'));
      return;
    }

    if (drawCount > tarotCards.length) {
      setValidationError(
        t('form.draw_error_limit', 'Số lá cần rút ({drawCount}) vượt quá số lá có sẵn trong bộ bài ({totalCards})!')
          .replace('{drawCount}', drawCount)
          .replace('{totalCards}', tarotCards.length)
      );
      return;
    }

    // Trigger visual deal animation
    setIsDrawing(true);
    setDrawnCards([]);

    try {
      const results = drawTarotCards(
        tarotCards,
        drawCount,
        weights,
        reversedEnabled,
        reversedRate
      );

      // Save drawn question
      setCurrentDrawnQuestion(question);

      // Stagger drawing completion
      setTimeout(() => {
        setDrawnCards(results);
        setIsDrawing(false);

        // Add to history via API (or localStorage if not logged in)
        const locale = language === 'en' ? 'en-US' : 'vi-VN';
        const resolvedCustomPos = activeSpread === 'custom'
          ? resolveCustomSpreadPositions(customPositions, drawCount, language)
          : null;
        const spreadName = activeSpread === 'custom'
          ? (customSpreadTitle.trim() || (language === 'en' ? `Custom Spread (${drawCount} cards)` : `Sơ đồ riêng (${drawCount} lá)`))
          : (SPREADS.find(s => s.id === activeSpread)?.name || 'Tùy chỉnh');
        const newHistoryItem = {
          id: Date.now().toString(),
          createdAt: new Date().toISOString(),
          timestamp: new Date().toLocaleTimeString(locale, { hour: '2-digit', minute: '2-digit' }) + ' - ' + new Date().toLocaleDateString(locale),
          question: question,
          spreadId: activeSpread,
          spread: activeSpread,
          spreadName,
          title: spreadName,
          interpretationContext,
          customPositions: resolvedCustomPos,
          drawnCards: results,
          cards: results.map(c => ({
            id: c.id,
            name: c.name,
            orientation: c.orientation
          }))
        };
        setSavedConversation(null);
        setActiveReflectionNote('');
        setActiveVerificationStatus('pending');
        setActiveReflectionUpdatedAt(null);
        const savePromise = saveReading(newHistoryItem)
          .then((saved) => {
            if (saved?.id) {
              setActiveReadingId(saved.id);
              const url = new URL(window.location.href);
              url.searchParams.set('id', saved.id);
              window.history.pushState({ id: saved.id }, '', url.toString());
            }
            return saved;
          })
          .catch((err) => {
            setValidationError(err.message || 'Không thể lưu trải bài.');
            throw err;
          });
        inFlightSaveRef.current = savePromise;
      }, 500);

    } catch (err) {
      setValidationError(err.message);
      setIsDrawing(false);
    }
  };

  // Randomize weight percentages for fun
  const handleRandomizeWeights = () => {
    const randomized = {
      major: Math.floor(Math.random() * 50),
      cups: Math.floor(Math.random() * 50),
      pentacles: Math.floor(Math.random() * 50),
      swords: Math.floor(Math.random() * 50),
      wands: Math.floor(Math.random() * 50)
    };
    setWeights(randomized);
  };

  const handleClearHistory = () => {
    setHistory([]);
  };

  // Physical deck reading handler — feeds the exact same synthesis, AI & History pipeline
  const handleAnalyzePhysicalSpread = (physicalCards) => {
    setValidationError('');
    setIsDrawing(false);
    setCurrentDrawnQuestion(question);
    setDrawnCards(physicalCards);
    setSavedConversation(null);
    setActiveReflectionNote('');
    setActiveVerificationStatus('pending');
    setActiveReflectionUpdatedAt(null);

    const locale = language === 'en' ? 'en-US' : 'vi-VN';
    const resolvedCustomPos = activeSpread === 'custom'
      ? resolveCustomSpreadPositions(customPositions, physicalCards.length, language)
      : null;
    const spreadName = activeSpread === 'custom'
      ? (customSpreadTitle.trim() || (language === 'en' ? `Custom Spread (${physicalCards.length} cards)` : `Sơ đồ riêng (${physicalCards.length} lá)`))
      : (SPREADS.find(s => s.id === activeSpread)?.name || 'Tùy chỉnh');

    const newHistoryItem = {
      id: Date.now().toString(),
      createdAt: new Date().toISOString(),
      timestamp: new Date().toLocaleTimeString(locale, { hour: '2-digit', minute: '2-digit' }) + ' - ' + new Date().toLocaleDateString(locale),
      question,
      spreadId: activeSpread,
      spread: activeSpread,
      spreadName,
      title: spreadName,
      interpretationContext,
      customPositions: resolvedCustomPos,
      physicalLogged: true,
      drawnCards: physicalCards,
      cards: physicalCards.map(c => ({
        id: c.id,
        name: c.name,
        orientation: c.orientation,
      })),
    };

    const savePromise = saveReading(newHistoryItem)
      .then((saved) => {
        if (saved?.id) {
          setActiveReadingId(saved.id);
          const url = new URL(window.location.href);
          url.searchParams.set('id', saved.id);
          window.history.pushState({ id: saved.id }, '', url.toString());
        }
        return saved;
      })
      .catch((err) => {
        setValidationError(err.message || 'Không thể lưu trải bài.');
        throw err;
      });
    inFlightSaveRef.current = savePromise;

    setTimeout(() => {
      resultsAnchorRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }, 120);
  };

  const handleResetApp = () => {
    setActiveMode('random');
    setQuestion('');
    setDrawnCards([]);
    setCurrentDrawnQuestion('');
    setValidationError('');
    setActiveSpread(DEFAULT_SPREAD_ID);
    setDrawCount(3);
    setCustomPositions(['', '', '']);
    setCustomSpreadTitle('');
    setWeights({
      major: 20,
      cups: 20,
      pentacles: 20,
      swords: 20,
      wands: 20
    });
    setInterpretationContext('general');
    setIsShuffling(false);
    setIsDrawing(false);
    setSelectedModalCard(null);
    setIsManageModalOpen(false);
    setActiveReadingId(null);
    setSavedConversation(null);
    if (window.location.search) {
      window.history.pushState({}, '', window.location.pathname);
    }
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const activeSpreadObj = SPREADS.find(s => s.id === activeSpread);
  const resolvedCustomPositions = useCallback(
    (targetCount = drawCount) => resolveCustomSpreadPositions(customPositions, targetCount, language),
    [customPositions, drawCount, language]
  );

  const spreadPositions = activeSpread === 'custom'
    ? resolvedCustomPositions(drawnCards.length || drawCount)
    : (activeSpreadObj?.positions?.map((pos, idx) =>
        t('spread.pos.' + activeSpread + '.' + idx, pos)
      ) || []);

  const resolvedSpreadDisplayName = activeSpread === 'custom'
    ? (customSpreadTitle.trim() ||
        t(
          'spread.name.custom',
          language === 'en' ? `Custom Spread (${drawnCards.length || drawCount} cards)` : `Sơ đồ riêng (${drawnCards.length || drawCount} lá)`
        ))
    : t('spread.name.' + activeSpread, activeSpreadObj?.name || 'Tùy chỉnh');

  const summaryObj = composeSpreadSummary(
    drawnCards,
    activeSpread,
    interpretationContext,
    language,
    currentDrawnQuestion || question,
    undefined,
    activeSpread === 'custom' ? spreadPositions : null
  );

  const buildNoteNowPayload = useCallback(() => {
    if (!drawnCards || drawnCards.length === 0) return null;
    const isEn = language === 'en';
    const activeTopicLabel = t(
      'context.' + interpretationContext,
      CONTEXTS.find((c) => c.id === interpretationContext)?.name || 'Tổng quan'
    );
    const activeQuestion = (currentDrawnQuestion || question || '').trim();

    const cardLines = drawnCards.map((card, idx) => {
      const posLabel =
        summaryObj?.positions?.[idx]?.position ||
        spreadPositions[idx] ||
        (isEn ? `Position ${idx + 1}` : `Vị trí ${idx + 1}`);
      const oriLabel =
        card.orientation === 'reversed'
          ? isEn
            ? 'Reversed ↓'
            : 'Ngược ↓'
          : isEn
            ? 'Upright ↑'
            : 'Xuôi ↑';
      const meaningSnippet = getCardMeaning(card, interpretationContext, card.orientation);
      return `#${idx + 1} [${posLabel}] ${card.name} (${oriLabel})${meaningSnippet ? ` — ${meaningSnippet}` : ''}`;
    });

    const summaryLines = [
      `${isEn ? 'Spread' : 'Sơ đồ trải bài'}: ${resolvedSpreadDisplayName} · ${isEn ? 'Lens' : 'Góc nhìn'}: ${activeTopicLabel}`,
      ...cardLines,
      summaryObj?.dignities?.summaryText
        ? `${isEn ? 'Elemental Dignities' : 'Tương tác Nguyên tố'}: ${summaryObj.dignities.summaryText}`
        : '',
      ...(summaryObj?.clusters?.highlights?.slice(0, 2) || []),
      summaryObj?.coreMessage || '',
    ].filter(Boolean);

    const checklistItems = [
      summaryObj?.advice || '',
      summaryObj?.dignities?.missingInsights?.[0]?.message || '',
      isEn
        ? 'Write down 1 concrete step to test this reading within the next 48 hours.'
        : 'Ghi lại 1 hành động nhỏ cụ thể để kiểm chứng lời khuyên của trải bài trong 48 giờ tới.',
      isEn
        ? 'Revisit this note in 7 days to reflect on how the card energies unfolded in reality.'
        : 'Mở lại ghi chú này sau 7 ngày để nghiệm lý diễn biến thực tế so với thông điệp các lá bài.',
    ].filter(Boolean);

    return buildTarotNoteNowPayload({
      cards: drawnCards,
      drawnCards,
      activeSpread,
      spreadPositions,
      interpretationContext,
      language,
      question: activeQuestion,
      summaryLines,
      checklistItems,
      resolvedSpreadDisplayName,
      reflectionNote: activeReflectionNote,
      verificationStatus: activeVerificationStatus,
      tags: ['tarotnow', activeSpread, interpretationContext],
    });
  }, [
    activeReflectionNote,
    activeSpread,
    activeVerificationStatus,
    currentDrawnQuestion,
    drawnCards,
    interpretationContext,
    language,
    question,
    resolvedSpreadDisplayName,
    spreadPositions,
    summaryObj,
    t,
  ]);
  const dignitySummaryAppend = summaryObj?.dignities?.summaryText
    ? (language === 'en'
        ? `\n\n[ELEMENTAL DIGNITIES & STRUCTURE]\n${summaryObj.dignities.summaryText}${summaryObj.clusters?.highlights?.length ? '\n' + summaryObj.clusters.highlights.map(h => `- ${h}`).join('\n') : ''}`
        : `\n\n[TƯƠNG TÁC NGUYÊN TỐ & CẤU TRÚC]\n${summaryObj.dignities.summaryText}${summaryObj.clusters?.highlights?.length ? '\n' + summaryObj.clusters.highlights.map(h => `- ${h}`).join('\n') : ''}`)
    : '';

  const formattedSummaryText = summaryObj ? (
    language === 'en' ? `
[WHAT THE SPREAD WANTS TO SAY]
${summaryObj.intro}

[STORY OF EACH CARD BY POSITION]
${summaryObj.positions.map(p => `- ${p.position} (${p.card.name} - ${p.card.orientation === 'reversed' ? 'Reversed' : 'Upright'}):\n  -> ${p.humanMeaning}\n  -> ${p.impact}`).join('\n\n')}

[CORE MESSAGE]
${summaryObj.coreMessage}

[PRACTICAL ADVICE]
${summaryObj.advice}${dignitySummaryAppend}
`.trim() : `
[ĐIỀU TRẢI BÀI ĐANG MUỐN NÓI]
${summaryObj.intro}

[CÂU CHUYỆN CỦA TỪNG LÁ THEO VỊ TRÍ]
${summaryObj.positions.map(p => `- ${p.position} (${p.card.name} - ${p.card.orientation === 'reversed' ? 'Ngược' : 'Xuôi'}):\n  -> ${p.humanMeaning}\n  -> ${p.impact}`).join('\n\n')}

[THÔNG ĐIỆP CHÍNH]
${summaryObj.coreMessage}

[LỜI KHUYÊN THỰC TẾ]
${summaryObj.advice}${dignitySummaryAppend}
`.trim()
  ) : "";

  if (loading) {
    return (
      <div className="app-loader-container" style={{ textAlign: 'center', marginTop: '100px' }}>
        <h2 style={{ fontFamily: 'Cinzel', color: '#e5c158' }}>
          {language === 'en' ? 'Aligning celestial energies...' : 'Đang nạp năng lượng vũ trụ...'}
        </h2>
        <div className="spinner"></div>
      </div>
    );
  }

  if (error) {
    return (
      <div className="app-error-container" style={{ textAlign: 'center', marginTop: '100px', padding: '20px' }}>
        <h2 style={{ color: '#eb5e55' }}>
          {language === 'en' ? 'Cosmic Interruption' : 'Cảnh báo từ Vũ Trụ'}
        </h2>
        <p>{error}</p>
      </div>
    );
  }

  return (
    <>
      {/* Twinkling star field */}
      <div className="stars-background"></div>
      <div className="nebula-glow"></div>
      <div className="nebula-glow-right"></div>

      {/* ===== HEADER ===== */}
      <AppHeader
        appId="tarot"
        colors={tarotTheme}
        onLogoClick={handleResetApp}
        useAuthHook={useAuth}
        onOpenJournal={() => setIsJournalOpen(true)}
        onOpenGuide={() => setShowGuide(true)}
        guideLabel={language === 'en' ? 'Guide' : 'Hướng dẫn'}
        logo={
          <div style={{
            width: 20,
            height: 32,
            border: '2px solid #e5c158',
            borderRadius: 4,
            position: 'relative',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            boxShadow: '0 0 8px rgba(229, 193, 88, 0.4)'
          }}>
            <span style={{ fontSize: '10px', color: '#e5c158', marginTop: '-2px' }}>★</span>
          </div>
        }
        title="TarotNow"
        subtitle={t('app.subtitle', 'Trải Bài Tarot & Luận Giải AI')}
        onLanguageToggle={() => setLanguage(language === 'vi' ? 'en' : 'vi')}
        languageLabel={language === 'vi' ? 'VI' : 'EN'}
        themeToggle={<ThemeToggleButton theme={theme} onToggle={toggleTheme} language={language} />}
        primaryAction={
          drawnCards.length > 0 ? (
            <button
              onClick={handleResetApp}
              style={{
                background: 'var(--sn-gold-soft, rgba(184, 130, 26, 0.12))',
                border: '1px solid var(--sn-border-strong, rgba(184, 130, 26, 0.36))',
                borderRadius: 8,
                color: 'var(--sn-text, #2b1b12)',
                fontWeight: 600,
                padding: '7px 14px',
                cursor: 'pointer',
                fontSize: '0.875rem',
                display: 'flex',
                alignItems: 'center',
                gap: 6,
                fontFamily: "var(--sn-font-sans, 'Be Vietnam Pro', sans-serif)",
                transition: 'background 0.2s, border-color 0.2s',
                whiteSpace: 'nowrap',
                justifyContent: 'center',
              }}
              onMouseEnter={(e) => {
                e.currentTarget.style.background = 'var(--sn-gold-hover, rgba(184, 130, 26, 0.2))';
                e.currentTarget.style.borderColor = 'var(--sn-gold, #b8821a)';
              }}
              onMouseLeave={(e) => {
                e.currentTarget.style.background = 'var(--sn-gold-soft, rgba(184, 130, 26, 0.12))';
                e.currentTarget.style.borderColor = 'var(--sn-border-strong, rgba(184, 130, 26, 0.36))';
              }}
            >
              {t('nav.new_cast', '🔄 Trải bài mới')}
            </button>
          ) : null
        }
      />

      <main className="panels-container">
        {/* Daily Card Pull — Free daily engagement */}
        <DailyCardPull tarotCards={tarotCards} />

        {/* Left Side: Setup & Settings */}
        <section className="left-panel-stack" style={{ display: 'flex', flexDirection: 'column', gap: '32px' }}>

          {/* ── Mode Switcher ── */}
          <div className="mode-switcher mode-switcher--3tabs">
            <button
              type="button"
              className={`mode-switcher-btn${activeMode === 'random' ? ' active' : ''}`}
              onClick={() => setActiveMode('random')}
            >
              <span aria-hidden="true">🎴</span>
              <span>{language === 'en' ? 'Random Draw' : 'Rút Ngẫu Nhiên'}</span>
            </button>
            <button
              type="button"
              className={`mode-switcher-btn${activeMode === 'manual' ? ' active' : ''}`}
              onClick={() => setActiveMode('manual')}
            >
              <span aria-hidden="true">🖐</span>
              <span>{language === 'en' ? 'Manual Pick' : 'Chọn Tay'}</span>
            </button>
            <button
              type="button"
              className={`mode-switcher-btn${activeMode === 'physical' ? ' active' : ''}`}
              onClick={() => setActiveMode('physical')}
            >
              <span aria-hidden="true">🃏</span>
              <span>{language === 'en' ? 'Physical Deck' : 'Nhập bài ngoài đời'}</span>
            </button>
          </div>

          {/* ── Manual Pick Mode (parallel) ── */}
          {activeMode === 'manual' && (
            <ManualPickMode 
              tarotCards={tarotCards} 
              weights={weights} 
              setWeights={setWeights}
              onSaveAiConversation={updateReadingData}
              onSaveReading={saveReading}
            />
          )}

          {/* ── Physical Deck Spread Input Mode ── */}
          {activeMode === 'physical' && (
            <PhysicalSpreadInput
              tarotCards={tarotCards}
              question={question}
              setQuestion={setQuestion}
              activeSpread={activeSpread}
              onSpreadChange={handleSpreadPresetChange}
              drawCount={drawCount}
              onDrawCountChange={handleCustomDrawCountChange}
              customPositions={customPositions}
              onCustomPositionsChange={setCustomPositions}
              customSpreadTitle={customSpreadTitle}
              onCustomSpreadTitleChange={setCustomSpreadTitle}
              spreadPositions={spreadPositions}
              interpretationContext={interpretationContext}
              setInterpretationContext={setInterpretationContext}
              onAnalyzeAndSave={handleAnalyzePhysicalSpread}
              language={language}
            />
          )}

          {/* ── Random Draw Setup Panel ── */}
          {activeMode === 'random' && (
          <div style={{ display: 'contents' }}>

          <div className="setup-panel glass-panel" data-tour="tarot-setup">
            {/* Question Textarea */}
            <div className="form-group">
              <label className="form-label" htmlFor="question-input">
                {t('form.question_label', 'Nhập câu hỏi của bạn *')}
              </label>
              <textarea
                id="question-input"
                className="custom-textarea"
                placeholder={t('form.question_placeholder', 'Ví dụ: Công việc sắp tới trong 3 tháng tới của tôi sẽ có biến chuyển như thế nào?')}
                value={question}
                onChange={(e) => setQuestion(e.target.value)}
                disabled={isDrawing || isShuffling}
              />
            </div>

            {/* Presets, Card Count and Interpretation Context */}
            <div className="settings-grid-3">
              <div className="settings-col">
                <label className="form-label">{t('form.spread_label', 'Chọn Trải Bài (Spread)')}</label>
                <SpreadSelector
                  activeSpread={activeSpread}
                  onSpreadChange={handleSpreadPresetChange}
                  disabled={isDrawing || isShuffling}
                  customSpreadTitle={customSpreadTitle}
                  customPositions={customPositions}
                  customCount={drawCount}
                />
              </div>

              <div className="settings-col">
                <label className="form-label">{t('form.draw_count_label', 'Số lá cần rút')}</label>
                {activeSpread === 'custom' ? (
                  <select
                    className="custom-select"
                    value={drawCount}
                    onChange={(e) => handleCustomDrawCountChange(e.target.value)}
                    disabled={isDrawing || isShuffling}
                  >
                    {[1, 2, 3, 4, 5, 6, 7, 8, 9, 10].map(n => (
                      <option key={n} value={n}>{n} {language === 'en' ? 'Cards' : 'Lá'}</option>
                    ))}
                  </select>
                ) : (
                  <div className="custom-select" style={{ opacity: 0.7, background: 'rgba(255,255,255,0.05)', cursor: 'not-allowed' }}>
                    {drawCount} {language === 'en' ? 'Cards (Fixed)' : 'Lá (Cố định)'}
                  </div>
                )}
              </div>

              <div className="settings-col">
                <label className="form-label">{t('form.perspective_label', 'Góc nhìn giải nghĩa')}</label>
                <select
                  className="custom-select"
                  value={interpretationContext}
                  onChange={(e) => setInterpretationContext(e.target.value)}
                  disabled={isDrawing || isShuffling}
                >
                  {CONTEXTS.map(c => (
                    <option key={c.id} value={c.id}>{t('context.' + c.id, c.name)}</option>
                  ))}
                </select>
              </div>
            </div>

            {/* Custom Spread Position Builder */}
            {activeSpread === 'custom' && (
              <CustomSpreadBuilder
                drawCount={drawCount}
                onDrawCountChange={handleCustomDrawCountChange}
                customPositions={customPositions}
                onCustomPositionsChange={setCustomPositions}
                customSpreadTitle={customSpreadTitle}
                onCustomSpreadTitleChange={setCustomSpreadTitle}
                disabled={isDrawing || isShuffling}
                language={language}
              />
            )}

            {/* Reversed Options */}
            <div className="settings-grid-3 settings-reversed-row">
              <div className="settings-col">
                <div className="settings-label-row">
                  <label className="form-label">{t('form.reversed_mode', 'Chế độ lá ngược')}</label>
                </div>
                <div className="toggle-wrapper">
                  <label className="toggle-switch">
                    <input
                      type="checkbox"
                      checked={reversedEnabled}
                      onChange={(e) => setReversedEnabled(e.target.checked)}
                      disabled={isDrawing || isShuffling}
                    />
                    <span className="toggle-slider"></span>
                  </label>
                  <span className="toggle-label-text">
                    {reversedEnabled 
                      ? (language === 'en' ? 'Enabled' : 'Đang bật') 
                      : (language === 'en' ? 'Disabled' : 'Đang tắt')}
                  </span>
                </div>
              </div>

              {reversedEnabled && (
                <div className="settings-col settings-col-span-2">
                  <div className="settings-label-row">
                    <label className="form-label">{t('form.reversed_rate', 'Tỷ lệ lá ngược')}</label>
                    <span className="settings-rate-value">{Math.round(reversedRate * 100)}%</span>
                  </div>
                  <div className="range-control-wrapper">
                    <input
                      type="range"
                      min="0"
                      max="1"
                      step="0.05"
                      value={reversedRate}
                      onChange={(e) => setReversedRate(parseFloat(e.target.value))}
                      className="custom-range-slider"
                      style={{
                        '--track-fill': `${reversedRate * 100}%`,
                        '--thumb-color': 'var(--gold-color)'
                      }}
                      disabled={isDrawing || isShuffling}
                    />
                  </div>
                </div>
              )}
            </div>

            {validationError && (
              <div className="error-alert">
                {validationError}
              </div>
            )}

            {/* Primary Action Button */}
            <div className="action-area">
              <button
                type="button"
                className="draw-trigger-btn"
                onClick={handleDraw}
                disabled={isDrawing || isShuffling || !question.trim()}
              >
                {isDrawing ? t('form.drawing_btn', 'Đang rút bài...') : t('form.draw_btn', 'RÚT BÀI TAROT')}
              </button>

              <button
                type="button"
                className="reset-weights-btn"
                style={{ borderRadius: '20px', padding: '6px 20px' }}
                onClick={handleResetApp}
              >
                {t('form.reset_btn', 'Đặt lại cài đặt')}
              </button>
            </div>

          </div>
          </div>
          )}

          {/* Shared Results Pipeline for Random Draw & Physical Deck Spreads */}
          {(activeMode === 'random' || activeMode === 'physical') && (
          <div style={{ display: 'contents' }}>

          {/* Cards Result Grid Display */}
          {(drawnCards.length > 0 || isDrawing) && (
            <div ref={resultsAnchorRef} data-tour="tarot-result" className="draw-results-section glass-panel">
              <div className="results-header-container">
                <h2 className="results-title">{t('result.title', 'Kết Quả Rút Bài')}</h2>
                <p className="results-spread-subtitle" style={{ margin: '4px 0 0', fontSize: '13px', color: 'var(--gold-color)', fontWeight: 600 }}>
                  {resolvedSpreadDisplayName}
                </p>
                {currentDrawnQuestion && (
                  <p className="results-question-text">{t('result.question_prefix', 'Hỏi')}: "{currentDrawnQuestion}"</p>
                )}
              </div>

              {isDrawing ? (
                <div style={{ textAlign: 'center', padding: '40px' }}>
                  <p style={{ fontFamily: 'Cinzel', color: 'var(--gold-color)' }}>{t('result.loading_energy', 'Đang liên kết năng lượng...')}</p>
                  <div className="spinner" style={{ margin: '20px auto 0' }}></div>
                </div>
              ) : (
                <>
                  <SpreadLayoutVisualizer
                    cards={drawnCards}
                    spread={SPREADS.find(s => s.id === activeSpread)}
                    positionsOverride={spreadPositions}
                    onCardClick={setSelectedModalCard}
                  />

                  {/* Reading Result Action Bar (Save to NoteNow + Personal Insights) */}
                  <div className="reading-result-action-bar">
                    <SaveToNoteNowButton
                      buildPayload={buildNoteNowPayload}
                      isAuthenticated={isAuthenticated}
                      language={language}
                    />
                    <button
                      type="button"
                      className="tarot-secondary-pill-btn"
                      onClick={() => setIsInsightsModalOpen(true)}
                    >
                      <span aria-hidden="true">📊</span>
                      <span>
                        {language === 'en' ? 'Personal Insights' : 'Thống kê bài cá nhân'}
                      </span>
                    </button>
                  </div>
                </>
              )}
            </div>
          )}

          {/* Classical Elemental Dignities & Structural Synergy Section */}
          {drawnCards.length > 0 && !isDrawing && (
            <ElementalDignitiesPanel
              cards={drawnCards}
              positions={spreadPositions}
              perspective={interpretationContext}
              language={language}
            />
          )}

          {/* Basic Interpretation Section */}
          {drawnCards.length > 0 && !isDrawing && summaryObj && (
            <div className="interpretation-section glass-panel" style={{ marginTop: '32px' }}>
              <h2 className="results-title interpretation-results-title" style={{ fontSize: '20px', borderBottom: '1px solid rgba(229,193,88,0.2)', paddingBottom: '12px', marginBottom: '20px', textAlign: 'left' }}>
                {t('result.interpretation_title', '🔮 Luận giải cơ bản (Interpretation Overview)')}
              </h2>

              <div style={{ display: 'flex', flexWrap: 'wrap', gap: '8px', marginBottom: '20px' }}>
                <span className="card-orientation-badge upright" style={{ background: 'rgba(229,193,88,0.12)', color: 'var(--gold-color)', border: '1px solid rgba(229,193,88,0.35)', fontSize: '12px' }}>
                  {t('result.perspective_prefix', 'Góc nhìn')}: {t('context.' + summaryObj.context, CONTEXTS.find(c => c.id === summaryObj.context)?.name)}
                </span>
                {analyzeSpreadPatterns(drawnCards, language)?.tone.map((tVal, idx) => (
                  <span key={idx} className="card-orientation-badge" style={{ background: 'var(--bg-panel)', color: 'var(--text-muted)', border: '1px solid var(--border-gold)', fontSize: '12px' }}>
                    {tVal}
                  </span>
                ))}
              </div>

              {/* 1. Điều trải bài đang muốn nói */}
              <div className="summary-box" style={{ padding: '18px', borderRadius: '8px', marginBottom: '24px' }}>
                <h4 style={{ margin: '0 0 8px 0', color: 'var(--gold-color)', fontSize: '14px', textTransform: 'uppercase', fontFamily: "var(--font-heading)", letterSpacing: '0.5px' }}>
                  {language === 'en' ? '🔮 What the spread wants to say' : '🔮 Điều trải bài đang muốn nói'}
                </h4>
                <p className="summary-box-text" style={{ margin: 0, fontSize: '14px', lineHeight: '1.6' }}>
                  {summaryObj.intro}
                </p>
              </div>

              {/* 2. Câu chuyện của từng lá theo vị trí */}
              <h4 style={{ margin: '24px 0 16px 0', color: 'var(--gold-color)', fontSize: '14px', textTransform: 'uppercase', fontFamily: "var(--font-heading)", letterSpacing: '0.5px' }}>
                {language === 'en' ? '🎴 Story of each card by position' : '🎴 Câu chuyện của từng lá theo vị trí'}
              </h4>
              <div style={{ display: 'flex', flexDirection: 'column', gap: '20px', marginBottom: '24px' }}>
                {summaryObj.positions.map((p, idx) => {
                  const isRev = p.card.orientation === 'reversed';
                  return (
                    <div key={idx} className="card-detail-item" style={{ display: 'flex', gap: '16px', alignItems: 'flex-start', borderBottom: idx < summaryObj.positions.length - 1 ? '1px solid rgba(255,255,255,0.05)' : 'none', paddingBottom: '16px' }}>
                      <img
                        src={import.meta.env.BASE_URL + p.card.image.replace(/^\//, '')}
                        alt={p.card.name}
                        style={{ width: '48px', height: '80px', objectFit: 'cover', borderRadius: '4px', border: '1px solid rgba(229,193,88,0.2)', flexShrink: 0, transform: isRev ? 'rotate(180deg)' : 'none' }}
                      />
                      <div className="card-detail-content" style={{ flexGrow: 1, minWidth: 0 }}>
                        <div className="card-detail-header">
                          <span className="card-detail-name">{p.card.name}</span>
                          <span className="card-detail-pos">({p.position})</span>
                          <span className={`card-orientation-badge ${p.card.orientation} card-detail-badge`}>
                            {isRev ? t('result.mini_reversed', 'Ngược') : t('result.mini_upright', 'Xuôi')}
                          </span>
                        </div>
                        <p style={{ margin: '0 0 6px 0', fontSize: '13px', color: 'var(--text-primary)', lineHeight: '1.5' }}>
                          {p.humanMeaning}
                        </p>
                        <p className="card-impact-hint" style={{ margin: 0, fontSize: '12.5px', lineHeight: '1.45' }}>
                          👉 {p.impact}
                        </p>
                      </div>
                    </div>
                  );
                })}
              </div>

              {/* 3. Thông điệp chính */}
              <div className="summary-box" style={{ padding: '16px', borderRadius: '8px', marginBottom: '16px' }}>
                <h5 style={{ margin: '0 0 6px 0', color: 'var(--gold-color)', fontSize: '13px', fontFamily: "var(--font-heading)", textTransform: 'uppercase' }}>
                  🌟 {language === 'en' ? 'Core Message' : 'Thông điệp chính'}
                </h5>
                <p style={{ margin: 0, fontSize: '13px', color: 'var(--text-muted)', lineHeight: '1.5' }}>
                  {summaryObj.coreMessage}
                </p>
              </div>

              {/* 4. Lời khuyên thực tế */}
              <div className="practical-advice-box" style={{ padding: '16px', borderRadius: '8px' }}>
                <h5 style={{ margin: '0 0 6px 0', color: 'var(--gold-color)', fontSize: '13px', fontFamily: "var(--font-heading)", textTransform: 'uppercase' }}>
                  ⚡ {language === 'en' ? 'Practical Advice' : 'Lời khuyên Thực tế'}
                </h5>
                <p className="practical-advice-text" style={{ margin: 0, fontSize: '13px', lineHeight: '1.5', fontWeight: '500' }}>
                  {summaryObj.advice}
                </p>
              </div>

            </div>
          )}

          {/* AI Panel & Export Prompt Panel */}
          {drawnCards.length > 0 && !isDrawing && (
            <>
              <AiInterpretationPanel
                question={currentDrawnQuestion}
                drawnCards={drawnCards}
                spreadName={resolvedSpreadDisplayName}
                spreadPositions={spreadPositions}
                interpretationContext={t('context.' + interpretationContext, CONTEXTS.find(c => c.id === interpretationContext)?.name)}
                interpretationSummary={formattedSummaryText}
                getCardMeaning={getCardMeaning}
                readingId={activeReadingId}
                onSaveAiConversation={updateReadingData}
                savedConversation={savedConversation}
              />
              <PromptExporter
                question={currentDrawnQuestion}
                drawnCards={drawnCards}
                spreadName={resolvedSpreadDisplayName}
                spreadPositions={spreadPositions}
                interpretationContext={t('context.' + interpretationContext, CONTEXTS.find(c => c.id === interpretationContext)?.name)}
                interpretationSummary={formattedSummaryText}
                getCardMeaning={getCardMeaning}
              />
              <TarotReflectionCard
                readingId={activeReadingId}
                reading={{
                  id: activeReadingId,
                  reflectionNote: activeReflectionNote,
                  verificationStatus: activeVerificationStatus,
                  reflectionUpdatedAt: activeReflectionUpdatedAt,
                }}
                onSaveReflection={handleSaveReflection}
                language={language}
              />
            </>
          )}

          </div>
          )}

        </section>

        {/* Secondary Panels Below Draw Stage (Deck Pile, Weight Controls & History) */}
        {/* ── Full-Width Session History ── */}
        <section style={{ width: '100%', maxWidth: '1280px', margin: '28px auto 0' }}>
          <div className="glass-panel history-panel" style={{ width: '100%' }}>
            <div className="card-header-flex history-header-bar" style={{ borderBottom: '1px solid rgba(255,255,255,0.06)', paddingBottom: '10px', marginBottom: '14px', alignItems: 'center', flexWrap: 'wrap', gap: '10px' }}>
              <h3 className="settings-title" style={{ margin: 0 }}>
                {t('history.title', 'Lịch sử trải bài')}
                {isAuthenticated && history.length > 0 && ` (${history.length})`}
              </h3>
              <div className="history-header-actions" style={{ display: 'flex', flexWrap: 'wrap', alignItems: 'center', gap: '8px', minInlineSize: 0 }}>
                <button
                  type="button"
                  onClick={() => setIsInsightsModalOpen(true)}
                  className="history-insights-trigger-btn"
                >
                  <span aria-hidden="true">📊</span>
                  <span>{language === 'en' ? 'Personal Insights' : 'Thống kê bài cá nhân'}</span>
                </button>
                {isAuthenticated && history.length > 0 && (
                  <button
                    type="button"
                    onClick={() => setIsManageModalOpen(true)}
                    className="history-manage-trigger-btn"
                  >
                    <span aria-hidden="true">⚙️</span>
                    <span>{t('history.manage_btn', 'Quản lý lịch sử')}</span>
                  </button>
                )}
              </div>
            </div>

            {!isAuthenticated ? (
              <div
                style={{
                  background: 'var(--bg-panel)',
                  border: '1px dashed rgba(229, 193, 88, 0.35)',
                  borderRadius: 10,
                  padding: '20px 16px',
                  textAlign: 'center',
                  display: 'flex',
                  flexDirection: 'column',
                  alignItems: 'center',
                  gap: 10,
                }}
              >
                <span style={{ fontSize: '1.5rem' }}>🔒</span>
                <p
                  style={{
                    margin: 0,
                    fontSize: '0.85rem',
                    color: 'var(--text-muted)',
                    lineHeight: 1.4,
                  }}
                >
                  {t(
                    'history.guest_notice',
                    'Bạn cần phải đăng nhập để sử dụng tính năng lưu và quản lý lịch sử trải bài.'
                  )}
                </p>
                <button
                  onClick={login}
                  style={{
                    padding: '6px 16px',
                    background: 'linear-gradient(135deg, #e5c158 0%, #c5a059 100%)',
                    border: '1px solid rgba(229, 193, 88, 0.6)',
                    borderRadius: 8,
                    color: '#0f0622',
                    fontSize: '0.8rem',
                    fontWeight: 700,
                    cursor: 'pointer',
                    boxShadow: '0 4px 12px rgba(229, 193, 88, 0.35)',
                  }}
                >
                  🔑 {t('auth.login_now', 'Đăng nhập ngay')}
                </button>
              </div>
            ) : history.length === 0 ? (
              <p style={{ color: 'var(--text-muted)', fontSize: '13px', textAlign: 'center', margin: '20px 0' }}>
                {t('history.empty', 'Chưa có trải bài nào được ghi lại.')}
              </p>
            ) : (
              <div className="history-list">
                {history.slice(0, 5).map((item) => {
                  const histSpreadName = item.spreadId === 'custom' && item.spreadName
                    ? item.spreadName
                    : item.spreadId 
                      ? t('spread.name.' + item.spreadId, item.spreadName) 
                      : (item.spreadName === 'Tùy chỉnh' || item.spreadName === 'Custom' ? t('history.custom', 'Tùy chỉnh') : item.spreadName);
                  const isPhys = Boolean(item.physicalLogged || item.data?.physicalLogged);
                  const isFav = Boolean(item.data?.isFavorite);
                  return (
                    <div
                      key={item.id}
                      className={`history-item${isFav ? ' is-favorite' : ''}`}
                      role="button"
                      tabIndex={0}
                      onClick={() => handleSelectHistoryItem(item)}
                      onKeyDown={(e) => {
                        if (e.key === 'Enter' || e.key === ' ') {
                          e.preventDefault();
                          handleSelectHistoryItem(item);
                        }
                      }}
                      style={{ cursor: 'pointer' }}
                    >
                      <div className="history-meta">
                        <span className="history-meta-spread">
                          {isPhys ? '🃏 ' : ''}
                          {histSpreadName}
                          {isFav && (
                            <span
                              className="history-fav-pill"
                              aria-label={language === 'en' ? 'Favorite' : 'Yêu thích'}
                              title={language === 'en' ? 'Favorite' : 'Yêu thích'}
                            >
                              ★
                            </span>
                          )}
                        </span>
                        <span className="history-meta-time">{formatReadingTimestamp(item.timestamp || item.createdAt, language)}</span>
                      </div>
                      <p className="history-question">"{item.question}"</p>
                      <div className="history-cards-line">
                        {item.cards.map((cHist, idx) => {
                          const card = tarotCards.find(tc => tc.id === cHist.id);
                          const cardNameTrans = card ? card.name : cHist.name;
                          return (
                            <span
                              key={idx}
                              className={`history-card-mini-badge ${cHist.orientation === 'reversed' ? 'reversed' : ''}`}
                            >
                              {cardNameTrans} {cHist.orientation === 'reversed' ? '↓' : '↑'}
                            </span>
                          );
                        })}
                      </div>
                    </div>
                  );
                })}

                {history.length > 5 && (
                  <button
                    onClick={() => setIsManageModalOpen(true)}
                    style={{
                      width: '100%',
                      background: 'transparent',
                      border: '1px dashed rgba(229, 193, 88, 0.35)',
                      borderRadius: 8,
                      padding: '8px',
                      color: 'var(--gold-color)',
                      fontSize: '0.8rem',
                      fontWeight: 600,
                      cursor: 'pointer',
                      textAlign: 'center',
                      marginTop: 6,
                    }}
                  >
                    {t('history.view_more', `Xem tất cả ${history.length} lần trải bài ➔`)}
                  </button>
                )}
              </div>
            )}
          </div>

          {/* History Management Modal */}
          <HistoryManagementModal
            isOpen={isManageModalOpen}
            onClose={() => setIsManageModalOpen(false)}
            history={history}
            tarotCards={tarotCards}
            onSelect={handleSelectHistoryItem}
            onDeleteMultiple={deleteMultipleReadings}
            onClearAll={clearHistory}
            onUpdateReflection={handleSaveReflection}
            onUpdateFavorite={handleUpdateFavorite}
          />

          {/* Personal Tarot Reading Analytics Modal (Native <dialog>) */}
          <PersonalTarotInsightsModal
            isOpen={isInsightsModalOpen}
            onClose={() => setIsInsightsModalOpen(false)}
            history={history}
            tarotCards={tarotCards}
            language={language}
          />

        </section>
      </main>

      {/* Tap-to-learn Card Detail Modal */}
      <TarotLearnModal
        card={selectedModalCard}
        onClose={() => setSelectedModalCard(null)}
        language={language}
      />

      <AppFooter
        appId="tarot"
        showApps={false}
        colors={tarotTheme}
        tagline={t('footer.text', 'Tarot & AI Oracle App. Sử dụng bộ ảnh Rider-Waite-Smith Public Domain.')}
      />
      <SpiritualJournal
        key={user?.id || 'anonymous'}
        isOpen={isJournalOpen}
        onClose={() => setIsJournalOpen(false)}
        isAuthenticated={isAuthenticated}
        userId={user?.id}
        onLogin={login}
        currentApp="tarot"
      />

      <GuidedTour
        isOpen={showGuide}
        onClose={() => setShowGuide(false)}
        accentColor={tarotTheme.accent}
        language={language}
        title={language === 'en' ? 'TarotNow Quick Guide' : 'Hướng dẫn trải bài TarotNow'}
        steps={
          language === 'en'
            ? [
                {
                  id: 'tarot-mode',
                  selector: '.mode-switcher',
                  title: '1. Pick a draw mode',
                  body: 'Choose Random Draw, Manual Pick (tap cards yourself), or Physical Deck (enter cards you drew offline).',
                },
                {
                  id: 'tarot-setup',
                  selector: '[data-tour="tarot-setup"]',
                  title: '2. Enter your question & spread',
                  body: 'Type your question, pick a spread layout (1 card, 3 cards, Celtic Cross...) and lens, then click Draw Tarot Cards.',
                  fallbackNote: 'Switch to Random Draw tab to enter your question and spread.',
                },
                {
                  id: 'tarot-result',
                  selector: '[data-tour="tarot-result"]',
                  title: '3. Flip 3D cards & tap for meanings',
                  body: 'Your drawn cards appear here with positions and Elemental Dignities. Click any card to inspect full upright/reversed meanings.',
                  fallbackNote: 'After drawing cards, the 3D spread layout appears here.',
                },
                {
                  id: 'tarot-export',
                  selector: '[data-tour="tarot-export"]',
                  badge: '⭐ Recommended',
                  title: '4. Copy Prompt for AI (Best with Google Gemini)',
                  body: 'Scroll down to "Export Data for AI" and click "Copy Prompt for AI (Gemini)" — unlocked free for all users!',
                  tip: 'Paste the copied prompt into Google Gemini for deep, holistic card synthesis.',
                  ctaLink: { label: 'Open Google Gemini', href: 'https://gemini.google.com/' },
                  fallbackNote: 'After drawing cards, scroll down to the Export panel to copy your AI prompt.',
                },
                {
                  id: 'tarot-ai',
                  selector: '[data-tour="tarot-ai"]',
                  badge: 'Reference only',
                  title: '5. Built-in AI panel notice',
                  body: 'The built-in AI button is currently unstable and for reference only. Prefer copying the prompt in Step 4 into Google Gemini.',
                  fallbackNote: 'After drawing cards, prefer the Copy Prompt box over the built-in AI button.',
                },
              ]
            : [
                {
                  id: 'tarot-mode',
                  selector: '.mode-switcher',
                  title: '1. Chọn kiểu rút bài',
                  body: 'Chọn Rút Ngẫu Nhiên, Chọn Tay trực quan, hoặc Nhập bài ngoài đời nếu bạn tự trải bộ bài thật.',
                },
                {
                  id: 'tarot-setup',
                  selector: '[data-tour="tarot-setup"]',
                  title: '2. Nhập câu hỏi & chọn sơ đồ trải bài',
                  body: 'Nhập câu hỏi của bạn, chọn trải bài (1 lá, 3 lá, Celtic Cross...) và bấm nút "RÚT BÀI TAROT" ở bên dưới.',
                  fallbackNote: 'Chọn tab "Rút Ngẫu Nhiên" để nhập câu hỏi và bấm rút bài.',
                },
                {
                  id: 'tarot-result',
                  selector: '[data-tour="tarot-result"]',
                  title: '3. Xem lá bài 3D & Tương tác nguyên tố',
                  body: 'Chạm vào từng lá bài để xem chi tiết ý nghĩa xuôi/ngược và xem phân tích Tương tác Nguyên tố ngay phía dưới.',
                  fallbackNote: 'Sau khi rút bài, kết quả các lá bài sẽ hiện tại đây.',
                },
                {
                  id: 'tarot-export',
                  selector: '[data-tour="tarot-export"]',
                  badge: '⭐ Quan trọng nhất',
                  title: '4. Copy Prompt cho AI (Khuyên dùng Gemini)',
                  body: 'Cuộn xuống hộp "Xuất dữ liệu luận giải cho AI", chọn kiểu luận giải & bấm "✨ Copy Prompt cho AI (Gemini)" — miễn phí cho mọi người dùng!',
                  tip: '💡 Mẹo chuẩn nhất: Dán thẳng prompt vừa copy vào Google Gemini để AI liên kết toàn bộ lá bài và vị trí sâu sắc nhất.',
                  ctaLink: { label: 'Mở Google Gemini', href: 'https://gemini.google.com/' },
                  fallbackNote: 'Sau khi rút bài, cuộn xuống hộp Xuất dữ liệu ở cuối trang để copy prompt sang Google Gemini.',
                },
                {
                  id: 'tarot-ai',
                  selector: '[data-tour="tarot-ai"]',
                  badge: 'Chỉ tham khảo',
                  title: '5. Lưu ý về nút AI luận giải trực tiếp',
                  body: 'Tính năng AI luận giải tích hợp tại đây hiện chưa hoạt động thật sự tốt và chỉ mang tính tham khảo. Hãy ưu tiên copy prompt ở bước 4 sang Google Gemini.',
                  fallbackNote: 'Khi xem kết quả trải bài, ưu tiên mục Copy Prompt thay cho AI trực tiếp.',
                },
              ]
        }
      />
    </>
  );
}

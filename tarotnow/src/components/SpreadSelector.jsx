import React, { useState } from 'react';
import { SPREADS } from '../utils/tarotLogic';
import { useLanguage } from '../context/LanguageContext';

const CATEGORIES = [
  { id: 'all',          label: 'Tất cả',       labelEn: 'All',          icon: '✨' },
  { id: 'tet',          label: 'Tết 2027',      labelEn: 'Lunar New Year', icon: '🧧' },
  { id: 'quick',        label: 'Nhanh',         labelEn: 'Quick',        icon: '⚡' },
  { id: 'classic',      label: 'Kinh điển',     labelEn: 'Classic',      icon: '🏛️' },
  { id: 'decision',     label: 'Quyết định',    labelEn: 'Decision',     icon: '🎯' },
  { id: 'relationship', label: 'Tình cảm',      labelEn: 'Love',         icon: '💑' },
  { id: 'career',       label: 'Sự nghiệp',     labelEn: 'Career',       icon: '💼' },
  { id: 'insight',      label: 'Nội tâm',       labelEn: 'Insight',      icon: '💡' },
  { id: 'custom',       label: 'Tùy chỉnh',     labelEn: 'Custom',       icon: '🎨' },
];

export default function SpreadSelector({
  activeSpread,
  onSpreadChange,
  disabled,
  customSpreadTitle = '',
  customPositions = [],
  customCount = 3,
}) {
  const { language } = useLanguage();
  const [activeCategory, setActiveCategory] = useState('all');
  const [isOpen, setIsOpen] = useState(false);

  const currentSpread = SPREADS.find(s => s.id === activeSpread) || SPREADS[0];
  const isCustomActive = currentSpread.id === 'custom';
  const summaryTitle = isCustomActive && customSpreadTitle.trim()
    ? customSpreadTitle.trim()
    : currentSpread.name.replace(/^\d+\s*Lá\s*—\s*/i, '');
  const displayCount = isCustomActive ? (customCount || currentSpread.count) : currentSpread.count;
  const activePositionsPreview = isCustomActive
    ? (Array.isArray(customPositions) ? customPositions.map(p => (p || '').trim()).filter(Boolean) : [])
    : currentSpread.positions;
  const filteredSpreads = activeCategory === 'all'
    ? SPREADS
    : SPREADS.filter(s => (s.category || 'classic') === activeCategory);

  const handleSelect = (spreadId) => {
    onSpreadChange(spreadId);
    setIsOpen(false);
  };

  return (
    <div className="spread-selector-wrapper" style={{ position: 'relative' }}>
      <style>{`
        @media (max-width: 480px) {
          .spread-selector-row-title {
            display: -webkit-box !important;
            -webkit-line-clamp: 2 !important;
            -webkit-box-orient: vertical !important;
            overflow: hidden !important;
          }
        }
        .spread-selector-trigger {
          width: 100%;
          display: flex;
          align-items: center;
          gap: 10px;
          background: rgba(229,193,88,0.06);
          border: 1px solid rgba(229,193,88,0.2);
          border-radius: 10px;
          padding: 10px 14px;
          color: var(--text-primary);
          font-family: 'Inter', sans-serif;
          font-size: 14px;
          transition: all 0.2s;
          text-align: left;
        }
        .spread-selector-trigger.is-open {
          border-color: rgba(229,193,88,0.6);
        }
        [data-theme="light"] .spread-selector-trigger {
          background: #ffffff;
          border-color: rgba(164,120,18,0.28);
          color: var(--text-primary);
        }
        .spread-selector-dropdown {
          position: absolute;
          top: calc(100% + 8px);
          left: 0;
          right: 0;
          z-index: 99;
          background: rgba(18, 14, 35, 0.98);
          border: 1px solid rgba(229,193,88,0.25);
          border-radius: 14px;
          box-shadow: 0 16px 60px rgba(0,0,0,0.7), 0 0 0 1px rgba(229,193,88,0.08);
          backdrop-filter: blur(20px);
          overflow: hidden;
        }
        [data-theme="light"] .spread-selector-dropdown {
          background: #ffffff;
          border-color: rgba(164,120,18,0.28);
          box-shadow: 0 16px 45px rgba(42, 31, 61, 0.12), 0 0 0 1px rgba(164,120,18,0.12);
        }
        [data-theme="light"] .spread-selector-tab:not(.active) {
          background: rgba(164, 120, 18, 0.05) !important;
          color: var(--text-muted) !important;
        }
        [data-theme="light"] .spread-selector-row:hover:not(.active) {
          background: rgba(164, 120, 18, 0.06) !important;
        }
      `}</style>
      <button
        type="button"
        onClick={() => !disabled && setIsOpen(!isOpen)}
        disabled={disabled}
        className={`spread-selector-trigger${isOpen ? ' is-open' : ''}`}
        style={{
          cursor: disabled ? 'not-allowed' : 'pointer',
          opacity: disabled ? 0.6 : 1,
        }}
      >
        <span style={{ fontSize: '20px', lineHeight: 1 }}>{currentSpread.icon || '🃏'}</span>
        <div style={{ flexGrow: 1, minWidth: 0 }}>
          <div style={{
            fontWeight: 600,
            color: 'var(--gold-color)',
            fontSize: '13px',
            lineHeight: 1.35,
            overflow: 'hidden',
            textOverflow: 'ellipsis',
            whiteSpace: 'nowrap',
          }}>
            {summaryTitle}
          </div>
          <div style={{
            fontSize: '11px',
            color: 'var(--text-muted)',
            marginTop: '2px',
            lineHeight: 1.35,
            overflow: 'hidden',
            textOverflow: 'ellipsis',
            whiteSpace: 'nowrap',
          }}>
            {displayCount} {language === 'en' ? 'card(s)' : 'lá'} · {activePositionsPreview.length > 0 ? activePositionsPreview.slice(0, 2).join(' · ') + (activePositionsPreview.length > 2 ? '...' : '') : (language === 'en' ? 'Custom roles' : 'Đặt tên từng vị trí')}
          </div>
        </div>
        <span style={{
          fontSize: '12px',
          color: 'var(--text-muted)',
          transform: isOpen ? 'rotate(180deg)' : 'none',
          transition: 'transform 0.2s',
          flexShrink: 0,
        }}>▼</span>
      </button>

      {isOpen && (
        <>
          <div style={{ position: 'fixed', inset: 0, zIndex: 98 }} onClick={() => setIsOpen(false)} />
          <div className="spread-selector-dropdown">
            {/* Category tabs */}
            <div style={{
              display: 'flex',
              gap: '2px',
              overflowX: 'auto',
              padding: '12px 12px 8px',
              scrollbarWidth: 'none',
              borderBottom: '1px solid rgba(255,255,255,0.05)',
            }}>
              {CATEGORIES.map(cat => (
                <button
                  key={cat.id}
                  type="button"
                  onClick={() => setActiveCategory(cat.id)}
                  className={`spread-selector-tab${activeCategory === cat.id ? ' active' : ''}`}
                  style={{
                    flexShrink: 0,
                    padding: '5px 12px',
                    borderRadius: '20px',
                    border: 'none',
                    cursor: 'pointer',
                    fontSize: '11px',
                    fontWeight: 600,
                    fontFamily: "'Inter', sans-serif",
                    transition: 'all 0.15s',
                    background: activeCategory === cat.id ? 'rgba(229,193,88,0.18)' : 'rgba(255,255,255,0.04)',
                    color: activeCategory === cat.id ? 'var(--gold-color)' : 'var(--text-muted)',
                    whiteSpace: 'nowrap',
                  }}
                >
                  {cat.icon} {language === 'en' ? cat.labelEn : cat.label}
                </button>
              ))}
            </div>

            {/* Spread list */}
            <div style={{
              maxHeight: '340px',
              overflowY: 'auto',
              padding: '8px',
              scrollbarWidth: 'thin',
              scrollbarColor: 'rgba(229,193,88,0.2) transparent',
            }}>
              {filteredSpreads.map(spread => {
                const isActive = spread.id === activeSpread;
                return (
                  <button
                    key={spread.id}
                    type="button"
                    onClick={() => handleSelect(spread.id)}
                    className={`spread-selector-row${isActive ? ' active' : ''}`}
                    style={{
                      width: '100%',
                      display: 'flex',
                      alignItems: 'flex-start',
                      gap: '12px',
                      padding: '10px 12px',
                      border: 'none',
                      borderRadius: '10px',
                      cursor: 'pointer',
                      textAlign: 'left',
                      fontFamily: "'Inter', sans-serif",
                      transition: 'all 0.15s',
                      background: isActive ? 'rgba(229,193,88,0.12)' : 'transparent',
                      marginBottom: '2px',
                    }}
                    onMouseEnter={(e) => { if (!isActive) e.currentTarget.style.background = 'rgba(255,255,255,0.04)'; }}
                    onMouseLeave={(e) => { if (!isActive) e.currentTarget.style.background = 'transparent'; }}
                  >
                    <div style={{
                      width: '36px',
                      height: '36px',
                      borderRadius: '10px',
                      background: isActive ? 'rgba(229,193,88,0.18)' : 'rgba(255,255,255,0.05)',
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'center',
                      fontSize: '18px',
                      flexShrink: 0,
                      border: isActive ? '1px solid rgba(229,193,88,0.35)' : '1px solid rgba(255,255,255,0.06)',
                    }}>
                      {spread.icon || '🃏'}
                    </div>
                    <div style={{ flexGrow: 1, minWidth: 0 }}>
                      <div style={{ display: 'flex', alignItems: 'flex-start', justifyContent: 'space-between', gap: '8px', marginBottom: '2px' }}>
                        <span
                          className="spread-selector-row-title"
                          title={spread.name}
                          style={{
                            flex: '1 1 auto',
                            minWidth: 0,
                            fontSize: '13px',
                            fontWeight: 600,
                            color: isActive ? 'var(--gold-color)' : 'var(--text-primary)',
                            lineHeight: 1.35,
                          }}
                        >
                          {spread.name}
                        </span>
                        <span style={{
                          flexShrink: 0,
                          fontSize: '10px',
                          background: 'rgba(229,193,88,0.1)',
                          color: 'var(--gold-color)',
                          border: '1px solid rgba(229,193,88,0.2)',
                          borderRadius: '10px',
                          padding: '1px 8px',
                          fontWeight: 600,
                        }}>
                          {spread.count} {language === 'en' ? 'card' : 'lá'}
                        </span>
                      </div>
                      {spread.description && (
                        <div style={{
                          fontSize: '11px',
                          color: 'var(--text-muted)',
                          lineHeight: '1.4',
                          overflow: 'hidden',
                          display: '-webkit-box',
                          WebkitLineClamp: 2,
                          WebkitBoxOrient: 'vertical',
                        }}>
                          {spread.description}
                        </div>
                      )}
                    </div>
                    {isActive && <span style={{ color: 'var(--gold-color)', fontSize: '14px', flexShrink: 0, marginTop: '2px' }}>✓</span>}
                  </button>
                );
              })}
            </div>

            {/* Dedicated Custom Spread Position Designer CTA */}
            <div style={{
              padding: '8px 10px 10px',
              borderTop: '1px solid rgba(229,193,88,0.16)',
              background: 'rgba(229,193,88,0.04)',
            }}>
              <button
                type="button"
                onClick={() => handleSelect('custom')}
                style={{
                  width: '100%',
                  minBlockSize: '38px',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  gap: '8px',
                  padding: '8px 12px',
                  borderRadius: '9px',
                  border: '1px dashed rgba(229,193,88,0.45)',
                  background: activeSpread === 'custom' ? 'rgba(229,193,88,0.16)' : 'transparent',
                  color: 'var(--gold-color)',
                  fontSize: '12.5px',
                  fontWeight: 600,
                  cursor: 'pointer',
                  fontFamily: "'Inter', sans-serif",
                }}
              >
                <span aria-hidden="true">🎨</span>
                <span>
                  {language === 'en'
                    ? 'Design Custom Position Layout'
                    : 'Thiết kế sơ đồ vị trí riêng'}
                </span>
              </button>
            </div>
          </div>
        </>
      )}
    </div>
  );
}

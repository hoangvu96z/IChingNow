import React, { useState, useEffect, useRef } from 'react';
import HuyenHocLogo from './HuyenHocLogo.jsx';
import SharedAuthUserBadge from './AuthUserBadge.jsx';
import { getAppLink } from '../utils/appLinks.mjs';

export const ECOSYSTEM_NAV_ITEMS = [
  { id: 'hero', label: 'Trang Chủ', type: 'section', hash: '' },
  { id: 'tet', label: '🧧 Tết 2027', type: 'section', hash: '#tet-2027', festive: true },
  { id: 'apps', label: 'Ứng Dụng', type: 'section', hash: '#apps-section' },
  { id: 'library', label: 'Thư Viện', type: 'section', hash: '#library-section' },
  { id: 'blog', label: 'Blog Huyền Học', type: 'section', hash: '#blog-section' },
  { id: 'tuvi', label: 'Tử Vi', href: '/tuvi/', type: 'app' },
  { id: 'iching', label: 'Kinh Dịch', href: '/kinhdich/', type: 'app' },
  { id: 'tarot', label: 'Tarot', href: '/tarot/', type: 'app' },
  { id: 'spiritnow', label: 'SpiritNow', href: '/spiritnow/', type: 'app' },
  { id: 'talk', label: 'Liên Hệ', href: '/talk/', type: 'app' },
];

function resolveAppHref(path) {
  return getAppLink(
    path,
    { DEV: import.meta.env.DEV },
    typeof window !== 'undefined' ? window.location : null,
  );
}

/**
 * ============================================================
 * Shared AppHeader — used by IChingNow, TarotNow, TuViNow
 * ============================================================
 *
 * Props:
 *   appId: 'iching' | 'tarot' | 'tuvi'
 *     Identifies which app is currently active (highlights it in the apps dropdown).
 *
 *   colors: {
 *     bg, accent, accentSoft, accentHover, text, textMuted, border, drawerBg, titleFont
 *   }
 *   Import from shared/src/themes/iching|tarot|tuvi.js
 *
 *   logo: ReactNode       — logo element on the left
 *   title: string         — app name
 *   subtitle: string      — tagline shown under title
 *   onLogoClick: fn       — click brand → reset/home
 *
 *   useAuthHook: fn       — pass useAuth from app's AuthContext.jsx
 *
 *   primaryAction: ReactNode
 *     e.g. "Lập quẻ mới" / "Rút bài mới" / "Lập lá số mới" button
 *
 *   onLanguageToggle: fn  — optional
 *   languageLabel: string — optional
 *
 *   themeToggle: ReactNode — optional, e.g. TuViNow's light/dark switch
 */

// ─── Apps registry ─────────────────────────────────────────────────────────
const APPS = [
  {
    id: 'home',
    icon: '🏮',
    name: 'HuyenHocApp',
    tagline: 'Trang Chủ & Blog Huyền Học',
    url: '/home/',
    color: '#e4b44c',
  },
  {
    id: 'spiritnow',
    icon: '✨',
    name: 'SpiritNow',
    tagline: 'Tổng quan hệ sinh thái',
    url: '/spiritnow/',
    color: '#c88b32',
  },
  {
    id: 'iching',
    icon: '☯️',
    name: 'IChingNow',
    tagline: 'Lập Quẻ Kinh Dịch',
    url: '/kinhdich/',
    color: '#d4a017',
  },
  {
    id: 'tarot',
    icon: '🃏',
    name: 'TarotNow',
    tagline: 'Trải Bài Tarot & AI',
    url: '/tarot/',
    color: '#e4b44c',
  },
  {
    id: 'tuvi',
    icon: '🔮',
    name: 'TuViNow',
    tagline: 'Tử Vi Đẩu Số',
    url: '/tuvi/',
    color: '#58c49b',
  },
  {
    id: 'talkwithme',
    icon: '💬',
    name: 'TalkWithMe',
    tagline: 'Liên Hệ & Góp Ý',
    url: '/talk/',
    color: '#df7a57',
  },
  {
    id: 'notenow',
    icon: '📝',
    name: 'NoteNow',
    tagline: 'Ghi Chú Đa Năng',
    url: '/note/',
    color: '#73b888',
  },
];

// ─── Apps Dropdown ──────────────────────────────────────────────────────────
export function AppsDropdown({ appId = 'iching', colors = {}, label, chooseLabel, currentLabel }) {
  const [open, setOpen] = useState(false);
  const ref = useRef(null);

  const c = {
    accent: colors?.accent || '#10b981',
    accentSoft: colors?.accentSoft || 'rgba(16, 185, 129, 0.14)',
    border: colors?.border || 'rgba(255, 255, 255, 0.15)',
    textMuted: colors?.textMuted || 'rgba(255, 255, 255, 0.6)',
    dropdownBg: colors?.dropdownBg || 'var(--bg-card, #12121e)',
    dropdownBorder: colors?.dropdownBorder || 'var(--border, rgba(255, 255, 255, 0.12))',
    dropdownItemText: colors?.dropdownItemText || 'var(--text-primary, rgba(255, 255, 255, 0.92))',
    dropdownItemSub: colors?.dropdownItemSub || 'var(--text-muted, rgba(255, 255, 255, 0.65))',
    dropdownHeader: colors?.dropdownHeader || 'var(--text-muted, rgba(255, 255, 255, 0.6))',
    dropdownArrow: colors?.dropdownArrow || colors?.accent || 'var(--text-primary, rgba(255, 255, 255, 0.85))',
    hoverBg: colors?.hoverBg || 'var(--bg-card-hover, rgba(255, 255, 255, 0.08))',
    ...colors,
  };

  useEffect(() => {
    function handleOutside(e) {
      if (ref.current && !ref.current.contains(e.target)) setOpen(false);
    }
    if (open) document.addEventListener('mousedown', handleOutside);
    return () => document.removeEventListener('mousedown', handleOutside);
  }, [open]);

  useEffect(() => {
    function handleKey(e) {
      if (e.key === 'Escape') setOpen(false);
    }
    document.addEventListener('keydown', handleKey);
    return () => document.removeEventListener('keydown', handleKey);
  }, []);

  return (
    <div ref={ref} className="apps-dropdown-wrap" style={{ position: 'relative' }}>
      <style>{`
        @media (max-width: 480px) {
          .apps-dropdown-menu {
            position: fixed !important;
            top: 56px !important;
            left: 8px !important;
            right: 8px !important;
            width: auto !important;
            min-width: 0 !important;
            max-width: calc(100vw - 16px) !important;
            box-sizing: border-box !important;
          }
        }
      `}</style>
      <button
        id="apps-dropdown-btn"
        onClick={() => setOpen(v => !v)}
        style={{
          display: 'flex',
          alignItems: 'center',
          gap: 6,
          background: open ? c.accentSoft : 'transparent',
          border: `1px solid ${open ? c.accent : c.border}`,
          borderRadius: 8,
          color: open ? c.accent : c.textMuted,
          padding: '6px 12px',
          cursor: 'pointer',
          fontSize: '0.8125rem',
          fontWeight: 600,
          fontFamily: 'inherit',
          transition: 'all 0.2s',
          whiteSpace: 'nowrap',
        }}
        onMouseEnter={e => {
          if (!open) {
            e.currentTarget.style.color = c.accent;
            e.currentTarget.style.borderColor = c.accent;
            e.currentTarget.style.background = c.accentSoft;
          }
        }}
        onMouseLeave={e => {
          if (!open) {
            e.currentTarget.style.color = c.textMuted;
            e.currentTarget.style.borderColor = c.border;
            e.currentTarget.style.background = 'transparent';
          }
        }}
        aria-expanded={open}
        aria-haspopup="true"
      >
        <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
          <rect x="3" y="3" width="7" height="7" rx="1" />
          <rect x="14" y="3" width="7" height="7" rx="1" />
          <rect x="3" y="14" width="7" height="7" rx="1" />
          <rect x="14" y="14" width="7" height="7" rx="1" />
        </svg>
        {label || 'Ứng Dụng'}
        <svg width="12" height="12" viewBox="0 0 12 12" fill="none"
          style={{ transition: 'transform 0.2s', transform: open ? 'rotate(180deg)' : 'none' }}
        >
          <path d="M2 4l4 4 4-4" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" />
        </svg>
      </button>

      {open && (
        <div
          className="apps-dropdown-menu"
          style={{
            position: 'absolute',
            top: 'calc(100% + 8px)',
            right: 0,
            background: c.dropdownBg,
            border: `1px solid ${c.dropdownBorder}`,
            borderRadius: 14,
            padding: 8,
            minWidth: 240,
            maxWidth: 'calc(100vw - 16px)',
            boxSizing: 'border-box',
            boxShadow: '0 20px 50px rgba(0,0,0,0.6)',
            zIndex: 2000,
          }}
        >
          <div style={{
            padding: '6px 12px 8px',
            fontSize: '0.7rem',
            fontWeight: 700,
            color: c.dropdownHeader,
            letterSpacing: '0.12em',
            textTransform: 'uppercase',
          }}>
            {chooseLabel || 'Chọn Ứng Dụng'}
          </div>

          {APPS.map(app => {
            const isActive = app.id === appId;
            return isActive ? (
              <div
                key={app.id}
                style={{
                  display: 'flex', alignItems: 'center', gap: 12,
                  padding: '10px 12px',
                  borderRadius: 10,
                  background: `rgba(${hexToRgb(app.color)}, 0.12)`,
                  border: `1px solid rgba(${hexToRgb(app.color)}, 0.3)`,
                  marginBottom: 4,
                  cursor: 'default',
                }}
              >
                <span style={{ fontSize: '1.25rem', lineHeight: 1, flexShrink: 0 }}>{app.icon}</span>
                <div style={{ flex: 1, minWidth: 0 }}>
                  <div style={{
                    fontSize: '0.875rem', fontWeight: 700, color: app.color,
                    display: 'flex', alignItems: 'center', gap: 6,
                  }}>
                    {app.name}
                    <span style={{
                      fontSize: '0.6rem', background: app.color, color: '#000',
                      padding: '1px 6px', borderRadius: 20, fontWeight: 800, lineHeight: 1.6,
                      whiteSpace: 'nowrap', flexShrink: 0,
                    }}>{currentLabel || 'ĐANG DÙNG'}</span>
                  </div>
                  <div style={{ fontSize: '0.75rem', color: c.dropdownItemSub, marginTop: 1 }}>
                    {app.tagline}
                  </div>
                </div>
              </div>
            ) : (
              <a
                key={app.id}
                href={getAppLink(app.url, { DEV: import.meta.env.DEV }, typeof window !== 'undefined' ? window.location : null)}
                onClick={() => setOpen(false)}
                style={{
                  display: 'flex', alignItems: 'center', gap: 12,
                  padding: '10px 12px',
                  borderRadius: 10,
                  marginBottom: 4,
                  color: c.dropdownItemText,
                  textDecoration: 'none',
                  transition: 'background 0.15s',
                  cursor: 'pointer',
                }}
                onMouseEnter={e => e.currentTarget.style.background = c.hoverBg}
                onMouseLeave={e => e.currentTarget.style.background = 'transparent'}
              >
                <span style={{ fontSize: '1.25rem', lineHeight: 1, flexShrink: 0 }}>{app.icon}</span>
                <div style={{ flex: 1, minWidth: 0 }}>
                  <div style={{ fontSize: '0.875rem', fontWeight: 600, color: c.dropdownItemText }}>
                    {app.name}
                  </div>
                  <div style={{ fontSize: '0.75rem', color: c.dropdownItemSub, marginTop: 1 }}>
                    {app.tagline}
                  </div>
                </div>
                <svg
                  className="apps-dropdown-arrow"
                  width="15"
                  height="15"
                  viewBox="0 0 24 24"
                  fill="none"
                  stroke={c.dropdownArrow}
                  strokeWidth="2.2"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  style={{ color: c.dropdownArrow, opacity: 0.85, flexShrink: 0 }}
                >
                  <path d="M5 12h14M12 5l7 7-7 7" />
                </svg>
              </a>
            );
          })}
        </div>
      )}
    </div>
  );
}

// Helper: hex color "#rrggbb" → "r,g,b"
function hexToRgb(hex) {
  const result = /^#?([a-f\d]{2})([a-f\d]{2})([a-f\d]{2})$/i.exec(hex);
  return result
    ? `${parseInt(result[1], 16)},${parseInt(result[2], 16)},${parseInt(result[3], 16)}`
    : '255,255,255';
}

// ─── Main AppHeader ─────────────────────────────────────────────────────────
export default function AppHeader({
  appId = 'iching',
  logo,
  title,
  subtitle,
  onLogoClick,
  useAuthHook,
  primaryAction,
  onLanguageToggle,
  languageLabel,
  themeToggle,
  onOpenJournal,
  onOpenGuide,
  guideLabel = 'Hướng dẫn',
}) {
  const [drawerOpen, setDrawerOpen] = useState(false);
  const drawerRef = useRef(null);
  const hamburgerRef = useRef(null);
  const homeHref = resolveAppHref('/home/');

  // Close drawer on outside click
  useEffect(() => {
    function handleClick(e) {
      if (
        drawerRef.current &&
        !drawerRef.current.contains(e.target) &&
        (!hamburgerRef.current || !hamburgerRef.current.contains(e.target))
      ) {
        setDrawerOpen(false);
      }
    }
    if (drawerOpen) document.addEventListener('mousedown', handleClick);
    return () => document.removeEventListener('mousedown', handleClick);
  }, [drawerOpen]);

  // Close drawer on ESC
  useEffect(() => {
    function handleKey(e) {
      if (e.key === 'Escape') setDrawerOpen(false);
    }
    document.addEventListener('keydown', handleKey);
    return () => document.removeEventListener('keydown', handleKey);
  }, []);

  const subappContent = (
    <>
      {logo && <span className="hh-subapp-logo" aria-hidden="true">{logo}</span>}
      {title && <span className="hh-subapp-title">{title}</span>}
      {subtitle && <span className="hh-subapp-subtitle">· {subtitle}</span>}
    </>
  );

  const hasMobileActions = Boolean(onOpenGuide || onOpenJournal || onLanguageToggle || primaryAction);

  return (
    <header className="hh-header">
      {/* Tier 1: Warm Utility Bar (HuyenHocApp Seal + Sub-App Brand + Actions + SSO Auth) */}
      <div className="hh-utility-strip">
        <div className="hh-container hh-utility-inner">
          <div className="hh-brand-stack">
            <a
              href={homeHref}
              className="hh-brand-link"
              aria-label="HuyenHocApp — Trang chủ"
            >
              <HuyenHocLogo
                size={32}
                showWordmark
                subtitle="Huyền Học Thực Hành"
              />
            </a>

            {(title || logo) && (
              onLogoClick ? (
                <button
                  type="button"
                  className="hh-subapp-brand"
                  onClick={() => {
                    setDrawerOpen(false);
                    onLogoClick();
                  }}
                  title={title}
                >
                  {subappContent}
                </button>
              ) : (
                <div className="hh-subapp-brand" title={title}>
                  {subappContent}
                </div>
              )
            )}
          </div>

          <div className="hh-utility-actions">
            <div className="hh-desktop-only">
              {onOpenGuide && (
                <button
                  type="button"
                  id="btn-app-guide"
                  className="hh-utility-btn"
                  onClick={onOpenGuide}
                  aria-label={guideLabel}
                  title={guideLabel}
                >
                  ❓ {guideLabel}
                </button>
              )}

              {onOpenJournal && (
                <button
                  type="button"
                  className="hh-utility-btn"
                  onClick={onOpenJournal}
                >
                  📓 Nhật ký
                </button>
              )}

              {onLanguageToggle && (
                <button
                  type="button"
                  className="hh-utility-btn"
                  onClick={onLanguageToggle}
                  style={{ fontFamily: 'monospace' }}
                >
                  {languageLabel}
                </button>
              )}

              {primaryAction}
            </div>

            {themeToggle}

            {useAuthHook && (
              <div className="hh-auth-slot">
                <SharedAuthUserBadge
                  useAuthHook={useAuthHook}
                  accentColor="#9f6128"
                  textColor="var(--sn-text, #2b1b12)"
                  borderColor="var(--sn-border-strong, rgba(184, 130, 26, 0.36))"
                  bgColor="var(--sn-gold-soft, rgba(184, 130, 26, 0.12))"
                  hoverBg="var(--sn-gold-hover, rgba(184, 130, 26, 0.2))"
                />
              </div>
            )}

            <button
              ref={hamburgerRef}
              type="button"
              className="hh-mobile-menu-btn"
              onClick={() => setDrawerOpen((o) => !o)}
              aria-label="Mở menu điều hướng"
              aria-expanded={drawerOpen}
            >
              <span aria-hidden="true">{drawerOpen ? '✕' : '☰'}</span>
            </button>
          </div>
        </div>
      </div>

      {/* Tier 2: Warm Bronze-Gold Gradient Primary Navigation Bar */}
      <nav className="hh-primary-nav" aria-label="Điều hướng chính HuyenHocApp">
        <div className="hh-container hh-nav-inner">
          <ul className="hh-nav-list">
            {ECOSYSTEM_NAV_ITEMS.map((item) => {
              if (item.type === 'section') {
                return (
                  <li key={item.id}>
                    <a className={`hh-nav-link${item.festive ? ' hh-nav-tet' : ''}`} href={`${homeHref}${item.hash}`}>
                      {item.label}
                    </a>
                  </li>
                );
              }
              const isActive = appId === item.id;
              return (
                <li key={item.id}>
                  <a
                    className={`hh-nav-link ${isActive ? 'is-active' : 'hh-nav-external'}`}
                    href={resolveAppHref(item.href)}
                    aria-current={isActive ? 'page' : undefined}
                  >
                    <span>{item.label}</span>
                    {!isActive && <span className="hh-nav-arrow" aria-hidden="true">↗</span>}
                  </a>
                </li>
              );
            })}
          </ul>

          <span className="hh-nav-motto">
            Tri thức cổ truyền · Thực hành tỉnh thức
          </span>
        </div>
      </nav>

      {/* Mobile Nav Drawer */}
      {drawerOpen && (
        <div ref={drawerRef} className="hh-mobile-drawer">
          <div className="hh-container hh-mobile-drawer-list">
            {ECOSYSTEM_NAV_ITEMS.map((item) => {
              if (item.type === 'section') {
                return (
                  <a
                    key={item.id}
                    className={`hh-mobile-link${item.festive ? ' hh-mobile-tet' : ''}`}
                    href={`${homeHref}${item.hash}`}
                    onClick={() => setDrawerOpen(false)}
                  >
                    {item.label}
                  </a>
                );
              }
              const isActive = appId === item.id;
              return (
                <a
                  key={item.id}
                  className={`hh-mobile-link ${isActive ? 'is-active' : ''}`}
                  href={resolveAppHref(item.href)}
                  aria-current={isActive ? 'page' : undefined}
                  onClick={() => setDrawerOpen(false)}
                >
                  {item.label}{!isActive ? ' ↗' : ''}
                </a>
              );
            })}

            {hasMobileActions && (
              <div className="hh-mobile-actions">
                {onOpenGuide && (
                  <button
                    type="button"
                    id="btn-app-guide-mobile"
                    className="hh-utility-btn"
                    onClick={() => {
                      setDrawerOpen(false);
                      onOpenGuide();
                    }}
                  >
                    ❓ {guideLabel}
                  </button>
                )}

                {onOpenJournal && (
                  <button
                    type="button"
                    className="hh-utility-btn"
                    onClick={() => {
                      setDrawerOpen(false);
                      onOpenJournal();
                    }}
                  >
                    📓 Nhật ký chiêm nghiệm
                  </button>
                )}

                {onLanguageToggle && (
                  <button
                    type="button"
                    className="hh-utility-btn"
                    onClick={() => {
                      onLanguageToggle();
                      setDrawerOpen(false);
                    }}
                  >
                    {languageLabel}
                  </button>
                )}

                {primaryAction && (
                  <div onClick={() => setDrawerOpen(false)}>{primaryAction}</div>
                )}
              </div>
            )}
          </div>
        </div>
      )}
    </header>
  );
}

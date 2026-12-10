import React, { useState } from 'react';
import HuyenHocLogo from '@shared/components/HuyenHocLogo.jsx';
import { ECOSYSTEM_NAV_ITEMS } from '@shared/components/AppHeader.jsx';
import SharedAuthUserBadge from '@shared/components/AuthUserBadge.jsx';
import { useAuth } from '@shared/context/AuthContext.jsx';
import { getAppLink } from '@shared/utils/appLinks.mjs';

function resolveHref(path) {
  return getAppLink(
    path,
    { DEV: import.meta.env.DEV },
    typeof window !== 'undefined' ? window.location : null,
  );
}

export default function HomeHeader({
  theme,
  onToggleTheme,
  activeSection,
  onNavigateSection,
}) {
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const isLight = theme !== 'dark';

  const handleNavClick = (sectionId) => {
    setMobileMenuOpen(false);
    onNavigateSection?.(sectionId);
  };

  return (
    <header className="hh-header">
      {/* Tier 1: Warm Utility Bar (Brand Seal + Theme + App Switcher + SSO Auth) */}
      <div className="hh-utility-strip">
        <div className="hh-container hh-utility-inner">
          <a
            href="#top"
            className="hh-brand-link"
            onClick={(e) => {
              e.preventDefault();
              handleNavClick('hero');
            }}
            aria-label="HuyenHocApp — Về đầu trang"
          >
            <HuyenHocLogo
              size={40}
              showWordmark
              subtitle="Huyền Học Thực Hành"
            />
          </a>

          <div className="hh-utility-actions">
            <button
              type="button"
              className="sn-theme-toggle"
              onClick={onToggleTheme}
              title={isLight ? 'Chuyển sang giao diện tối' : 'Chuyển sang giao diện sáng'}
              aria-label={isLight ? 'Bật chế độ tối' : 'Bật chế độ sáng'}
            >
              <span aria-hidden="true">{isLight ? '🌙' : '☀️'}</span>
            </button>

            <div className="hh-auth-slot">
              <SharedAuthUserBadge
                useAuthHook={useAuth}
                accentColor={isLight ? '#9f6128' : '#b8821a'}
                bgColor="var(--sn-gold-soft)"
                hoverBg="var(--sn-gold-hover)"
                borderColor="var(--sn-border-strong)"
                textColor="var(--sn-text)"
              />
            </div>

            <button
              type="button"
              className="hh-mobile-menu-btn"
              onClick={() => setMobileMenuOpen((prev) => !prev)}
              aria-expanded={mobileMenuOpen}
              aria-label="Mở menu điều hướng"
            >
              <span aria-hidden="true">{mobileMenuOpen ? '✕' : '☰'}</span>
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
                const isActive = activeSection === item.id;
                return (
                  <li key={item.id}>
                    <button
                      type="button"
                      className={`hh-nav-link ${isActive ? 'is-active' : ''}${item.festive ? ' hh-nav-tet' : ''}`}
                      onClick={() => handleNavClick(item.id)}
                    >
                      {item.label}
                    </button>
                  </li>
                );
              }
              return (
                <li key={item.id}>
                  <a className="hh-nav-link hh-nav-external" href={resolveHref(item.href)}>
                    <span>{item.label}</span>
                    <span className="hh-nav-arrow" aria-hidden="true">↗</span>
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
      {mobileMenuOpen && (
        <div className="hh-mobile-drawer">
          <div className="hh-container hh-mobile-drawer-list">
            {ECOSYSTEM_NAV_ITEMS.map((item) =>
              item.type === 'section' ? (
                <button
                  key={item.id}
                  type="button"
                  className={`hh-mobile-link ${activeSection === item.id ? 'is-active' : ''}${item.festive ? ' hh-mobile-tet' : ''}`}
                  onClick={() => handleNavClick(item.id)}
                >
                  {item.label}
                </button>
              ) : (
                <a key={item.id} className="hh-mobile-link" href={resolveHref(item.href)}>
                  {item.label} ↗
                </a>
              ),
            )}
          </div>
        </div>
      )}
    </header>
  );
}

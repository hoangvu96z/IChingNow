import React, { useEffect, useMemo } from 'react';
import AppFooter from '@shared/components/AppFooter.jsx';
import { trackPageVisit } from '@shared/utils/analytics.js';
import { useEcosystemTheme } from '@shared/hooks/useEcosystemTheme.js';
import { ecosystemTheme } from '@shared/themes/ecosystem.js';
import TalkWithMePage from './components/TalkWithMePage.jsx';

function StarParticles() {
  const stars = useMemo(() => {
    return Array.from({ length: 40 }, (_, i) => ({
      id: i,
      left: `${Math.random() * 100}%`,
      top: `${Math.random() * 100}%`,
      duration: `${2 + Math.random() * 4}s`,
      delay: `${Math.random() * 5}s`,
      size: `${1 + Math.random() * 2}px`,
    }));
  }, []);

  return (
    <div className="stars-container">
      {stars.map((s) => (
        <div
          key={s.id}
          className="star-particle"
          style={{
            left: s.left,
            top: s.top,
            width: s.size,
            height: s.size,
            '--duration': s.duration,
            '--delay': s.delay,
          }}
        />
      ))}
    </div>
  );
}

function ThemeToggleButton({ theme, onToggle }) {
  const isLight = theme === 'light';
  return (
    <button
      className="theme-toggle"
      onClick={onToggle}
      title={isLight ? 'Chuyển sang giao diện tối' : 'Chuyển sang giao diện sáng'}
      aria-label={isLight ? 'Bật chế độ tối' : 'Bật chế độ sáng'}
      type="button"
    >
      <span aria-hidden="true">{isLight ? '🌙' : '☀️'}</span>
    </button>
  );
}

export default function App() {
  const { theme, toggleTheme } = useEcosystemTheme('twm_theme', 'light');

  useEffect(() => {
    trackPageVisit('talkwithme');
  }, []);

  return (
    <>
      <div className="app-bg" />
      <StarParticles />

      {/* Simple Header */}
      <header className="twm-header">
        <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
          <span style={{ fontSize: 24 }}>💬</span>
          <div>
            <div style={{ font: '600 1.05rem var(--font-display)', color: 'var(--accent-cyan)' }}>TalkWithMe</div>
            <div style={{ fontSize: '0.7rem', color: 'var(--text-secondary)', letterSpacing: '0.05em' }}>LIÊN HỆ NHANH</div>
          </div>
        </div>
        <ThemeToggleButton theme={theme} onToggle={toggleTheme} />
      </header>

      <main className="app-content">
        <TalkWithMePage />
      </main>

      <AppFooter
        appId="talkwithme"
        colors={ecosystemTheme}
        tagline="TalkWithMe — Hòm thư trực tuyến, kết nối và gửi phản hồi ẩn danh hoặc định danh"
      />
    </>
  );
}

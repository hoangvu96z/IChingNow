import { getSsoWebBase } from '../utils/ssoConfig.mjs';
import React, { useState, useRef, useEffect } from 'react';

const SSO_BASE = getSsoWebBase({ VITE_SSO_URL: import.meta.env.VITE_SSO_URL });

/**
 * Shared AuthUserBadge component
 *
 * Props:
 *   useAuthHook: () => { user, isLoading, isAuthenticated, login, logout }
 *     — Pass in the useAuth hook from the app's AuthContext to decouple import path.
 *   accentColor: string — optional, for login button gradient (defaults to purple)
 */
export default function AuthUserBadge({
  useAuthHook,
  accentColor,
  textColor,
  borderColor,
  bgColor,
  hoverBg,
}) {
  const { user, isLoading, isAuthenticated, login, logout } = useAuthHook();
  const [open, setOpen] = useState(false);
  const [imgBroken, setImgBroken] = useState(false);
  const dropdownRef = useRef(null);
  const btnBg = bgColor || 'rgba(255,255,255,0.08)';
  const btnHoverBg = hoverBg || 'rgba(255,255,255,0.15)';
  const btnBorder = borderColor || 'rgba(255,255,255,0.18)';
  const btnText = textColor || '#ffffff';

  useEffect(() => {
    setImgBroken(false);
  }, [user?.avatarUrl]);

  useEffect(() => {
    const handleClick = (e) => {
      if (dropdownRef.current && !dropdownRef.current.contains(e.target)) {
        setOpen(false);
      }
    };
    document.addEventListener('mousedown', handleClick);
    return () => document.removeEventListener('mousedown', handleClick);
  }, []);

  if (isLoading) {
    return (
      <div style={{
        width: 32, height: 32, borderRadius: '50%',
        background: btnBg,
        animation: 'pulse 1.5s ease-in-out infinite',
      }} />
    );
  }

  if (!isAuthenticated) {
    const isLightAccent = ['#6dd5b0', '#e5c158', '#d4a017', '#f5d78e', '#b8860b', '#f0ca67'].includes(
      String(accentColor || '').toLowerCase()
    );
    const loginBg = accentColor
      ? `linear-gradient(135deg, ${accentColor}, ${accentColor}cc)`
      : 'linear-gradient(135deg, #7c5cfc, #a78bfa)';
    const loginColor = isLightAccent ? '#120a06' : 'white';
    return (
      <button
        id="sso-login-btn"
        onClick={login}
        style={{
          padding: '6px 14px',
          background: loginBg,
          border: 'none',
          borderRadius: 8,
          color: loginColor,
          fontSize: '0.8rem',
          fontWeight: isLightAccent ? 750 : 600,
          cursor: 'pointer',
          fontFamily: 'inherit',
          transition: 'opacity 0.2s',
          whiteSpace: 'nowrap',
        }}
        onMouseEnter={e => e.target.style.opacity = '0.85'}
        onMouseLeave={e => e.target.style.opacity = '1'}
      >
        Đăng nhập
      </button>
    );
  }

  const initials = (user.displayName || user.email || '?')[0].toUpperCase();

  return (
    <div ref={dropdownRef} style={{ position: 'relative' }}>
      <button
        id="sso-user-badge"
        onClick={() => setOpen(v => !v)}
        style={{
          display: 'flex',
          alignItems: 'center',
          gap: 8,
          background: btnBg,
          border: `1px solid ${btnBorder}`,
          borderRadius: 24,
          padding: '4px 10px 4px 4px',
          cursor: 'pointer',
          color: btnText,
          fontFamily: 'inherit',
          transition: 'background 0.2s',
        }}
        onMouseEnter={e => e.currentTarget.style.background = btnHoverBg}
        onMouseLeave={e => e.currentTarget.style.background = btnBg}
      >
        {/* ── Avatar ── */}
        <div style={{
          width: 28, height: 28, borderRadius: '50%',
          background: 'linear-gradient(135deg, #7c5cfc, #a78bfa)',
          display: 'flex', alignItems: 'center', justifyContent: 'center',
          fontSize: '0.75rem', fontWeight: 700, color: '#ffffff',
          overflow: 'hidden', flexShrink: 0,
        }}>
          {user.avatarUrl && !imgBroken ? (
            <img
              src={user.avatarUrl}
              alt={initials}
              style={{ width: '100%', height: '100%', objectFit: 'cover' }}
              onError={() => setImgBroken(true)}
            />
          ) : (
            initials
          )}
        </div>

        {/* ── Name ── */}
        <span style={{
          color: btnText, fontSize: '0.8rem', fontWeight: 600,
          maxWidth: 120, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap',
        }}>
          {user.displayName || user.email?.split('@')[0]}
        </span>

        {/* ── Chevron ── */}
        <svg
          width="12" height="12" viewBox="0 0 12 12" fill="none"
          style={{ opacity: 0.7, color: btnText, transition: 'transform 0.2s', transform: open ? 'rotate(180deg)' : 'none' }}
        >
          <path d="M2 4l4 4 4-4" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" />
        </svg>
      </button>

      {/* ── Dropdown ── */}
      {open && (
        <div style={{
          position: 'absolute', top: 'calc(100% + 8px)', right: 0,
          background: '#141420',
          border: '1px solid rgba(255,255,255,0.08)',
          borderRadius: 12, padding: 8, minWidth: 200,
          boxShadow: '0 16px 40px rgba(0,0,0,0.55)',
          zIndex: 1000,
        }}>
          {/* User info */}
          <div style={{
            padding: '10px 12px 10px',
            borderBottom: '1px solid rgba(255,255,255,0.08)',
            marginBottom: 6,
            display: 'flex',
            alignItems: 'center',
            gap: 10,
          }}>
            {/* Larger avatar in dropdown */}
            <div style={{
              width: 36, height: 36, borderRadius: '50%', flexShrink: 0,
              background: 'linear-gradient(135deg, #7c5cfc, #a78bfa)',
              display: 'flex', alignItems: 'center', justifyContent: 'center',
              fontSize: '0.875rem', fontWeight: 700, color: '#fff',
              overflow: 'hidden',
            }}>
              {user.avatarUrl && !imgBroken ? (
                <img
                  src={user.avatarUrl}
                  alt={initials}
                  style={{ width: '100%', height: '100%', objectFit: 'cover' }}
                  onError={() => setImgBroken(true)}
                />
              ) : (
                initials
              )}
            </div>
            <div style={{ minWidth: 0 }}>
              <div style={{
                fontSize: '0.875rem', fontWeight: 600, color: '#ffffff',
                overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap',
                display: 'flex', alignItems: 'center', gap: 6,
              }}>
                {user.displayName || 'Người dùng'}
                {user.role === 'admin' && (
                  <span style={{
                    fontSize: '0.6rem', background: '#7c5cfc', color: '#fff',
                    padding: '2px 6px', borderRadius: 4, flexShrink: 0,
                  }}>ADMIN</span>
                )}
              </div>
              <div style={{
                fontSize: '0.75rem', color: '#888899', marginTop: 2,
                overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap',
              }}>
                {user.email}
              </div>
            </div>
          </div>

          {/* Admin link */}
          {user.role === 'admin' && (
            <a
              href={`${SSO_BASE}/ui/admin`}
              style={{
                display: 'flex', alignItems: 'center', gap: 8,
                width: '100%', padding: '8px 12px',
                background: 'rgba(124, 92, 252, 0.15)',
                border: '1px solid rgba(124, 92, 252, 0.3)',
                borderRadius: 8,
                color: '#a48eff', fontSize: '0.85rem', fontWeight: 600,
                cursor: 'pointer', fontFamily: 'inherit',
                textDecoration: 'none', marginBottom: 6,
                transition: 'background 0.15s',
                boxSizing: 'border-box',
              }}
              onMouseEnter={e => e.currentTarget.style.background = 'rgba(124, 92, 252, 0.3)'}
              onMouseLeave={e => e.currentTarget.style.background = 'rgba(124, 92, 252, 0.15)'}
            >
              🛡️ Trang Quản trị Admin
            </a>
          )}

          {/* Logout */}
          <button
            id="sso-logout-btn"
            onClick={() => { setOpen(false); logout(); }}
            style={{
              width: '100%', padding: '8px 12px',
              background: 'transparent',
              border: 'none', borderRadius: 8,
              color: '#ff8e8e', fontSize: '0.85rem', fontWeight: 500,
              cursor: 'pointer', fontFamily: 'inherit',
              textAlign: 'left', display: 'flex', alignItems: 'center', gap: 8,
              transition: 'background 0.15s',
            }}
            onMouseEnter={e => e.currentTarget.style.background = 'rgba(255,107,107,0.08)'}
            onMouseLeave={e => e.currentTarget.style.background = 'transparent'}
          >
            <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
              <path d="M9 21H5a2 2 0 01-2-2V5a2 2 0 012-2h4M16 17l5-5-5-5M21 12H9" />
            </svg>
            Đăng xuất
          </button>
        </div>
      )}
    </div>
  );
}

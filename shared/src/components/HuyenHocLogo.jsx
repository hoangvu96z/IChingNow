import React, { useId } from 'react';

/**
 * Custom HuyenHocApp Seal Emblem SVG:
 * Traditional Bagua 8-direction ring, crimson-mahogany lacquer center,
 * Yin-Yang rhythm and North-Star four-point compass glint in warm imperial gold.
 */
export function HuyenHocLogo({
  size = 40,
  showWordmark = false,
  subtitle = 'Huyền Học Thực Hành',
  className = '',
  wordmarkColor = 'var(--sn-text, #2b1b12)',
  subtitleColor = 'var(--sn-gold, #b8821a)',
}) {
  const uid = useId().replace(/:/g, '');
  const gradRing = `hh-gold-ring-${uid}`;
  const gradCore = `hh-core-lacquer-${uid}`;

  const ticks = [0, 45, 90, 135, 180, 225, 270, 315];

  return (
    <span
      className={className}
      style={{
        display: 'inline-flex',
        alignItems: 'center',
        gap: Math.max(8, Math.round(size * 0.25)),
        lineHeight: 1,
      }}
    >
      <svg
        width={size}
        height={size}
        viewBox="0 0 64 64"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
        role="img"
        aria-label="Logo HuyenHocApp"
        style={{ flexShrink: 0, display: 'block' }}
      >
        <defs>
          <linearGradient id={gradRing} x1="8" y1="6" x2="56" y2="58" gradientUnits="userSpaceOnUse">
            <stop offset="0%" stopColor="#F5D376" />
            <stop offset="50%" stopColor="#D49B2A" />
            <stop offset="100%" stopColor="#9A6414" />
          </linearGradient>
          <radialGradient id={gradCore} cx="32" cy="28" r="24" gradientUnits="userSpaceOnUse">
            <stop offset="0%" stopColor="#6D2D16" />
            <stop offset="65%" stopColor="#3C190E" />
            <stop offset="100%" stopColor="#230E08" />
          </radialGradient>
        </defs>

        {/* Outer seal rim */}
        <circle cx="32" cy="32" r="29.5" fill={`url(#${gradCore})`} stroke={`url(#${gradRing})`} strokeWidth="2.4" />
        <circle cx="32" cy="32" r="24.5" stroke={`url(#${gradRing})`} strokeWidth="1" strokeOpacity="0.55" />

        {/* 8-direction Bagua / Compass cardinal marks */}
        {ticks.map((deg) => (
          <g key={deg} transform={`rotate(${deg} 32 32)`}>
            <line
              x1="32"
              y1="4.8"
              x2="32"
              y2={deg % 90 === 0 ? '9.2' : '8'}
              stroke="#F5D376"
              strokeWidth={deg % 90 === 0 ? '2.1' : '1.4'}
              strokeLinecap="round"
            />
          </g>
        ))}

        {/* Inner Yin-Yang / Celestial Horizon */}
        <circle cx="32" cy="32" r="14.5" stroke={`url(#${gradRing})`} strokeWidth="1.6" fill="rgba(245, 211, 118, 0.08)" />
        <path
          d="M32 17.5A14.5 14.5 0 0 1 32 46.5A7.25 7.25 0 0 1 32 32A7.25 7.25 0 0 0 32 17.5Z"
          fill={`url(#${gradRing})`}
          fillOpacity="0.88"
        />

        {/* Upper Yang Star & Lower Yin Eye */}
        <path
          d="M32 21.4 L33.1 23.9 L35.6 24.9 L33.1 25.9 L32 28.4 L30.9 25.9 L28.4 24.9 L30.9 23.9 Z"
          fill="#2B160D"
        />
        <circle cx="32" cy="39.25" r="2.25" fill="#F5D376" />
      </svg>

      {showWordmark && (
        <span className="hh-logo-wordmark" style={{ display: 'flex', flexDirection: 'column', gap: 2, minWidth: 0 }}>
          <span
            style={{
              fontFamily: "var(--sn-font-serif, 'Noto Serif', Georgia, serif)",
              fontWeight: 700,
              fontSize: size >= 40 ? '1.18rem' : '1.02rem',
              letterSpacing: '0.02em',
              color: wordmarkColor,
            }}
          >
            HuyenHocApp
          </span>
          {subtitle && (
            <span
              className="hh-logo-subtitle"
              style={{
                fontFamily: "var(--sn-font-sans, 'Be Vietnam Pro', sans-serif)",
                fontSize: '0.72rem',
                fontWeight: 600,
                letterSpacing: '0.06em',
                textTransform: 'uppercase',
                color: subtitleColor,
              }}
            >
              {subtitle}
            </span>
          )}
        </span>
      )}
    </span>
  );
}

export default HuyenHocLogo;

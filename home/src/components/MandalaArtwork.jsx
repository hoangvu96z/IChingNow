import React, { useId } from 'react';

const DIZHI = ['Tý', 'Sửu', 'Dần', 'Mão', 'Thìn', 'Tỵ', 'Ngọ', 'Mùi', 'Thân', 'Dậu', 'Tuất', 'Hợi'];
const BAGUA = ['☰', '☱', '☲', '☳', '☴', '☵', '☶', '☷'];

/**
 * Hero ornamental SVG: Warm East-Asian Thập Nhị Địa Chi + Bát Quái Celestial Mandala.
 */
export function HeroMandalaArtwork({ className = '' }) {
  const uid = useId().replace(/:/g, '');
  const goldGrad = `hh-hero-gold-${uid}`;
  const glowGrad = `hh-hero-glow-${uid}`;

  return (
    <div className={`hh-mandala-wrap ${className}`} aria-hidden="true">
      <svg viewBox="0 0 420 420" className="hh-mandala-svg" fill="none" xmlns="http://www.w3.org/2000/svg">
        <defs>
          <radialGradient id={glowGrad} cx="50%" cy="50%" r="50%">
            <stop offset="0%" stopColor="var(--sn-gold-bright)" stopOpacity="0.28" />
            <stop offset="58%" stopColor="var(--sn-terracotta)" stopOpacity="0.1" />
            <stop offset="100%" stopColor="var(--sn-gold)" stopOpacity="0" />
          </radialGradient>
          <linearGradient id={goldGrad} x1="40" y1="40" x2="380" y2="380" gradientUnits="userSpaceOnUse">
            <stop offset="0%" stopColor="#F5D376" />
            <stop offset="50%" stopColor="#D49B2A" />
            <stop offset="100%" stopColor="#9E4B2B" />
          </linearGradient>
        </defs>

        {/* Warm Ambient Aura */}
        <circle cx="210" cy="210" r="202" fill={`url(#${glowGrad})`} />

        {/* Concentric Engraved Rings */}
        <circle cx="210" cy="210" r="186" stroke={`url(#${goldGrad})`} strokeWidth="1.5" strokeOpacity="0.7" />
        <circle cx="210" cy="210" r="176" stroke={`url(#${goldGrad})`} strokeWidth="0.9" strokeDasharray="4 6" strokeOpacity="0.6" />
        <circle cx="210" cy="210" r="142" stroke={`url(#${goldGrad})`} strokeWidth="1.3" strokeOpacity="0.65" />
        <circle cx="210" cy="210" r="106" stroke={`url(#${goldGrad})`} strokeWidth="1.1" strokeOpacity="0.55" />
        <circle cx="210" cy="210" r="64" fill="var(--sn-gold-soft)" stroke={`url(#${goldGrad})`} strokeWidth="1.8" />

        {/* 12 Địa Chi spokes & labels */}
        {DIZHI.map((chi, idx) => {
          const angleDeg = idx * 30 - 90;
          const rad = (angleDeg * Math.PI) / 180;
          const x1 = 210 + Math.cos(rad) * 142;
          const y1 = 210 + Math.sin(rad) * 142;
          const x2 = 210 + Math.cos(rad) * 176;
          const y2 = 210 + Math.sin(rad) * 176;
          const tx = 210 + Math.cos(rad) * 160;
          const ty = 210 + Math.sin(rad) * 160;
          return (
            <g key={chi}>
              <line
                x1={x1}
                y1={y1}
                x2={x2}
                y2={y2}
                stroke={`url(#${goldGrad})`}
                strokeWidth="0.85"
                strokeOpacity="0.45"
              />
              <circle cx={x1} cy={y1} r="2.2" fill="var(--sn-gold-bright)" fillOpacity="0.75" />
              <text
                x={tx}
                y={ty}
                textAnchor="middle"
                dominantBaseline="central"
                fill="var(--sn-text-secondary)"
                fontSize="12"
                fontWeight="700"
                fontFamily="var(--sn-font-serif)"
              >
                {chi}
              </text>
            </g>
          );
        })}

        {/* 8 Trigrams Ring */}
        {BAGUA.map((symbol, idx) => {
          const rad = ((idx * 45 - 90) * Math.PI) / 180;
          const bx = 210 + Math.cos(rad) * 124;
          const by = 210 + Math.sin(rad) * 124;
          return (
            <text
              key={symbol}
              x={bx}
              y={by}
              textAnchor="middle"
              dominantBaseline="central"
              fill="var(--sn-terracotta)"
              fontSize="17"
              fontWeight="600"
            >
              {symbol}
            </text>
          );
        })}

        {/* Core Yin-Yang + Star */}
        <circle cx="210" cy="210" r="44" fill="var(--sn-surface)" stroke={`url(#${goldGrad})`} strokeWidth="2.2" />
        <path
          d="M210 166 A44 44 0 0 1 210 254 A22 22 0 0 1 210 210 A22 22 0 0 0 210 166 Z"
          fill={`url(#${goldGrad})`}
          fillOpacity="0.88"
        />
        <circle cx="210" cy="188" r="5" fill="var(--sn-surface)" />
        <circle cx="210" cy="232" r="5" fill="var(--sn-gold)" />
      </svg>
    </div>
  );
}

/**
 * Compact golden Bagua emblem rendered in the Article Reader right sidebar.
 */
export function BaguaSidebarEmblem() {
  return (
    <div className="hh-bagua-emblem-card" aria-hidden="true">
      <svg viewBox="0 0 180 180" className="hh-bagua-emblem-svg" fill="none" xmlns="http://www.w3.org/2000/svg">
        <circle cx="90" cy="90" r="82" stroke="var(--sn-gold)" strokeWidth="1.5" strokeOpacity="0.55" />
        <circle cx="90" cy="90" r="68" stroke="var(--sn-gold)" strokeWidth="1" strokeDasharray="3 4" strokeOpacity="0.5" />
        {BAGUA.map((sym, idx) => {
          const rad = ((idx * 45 - 90) * Math.PI) / 180;
          return (
            <text
              key={sym}
              x={90 + Math.cos(rad) * 56}
              y={90 + Math.sin(rad) * 56}
              textAnchor="middle"
              dominantBaseline="central"
              fill="var(--sn-gold)"
              fontSize="14"
            >
              {sym}
            </text>
          );
        })}
        <circle cx="90" cy="90" r="32" fill="var(--sn-gold-soft)" stroke="var(--sn-gold)" strokeWidth="1.6" />
        <path
          d="M90 58 A32 32 0 0 1 90 122 A16 16 0 0 1 90 90 A16 16 0 0 0 90 58 Z"
          fill="var(--sn-gold)"
          fillOpacity="0.85"
        />
        <circle cx="90" cy="74" r="4" fill="var(--sn-surface)" />
        <circle cx="90" cy="106" r="4" fill="var(--sn-gold)" />
      </svg>
      <p className="hh-bagua-caption">
        “Biết người là trí, tự biết mình là sáng; nắm thời thế mà giữ lòng hòa tĩnh ắt thông.”
      </p>
    </div>
  );
}

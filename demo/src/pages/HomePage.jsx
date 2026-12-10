import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  ArrowRight,
  ChevronLeft,
  ChevronRight,
  FileText,
  Handshake,
  PlayCircle,
  Scale,
  ShieldCheck,
} from 'lucide-react';
import {
  BUSINESS_JOURNEY,
  FIRM_INFO,
  MANAGING_PARTNER,
  NEWS_EVENTS,
} from '../data/firmData';
import { PRACTICES } from '../data/practicesData';
import { ARTICLES } from '../data/articlesData';
import { assetUrl } from '../utils/assetUrl';
import Reveal from '../components/Reveal';
import ClientLogosGrid from '../components/ClientLogosGrid';
import ActivitiesCarousel from '../components/ActivitiesCarousel';
import ConsultationForm from '../components/ConsultationForm';
import SeoHead, { buildAbsoluteAssetUrl, buildCanonicalUrl } from '../components/SeoHead';

const HERO_SLIDES = [
  {
    eyebrow: FIRM_INFO.eyebrow,
    title: `${FIRM_INFO.heroTitleLead} ${FIRM_INFO.heroTitleAccent}`,
    quote: FIRM_INFO.heroSubtitle,
    meta: FIRM_INFO.heroCaption,
    image: FIRM_INFO.heroImage,
    alt: 'Professional gathering at the VIFC International Arbitration Centre',
  },
  {
    eyebrow: 'Vision · Fiat Justitia',
    title: 'Moral. Integrity. Trust.',
    quote:
      'Committed to Excellence, Unwavering Professionalism, and Ethical Lawyering across every legal opinion, contract, and cross-border mandate.',
    meta: 'MIT Law Firm · Commercial & Technology Practice',
    image: 'images/activity-01.jpg',
    alt: 'International arbitration centre gathering',
  },
  {
    eyebrow: 'Innovation & Regulation',
    title: 'Legal Solutions for Modern Businesses.',
    quote:
      'Guiding investors and enterprises across Foreign Investment, M&A, Semiconductors, FinTech, Data Governance, IP, and Dispute Resolution.',
    meta: '15 Practice Areas · Vietnam & Indochina',
    image: 'images/activity-02.jpg',
    alt: 'Roundtable on alternative dispute resolution and AI',
  },
  {
    eyebrow: 'Global Standards · Local Insight',
    title: 'Your Strategic Partner in Vietnam.',
    quote:
      'Led by Managing Partner Wilson J.T. (Tuan Tran), Esq. — bridging international legal training with decisive local execution.',
    meta: 'Ho Chi Minh City · Sala Town',
    image: 'images/activity-03.jpg',
    alt: 'Vietnam Mediation Moot 2026 final',
  },
];

const VALUE_CIRCLES = [
  { label: 'Moral.', Icon: Scale },
  { label: 'Integrity.', Icon: ShieldCheck },
  { label: 'Trust.', Icon: Handshake },
];

const STATS_BAND = [
  { value: '15', label: 'Areas of Practice' },
  { value: '50+', label: 'Representative Clients & Partners' },
  { value: '6', label: 'Bar & ADR Memberships' },
  { value: '36', label: 'Pages · Firm Profile 2026' },
];

const HOME_SCHEMA = {
  '@context': 'https://schema.org',
  '@graph': [
    {
      '@type': 'LegalService',
      name: 'MIT Counsel',
      alternateName: 'MIT Law Firm',
      url: buildCanonicalUrl('/'),
      logo: buildAbsoluteAssetUrl('images/mit-emblem.png'),
      image: buildAbsoluteAssetUrl('images/hero-vifc.jpg'),
      description:
        'Your strategic legal partner for investing, establishing and growing your business in Vietnam. Moral. Integrity. Trust.',
      telephone: [FIRM_INFO.contact.partnerPhone, FIRM_INFO.contact.officePhone],
      email: FIRM_INFO.contact.officeEmail,
      address: {
        '@type': 'PostalAddress',
        streetAddress: 'Sala Town, 20 Nguyen Co Thach St., An Khanh ward',
        addressLocality: 'Ho Chi Minh City',
        addressCountry: 'VN',
      },
      areaServed: 'Vietnam',
    },
    {
      '@type': 'VideoObject',
      name: 'MIT Counsel — Firm Introduction Film',
      description:
        'Precision legal counsel built for cross-border growth in Vietnam — Moral, Integrity, Trust.',
      thumbnailUrl: buildAbsoluteAssetUrl('images/hero-vifc.jpg'),
      contentUrl: buildAbsoluteAssetUrl(FIRM_INFO.videoUrl),
      uploadDate: '2026-01-01T00:00:00+07:00',
      duration: 'PT56S',
    },
  ],
};

function BentoArticleCard({ article }) {
  return (
    <Link to={`/insights/${article.slug}`} className="lnt-bento-card">
      <img src={assetUrl(article.coverImage)} alt={article.title} loading="lazy" />
      <div className="lnt-bento-scrim" aria-hidden="true" />
      <div className="lnt-bento-red-hover" aria-hidden="true" />
      <div className="lnt-bento-card-content">
        <span className="lnt-bento-tag">{article.category}</span>
        <h3>{article.title}</h3>
      </div>
    </Link>
  );
}

function BentoNewsCard({ item }) {
  const target = item.articleSlug ? `/insights/${item.articleSlug}` : '/activities';
  return (
    <Link to={target} className="lnt-bento-card">
      <img src={assetUrl(item.image)} alt={item.title} loading="lazy" />
      <div className="lnt-bento-scrim" aria-hidden="true" />
      <div className="lnt-bento-red-hover" aria-hidden="true" />
      <div className="lnt-bento-card-content">
        <span className="lnt-bento-tag">{item.meta}</span>
        <h3>{item.title}</h3>
      </div>
    </Link>
  );
}

export default function HomePage() {
  const [slideIdx, setSlideIdx] = useState(0);
  const [heroPaused, setHeroPaused] = useState(() => {
    if (typeof window !== 'undefined') {
      return window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    }
    return false;
  });
  const [activeSplitTab, setActiveSplitTab] = useState('practices');

  useEffect(() => {
    if (heroPaused) return undefined;
    const timer = window.setInterval(() => {
      setSlideIdx((prev) => (prev + 1) % HERO_SLIDES.length);
    }, 7000);
    return () => window.clearInterval(timer);
  }, [heroPaused]);

  const goSlide = (nextIdx) => {
    setHeroPaused(true);
    setSlideIdx((nextIdx + HERO_SLIDES.length) % HERO_SLIDES.length);
  };

  return (
    <>
      <SeoHead
        title="MIT Counsel — Global Ambitions. Local Expertise."
        description="Your strategic legal partner for investing, establishing and growing your business in Vietnam. Foreign investment, corporate law, technology, IP, and arbitration."
        path="/"
        image={FIRM_INFO.heroImage}
        jsonLd={HOME_SCHEMA}
      />

      {/* 1. LNT Full-Width Hero Fade Carousel */}
      <section className="lnt-hero" aria-label="Featured highlights">
        {HERO_SLIDES.map((slide, idx) => {
          const isActive = idx === slideIdx;
          const HeadingTag = idx === 0 ? 'h1' : 'h2';
          return (
            <div
              key={slide.title}
              className={`lnt-hero-slide${isActive ? ' active' : ''}`}
              aria-hidden={!isActive}
            >
              <img
                src={assetUrl(slide.image)}
                alt={slide.alt}
                className="lnt-hero-bg"
                fetchPriority={idx === 0 ? 'high' : undefined}
              />
              <div className="lnt-hero-scrim" aria-hidden="true" />
              <div className="wrap lnt-hero-inner">
                <div className="lnt-hero-content">
                  <div className="lnt-hero-eyebrow">{slide.eyebrow}</div>
                  <HeadingTag className="lnt-hero-title">{slide.title}</HeadingTag>
                  <div className="lnt-hero-rule" />
                  <p className="lnt-hero-quote">{slide.quote}</p>
                  <div className="lnt-hero-meta">{slide.meta}</div>
                </div>
              </div>
            </div>
          );
        })}

        <button
          type="button"
          className="lnt-hero-arrow prev"
          aria-label="Previous slide"
          onClick={() => goSlide(slideIdx - 1)}
        >
          <ChevronLeft size={20} />
        </button>
        <button
          type="button"
          className="lnt-hero-arrow next"
          aria-label="Next slide"
          onClick={() => goSlide(slideIdx + 1)}
        >
          <ChevronRight size={20} />
        </button>

        <div className="lnt-hero-controls">
          <div className="lnt-hero-dots" role="tablist" aria-label="Slide pagination">
            {HERO_SLIDES.map((slide, idx) => (
              <button
                key={slide.title}
                type="button"
                role="tab"
                aria-selected={idx === slideIdx}
                aria-label={`Slide ${idx + 1}: ${slide.title}`}
                className={`lnt-hero-dot${idx === slideIdx ? ' active' : ''}`}
                onClick={() => goSlide(idx)}
              />
            ))}
          </div>
          <button
            type="button"
            className="lnt-hero-pause"
            aria-label={heroPaused ? 'Play hero slides' : 'Pause hero slides'}
            onClick={() => setHeroPaused((p) => !p)}
          >
            {heroPaused ? 'Play' : 'Pause'}
          </button>
        </div>
      </section>

      {/* 2. LNT Value Proposition + 3 Staggered Red Circles */}
      <section className="lnt-values-section">
        <div className="wrap lnt-values-grid">
          <Reveal>
            <div className="lnt-values-copy">
              <h2>Strategic legal solutions in Vietnam.</h2>
              <p>
                Delivering tailored, value-driven legal counsel for international investors and modern businesses—from market entry to cross-border growth.
              </p>
              <div style={{ display: 'flex', flexWrap: 'wrap', gap: 16, alignItems: 'center' }}>
                <Link className="btn" to="/firm">
                  About MIT Counsel
                </Link>
                <Link className="text-link" to="/profile">
                  <FileText size={16} /> Firm Profile 2026 PDF <ArrowRight size={15} />
                </Link>
              </div>
            </div>
          </Reveal>

          <div className="lnt-circles-stage">
            {VALUE_CIRCLES.map(({ label, Icon }, idx) => (
              <Reveal
                key={label}
                className="lnt-circle-badge lnt-scale-reveal"
                delay={idx * 90}
              >
                <div className="lnt-circle-icon">
                  <Icon size={38} strokeWidth={1.65} />
                </div>
                <span className="lnt-circle-label">{label}</span>
              </Reveal>
            ))}
          </div>
        </div>
      </section>

      {/* 3. LNT Full-Width Red Stats Band */}
      <section className="lnt-stats-band" aria-label="Firm highlights">
        <div className="wrap lnt-stats-grid">
          {STATS_BAND.map((stat, idx) => (
            <Reveal key={stat.label} delay={idx * 70}>
              <div className="lnt-stat-num">{stat.value}</div>
              <div className="lnt-stat-label">{stat.label}</div>
            </Reveal>
          ))}
        </div>
      </section>

      {/* 4. LNT 50/50 Split Section: Expertise Tabs + Firm Film */}
      <section className="lnt-split-section" id="expertise">
        <div className="lnt-split-left">
          <Reveal>
            <h2>Expertise</h2>
            <p>
              Legal insight aligned with your commercial objectives—explore our 15 practice areas or review the 4-stage lifecycle of doing business in Vietnam.
            </p>
          </Reveal>

          <div className="lnt-split-tabs" role="tablist" aria-label="Expertise and business journey">
            <button
              type="button"
              role="tab"
              aria-selected={activeSplitTab === 'practices'}
              className={`lnt-split-tab${activeSplitTab === 'practices' ? ' active' : ''}`}
              onClick={() => setActiveSplitTab('practices')}
            >
              <span>Areas of Practice (15)</span>
              <ChevronRight size={18} />
            </button>
            <button
              type="button"
              role="tab"
              aria-selected={activeSplitTab === 'journey'}
              className={`lnt-split-tab${activeSplitTab === 'journey' ? ' active' : ''}`}
              onClick={() => setActiveSplitTab('journey')}
            >
              <span>Doing Business in Vietnam (4 Stages)</span>
              <ChevronRight size={18} />
            </button>
          </div>

          {activeSplitTab === 'practices' ? (
            <div className="lnt-split-links lnt-tab-panel" key="practices-panel">
              {PRACTICES.map((p) => (
                <Link key={p.slug} to={`/expertise/${p.slug}`} className="lnt-split-link">
                  {p.title}
                </Link>
              ))}
            </div>
          ) : (
            <div className="lnt-split-links lnt-tab-panel" key="journey-panel">
              {BUSINESS_JOURNEY.map((step) => (
                <Link
                  key={step.number}
                  to="/expertise"
                  className="lnt-split-link"
                  style={{ alignItems: 'flex-start', flexDirection: 'column', gap: 3 }}
                >
                  <strong style={{ color: 'var(--crimson)', fontSize: 13 }}>
                    {step.number} {step.title}
                  </strong>
                  <span style={{ fontSize: 12.5, color: 'var(--ink-muted)' }}>{step.tag}</span>
                </Link>
              ))}
            </div>
          )}
        </div>

        <div className="lnt-split-right">
          <div className="lnt-split-media-wrap">
            <div className="eyebrow" style={{ color: '#f3a1a1', marginBottom: 14 }}>
              Firm Film · Moral · Integrity · Trust
            </div>
            <div className="video-player-shell">
              <video
                controls
                playsInline
                preload="metadata"
                poster={assetUrl(FIRM_INFO.heroImage)}
                aria-label="MIT Counsel firm introduction film"
              >
                <source src={assetUrl(FIRM_INFO.videoUrl)} type="video/mp4" />
                Your browser does not support HTML5 video playback.
              </video>
              <div className="video-meta-bar">
                <span style={{ display: 'inline-flex', alignItems: 'center', gap: 8 }}>
                  <PlayCircle size={15} color="#ca3636" />
                  MIT Counsel · Firm Introduction Film (0:56)
                </span>
                <span>Ho Chi Minh City, Vietnam</span>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* 5. LNT Asymmetric 3-Column Bento Grid: Resources & Insights */}
      <section className="lnt-bento-section" id="insights">
        <div className="wrap">
          <div className="lnt-bento-grid">
            {/* Column 1 (Narrow): 2 stacked PDF-sourced articles */}
            <div className="lnt-bento-col">
              <BentoArticleCard article={ARTICLES[0]} />
              <BentoArticleCard article={ARTICLES[1]} />
            </div>

            {/* Column 2 (Wide): Top article + White Summary Card */}
            <div className="lnt-bento-col">
              <BentoArticleCard article={ARTICLES[2]} />
              <div className="lnt-bento-summary">
                <div>
                  <div className="lnt-section-header" style={{ marginBottom: 14 }}>
                    <h2 style={{ fontSize: '1.9rem' }}>Resources</h2>
                    <span className="lnt-section-rule" />
                  </div>
                  <p style={{ fontSize: 14.5 }}>
                    Insights, legal briefings, and our complete 36-page 2026 Firm Profile to keep your business ahead of Vietnam’s regulatory landscape.
                  </p>
                </div>

                <div className="lnt-bento-summary-links">
                  <Link to="/insights">Legal Insights &amp; Articles (8) <ArrowRight size={14} /></Link>
                  <Link to="/profile">Firm Profile 2026 — Online PDF Viewer <ArrowRight size={14} /></Link>
                  <Link to="/activities">Our Activities &amp; Media Gallery <ArrowRight size={14} /></Link>
                  <Link to="/expertise">All 15 Practice Areas <ArrowRight size={14} /></Link>
                </div>
              </div>
            </div>

            {/* Column 3 (Wide): 2 stacked News & Events */}
            <div className="lnt-bento-col">
              <BentoNewsCard item={NEWS_EVENTS[0]} />
              <BentoNewsCard item={NEWS_EVENTS[1]} />
            </div>
          </div>
        </div>
      </section>

      {/* 6. Leadership & Credentials (LNT Section Header + 6-Column Rounded Cards) */}
      <section className="section" id="firm">
        <div className="wrap">
          <div className="lnt-section-header">
            <h2>Leadership &amp; Credentials</h2>
            <span className="lnt-section-rule" />
          </div>

          <Reveal>
            <div className="partner-grid">
              <div className="portrait-frame">
                <img
                  src={assetUrl(MANAGING_PARTNER.portraitImage)}
                  alt={MANAGING_PARTNER.portraitAlt}
                  loading="lazy"
                />
              </div>

              <div>
                <div className="eyebrow">{MANAGING_PARTNER.eyebrow}</div>
                <h3 style={{ fontSize: '1.9rem', color: 'var(--crimson)' }}>
                  {MANAGING_PARTNER.name}
                </h3>
                <div className="partner-role">{MANAGING_PARTNER.role}</div>
                <div className="partner-creds">{MANAGING_PARTNER.credentialsLine}</div>
                <div className="gold-rule" />
                <p>{MANAGING_PARTNER.bio}</p>
                <div style={{ marginTop: 24, display: 'flex', flexWrap: 'wrap', gap: 16, alignItems: 'center' }}>
                  <Link className="btn" to="/firm">
                    Full Firm &amp; Leadership Profile
                  </Link>
                  <Link className="text-link" to="/profile">
                    <FileText size={16} /> Read 2026 Firm Profile PDF <ArrowRight size={15} />
                  </Link>
                </div>
              </div>
            </div>
          </Reveal>

          <div className="partner-facts">
            {MANAGING_PARTNER.facts.map((fact) => (
              <div key={fact.title}>
                <strong>{fact.title}</strong>
                <p>
                  {fact.lines.map((line, i) => (
                    <span key={line}>
                      {line}
                      {i < fact.lines.length - 1 && <br />}
                    </span>
                  ))}
                </p>
              </div>
            ))}
          </div>

          <div style={{ marginTop: 44 }}>
            <div className="lnt-section-header" style={{ marginBottom: 24 }}>
              <h2 style={{ fontSize: '1.65rem' }}>Memberships &amp; Accreditations</h2>
              <span className="lnt-section-rule" />
            </div>

            <div className="membership-grid">
              {MANAGING_PARTNER.memberships.map((m, idx) => (
                <Reveal key={m.acronym} delay={idx * 45} className="member-item">
                  <strong>{m.acronym}</strong>
                  <small>{m.detail}</small>
                </Reveal>
              ))}
            </div>
            <p className="note">{MANAGING_PARTNER.membershipDisclaimer}</p>
          </div>
        </div>
      </section>

      {/* 7. Representative Experience & Activities */}
      <section className="section section-warm" id="clients">
        <div className="wrap">
          <div className="lnt-section-header">
            <h2>Experience Across Industries</h2>
            <span className="lnt-section-rule" />
          </div>
          <div style={{ display: 'flex', flexWrap: 'wrap', justifyContent: 'space-between', alignItems: 'center', gap: 16, marginBottom: 24 }}>
            <p>Selected organisations listed in our Managing Partner’s professional background.</p>
            <Link className="text-link" to="/firm#clients-directory">
              View 50+ Clients &amp; Partners <ArrowRight size={15} />
            </Link>
          </div>

          <ClientLogosGrid />

          <div style={{ marginTop: 64 }} id="activities">
            <div className="lnt-section-header">
              <h2>Our Activities</h2>
              <span className="lnt-section-rule" />
            </div>
            <ActivitiesCarousel />
            <p className="note">
              Photographs from professional activities. Participation does not imply an institutional partnership or endorsement.
            </p>
          </div>
        </div>
      </section>

      {/* 8. Consultation Band */}
      <section className="section section-crimson" id="contact">
        <div className="wrap">
          <div className="contact-grid">
            <Reveal>
              <div>
                <div className="eyebrow">Let’s start a conversation</div>
                <h2>Your next opportunity starts in Vietnam.</h2>
                <p style={{ marginTop: 18 }}>
                  Whether you are exploring a new investment or managing an established business, we welcome the opportunity to discuss your legal needs.
                </p>
                <div className="contact-details">
                  <span>{FIRM_INFO.contact.partnerPhone} · {FIRM_INFO.contact.officePhone}</span>
                  <span>{FIRM_INFO.contact.partnerEmail} · {FIRM_INFO.contact.officeEmail}</span>
                  <span style={{ fontSize: 13.5, opacity: 0.9 }}>{FIRM_INFO.contact.officeAddress}</span>
                </div>
              </div>
            </Reveal>

            <ConsultationForm />
          </div>
        </div>
      </section>
    </>
  );
}

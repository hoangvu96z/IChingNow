import { Link } from 'react-router-dom';
import { ArrowRight, ArrowUpRight, FileText } from 'lucide-react';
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
import VideoShowcase from '../components/VideoShowcase';
import ClientLogosGrid from '../components/ClientLogosGrid';
import ActivitiesCarousel from '../components/ActivitiesCarousel';
import ConsultationForm from '../components/ConsultationForm';
import SeoHead, { buildAbsoluteAssetUrl, buildCanonicalUrl } from '../components/SeoHead';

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

export default function HomePage() {
  const featuredPractices = PRACTICES.filter((p) => p.featured);
  const spotlightArticles = ARTICLES.slice(0, 3);

  return (
    <>
      <SeoHead
        title="MIT Counsel — Global Ambitions. Local Expertise."
        description="Your strategic legal partner for investing, establishing and growing your business in Vietnam. Foreign investment, corporate law, technology, IP, and arbitration."
        path="/"
        image={FIRM_INFO.heroImage}
        jsonLd={HOME_SCHEMA}
      />
      {/* 1. Hero Section (exact HTML copy & layout + LNT editorial framing) */}
      <section className="hero">
        <div className="wrap">
          <div className="hero-grid">
            <div className="hero-stagger">
              <div className="eyebrow">{FIRM_INFO.eyebrow}</div>
              <h1>
                {FIRM_INFO.heroTitleLead}
                <br />
                <span className="red">{FIRM_INFO.heroTitleAccent}</span>
              </h1>
              <p className="hero-lead">{FIRM_INFO.heroSubtitle}</p>
              <div className="hero-actions">
                <Link className="btn" to="/contact">
                  Discuss Your Investment <ArrowUpRight size={15} />
                </Link>
                <Link className="text-link" to="/firm">
                  Discover Our Firm <ArrowRight size={15} />
                </Link>
              </div>
            </div>

            <div className="hero-visual">
              <div className="hero-visual-frame">
                <img
                  src={assetUrl(FIRM_INFO.heroImage)}
                  alt="Professional gathering at the VIFC International Arbitration Centre"
                  fetchPriority="high"
                />
              </div>
              <div className="photo-caption">{FIRM_INFO.heroCaption}</div>
            </div>
          </div>

          <div className="values-bar">
            {FIRM_INFO.values.map((val) => (
              <span key={val}>{val}</span>
            ))}
          </div>
        </div>
      </section>

      {/* 2. Firm Introduction Video */}
      <section className="section section-ink">
        <div className="wrap">
          <VideoShowcase />
        </div>
      </section>

      {/* 3. Business Journey */}
      <section className="section section-crimson" id="journey">
        <div className="wrap">
          <Reveal>
            <div className="section-intro">
              <div>
                <div className="eyebrow">Your business journey</div>
                <h2>Building your future in Vietnam.</h2>
              </div>
              <p>Practical legal guidance at every stage of your business journey.</p>
            </div>
          </Reveal>

          <div className="journey-grid">
            {BUSINESS_JOURNEY.map((step, idx) => (
              <Reveal key={step.number} delay={idx * 70}>
                <article className="journey-card">
                  <span className="journey-num">{step.number}</span>
                  <h3>{step.title}</h3>
                  <p>{step.description}</p>
                  <span className="journey-tag">{step.tag}</span>
                </article>
              </Reveal>
            ))}
          </div>
        </div>
      </section>

      {/* 4. Managing Partner */}
      <section className="section" id="firm">
        <div className="wrap">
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
                <h2>{MANAGING_PARTNER.heading}</h2>
                <div className="gold-rule" />
                <h3 className="red" style={{ fontSize: '1.85rem' }}>
                  {MANAGING_PARTNER.name}
                </h3>
                <div className="partner-role">{MANAGING_PARTNER.role}</div>
                <div className="partner-creds">{MANAGING_PARTNER.credentialsLine}</div>
                <p>{MANAGING_PARTNER.bio}</p>
                <div style={{ marginTop: 26, display: 'flex', flexWrap: 'wrap', gap: 18, alignItems: 'center' }}>
                  <Link className="btn" to="/firm">
                    Full Firm &amp; Leadership Profile <ArrowUpRight size={15} />
                  </Link>
                  <Link className="text-link" to="/profile">
                    <FileText size={15} /> Read 2026 Firm Profile PDF <ArrowRight size={15} />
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

          <div className="profile-subhead">
            <div className="eyebrow">Professional memberships &amp; credentials</div>
            <h3>A commitment to professional excellence.</h3>
          </div>

          <div className="membership-grid">
            {MANAGING_PARTNER.memberships.map((m) => (
              <div key={m.acronym} className="member-item">
                <strong>{m.acronym}</strong>
                <small>{m.detail}</small>
              </div>
            ))}
          </div>
          <p className="note">{MANAGING_PARTNER.membershipDisclaimer}</p>
        </div>
      </section>

      {/* 5. Core Expertise */}
      <section className="section section-warm" id="expertise">
        <div className="wrap">
          <Reveal>
            <div className="section-intro">
              <div>
                <div className="eyebrow">Our expertise</div>
                <h2>Legal solutions for modern businesses.</h2>
              </div>
              <div>
                <p>
                  Legal insight aligned with your commercial objectives, from initial investment to ongoing business operations.
                </p>
                <div style={{ marginTop: 18 }}>
                  <Link className="text-link" to="/expertise">
                    View all 15 Practice Areas <ArrowRight size={15} />
                  </Link>
                </div>
              </div>
            </div>
          </Reveal>

          <div className="services-grid">
            {featuredPractices.map((practice, idx) => (
              <Reveal key={practice.slug} delay={idx * 55}>
                <Link className="service-card" to={`/expertise/${practice.slug}`}>
                  <span className="service-num">{practice.number}</span>
                  <h3>{practice.title}</h3>
                  <p>{practice.shortDesc}</p>
                  <div className="service-footer">
                    <span>Explore practice</span>
                    <ArrowUpRight size={18} className="arrow-glide" />
                  </div>
                </Link>
              </Reveal>
            ))}
          </div>
        </div>
      </section>

      {/* 6. Representative Clients */}
      <section className="section" id="clients">
        <div className="wrap">
          <Reveal>
            <div className="section-intro">
              <div>
                <div className="eyebrow">Representative experience</div>
                <h2>Experience across industries.</h2>
              </div>
              <div>
                <p>Selected organisations listed in our Managing Partner’s professional background.</p>
                <div style={{ marginTop: 16 }}>
                  <Link className="text-link" to="/firm#clients-directory">
                    View full 50+ client &amp; partner directory <ArrowRight size={15} />
                  </Link>
                </div>
              </div>
            </div>
          </Reveal>

          <ClientLogosGrid />
        </div>
      </section>

      {/* 7. Legal Insights & Articles (from Firm Profile PDF) */}
      <section className="section section-warm" id="insights">
        <div className="wrap">
          <Reveal>
            <div className="section-intro">
              <div>
                <div className="eyebrow">Insights &amp; publications</div>
                <h2>Legal perspectives from our 2026 Firm Profile.</h2>
              </div>
              <div>
                <p>
                  In-depth articles covering foreign investment, semiconductor incentives, FinTech, data privacy, ESG, and dispute resolution in Vietnam.
                </p>
                <div style={{ marginTop: 16 }}>
                  <Link className="text-link" to="/insights">
                    Read all 8 Legal Articles <ArrowRight size={15} />
                  </Link>
                </div>
              </div>
            </div>
          </Reveal>

          <div className="articles-grid">
            {spotlightArticles.map((article, idx) => (
              <Reveal key={article.slug} delay={idx * 65}>
                <article className="article-card">
                  <Link to={`/insights/${article.slug}`} className="article-card-media">
                    <img src={assetUrl(article.coverImage)} alt={article.title} loading="lazy" />
                  </Link>
                  <div className="article-card-body">
                    <span className="article-meta">{article.category}</span>
                    <h3>
                      <Link to={`/insights/${article.slug}`}>{article.title}</Link>
                    </h3>
                    <p>{article.excerpt}</p>
                    <div className="article-card-foot">
                      <span>{article.readTime}</span>
                      <Link className="text-link" to={`/insights/${article.slug}`}>
                        Read article <ArrowRight size={14} />
                      </Link>
                    </div>
                  </div>
                </article>
              </Reveal>
            ))}
          </div>
        </div>
      </section>

      {/* 8. Our Activities */}
      <section className="section" id="activities">
        <div className="wrap">
          <Reveal>
            <div className="section-intro">
              <div>
                <div className="eyebrow">Professional engagement</div>
                <h2>Our Activities</h2>
              </div>
              <div>
                <p>
                  Professional events, international legal exchanges, academic engagement and community activities.
                </p>
                <div style={{ marginTop: 16 }}>
                  <Link className="text-link" to="/activities">
                    Open full gallery &amp; media archive <ArrowRight size={15} />
                  </Link>
                </div>
              </div>
            </div>
          </Reveal>

          <ActivitiesCarousel />
          <p className="note">
            Photographs from professional activities. Participation does not imply an institutional partnership or endorsement.
          </p>
        </div>
      </section>

      {/* 9. News & Events */}
      <section className="section section-warm" id="news">
        <div className="wrap">
          <Reveal>
            <div className="section-intro">
              <div>
                <div className="eyebrow">News &amp; events</div>
                <h2>Beyond the practice of law.</h2>
              </div>
              <div />
            </div>
          </Reveal>

          <div className="news-grid">
            {NEWS_EVENTS.map((item) => (
              <article key={item.id} className="news-card">
                <img src={assetUrl(item.image)} alt={item.title} loading="lazy" />
                <span className="meta">{item.meta}</span>
                <h3>{item.title}</h3>
                <p>{item.summary}</p>
                {item.articleSlug && (
                  <div style={{ marginTop: 12 }}>
                    <Link className="text-link" to={`/insights/${item.articleSlug}`}>
                      Read related briefing <ArrowRight size={14} />
                    </Link>
                  </div>
                )}
              </article>
            ))}
          </div>
        </div>
      </section>

      {/* 10. Consultation Band */}
      <section className="section section-crimson" id="contact">
        <div className="wrap">
          <div className="contact-grid">
            <Reveal>
              <div>
                <div className="eyebrow">Let’s start a conversation</div>
                <h2>Your next opportunity starts in Vietnam.</h2>
                <p style={{ marginTop: 20 }}>
                  Whether you are exploring a new investment or managing an established business, we welcome the opportunity to discuss your legal needs.
                </p>
                <div className="contact-details">
                  <span>{FIRM_INFO.contact.partnerPhone} · {FIRM_INFO.contact.officePhone}</span>
                  <span>{FIRM_INFO.contact.partnerEmail} · {FIRM_INFO.contact.officeEmail}</span>
                  <span style={{ fontSize: 13.5, color: '#f5cda0' }}>{FIRM_INFO.contact.officeAddress}</span>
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

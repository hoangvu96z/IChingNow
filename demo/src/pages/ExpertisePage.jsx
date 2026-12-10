import { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { ArrowUpRight, FileText } from 'lucide-react';
import { PRACTICE_CATEGORIES, PRACTICES } from '../data/practicesData';
import Reveal from '../components/Reveal';
import SeoHead, { buildBreadcrumbSchema, buildCanonicalUrl } from '../components/SeoHead';

const EXPERTISE_SCHEMA = {
  '@context': 'https://schema.org',
  '@graph': [
    {
      '@type': 'CollectionPage',
      name: 'Areas of Practice | MIT Counsel',
      url: buildCanonicalUrl('/expertise'),
      mainEntity: {
        '@type': 'ItemList',
        itemListElement: PRACTICES.map((p, idx) => ({
          '@type': 'ListItem',
          position: idx + 1,
          name: p.title,
          url: buildCanonicalUrl(`/expertise/${p.slug}`),
        })),
      },
    },
    buildBreadcrumbSchema([
      { name: 'Home', path: '/' },
      { name: 'Expertise', path: '/expertise' },
    ]),
  ],
};

export default function ExpertisePage() {
  const [selectedCategory, setSelectedCategory] = useState('All');
  const [query, setQuery] = useState('');

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return PRACTICES.filter((p) => {
      const catMatch = selectedCategory === 'All' || p.category === selectedCategory;
      const textMatch =
        !q ||
        p.title.toLowerCase().includes(q) ||
        p.shortDesc.toLowerCase().includes(q) ||
        p.overview.toLowerCase().includes(q);
      return catMatch && textMatch;
    });
  }, [selectedCategory, query]);

  return (
    <>
      <SeoHead
        title="Areas of Practice & Expertise"
        description="Explore all 15 practice areas of MIT Counsel in Vietnam: Foreign Investment, Corporate & Commercial, M&A, FinTech, Semiconductors, Data Privacy, IP, and Arbitration."
        path="/expertise"
        jsonLd={EXPERTISE_SCHEMA}
      />
      <section className="page-hero">
        <div className="wrap">
          <div className="breadcrumbs">
            <Link to="/">Home</Link>
            <span>/</span>
            <span>Expertise</span>
          </div>
          <div className="eyebrow">Areas of Practice</div>
          <h1>Legal solutions built for Vietnam’s evolving commercial &amp; technology sectors.</h1>
          <p className="page-hero-desc">
            Explore all {PRACTICES.length} practice areas from MIT Counsel’s core commercial mandates and 2026 Firm Profile—from Foreign Investment and M&amp;A to Semiconductors, FinTech, Data Governance, and Arbitration.
          </p>
        </div>
      </section>

      <section className="section">
        <div className="wrap">
          <div className="filter-bar">
            <div className="pill-group" role="group" aria-label="Filter practices by category">
              {PRACTICE_CATEGORIES.map((cat) => (
                <button
                  key={cat}
                  type="button"
                  className={`pill-btn${selectedCategory === cat ? ' active' : ''}`}
                  onClick={() => setSelectedCategory(cat)}
                >
                  {cat}
                </button>
              ))}
            </div>

            <input
              type="search"
              className="search-input"
              placeholder="Search practice areas..."
              aria-label="Search practice areas"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
            />
          </div>

          {filtered.length === 0 ? (
            <div style={{ padding: '48px 24px', background: 'var(--paper)', textAlign: 'center' }}>
              <p>No practice areas matched “{query}”. Try clearing the search filter.</p>
            </div>
          ) : (
            <div className="services-grid">
              {filtered.map((practice, idx) => (
                <Reveal key={practice.slug} delay={(idx % 6) * 45}>
                  <Link className="service-card" to={`/expertise/${practice.slug}`}>
                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                      <span className="service-num">{practice.number}</span>
                      <span style={{ fontSize: 11, color: 'var(--ink-muted)', fontWeight: 600 }}>
                        {practice.category}
                      </span>
                    </div>
                    <h3>{practice.title}</h3>
                    <p>{practice.shortDesc}</p>
                    <div className="service-footer">
                      <span>View scope &amp; services</span>
                      <ArrowUpRight size={18} className="arrow-glide" />
                    </div>
                  </Link>
                </Reveal>
              ))}
            </div>
          )}

          <div
            style={{
              marginTop: 54,
              padding: 32,
              background: 'var(--paper)',
              border: '1px solid var(--line)',
              display: 'flex',
              flexWrap: 'wrap',
              justifyContent: 'space-between',
              alignItems: 'center',
              gap: 20,
            }}
          >
            <div>
              <div className="eyebrow" style={{ marginBottom: 8 }}>Complete Brochure</div>
              <h3 style={{ fontSize: '1.65rem' }}>Prefer reading the full 36-page Firm Profile 2026?</h3>
              <p style={{ marginTop: 6 }}>
                Open our online PDF viewer directly at the Areas of Practice chapter (page 14).
              </p>
            </div>
            <Link className="btn" to="/profile?page=14">
              <FileText size={16} /> Open Practice Chapters in PDF
            </Link>
          </div>
        </div>
      </section>
    </>
  );
}

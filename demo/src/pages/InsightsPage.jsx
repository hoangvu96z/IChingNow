import { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { ArrowRight, FileText } from 'lucide-react';
import { ARTICLE_CATEGORIES, ARTICLES } from '../data/articlesData';
import { assetUrl } from '../utils/assetUrl';
import Reveal from '../components/Reveal';
import SeoHead, { buildBreadcrumbSchema, buildCanonicalUrl } from '../components/SeoHead';

const INSIGHTS_SCHEMA = {
  '@context': 'https://schema.org',
  '@graph': [
    {
      '@type': 'CollectionPage',
      name: 'Legal Insights & Articles | MIT Counsel',
      url: buildCanonicalUrl('/insights'),
      mainEntity: {
        '@type': 'ItemList',
        itemListElement: ARTICLES.map((a, idx) => ({
          '@type': 'ListItem',
          position: idx + 1,
          name: a.title,
          url: buildCanonicalUrl(`/insights/${a.slug}`),
        })),
      },
    },
    buildBreadcrumbSchema([
      { name: 'Home', path: '/' },
      { name: 'Insights', path: '/insights' },
    ]),
  ],
};

export default function InsightsPage() {
  const [category, setCategory] = useState('All');
  const [search, setSearch] = useState('');

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return ARTICLES.filter((art) => {
      const catOk = category === 'All' || art.category === category;
      const textOk =
        !q ||
        art.title.toLowerCase().includes(q) ||
        art.excerpt.toLowerCase().includes(q) ||
        art.category.toLowerCase().includes(q);
      return catOk && textOk;
    });
  }, [category, search]);

  return (
    <>
      <SeoHead
        title="Legal Insights & Articles"
        description="Read 8 legal articles from MIT Counsel's 2026 Firm Profile covering Vietnam FDI, semiconductors, FinTech, PDPD data governance, ESG, e-commerce, IP, and ADR."
        path="/insights"
        jsonLd={INSIGHTS_SCHEMA}
      />
      <section className="page-hero">
        <div className="wrap">
          <div className="breadcrumbs">
            <Link to="/">Home</Link>
            <span>/</span>
            <span>Insights</span>
          </div>
          <div className="eyebrow">Legal Insights &amp; Articles</div>
          <h1>Regulatory briefings &amp; commercial analysis from our 2026 Firm Profile.</h1>
          <p className="page-hero-desc">
            Practical legal commentary distilled from MIT Counsel’s 2026 Firm Profile across FDI, semiconductors, FinTech, data governance, ESG, e-commerce, IP, and dispute resolution.
          </p>
          <div style={{ marginTop: 24 }}>
            <Link className="btn btn-outline" to="/profile">
              <FileText size={16} /> Open Full Firm Profile PDF Viewer
            </Link>
          </div>
        </div>
      </section>

      <section className="section">
        <div className="wrap">
          <div className="filter-bar">
            <div className="pill-group" role="group" aria-label="Filter articles by topic">
              {ARTICLE_CATEGORIES.map((cat) => (
                <button
                  key={cat}
                  type="button"
                  className={`pill-btn${category === cat ? ' active' : ''}`}
                  onClick={() => setCategory(cat)}
                >
                  {cat}
                </button>
              ))}
            </div>

            <input
              type="search"
              className="search-input"
              placeholder="Search articles..."
              aria-label="Search articles"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
            />
          </div>

          {filtered.length === 0 ? (
            <div style={{ padding: 40, background: 'var(--paper)', textAlign: 'center' }}>
              <p>No articles found matching “{search}”.</p>
            </div>
          ) : (
            <div className="articles-grid">
              {filtered.map((article, idx) => (
                <Reveal key={article.slug} delay={(idx % 3) * 60}>
                  <article className="article-card">
                    <Link to={`/insights/${article.slug}`} className="article-card-media">
                      <img src={assetUrl(article.coverImage)} alt={article.title} />
                    </Link>
                    <div className="article-card-body">
                      <span className="article-meta">{article.category}</span>
                      <h3>
                        <Link to={`/insights/${article.slug}`}>{article.title}</Link>
                      </h3>
                      <p>{article.excerpt}</p>
                      <div className="article-card-foot">
                        <span>{article.readTime} · PDF p.{article.pdfPageRef}</span>
                        <Link className="text-link" to={`/insights/${article.slug}`}>
                          Read <ArrowRight size={14} />
                        </Link>
                      </div>
                    </div>
                  </article>
                </Reveal>
              ))}
            </div>
          )}
        </div>
      </section>
    </>
  );
}

import { Link, useParams } from 'react-router-dom';
import { ArrowLeft, ArrowRight, ArrowUpRight, CheckCircle2, FileText } from 'lucide-react';
import { PRACTICES } from '../data/practicesData';
import { ARTICLES } from '../data/articlesData';
import SeoHead, { buildBreadcrumbSchema, buildCanonicalUrl } from '../components/SeoHead';

export default function PracticeDetailPage() {
  const { slug } = useParams();
  const practice = PRACTICES.find((p) => p.slug === slug);

  if (!practice) {
    return (
      <>
        <SeoHead
          title="Practice Area Not Found"
          description="The requested MIT Counsel practice area could not be found."
          path="/expertise"
        />
        <section className="section">
          <div className="wrap">
            <h1>Practice Area Not Found</h1>
            <p style={{ marginTop: 14 }}>The requested practice area could not be found.</p>
            <Link className="btn" to="/expertise" style={{ marginTop: 22 }}>
              <ArrowLeft size={15} /> Back to All Practice Areas
            </Link>
          </div>
        </section>
      </>
    );
  }

  const relatedArticles = ARTICLES.filter((a) => a.practiceSlug === practice.slug);
  const practiceSchema = {
    '@context': 'https://schema.org',
    '@graph': [
      {
        '@type': 'Service',
        name: practice.title,
        serviceType: practice.category,
        description: practice.overview,
        url: buildCanonicalUrl(`/expertise/${practice.slug}`),
        areaServed: 'Vietnam',
        provider: {
          '@type': 'LegalService',
          name: 'MIT Counsel',
          url: buildCanonicalUrl('/'),
        },
      },
      buildBreadcrumbSchema([
        { name: 'Home', path: '/' },
        { name: 'Expertise', path: '/expertise' },
        { name: practice.title, path: `/expertise/${practice.slug}` },
      ]),
    ],
  };

  return (
    <>
      <SeoHead
        title={`${practice.title} — Practice Area`}
        description={practice.overview.slice(0, 158)}
        path={`/expertise/${practice.slug}`}
        jsonLd={practiceSchema}
      />
      <section className="page-hero">
        <div className="wrap">
          <div className="breadcrumbs">
            <Link to="/">Home</Link>
            <span>/</span>
            <Link to="/expertise">Expertise</Link>
            <span>/</span>
            <span>{practice.title}</span>
          </div>
          <div className="eyebrow">
            {practice.number} {practice.category}
          </div>
          <h1>{practice.title}</h1>
          <p className="page-hero-desc">{practice.overview}</p>
          <div style={{ display: 'flex', flexWrap: 'wrap', gap: 16, marginTop: 28 }}>
            <Link
              className="btn"
              to={`/contact?interest=${encodeURIComponent(practice.title)}`}
            >
              Discuss This Matter <ArrowUpRight size={15} />
            </Link>
            <Link className="btn btn-outline" to={`/profile?page=${practice.pdfPage}`}>
              <FileText size={15} /> View Page {practice.pdfPage} in Firm Profile PDF
            </Link>
          </div>
        </div>
      </section>

      <section className="section">
        <div className="wrap">
          <div className="eyebrow">Core Services &amp; Capabilities</div>
          <h2 style={{ marginBottom: 34 }}>How MIT Counsel supports your mandate.</h2>

          <div style={{ display: 'grid', gap: 24 }}>
            {practice.groups.map((group) => (
              <div
                key={group.heading}
                style={{
                  border: '1px solid var(--line)',
                  background: '#ffffff',
                  padding: '28px 30px',
                }}
              >
                <h3 style={{ fontSize: '1.65rem', marginBottom: 16, color: 'var(--crimson)' }}>
                  {group.heading}
                </h3>
                <ul style={{ listStyle: 'none', padding: 0, margin: 0, display: 'grid', gap: 12 }}>
                  {group.items.map((item) => (
                    <li
                      key={item}
                      style={{ display: 'flex', gap: 12, alignItems: 'flex-start', color: 'var(--ink)' }}
                    >
                      <CheckCircle2
                        size={18}
                        style={{ flexShrink: 0, marginTop: 4, color: 'var(--crimson)' }}
                      />
                      <span>{item}</span>
                    </li>
                  ))}
                </ul>
              </div>
            ))}
          </div>

          {relatedArticles.length > 0 && (
            <div style={{ marginTop: 56 }}>
              <div className="eyebrow">Related Legal Insights</div>
              <h3 style={{ fontSize: '1.85rem', marginBottom: 22 }}>
                Published briefings on {practice.title}
              </h3>
              <div className="articles-grid" style={{ gridTemplateColumns: 'repeat(auto-fit, minmax(300px, 1fr))' }}>
                {relatedArticles.map((art) => (
                  <article key={art.slug} className="article-card">
                    <div className="article-card-body">
                      <span className="article-meta">{art.category}</span>
                      <h3>
                        <Link to={`/insights/${art.slug}`}>{art.title}</Link>
                      </h3>
                      <p>{art.excerpt}</p>
                      <div className="article-card-foot">
                        <span>{art.readTime}</span>
                        <Link className="text-link" to={`/insights/${art.slug}`}>
                          Read article <ArrowRight size={14} />
                        </Link>
                      </div>
                    </div>
                  </article>
                ))}
              </div>
            </div>
          )}

          <div style={{ marginTop: 44 }}>
            <Link className="text-link" to="/expertise">
              <ArrowLeft size={15} /> Back to all practice areas
            </Link>
          </div>
        </div>
      </section>
    </>
  );
}

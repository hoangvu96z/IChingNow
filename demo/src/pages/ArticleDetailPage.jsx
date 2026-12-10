import { Link, useParams } from 'react-router-dom';
import { ArrowLeft, ArrowRight, ArrowUpRight, FileText } from 'lucide-react';
import { ARTICLES } from '../data/articlesData';
import { assetUrl } from '../utils/assetUrl';
import SeoHead, {
  buildAbsoluteAssetUrl,
  buildBreadcrumbSchema,
  buildCanonicalUrl,
} from '../components/SeoHead';

export default function ArticleDetailPage() {
  const { slug } = useParams();
  const article = ARTICLES.find((a) => a.slug === slug);

  if (!article) {
    return (
      <>
        <SeoHead
          title="Article Not Found"
          description="The requested MIT Counsel legal insight article could not be found."
          path="/insights"
        />
        <section className="section">
          <div className="wrap">
            <h1>Article Not Found</h1>
            <p style={{ marginTop: 14 }}>The requested legal insight article could not be found.</p>
            <Link className="btn" to="/insights" style={{ marginTop: 22 }}>
              <ArrowLeft size={15} /> Back to Insights
            </Link>
          </div>
        </section>
      </>
    );
  }

  const related = ARTICLES.filter((a) => a.slug !== article.slug).slice(0, 3);
  const articleSchema = {
    '@context': 'https://schema.org',
    '@graph': [
      {
        '@type': 'Article',
        headline: article.title,
        description: article.excerpt,
        articleSection: article.category,
        image: buildAbsoluteAssetUrl(article.coverImage),
        mainEntityOfPage: buildCanonicalUrl(`/insights/${article.slug}`),
        author: {
          '@type': 'Person',
          name: article.author,
        },
        publisher: {
          '@type': 'Organization',
          name: 'MIT Counsel',
          logo: {
            '@type': 'ImageObject',
            url: buildAbsoluteAssetUrl('images/mit-emblem.png'),
          },
        },
      },
      buildBreadcrumbSchema([
        { name: 'Home', path: '/' },
        { name: 'Insights', path: '/insights' },
        { name: article.title, path: `/insights/${article.slug}` },
      ]),
    ],
  };

  return (
    <>
      <SeoHead
        title={article.title}
        description={article.excerpt}
        path={`/insights/${article.slug}`}
        image={article.coverImage}
        type="article"
        jsonLd={articleSchema}
      />
      <section className="page-hero">
        <div className="wrap">
          <div className="breadcrumbs">
            <Link to="/">Home</Link>
            <span>/</span>
            <Link to="/insights">Insights</Link>
            <span>/</span>
            <span>{article.category}</span>
          </div>
          <div className="eyebrow">
            {article.category} · {article.readTime}
          </div>
          <h1>{article.title}</h1>
          <p className="page-hero-desc">{article.excerpt}</p>
          <div
            style={{
              marginTop: 24,
              display: 'flex',
              flexWrap: 'wrap',
              gap: 18,
              alignItems: 'center',
              fontSize: 13.5,
              color: 'var(--ink-muted)',
            }}
          >
            <span>
              By <strong style={{ color: 'var(--ink)' }}>{article.author}</strong> · {article.date}
            </span>
            <Link className="btn" to={`/profile?page=${article.pdfPageRef}`}>
              <FileText size={15} /> View Source in Firm Profile PDF (p.{article.pdfPageRef})
            </Link>
          </div>
        </div>
      </section>

      <section className="section">
        <div className="wrap" style={{ maxWidth: 940 }}>
          <div style={{ marginBottom: 34, overflow: 'hidden', border: '1px solid var(--line)' }}>
            <img
              src={assetUrl(article.coverImage)}
              alt={article.title}
              style={{ width: '100%', maxHeight: 440, objectFit: 'cover' }}
            />
          </div>

          <div
            style={{
              background: 'var(--paper)',
              borderLeft: '3px solid var(--crimson)',
              padding: '24px 28px',
              marginBottom: 40,
            }}
          >
            <div className="eyebrow" style={{ marginBottom: 10 }}>Key Takeaways</div>
            <ul style={{ margin: 0, paddingLeft: 20, display: 'grid', gap: 10, color: 'var(--ink)' }}>
              {article.keyTakeaways.map((point) => (
                <li key={point}>{point}</li>
              ))}
            </ul>
          </div>

          <div style={{ display: 'grid', gap: 36 }}>
            {article.sections.map((sec) => (
              <section key={sec.heading}>
                <h2 style={{ fontSize: '2rem', marginBottom: 16 }}>{sec.heading}</h2>
                <div style={{ display: 'grid', gap: 14 }}>
                  {sec.paragraphs.map((p) => (
                    <p key={p} style={{ fontSize: 16.5, color: 'var(--ink)' }}>
                      {p}
                    </p>
                  ))}
                </div>
                {sec.bullets && (
                  <ul
                    style={{
                      marginTop: 16,
                      paddingLeft: 22,
                      display: 'grid',
                      gap: 10,
                      color: 'var(--ink-muted)',
                    }}
                  >
                    {sec.bullets.map((b) => (
                      <li key={b}>{b}</li>
                    ))}
                  </ul>
                )}
              </section>
            ))}
          </div>

          <div
            style={{
              marginTop: 48,
              padding: 28,
              background: 'var(--crimson)',
              color: '#fff',
              display: 'flex',
              flexWrap: 'wrap',
              justifyContent: 'space-between',
              alignItems: 'center',
              gap: 18,
            }}
          >
            <div>
              <h3 style={{ color: '#fff', fontSize: '1.65rem' }}>
                Need tailored legal advice on {article.category}?
              </h3>
              <p style={{ color: '#f3dad6', marginTop: 6 }}>
                Connect with our practice team in Ho Chi Minh City.
              </p>
            </div>
            <div style={{ display: 'flex', gap: 12, flexWrap: 'wrap' }}>
              <Link className="btn btn-light" to="/contact">
                Request Consultation <ArrowUpRight size={15} />
              </Link>
              <Link className="btn btn-ghost-light" to={`/expertise/${article.practiceSlug}`}>
                Related Practice <ArrowRight size={15} />
              </Link>
            </div>
          </div>

          <div style={{ marginTop: 34 }}>
            <Link className="text-link" to="/insights">
              <ArrowLeft size={15} /> Back to all legal articles
            </Link>
          </div>
        </div>
      </section>

      <section className="section section-warm">
        <div className="wrap">
          <div className="eyebrow">Continue Reading</div>
          <h2 style={{ marginBottom: 30 }}>More insights from MIT Counsel</h2>
          <div className="articles-grid">
            {related.map((item) => (
              <article key={item.slug} className="article-card">
                <div className="article-card-body">
                  <span className="article-meta">{item.category}</span>
                  <h3>
                    <Link to={`/insights/${item.slug}`}>{item.title}</Link>
                  </h3>
                  <p>{item.excerpt}</p>
                  <div className="article-card-foot">
                    <span>{item.readTime}</span>
                    <Link className="text-link" to={`/insights/${item.slug}`}>
                      Read <ArrowRight size={14} />
                    </Link>
                  </div>
                </div>
              </article>
            ))}
          </div>
        </div>
      </section>
    </>
  );
}

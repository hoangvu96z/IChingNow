import React, { useMemo } from 'react';
import { getAppLink } from '@shared/utils/appLinks.mjs';
import { APPS_BY_ID } from '../data/appsCatalog.js';
import { BLOG_ARTICLES } from '../data/blogArticles.js';
import { getRelatedArticles } from '../utils/homeModel.mjs';
import { BaguaSidebarEmblem } from './MandalaArtwork.jsx';

function resolveHref(path) {
  return getAppLink(
    path,
    { DEV: import.meta.env.DEV },
    typeof window !== 'undefined' ? window.location : null,
  );
}

export default function BlogArticleView({
  article,
  articles = BLOG_ARTICLES,
  onBackHome,
  onOpenArticle,
}) {
  const relatedApp = APPS_BY_ID[article.relatedAppId] || APPS_BY_ID.tuvi;
  const relatedPosts = useMemo(
    () => getRelatedArticles(articles, article.slug, article.category, 3),
    [articles, article.slug, article.category],
  );

  const isTetArticle = article.category === 'tet-2027';

  return (
    <article className={`hh-article-page${isTetArticle ? ' hh-article-page--tet' : ''}`}>
      {isTetArticle && (
        <div className="hh-tet-article-strip">
          <div className="hh-container hh-tet-article-strip-inner">
            <span>🧧 Chuyên mục Xuân Đinh Mùi 2027</span>
            <button type="button" onClick={onBackHome}>
              ← Về chuyên mục Tết
            </button>
          </div>
        </div>
      )}
      <div className="hh-container">
        {/* Breadcrumb */}
        <nav className="hh-breadcrumb" aria-label="Đường dẫn bài viết">
          <button type="button" className="hh-breadcrumb-link" onClick={onBackHome}>
            {isTetArticle ? 'Chuyên mục Tết 2027' : 'Trang chủ HuyenHocApp'}
          </button>
          <span aria-hidden="true">/</span>
          <span>{article.categoryLabel}</span>
          <span aria-hidden="true">/</span>
          <span className="hh-breadcrumb-current">{article.title}</span>
        </nav>

        <div className="hh-article-layout">
          {/* Left Main Content (~70% matching reference detail view) */}
          <div className="hh-article-main">
            <div className="hh-article-badges">
              <span className="hh-article-pill">{article.categoryLabel}</span>
              <span className="hh-article-pill hh-pill-subtle">{article.level}</span>
              <span className="hh-article-stat">{article.readMinutes} phút đọc · {article.publishedAt}</span>
            </div>

            <h1 className="hh-article-title">{article.title}</h1>
            <p className="hh-article-subtitle">{article.subtitle}</p>

            {article.coverImageUrl && (
              <div className="hh-article-cover-wrap">
                <img
                  src={article.coverImageUrl}
                  alt={article.title}
                  className="hh-article-cover-img"
                />
              </div>
            )}

            {/* Key Takeaways Box */}
            {Array.isArray(article.keyTakeaways) && article.keyTakeaways.length > 0 && (
              <div className="hh-takeaways-box">
                <h2>Điểm cốt lõi cần nhớ</h2>
                <ul>
                  {article.keyTakeaways.map((item) => (
                    <li key={item}>{item}</li>
                  ))}
                </ul>
              </div>
            )}

            {/* Article Sections */}
            <div className="hh-article-body">
              {article.sections.map((section) => (
                <section key={section.heading} className="hh-article-section">
                  <h2>{section.heading}</h2>
                  {section.paragraphs.map((p, idx) => (
                    <p key={idx}>{p}</p>
                  ))}
                  {Array.isArray(section.bullets) && section.bullets.length > 0 && (
                    <ul>
                      {section.bullets.map((bullet) => (
                        <li key={bullet}>{bullet}</li>
                      ))}
                    </ul>
                  )}
                  {section.callout && (
                    <aside className="hh-article-callout">
                      <strong>Gợi ý thực hành:</strong> {section.callout}
                    </aside>
                  )}
                </section>
              ))}
            </div>

            {/* Bottom Related App & Navigation */}
            <div className="hh-article-cta-banner">
              <div>
                <span className="hh-eyebrow">Thực Hành Ngay Sau Khi Đọc</span>
                <h3>Áp dụng trực tiếp trên {relatedApp.name}</h3>
                <p>{relatedApp.tagline}</p>
              </div>
              <a className="hh-btn hh-btn-primary" href={resolveHref(relatedApp.path)}>
                {relatedApp.icon} {relatedApp.ctaLabel} →
              </a>
            </div>

            <div className="hh-article-back-row">
              <button type="button" className="hh-btn hh-btn-outline" onClick={onBackHome}>
                ← Quay lại Trang Chủ &amp; Thư Viện Blog
              </button>
            </div>
          </div>

          {/* Right Sidebar (~30%: Golden Bagua Emblem + Related Study Guides) */}
          <aside className="hh-article-sidebar" aria-label="Tư liệu liên quan">
            <BaguaSidebarEmblem />

            <div className="hh-sidebar-box">
              <h3>Mục lục nhanh</h3>
              <ul className="hh-toc-list">
                {article.sections.map((sec) => (
                  <li key={sec.heading}>{sec.heading}</li>
                ))}
              </ul>
            </div>

            <div className="hh-sidebar-box">
              <h3>Bài học liên quan</h3>
              <div className="hh-related-list">
                {relatedPosts.map((post) => (
                  <button
                    key={post.slug}
                    type="button"
                    className="hh-related-item"
                    onClick={() => onOpenArticle?.(post.slug)}
                  >
                    <span className="hh-related-cat">{post.categoryLabel} · {post.readMinutes}p</span>
                    <strong>{post.title}</strong>
                  </button>
                ))}
              </div>
            </div>
          </aside>
        </div>
      </div>
    </article>
  );
}

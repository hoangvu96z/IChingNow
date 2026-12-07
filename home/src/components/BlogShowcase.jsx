import React, { useMemo, useState } from 'react';
import { useAuth } from '@shared/context/AuthContext.jsx';
import { BLOG_ARTICLES, BLOG_CATEGORIES } from '../data/blogArticles.js';
import { getBlogAdminUrl } from '../services/blogApi.js';
import { filterBlogArticles, getFeaturedBlogLayout } from '../utils/homeModel.mjs';

function ArticleMetaRow({ article }) {
  return (
    <div className="hh-article-meta">
      <span className="hh-article-cat">{article.categoryLabel}</span>
      <span className="hh-meta-dot" aria-hidden="true">·</span>
      <span>{article.readMinutes} phút đọc</span>
      <span className="hh-meta-dot" aria-hidden="true">·</span>
      <span className="hh-article-level">{article.level}</span>
    </div>
  );
}

export default function BlogShowcase({ articles = BLOG_ARTICLES, onOpenArticle }) {
  const { user } = useAuth();
  const [selectedCategory, setSelectedCategory] = useState('all');
  const [searchQuery, setSearchQuery] = useState('');

  const { lead, stacked } = useMemo(() => getFeaturedBlogLayout(articles), [articles]);

  const filteredArticles = useMemo(
    () => filterBlogArticles(articles, { category: selectedCategory, query: searchQuery }),
    [articles, selectedCategory, searchQuery],
  );

  return (
    <section id="blog-section" className="hh-section hh-section-surface" aria-labelledby="blog-heading">
      <div className="hh-container">
        <div className="hh-split-section-head">
          <div className="hh-head-left">
            <span className="hh-eyebrow">Học Tập &amp; Chiêm Nghiệm</span>
            <h2 id="blog-heading" className="hh-section-title hh-title-gold">
              Blog &amp; Cẩm Nang Huyền Học
            </h2>
            <div className="hh-calligraphic-rule" aria-hidden="true" />
          </div>
          <div className="hh-head-right">
            <p className="hh-prompt-strong">Học từ nền tảng để dùng công cụ hiệu quả hơn</p>
            <p className="hh-prompt-gold">
              {articles.length} bài viết hệ thống hóa · Tử Vi · Kinh Dịch · Tarot · Ngũ Hành
            </p>
            {user?.role === 'admin' && (
              <div style={{ marginTop: 10 }}>
                <a
                  href={getBlogAdminUrl()}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="hh-btn hh-btn-outline-sm hh-blog-admin-btn"
                >
                  ✍️ Viết &amp; Quản Lý Bài (Admin) ↗
                </a>
              </div>
            )}
          </div>
        </div>

        {/* Asymmetric 2-Column Featured Magazine Showcase */}
        {lead && (
          <div className="hh-featured-magazine">
            <article
              className="hh-featured-lead"
              onClick={() => onOpenArticle?.(lead.slug)}
            >
              <div className="hh-featured-visual">
                {lead.coverImageUrl ? (
                  <img
                    src={lead.coverImageUrl}
                    alt={lead.title}
                    className="hh-featured-cover-img"
                  />
                ) : (
                  <span className="hh-featured-glyph" aria-hidden="true">{lead.accentIcon}</span>
                )}
                <span className="hh-featured-tag">Bài Tiêu Điểm</span>
              </div>
              <div className="hh-featured-body">
                <ArticleMetaRow article={lead} />
                <h3>{lead.title}</h3>
                <p className="hh-featured-excerpt">{lead.excerpt}</p>
                <button
                  type="button"
                  className="hh-text-action-btn"
                  onClick={(e) => {
                    e.stopPropagation();
                    onOpenArticle?.(lead.slug);
                  }}
                >
                  Đọc toàn bộ bài học →
                </button>
              </div>
            </article>

            <div className="hh-featured-stack">
              {stacked.map((item) => (
                <article
                  key={item.slug}
                  className="hh-stacked-card"
                  onClick={() => onOpenArticle?.(item.slug)}
                >
                  <div className="hh-stacked-icon" aria-hidden="true">
                    {item.accentIcon}
                  </div>
                  <div className="hh-stacked-content">
                    <ArticleMetaRow article={item} />
                    <h3>{item.title}</h3>
                    <p>{item.subtitle}</p>
                  </div>
                </article>
              ))}
            </div>
          </div>
        )}

        {/* Filter & Search Bar */}
        <div className="hh-blog-controls">
          <div className="hh-blog-filters" role="group" aria-label="Lọc bài viết theo chủ đề">
            {BLOG_CATEGORIES.map((cat) => (
              <button
                key={cat.id}
                type="button"
                className={`hh-filter-chip ${selectedCategory === cat.id ? 'is-active' : ''}`}
                onClick={() => setSelectedCategory(cat.id)}
              >
                {cat.label}
              </button>
            ))}
          </div>

          <div className="hh-blog-search-wrap">
            <input
              id="hh-blog-search"
              name="blogSearch"
              type="search"
              className="hh-blog-search"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Tìm bài học (Tứ Hóa, Hào Động...)"
              aria-label="Tìm kiếm bài viết blog"
            />
          </div>
        </div>

        {/* All Matching Study Guides */}
        {filteredArticles.length === 0 ? (
          <div className="hh-blog-empty">
            <p>Không tìm thấy bài viết nào khớp với “{searchQuery}”.</p>
            <button
              type="button"
              className="hh-btn hh-btn-outline-sm"
              onClick={() => {
                setSelectedCategory('all');
                setSearchQuery('');
              }}
            >
              Xem tất cả bài viết
            </button>
          </div>
        ) : (
          <div className="hh-blog-grid">
            {filteredArticles.map((article) => (
              <article
                key={article.slug}
                className="hh-blog-card"
                onClick={() => onOpenArticle?.(article.slug)}
              >
                <div className="hh-blog-card-top">
                  <span className="hh-blog-card-icon" aria-hidden="true">
                    {article.accentIcon}
                  </span>
                  <span className="hh-blog-date">{article.publishedAt}</span>
                </div>
                <ArticleMetaRow article={article} />
                <h3 className="hh-blog-card-title">{article.title}</h3>
                <p className="hh-blog-card-excerpt">{article.excerpt}</p>
                <div className="hh-blog-card-foot">
                  <button
                    type="button"
                    className="hh-text-action-btn"
                    onClick={(e) => {
                      e.stopPropagation();
                      onOpenArticle?.(article.slug);
                    }}
                  >
                    Đọc chi tiết →
                  </button>
                </div>
              </article>
            ))}
          </div>
        )}
      </div>
    </section>
  );
}

import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { useEcosystemTheme } from '@shared/hooks/useEcosystemTheme.js';
import { BLOG_ARTICLES } from './data/blogArticles.js';
import { fetchPublishedBlogPosts } from './services/blogApi.js';
import { buildBlogHash, mergeBlogArticles, parseHashRoute } from './utils/homeModel.mjs';
import HomeHeader from './components/HomeHeader.jsx';
import { HeroMandalaArtwork } from './components/MandalaArtwork.jsx';
import AppsShowcase from './components/AppsShowcase.jsx';
import LibraryExplorer from './components/LibraryExplorer.jsx';
import BlogShowcase from './components/BlogShowcase.jsx';
import BlogArticleView from './components/BlogArticleView.jsx';
import HomeFooter from './components/HomeFooter.jsx';
import TetHub, { TET_HASH, TetPromoBanner } from './components/TetHub.jsx';

const DEFAULT_TITLE = typeof document !== 'undefined' ? document.title : 'HuyenHocApp';
const TET_TITLE = 'Tết Đinh Mùi 2027 · Tuổi xông đất, giờ xuất hành, phi tinh | HuyenHocApp';

const SECTION_DOM_IDS = {
  hero: 'top',
  apps: 'apps-section',
  library: 'library-section',
  blog: 'blog-section',
};

const HASH_TO_SECTION = {
  '#apps-section': 'apps',
  '#library-section': 'library',
  '#blog-section': 'blog',
};

export default function App() {
  const { theme, toggleTheme } = useEcosystemTheme(['spiritnow_theme', 'tuvinow_theme', 'iching_theme'], 'light');

  const [articles, setArticles] = useState(BLOG_ARTICLES);
  const [route, setRoute] = useState(() =>
    typeof window !== 'undefined' ? parseHashRoute(window.location.hash) : { view: 'home', slug: null },
  );
  const [activeSection, setActiveSection] = useState(() =>
    typeof window !== 'undefined' ? HASH_TO_SECTION[window.location.hash] || 'hero' : 'hero',
  );

  useEffect(() => {
    const initialSection = HASH_TO_SECTION[window.location.hash];
    if (!initialSection) return;
    const targetId = SECTION_DOM_IDS[initialSection];
    requestAnimationFrame(() => {
      document.getElementById(targetId)?.scrollIntoView({ behavior: 'smooth', block: 'start' });
    });
  }, []);

  useEffect(() => {
    const controller = new AbortController();
    fetchPublishedBlogPosts({ signal: controller.signal })
      .then((remotePosts) => {
        if (Array.isArray(remotePosts) && remotePosts.length > 0) {
          setArticles(mergeBlogArticles(remotePosts, BLOG_ARTICLES));
        }
      })
      .catch(() => {
        // Keep built-in study articles when backend blog API is unreachable
      });
    return () => controller.abort();
  }, []);

  useEffect(() => {
    const onHashChange = () => {
      setRoute(parseHashRoute(window.location.hash));
    };
    window.addEventListener('hashchange', onHashChange);
    return () => window.removeEventListener('hashchange', onHashChange);
  }, []);

  const currentArticle = useMemo(() => {
    if (route.view !== 'article' || !route.slug) return null;
    return articles.find((a) => a.slug === route.slug) || articles[0];
  }, [articles, route]);

  const handleOpenArticle = useCallback((slug) => {
    const nextHash = buildBlogHash(slug);
    if (window.location.hash !== nextHash) {
      window.location.hash = nextHash;
    } else {
      setRoute({ view: 'article', slug });
    }
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }, []);

  const handleNavigateSection = useCallback((sectionId) => {
    setActiveSection(sectionId);
    if (sectionId === 'tet') {
      if (window.location.hash !== TET_HASH) {
        window.location.hash = TET_HASH;
      } else {
        setRoute({ view: 'tet', slug: null });
      }
      window.scrollTo({ top: 0, behavior: 'smooth' });
      return;
    }
    if (window.location.hash) {
      window.history.pushState(null, '', window.location.pathname + window.location.search);
      setRoute({ view: 'home', slug: null });
    }
    requestAnimationFrame(() => {
      const targetId = SECTION_DOM_IDS[sectionId] || 'top';
      if (sectionId === 'hero') {
        window.scrollTo({ top: 0, behavior: 'smooth' });
        return;
      }
      const el = document.getElementById(targetId);
      if (el) {
        el.scrollIntoView({ behavior: 'smooth', block: 'start' });
      } else {
        window.scrollTo({ top: 0, behavior: 'smooth' });
      }
    });
  }, []);

  const isTetArticle = currentArticle?.category === 'tet-2027';
  const isTetView = !currentArticle && route.view === 'tet';
  const headerActive = currentArticle ? (isTetArticle ? 'tet' : 'blog') : isTetView ? 'tet' : activeSection;

  useEffect(() => {
    if (typeof document === 'undefined') return;
    if (currentArticle) {
      document.title = `${currentArticle.title} | HuyenHocApp`;
    } else {
      document.title = isTetView ? TET_TITLE : DEFAULT_TITLE;
    }
  }, [currentArticle, isTetView]);

  // Reset scroll whenever a new article or the Tết hub is opened.
  const currentSlug = currentArticle?.slug || null;
  useEffect(() => {
    if (typeof window === 'undefined') return;
    if (currentSlug || isTetView) window.scrollTo(0, 0);
  }, [currentSlug, isTetView]);

  return (
    <div id="top" className="hh-shell">
      <HomeHeader
        theme={theme}
        onToggleTheme={toggleTheme}
        activeSection={headerActive}
        onNavigateSection={handleNavigateSection}
      />

      <main className="hh-main">
        {currentArticle ? (
          <BlogArticleView
            article={currentArticle}
            articles={articles}
            onBackHome={() => handleNavigateSection(isTetArticle ? 'tet' : 'blog')}
            onOpenArticle={handleOpenArticle}
          />
        ) : isTetView ? (
          <TetHub articles={articles} onOpenArticle={handleOpenArticle} />
        ) : (
          <>
            {/* Hero Banner modeled on runechualanh.com (warm parchment fading smoothly into white/surface) */}
            <section className="hh-hero-band" aria-labelledby="hero-title">
              <div className="hh-container hh-hero-grid">
                <div className="hh-hero-copy">
                  <span className="hh-hero-pill">🏮 Hệ Sinh Thái Huyền Học Thực Hành</span>
                  <h1 id="hero-title" className="hh-hero-title">
                    HuyenHocApp
                    <br />
                    Khám Phá Tử Vi,
                    <br />
                    Giải Mã Kinh Dịch &amp; Tarot
                  </h1>
                  <p className="hh-hero-intro">
                    Nơi hội tụ trọn bộ công cụ an sao Tử Vi, gieo quẻ Kinh Dịch – Lục Hào, trải bài Tarot 78 lá và kho bài học nền tảng giúp bạn tự học, chiêm nghiệm và ghi chép có hệ thống.
                  </p>
                  <div className="hh-hero-actions">
                    <button
                      type="button"
                      className="hh-btn hh-btn-primary"
                      onClick={() => handleNavigateSection('apps')}
                    >
                      Khám Phá 6 Ứng Dụng →
                    </button>
                    <button
                      type="button"
                      className="hh-btn hh-btn-outline"
                      onClick={() => handleNavigateSection('blog')}
                    >
                      Đọc Blog Huyền Học
                    </button>
                  </div>
                </div>

                <div className="hh-hero-art">
                  <HeroMandalaArtwork />
                </div>
              </div>
              <div className="hh-hero-fade" aria-hidden="true" />
            </section>

            {/* Seasonal Tết Đinh Mùi 2027 entry point */}
            <TetPromoBanner onOpenTet={() => handleNavigateSection('tet')} />

            {/* Quick Apps Grid */}
            <AppsShowcase />

            {/* 3-Level Interactive Reference Library */}
            <LibraryExplorer onOpenArticle={handleOpenArticle} />

            {/* Blog & Educational Guides Showcase */}
            <BlogShowcase articles={articles} onOpenArticle={handleOpenArticle} />
          </>
        )}
      </main>

      <HomeFooter
        onNavigateSection={handleNavigateSection}
        onOpenArticle={handleOpenArticle}
      />
    </div>
  );
}

import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  BookOpen,
  ChevronLeft,
  ChevronRight,
  Download,
  File,
  Maximize2,
  Minimize2,
  ZoomIn,
  ZoomOut,
} from 'lucide-react';
import * as pdfjsLib from 'pdfjs-dist';
import pdfWorkerUrl from 'pdfjs-dist/build/pdf.worker.min.mjs?url';
import { FIRM_INFO, PDF_CHAPTERS } from '../data/firmData';
import { assetUrl } from '../utils/assetUrl';

pdfjsLib.GlobalWorkerOptions.workerSrc = pdfWorkerUrl;

const MAX_CACHE_SIZE = 14;

function buildSpreadPages(page, numPages, isBookSpread) {
  const clamped = Math.max(1, Math.min(numPages, page));
  if (!isBookSpread) return [clamped];
  if (clamped === 1) return [1];
  if (clamped === numPages && numPages % 2 === 0) return [numPages];
  const left = clamped % 2 === 0 ? clamped : clamped - 1;
  const right = left + 1;
  return right <= numPages ? [left, right] : [left];
}

function getAdjacentAnchor(pages, dir, numPages, isBookSpread) {
  if (!isBookSpread) {
    return Math.max(1, Math.min(numPages, pages[0] + dir));
  }
  if (dir > 0) {
    const last = pages[pages.length - 1];
    return Math.min(numPages, last + 1);
  }
  const first = pages[0];
  if (first <= 2) return 1;
  return first - 1;
}

export default function PdfViewer({ initialPage = 1 }) {
  const stageRef = useRef(null);
  const containerRef = useRef(null);
  const pdfDocRef = useRef(null);
  const pageCacheRef = useRef(new Map());
  const inFlightRef = useRef(new Map());
  const flipTimerRef = useRef(null);

  const [numPages, setNumPages] = useState(36);
  const [anchorPage, setAnchorPage] = useState(Math.max(1, initialPage));
  const [pageInput, setPageInput] = useState(String(Math.max(1, initialPage)));
  const [scale, setScale] = useState(1);
  const [isMobile, setIsMobile] = useState(() => {
    if (typeof window !== 'undefined') return window.innerWidth < 900;
    return false;
  });
  const [bookMode, setBookMode] = useState(true);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [isFullscreen, setIsFullscreen] = useState(false);
  const [renderedMap, setRenderedMap] = useState({});
  const [flipState, setFlipState] = useState(null); // { dir: 'next' | 'prev', img: string }

  const isBookSpread = bookMode && !isMobile;
  const pdfSourceUrl = assetUrl(FIRM_INFO.pdfUrl);

  const activePages = useMemo(
    () => buildSpreadPages(anchorPage, numPages, isBookSpread),
    [anchorPage, numPages, isBookSpread]
  );

  useEffect(() => {
    const mq = window.matchMedia('(max-width: 899px)');
    const onChange = (e) => setIsMobile(e.matches);
    setIsMobile(mq.matches);
    mq.addEventListener('change', onChange);
    return () => mq.removeEventListener('change', onChange);
  }, []);

  useEffect(() => {
    const clamped = Math.max(1, Math.min(numPages, initialPage));
    setAnchorPage(clamped);
    setPageInput(String(clamped));
  }, [initialPage, numPages]);

  useEffect(() => {
    let cancelled = false;
    setLoading(true);
    setError('');
    pageCacheRef.current.clear();
    inFlightRef.current.clear();
    setRenderedMap({});

    const loadingTask = pdfjsLib.getDocument(pdfSourceUrl);
    loadingTask.promise
      .then((doc) => {
        if (cancelled) return;
        pdfDocRef.current = doc;
        setNumPages(doc.numPages);
        setLoading(false);
      })
      .catch((err) => {
        if (cancelled) return;
        console.error('Failed to load Firm Profile PDF:', err);
        setError('Unable to initialize the online PDF viewer. You can download the PDF directly below.');
        setLoading(false);
      });

    return () => {
      cancelled = true;
      if (flipTimerRef.current) window.clearTimeout(flipTimerRef.current);
      loadingTask.destroy().catch(() => {});
    };
  }, [pdfSourceUrl]);

  const renderPageToDataUrl = useCallback(
    async (pageNum) => {
      const doc = pdfDocRef.current;
      if (!doc) return null;
      const cacheKey = `${pageNum}@${scale.toFixed(2)}@${isBookSpread ? 'book' : 'single'}`;
      const cache = pageCacheRef.current;

      if (cache.has(cacheKey)) {
        const val = cache.get(cacheKey);
        cache.delete(cacheKey);
        cache.set(cacheKey, val);
        return val;
      }

      if (inFlightRef.current.has(cacheKey)) {
        return inFlightRef.current.get(cacheKey);
      }

      const promise = (async () => {
        const page = await doc.getPage(pageNum);
        const baseViewport = page.getViewport({ scale: 1 });
        const targetWidth = isBookSpread ? 480 * scale : 740 * scale;
        const dpr = Math.min(window.devicePixelRatio || 1, 2);
        const renderScale = (targetWidth / baseViewport.width) * dpr;
        const viewport = page.getViewport({ scale: renderScale });

        const offscreen = document.createElement('canvas');
        offscreen.width = Math.floor(viewport.width);
        offscreen.height = Math.floor(viewport.height);
        const ctx = offscreen.getContext('2d');
        await page.render({ canvasContext: ctx, viewport }).promise;

        const dataUrl = offscreen.toDataURL('image/jpeg', 0.92);
        if (cache.size >= MAX_CACHE_SIZE) {
          const oldestKey = cache.keys().next().value;
          if (oldestKey) cache.delete(oldestKey);
        }
        cache.set(cacheKey, dataUrl);
        return dataUrl;
      })();

      inFlightRef.current.set(cacheKey, promise);
      try {
        return await promise;
      } finally {
        inFlightRef.current.delete(cacheKey);
      }
    },
    [scale, isBookSpread]
  );

  useEffect(() => {
    if (loading || error || !pdfDocRef.current) return undefined;
    let cancelled = false;

    const loadSpreadAndNeighbors = async () => {
      const entries = await Promise.all(
        activePages.map(async (p) => [p, await renderPageToDataUrl(p)])
      );
      if (cancelled) return;

      setRenderedMap((prev) => {
        const next = { ...prev };
        for (const [p, url] of entries) {
          if (url) next[p] = url;
        }
        return next;
      });

      // Prefetch adjacent spreads silently so page flips feel instantaneous
      const nextAnchor = getAdjacentAnchor(activePages, 1, numPages, isBookSpread);
      const prevAnchor = getAdjacentAnchor(activePages, -1, numPages, isBookSpread);
      const prefetchPages = new Set([
        ...buildSpreadPages(nextAnchor, numPages, isBookSpread),
        ...buildSpreadPages(prevAnchor, numPages, isBookSpread),
      ]);
      for (const p of prefetchPages) {
        if (!activePages.includes(p)) {
          renderPageToDataUrl(p)
            .then((url) => {
              if (!cancelled && url) {
                setRenderedMap((prev) => (prev[p] ? prev : { ...prev, [p]: url }));
              }
            })
            .catch(() => {});
        }
      }
    };

    loadSpreadAndNeighbors().catch(() => {});
    return () => {
      cancelled = true;
    };
  }, [activePages, loading, error, numPages, isBookSpread, renderPageToDataUrl]);

  const navigateTo = useCallback(
    (targetPage, animDir = null) => {
      const clamped = Math.max(1, Math.min(numPages, targetPage));
      const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

      if (animDir && !reduceMotion) {
        const sourcePage =
          animDir === 'next' ? activePages[activePages.length - 1] : activePages[0];
        const leafImg = renderedMap[sourcePage] || null;
        if (flipTimerRef.current) window.clearTimeout(flipTimerRef.current);
        setFlipState({ dir: animDir, img: leafImg });
        flipTimerRef.current = window.setTimeout(() => {
          setFlipState(null);
        }, 440);
      }

      setAnchorPage(clamped);
      const nextSpread = buildSpreadPages(clamped, numPages, isBookSpread);
      setPageInput(String(nextSpread[0]));
    },
    [numPages, activePages, renderedMap, isBookSpread]
  );

  const canGoPrev = activePages[0] > 1;
  const canGoNext = activePages[activePages.length - 1] < numPages;

  const stepPage = useCallback(
    (dir) => {
      if (dir < 0 && !canGoPrev) return;
      if (dir > 0 && !canGoNext) return;
      const target = getAdjacentAnchor(activePages, dir, numPages, isBookSpread);
      navigateTo(target, dir > 0 ? 'next' : 'prev');
    },
    [canGoPrev, canGoNext, activePages, numPages, isBookSpread, navigateTo]
  );

  useEffect(() => {
    const onKeyDown = (e) => {
      if (e.target && ['INPUT', 'TEXTAREA', 'SELECT'].includes(e.target.tagName)) return;
      if (e.key === 'ArrowRight') stepPage(1);
      if (e.key === 'ArrowLeft') stepPage(-1);
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [stepPage]);

  const handlePageSubmit = (e) => {
    e.preventDefault();
    const parsed = Number.parseInt(pageInput, 10);
    if (!Number.isNaN(parsed)) {
      const dir = parsed > activePages[activePages.length - 1] ? 'next' : 'prev';
      navigateTo(parsed, dir);
    } else {
      setPageInput(String(activePages[0]));
    }
  };

  const toggleFullscreen = async () => {
    const el = containerRef.current;
    if (!el) return;
    if (!document.fullscreenElement) {
      await el.requestFullscreen?.();
      setIsFullscreen(true);
    } else {
      await document.exitFullscreen?.();
      setIsFullscreen(false);
    }
  };

  const activeChapter =
    [...PDF_CHAPTERS].reverse().find((ch) => activePages[0] >= ch.page) || PDF_CHAPTERS[0];
  const spreadLabel =
    activePages.length === 2
      ? `${activePages[0]}–${activePages[1]}`
      : String(activePages[0]);

  return (
    <div className="pdf-layout" ref={containerRef}>
      <aside className="pdf-sidebar" aria-label="Firm Profile chapters">
        <div className="eyebrow" style={{ marginBottom: 10 }}>
          Contents · {numPages} Pages
        </div>
        <h3 style={{ fontSize: '1.35rem' }}>Firm Profile 2026</h3>
        <p style={{ fontSize: 13, marginTop: 8 }}>
          Click any chapter or click directly on a book page edge to flip through MIT Counsel’s 2026 Firm Profile.
        </p>

        <ul className="pdf-toc-list">
          {PDF_CHAPTERS.map((ch) => {
            const isActive = activeChapter.page === ch.page;
            return (
              <li key={ch.page}>
                <button
                  type="button"
                  className={`pdf-toc-btn${isActive ? ' active' : ''}`}
                  onClick={() => navigateTo(ch.page, ch.page > activePages[0] ? 'next' : 'prev')}
                >
                  <span>{ch.title}</span>
                  <span style={{ fontSize: 11.5, opacity: 0.75 }}>p.{ch.page}</span>
                </button>
              </li>
            );
          })}
        </ul>

        <div style={{ marginTop: 22, paddingTop: 18, borderTop: '1px solid var(--line)' }}>
          <a
            href={pdfSourceUrl}
            download="MIT-Counsel-Firm-Profile-2026.pdf"
            className="btn"
            style={{ width: '100%' }}
          >
            <Download size={15} /> Download Full PDF
          </a>
        </div>
      </aside>

      <div className="pdf-viewer-card">
        <div className="pdf-toolbar">
          <div className="pdf-toolbar-group">
            <button
              type="button"
              className="pdf-tool-btn"
              disabled={!canGoPrev}
              aria-label="Previous page"
              onClick={() => stepPage(-1)}
            >
              <ChevronLeft size={16} /> Prev
            </button>

            <form
              onSubmit={handlePageSubmit}
              style={{ display: 'inline-flex', alignItems: 'center', gap: 6 }}
            >
              <label
                htmlFor="pdf-page-jump"
                style={{ position: 'absolute', left: -9999 }}
              >
                Page number
              </label>
              <input
                id="pdf-page-jump"
                className="pdf-page-input"
                value={pageInput}
                onChange={(e) => setPageInput(e.target.value)}
                onBlur={handlePageSubmit}
                aria-label="Current page number"
              />
              <span style={{ fontSize: 13, color: '#bdb7af' }}>
                ({spreadLabel}) / {numPages}
              </span>
            </form>

            <button
              type="button"
              className="pdf-tool-btn"
              disabled={!canGoNext}
              aria-label="Next page"
              onClick={() => stepPage(1)}
            >
              Next <ChevronRight size={16} />
            </button>
          </div>

          <div className="pdf-toolbar-group">
            {!isMobile && (
              <button
                type="button"
                className="pdf-tool-btn"
                aria-label={bookMode ? 'Switch to single page view' : 'Switch to 2-page book view'}
                onClick={() => setBookMode((m) => !m)}
              >
                {bookMode ? <File size={14} /> : <BookOpen size={14} />}
                <span>{bookMode ? 'Single' : 'Book'}</span>
              </button>
            )}
            <button
              type="button"
              className="pdf-tool-btn"
              aria-label="Zoom out"
              disabled={scale <= 0.75}
              onClick={() => setScale((s) => Math.max(0.75, Number((s - 0.15).toFixed(2))))}
            >
              <ZoomOut size={15} />
            </button>
            <span style={{ fontSize: 12.5, minWidth: 42, textAlign: 'center' }}>
              {Math.round(scale * 100)}%
            </span>
            <button
              type="button"
              className="pdf-tool-btn"
              aria-label="Zoom in"
              disabled={scale >= 1.6}
              onClick={() => setScale((s) => Math.min(1.6, Number((s + 0.15).toFixed(2))))}
            >
              <ZoomIn size={15} />
            </button>
            <button
              type="button"
              className="pdf-tool-btn"
              aria-label={isFullscreen ? 'Exit fullscreen' : 'Enter fullscreen'}
              onClick={toggleFullscreen}
            >
              {isFullscreen ? <Minimize2 size={15} /> : <Maximize2 size={15} />}
            </button>
            <a
              href={pdfSourceUrl}
              target="_blank"
              rel="noreferrer"
              className="pdf-tool-btn"
              title="Open PDF in new tab"
            >
              <Download size={15} /> Open
            </a>
          </div>
        </div>

        <div className="pdf-canvas-stage flipbook-stage" ref={stageRef}>
          {loading && (
            <div style={{ color: '#e6e1da', padding: '56px 16px', textAlign: 'center' }}>
              Opening MIT Counsel Firm Profile 2026 ({numPages} pages)…
            </div>
          )}

          {!loading && error && (
            <div style={{ color: '#ffd2ce', padding: '40px 20px', textAlign: 'center', maxWidth: 460 }}>
              <p style={{ color: '#ffd2ce', marginBottom: 16 }}>{error}</p>
              <a
                href={pdfSourceUrl}
                download="MIT-Counsel-Firm-Profile-2026.pdf"
                className="btn btn-light"
              >
                <Download size={15} /> Download PDF
              </a>
            </div>
          )}

          {!loading && !error && (
            <div className="flipbook-book">
              <div
                className={`flipbook-spread ${activePages.length === 2 ? 'two-page' : 'single-page'}`}
              >
                {activePages.map((p, idx) => {
                  const isLeftSide = activePages.length === 2 && idx === 0;
                  const isSingleCover = activePages.length === 1;
                  const clickDir = isSingleCover
                    ? canGoNext
                      ? 1
                      : -1
                    : isLeftSide
                      ? -1
                      : 1;
                  const canTurn = clickDir > 0 ? canGoNext : canGoPrev;
                  const imgUrl = renderedMap[p];

                  return (
                    <button
                      key={p}
                      type="button"
                      className={`flipbook-page ${isLeftSide ? 'left-page' : 'right-page'}${canTurn ? ' interactive' : ''}`}
                      onClick={() => canTurn && stepPage(clickDir)}
                      aria-label={
                        canTurn
                          ? `Firm Profile page ${p} — click to flip ${clickDir > 0 ? 'forward' : 'back'}`
                          : `Firm Profile page ${p}`
                      }
                    >
                      {imgUrl ? (
                        <img
                          src={imgUrl}
                          alt={`MIT Counsel Firm Profile page ${p}`}
                          className="flipbook-page-img"
                        />
                      ) : (
                        <div className="flipbook-page-placeholder">Rendering page {p}…</div>
                      )}
                      {activePages.length === 2 && (
                        <div
                          className={isLeftSide ? 'flipbook-gutter-left' : 'flipbook-gutter-right'}
                          aria-hidden="true"
                        />
                      )}
                      <span className="flipbook-page-num">Page {p}</span>
                    </button>
                  );
                })}
              </div>

              {flipState && (
                <div
                  className={`flipbook-turning-leaf ${flipState.dir === 'next' ? 'flip-next' : 'flip-prev'}`}
                  aria-hidden="true"
                >
                  {flipState.img && (
                    <img src={flipState.img} alt="" className="flipbook-page-img" />
                  )}
                </div>
              )}

              <div className="flipbook-hint">
                Click a page edge or use ← / → arrow keys to flip pages
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

import { useEffect, useRef, useState } from 'react';
import {
  ChevronLeft,
  ChevronRight,
  Download,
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

export default function PdfViewer({ initialPage = 1 }) {
  const canvasRef = useRef(null);
  const stageRef = useRef(null);
  const containerRef = useRef(null);
  const pdfDocRef = useRef(null);
  const renderTaskRef = useRef(null);

  const [numPages, setNumPages] = useState(36);
  const [pageNumber, setPageNumber] = useState(Math.max(1, initialPage));
  const [pageInput, setPageInput] = useState(String(Math.max(1, initialPage)));
  const [scale, setScale] = useState(1.15);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [isFullscreen, setIsFullscreen] = useState(false);

  const pdfSourceUrl = assetUrl(FIRM_INFO.pdfUrl);

  useEffect(() => {
    setPageNumber(Math.max(1, Math.min(numPages, initialPage)));
    setPageInput(String(Math.max(1, Math.min(numPages, initialPage))));
  }, [initialPage, numPages]);

  useEffect(() => {
    let cancelled = false;
    setLoading(true);
    setError('');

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
      loadingTask.destroy().catch(() => {});
    };
  }, [pdfSourceUrl]);

  useEffect(() => {
    const doc = pdfDocRef.current;
    const canvas = canvasRef.current;
    if (!doc || !canvas || loading || error) return undefined;

    let cancelled = false;

    const renderPage = async () => {
      try {
        if (renderTaskRef.current) {
          renderTaskRef.current.cancel();
        }
        const safePage = Math.max(1, Math.min(doc.numPages, pageNumber));
        const page = await doc.getPage(safePage);
        if (cancelled) return;

        const stageWidth = stageRef.current ? Math.max(320, stageRef.current.clientWidth - 48) : 780;
        const baseViewport = page.getViewport({ scale: 1 });
        const fitScale = Math.min(1.45, stageWidth / baseViewport.width);
        const effectiveScale = fitScale * scale;

        const dpr = window.devicePixelRatio || 1;
        const viewport = page.getViewport({ scale: effectiveScale });
        const context = canvas.getContext('2d');

        canvas.width = Math.floor(viewport.width * dpr);
        canvas.height = Math.floor(viewport.height * dpr);
        canvas.style.width = `${Math.floor(viewport.width)}px`;
        canvas.style.height = `${Math.floor(viewport.height)}px`;

        const renderContext = {
          canvasContext: context,
          transform: dpr !== 1 ? [dpr, 0, 0, dpr, 0, 0] : null,
          viewport,
        };

        const task = page.render(renderContext);
        renderTaskRef.current = task;
        await task.promise;
      } catch (err) {
        if (err?.name !== 'RenderingCancelledException' && !cancelled) {
          console.error('PDF render error:', err);
        }
      }
    };

    renderPage();
    return () => {
      cancelled = true;
    };
  }, [pageNumber, scale, loading, error]);

  const goToPage = (target) => {
    const clamped = Math.max(1, Math.min(numPages, target));
    setPageNumber(clamped);
    setPageInput(String(clamped));
  };

  const handlePageSubmit = (e) => {
    e.preventDefault();
    const parsed = Number.parseInt(pageInput, 10);
    if (!Number.isNaN(parsed)) {
      goToPage(parsed);
    } else {
      setPageInput(String(pageNumber));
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

  const activeChapter = [...PDF_CHAPTERS].reverse().find((ch) => pageNumber >= ch.page) || PDF_CHAPTERS[0];

  return (
    <div className="pdf-layout" ref={containerRef}>
      <aside className="pdf-sidebar" aria-label="Firm Profile chapters">
        <div className="eyebrow" style={{ marginBottom: 10 }}>
          Contents · 36 Pages
        </div>
        <h3 style={{ fontSize: '1.45rem' }}>Firm Profile 2026</h3>
        <p style={{ fontSize: 13, marginTop: 8 }}>
          Jump directly to any chapter of MIT Counsel’s official Firm Profile brochure.
        </p>

        <ul className="pdf-toc-list">
          {PDF_CHAPTERS.map((ch) => {
            const isActive = activeChapter.page === ch.page;
            return (
              <li key={ch.page}>
                <button
                  type="button"
                  className={`pdf-toc-btn${isActive ? ' active' : ''}`}
                  onClick={() => goToPage(ch.page)}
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
              disabled={pageNumber <= 1}
              aria-label="Previous page"
              onClick={() => goToPage(pageNumber - 1)}
            >
              <ChevronLeft size={16} /> Prev
            </button>

            <form onSubmit={handlePageSubmit} style={{ display: 'inline-flex', alignItems: 'center', gap: 6 }}>
              <label htmlFor="pdf-page-jump" className="sr-only" style={{ position: 'absolute', left: -9999 }}>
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
              <span style={{ fontSize: 13, color: '#bdb7af' }}>/ {numPages}</span>
            </form>

            <button
              type="button"
              className="pdf-tool-btn"
              disabled={pageNumber >= numPages}
              aria-label="Next page"
              onClick={() => goToPage(pageNumber + 1)}
            >
              Next <ChevronRight size={16} />
            </button>
          </div>

          <div className="pdf-toolbar-group">
            <button
              type="button"
              className="pdf-tool-btn"
              aria-label="Zoom out"
              disabled={scale <= 0.7}
              onClick={() => setScale((s) => Math.max(0.7, Number((s - 0.15).toFixed(2))))}
            >
              <ZoomOut size={15} />
            </button>
            <span style={{ fontSize: 12.5, minWidth: 44, textAlign: 'center' }}>
              {Math.round(scale * 100)}%
            </span>
            <button
              type="button"
              className="pdf-tool-btn"
              aria-label="Zoom in"
              disabled={scale >= 2.0}
              onClick={() => setScale((s) => Math.min(2.0, Number((s + 0.15).toFixed(2))))}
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

        <div className="pdf-canvas-stage" ref={stageRef}>
          {loading && (
            <div style={{ color: '#e6e1da', padding: '48px 16px', textAlign: 'center' }}>
              Loading MIT Counsel Firm Profile 2026 (36 pages)…
            </div>
          )}
          {!loading && error && (
            <div style={{ color: '#ffd2ce', padding: '40px 20px', textAlign: 'center', maxWidth: 460 }}>
              <p style={{ color: '#ffd2ce', marginBottom: 16 }}>{error}</p>
              <a href={pdfSourceUrl} download="MIT-Counsel-Firm-Profile-2026.pdf" className="btn btn-light">
                <Download size={15} /> Download PDF
              </a>
            </div>
          )}
          <canvas
            ref={canvasRef}
            style={{ display: loading || error ? 'none' : 'block' }}
            aria-label={`MIT Counsel Firm Profile page ${pageNumber}`}
          />
        </div>
      </div>
    </div>
  );
}

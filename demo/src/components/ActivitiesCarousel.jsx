import { useEffect, useRef, useState } from 'react';
import { ACTIVITIES } from '../data/firmData';
import { assetUrl } from '../utils/assetUrl';
import LightboxModal from './LightboxModal';

export default function ActivitiesCarousel() {
  const viewportRef = useRef(null);
  const trackRef = useRef(null);
  const [paused, setPaused] = useState(() => {
    if (typeof window !== 'undefined') {
      return window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    }
    return false;
  });
  const [activeIndex, setActiveIndex] = useState(null);
  const hoverRef = useRef(false);
  const focusRef = useRef(false);

  useEffect(() => {
    const viewport = viewportRef.current;
    const track = trackRef.current;
    if (!viewport || !track) return undefined;

    let frameId = 0;
    let last = 0;
    let carry = 0;

    const getCycleWidth = () => track.scrollWidth / 2;

    const tick = (now) => {
      const dt = last ? Math.min(now - last, 40) : 0;
      last = now;
      if (!paused && !hoverRef.current && !focusRef.current && !document.hidden) {
        carry += dt * 0.045;
        const px = Math.floor(carry);
        if (px > 0) {
          carry -= px;
          const w = getCycleWidth();
          const target = viewport.scrollLeft + px;
          viewport.scrollLeft = w > 0 && target >= w ? target - w : target;
        }
      }
      frameId = requestAnimationFrame(tick);
    };

    frameId = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(frameId);
  }, [paused]);

  const step = (dir) => {
    setPaused(true);
    const viewport = viewportRef.current;
    const track = trackRef.current;
    if (!viewport || !track) return;

    const firstCard = track.querySelector('.gallery-card');
    const dx = (firstCard ? firstCard.offsetWidth : 300) + 16;
    const w = track.scrollWidth / 2;

    if (dir < 0 && viewport.scrollLeft < 1) {
      viewport.scrollLeft = w;
    } else if (dir > 0 && viewport.scrollLeft >= w) {
      viewport.scrollLeft -= w;
    }

    const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    viewport.scrollBy({
      left: dir * dx,
      behavior: reduceMotion ? 'auto' : 'smooth',
    });
  };

  return (
    <>
      <div className="activity-toolbar">
        <span className="gallery-count">{ACTIVITIES.length} photographs · Scroll or click to enlarge</span>
        <div className="gallery-controls">
          <button type="button" aria-label="Previous photographs" onClick={() => step(-1)}>
            ←
          </button>
          <button
            type="button"
            aria-label={paused ? 'Play slideshow' : 'Pause slideshow'}
            onClick={() => setPaused((p) => !p)}
          >
            {paused ? 'Play' : 'Pause'}
          </button>
          <button type="button" aria-label="Next photographs" onClick={() => step(1)}>
            →
          </button>
        </div>
      </div>

      <div
        ref={viewportRef}
        className="gallery-viewport"
        aria-label="Our Activities photo gallery"
        tabIndex={0}
        onMouseEnter={() => {
          hoverRef.current = true;
        }}
        onMouseLeave={() => {
          hoverRef.current = false;
        }}
        onFocus={() => {
          focusRef.current = true;
        }}
        onBlur={() => {
          focusRef.current = false;
        }}
        onPointerDown={() => setPaused(true)}
        onKeyDown={(e) => {
          if (e.key === 'ArrowLeft') step(-1);
          if (e.key === 'ArrowRight') step(1);
        }}
      >
        <div ref={trackRef} className="gallery-track">
          {[...ACTIVITIES, ...ACTIVITIES].map((item, idx) => {
            const isClone = idx >= ACTIVITIES.length;
            const originalIndex = idx % ACTIVITIES.length;
            return (
              <button
                key={`${item.id}-${idx}`}
                type="button"
                className="gallery-card"
                aria-hidden={isClone ? 'true' : undefined}
                tabIndex={isClone ? -1 : 0}
                onClick={() => setActiveIndex(originalIndex)}
              >
                <figure>
                  <img src={assetUrl(item.image)} alt={item.caption} loading="lazy" />
                  <figcaption>{item.caption}</figcaption>
                </figure>
              </button>
            );
          })}
        </div>
      </div>

      <LightboxModal
        items={ACTIVITIES}
        activeIndex={activeIndex}
        onClose={() => setActiveIndex(null)}
        onNavigate={setActiveIndex}
      />
    </>
  );
}

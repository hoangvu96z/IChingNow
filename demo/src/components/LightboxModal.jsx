import { useEffect, useRef } from 'react';
import { ChevronLeft, ChevronRight, X } from 'lucide-react';
import { assetUrl } from '../utils/assetUrl';

export default function LightboxModal({ items, activeIndex, onClose, onNavigate }) {
  const dialogRef = useRef(null);

  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog) return;

    if (activeIndex !== null && !dialog.open) {
      dialog.showModal();
    } else if (activeIndex === null && dialog.open) {
      dialog.close();
    }
  }, [activeIndex]);

  useEffect(() => {
    if (activeIndex === null) return undefined;
    const onKeyDown = (e) => {
      if (e.key === 'ArrowLeft') {
        onNavigate((activeIndex - 1 + items.length) % items.length);
      } else if (e.key === 'ArrowRight') {
        onNavigate((activeIndex + 1) % items.length);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [activeIndex, items.length, onNavigate]);

  const current = activeIndex !== null ? items[activeIndex] : null;

  return (
    <dialog
      ref={dialogRef}
      className="lightbox-dialog"
      aria-label={current ? current.caption : 'Activity photograph'}
      onClose={onClose}
      onClick={(e) => {
        if (e.target === dialogRef.current) onClose();
      }}
    >
      {current && (
        <div className="lightbox-body">
          <img
            src={assetUrl(current.image)}
            alt={current.caption}
            className="lightbox-img"
          />
          <div className="lightbox-bar">
            <div>
              <div style={{ fontSize: 15, fontWeight: 600 }}>{current.caption}</div>
              <div style={{ fontSize: 12, color: '#aaa39b', marginTop: 2 }}>
                Photograph {activeIndex + 1} of {items.length}
              </div>
            </div>
            <div style={{ display: 'flex', gap: 8 }}>
              <button
                type="button"
                className="pdf-tool-btn"
                aria-label="Previous photograph"
                onClick={() => onNavigate((activeIndex - 1 + items.length) % items.length)}
              >
                <ChevronLeft size={16} /> Prev
              </button>
              <button
                type="button"
                className="pdf-tool-btn"
                aria-label="Next photograph"
                onClick={() => onNavigate((activeIndex + 1) % items.length)}
              >
                Next <ChevronRight size={16} />
              </button>
              <button
                type="button"
                className="pdf-tool-btn"
                aria-label="Close photograph dialog"
                onClick={onClose}
              >
                <X size={16} /> Close
              </button>
            </div>
          </div>
        </div>
      )}
    </dialog>
  );
}

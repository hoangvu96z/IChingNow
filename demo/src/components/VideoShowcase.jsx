import { Link } from 'react-router-dom';
import { ArrowRight, FileText, PlayCircle } from 'lucide-react';
import { FIRM_INFO } from '../data/firmData';
import { assetUrl } from '../utils/assetUrl';

export default function VideoShowcase({ compact = false }) {
  return (
    <div className="video-grid">
      <div>
        <div className="eyebrow">Firm Film · Vietnam Business &amp; Law</div>
        <h2>Precision counsel built for cross-border growth.</h2>
        <p style={{ marginTop: 18, maxWidth: 460 }}>
          Experience MIT Counsel’s vision of Moral, Integrity, and Trust—combining international legal training with deep local execution in Ho Chi Minh City and across Vietnam.
        </p>
        {!compact && (
          <div style={{ display: 'flex', flexWrap: 'wrap', gap: 16, marginTop: 28 }}>
            <Link className="btn btn-light" to="/profile">
              <FileText size={16} /> View 2026 Firm Profile PDF
            </Link>
            <Link className="text-link text-link-light" to="/firm">
              Explore Our Firm <ArrowRight size={15} />
            </Link>
          </div>
        )}
      </div>

      <div className="video-player-shell">
        <video
          controls
          playsInline
          preload="metadata"
          poster={assetUrl(FIRM_INFO.heroImage)}
          aria-label="MIT Counsel firm introduction film"
        >
          <source src={assetUrl(FIRM_INFO.videoUrl)} type="video/mp4" />
          Your browser does not support HTML5 video playback.
        </video>
        <div className="video-meta-bar">
          <span style={{ display: 'inline-flex', alignItems: 'center', gap: 8 }}>
            <PlayCircle size={15} color="#e0ad63" />
            MIT Counsel · Firm Introduction Film (0:56)
          </span>
          <span>Ho Chi Minh City, Vietnam</span>
        </div>
      </div>
    </div>
  );
}

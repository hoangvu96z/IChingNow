import { Link } from 'react-router-dom';
import { ArrowRight, FileText } from 'lucide-react';
import AutoPlayVideo from './AutoPlayVideo';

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
            <Link className="text-link" style={{ color: '#ffffff' }} to="/firm">
              Explore Our Firm <ArrowRight size={15} />
            </Link>
          </div>
        )}
      </div>

      <AutoPlayVideo />
    </div>
  );
}

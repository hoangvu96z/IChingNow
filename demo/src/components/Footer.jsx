import { Link } from 'react-router-dom';
import { FileText, Mail, MapPin, Phone } from 'lucide-react';
import { FIRM_INFO } from '../data/firmData';
import { PRACTICES } from '../data/practicesData';
import { assetUrl } from '../utils/assetUrl';

export default function Footer() {
  const featuredPractices = PRACTICES.filter((p) => p.featured);

  return (
    <footer className="site-footer">
      <div className="wrap">
        <div className="footer-grid">
          <div>
            <Link className="brand" to="/" style={{ marginBottom: 18 }}>
              <img
                src={assetUrl(FIRM_INFO.emblemImage)}
                alt="MIT Counsel emblem"
                style={{ width: 62, height: 62, objectFit: 'contain', background: '#fff', padding: 4 }}
              />
              <div className="brand-text">
                <span className="wordmark" style={{ color: '#fff' }}>
                  {FIRM_INFO.name}
                </span>
                <span className="wordmark-sub" style={{ color: '#c8bfb5' }}>
                  {FIRM_INFO.motto}
                </span>
              </div>
            </Link>
            <p style={{ color: '#b8b1a9', fontSize: 14, maxWidth: 320 }}>
              Legal counsel for your business in Vietnam. Strategic commercial, investment, technology, and dispute resolution representation.
            </p>
          </div>

          <div>
            <div className="footer-heading">Navigation</div>
            <ul className="footer-links">
              <li><Link to="/">Home</Link></li>
              <li><Link to="/firm">Our Firm &amp; Leadership</Link></li>
              <li><Link to="/expertise">Areas of Practice</Link></li>
              <li><Link to="/insights">Legal Insights &amp; Articles</Link></li>
              <li><Link to="/activities">Our Activities &amp; Media</Link></li>
              <li>
                <Link to="/profile" style={{ display: 'inline-flex', alignItems: 'center', gap: 6 }}>
                  <FileText size={14} /> Firm Profile 2026 (PDF)
                </Link>
              </li>
            </ul>
          </div>

          <div>
            <div className="footer-heading">Core Practices</div>
            <ul className="footer-links">
              {featuredPractices.map((practice) => (
                <li key={practice.slug}>
                  <Link to={`/expertise/${practice.slug}`}>{practice.title}</Link>
                </li>
              ))}
            </ul>
          </div>

          <div>
            <div className="footer-heading">Contact &amp; Office</div>
            <ul className="footer-links" style={{ color: '#c8bfb5' }}>
              <li style={{ display: 'flex', gap: 10, alignItems: 'flex-start' }}>
                <MapPin size={16} style={{ flexShrink: 0, marginTop: 3, color: 'var(--gold-soft)' }} />
                <span>{FIRM_INFO.contact.officeAddress}</span>
              </li>
              <li style={{ display: 'flex', gap: 10, alignItems: 'center' }}>
                <Phone size={15} style={{ flexShrink: 0, color: 'var(--gold-soft)' }} />
                <span>
                  {FIRM_INFO.contact.partnerPhone} · {FIRM_INFO.contact.officePhone}
                </span>
              </li>
              <li style={{ display: 'flex', gap: 10, alignItems: 'center' }}>
                <Mail size={15} style={{ flexShrink: 0, color: 'var(--gold-soft)' }} />
                <span>
                  {FIRM_INFO.contact.partnerEmail}
                  <br />
                  {FIRM_INFO.contact.officeEmail}
                </span>
              </li>
            </ul>
          </div>
        </div>

        <div className="footer-bottom">
          <span>© 2026 MIT Counsel. All rights reserved.</span>
          <span>Fiat Justitia · Moral. Integrity. Trust.</span>
        </div>
      </div>
    </footer>
  );
}

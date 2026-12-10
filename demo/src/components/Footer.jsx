import { Link } from 'react-router-dom';
import { FIRM_INFO } from '../data/firmData';
import { PRACTICES } from '../data/practicesData';

export default function Footer() {
  const practiceLinks = PRACTICES.slice(0, 14);

  return (
    <footer className="site-footer">
      <div className="wrap">
        <div className="footer-directories">
          <div>
            <div className="footer-heading">Areas of Practice</div>
            <ul className="footer-two-col">
              {practiceLinks.map((practice) => (
                <li key={practice.slug}>
                  <Link to={`/expertise/${practice.slug}`}>{practice.title}</Link>
                </li>
              ))}
            </ul>
          </div>

          <div>
            <div className="footer-heading">MIT Counsel &amp; Resources</div>
            <ul className="footer-two-col">
              <li><Link to="/">Home</Link></li>
              <li><Link to="/firm">About MIT Counsel</Link></li>
              <li><Link to="/firm#leadership">Managing Partner</Link></li>
              <li><Link to="/firm#clients-directory">Representative Clients</Link></li>
              <li><Link to="/expertise">All 15 Practice Areas</Link></li>
              <li><Link to="/insights">Legal Insights &amp; Articles</Link></li>
              <li><Link to="/activities">Our Activities &amp; Film</Link></li>
              <li><Link to="/profile">Firm Profile 2026 (PDF)</Link></li>
              <li><Link to="/contact">Request Consultation</Link></li>
            </ul>
          </div>
        </div>

        <div className="footer-bottom">
          <div>
            <strong style={{ color: '#ffffff', marginRight: 12 }}>Ho Chi Minh City</strong>
            <span>{FIRM_INFO.contact.officeAddress}</span>
          </div>
          <div style={{ display: 'flex', flexWrap: 'wrap', gap: '8px 20px', alignItems: 'center' }}>
            <span>{FIRM_INFO.contact.partnerPhone}</span>
            <span>{FIRM_INFO.contact.officeEmail}</span>
            <span>© 2026 MIT Counsel · Moral. Integrity. Trust.</span>
          </div>
        </div>
      </div>
    </footer>
  );
}

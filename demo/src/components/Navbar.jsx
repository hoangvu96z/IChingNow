import { useEffect, useState } from 'react';
import { Link, NavLink, useLocation } from 'react-router-dom';
import { ArrowUpRight, ChevronDown, Menu, X } from 'lucide-react';
import { FIRM_INFO } from '../data/firmData';
import { assetUrl } from '../utils/assetUrl';

const SIMPLE_NAV_ITEMS = [
  { to: '/expertise', label: 'Expertise' },
  { to: '/insights', label: 'Insights' },
  { to: '/activities', label: 'Our Activities' },
  { to: '/profile', label: 'Firm Profile' },
];

export default function Navbar() {
  const [menuOpen, setMenuOpen] = useState(false);
  const [firmOpen, setFirmOpen] = useState(false);
  const [scrolled, setScrolled] = useState(false);
  const location = useLocation();

  useEffect(() => {
    setMenuOpen(false);
    setFirmOpen(false);
  }, [location.pathname]);

  useEffect(() => {
    const mq = window.matchMedia('(min-width: 861px)');
    const handleResize = (e) => {
      if (e.matches) setMenuOpen(false);
    };
    mq.addEventListener('change', handleResize);
    return () => mq.removeEventListener('change', handleResize);
  }, []);

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 24);
    onScroll();
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, []);

  return (
    <header className={`site-header${scrolled ? ' scrolled' : ''}`}>
      <div className="scroll-progress" aria-hidden="true" />
      <div className="wrap nav-inner">
        <Link className="brand" to="/" aria-label="MIT Counsel home">
          <img
            src={assetUrl(FIRM_INFO.emblemImage)}
            alt="MIT Counsel emblem"
            className="brand-emblem"
          />
          <div className="brand-text">
            <span className="wordmark">{FIRM_INFO.name}</span>
            <span className="wordmark-sub">Moral · Integrity · Truth</span>
          </div>
        </Link>

        <nav className={`nav-links${menuOpen ? ' open' : ''}`} aria-label="Main navigation">
          <NavLink
            to="/"
            end
            className={({ isActive }) => `nav-link${isActive ? ' active' : ''}`}
          >
            Home
          </NavLink>

          <div
            className="nav-item-wrap"
            onMouseEnter={() => setFirmOpen(true)}
            onMouseLeave={() => setFirmOpen(false)}
          >
            <div style={{ display: 'inline-flex', alignItems: 'center', gap: 2 }}>
              <NavLink
                to="/firm"
                className={({ isActive }) => `nav-link${isActive ? ' active' : ''}`}
              >
                Our Firm
              </NavLink>
              <button
                type="button"
                className="nav-link"
                aria-label="Toggle Our Firm submenu"
                aria-expanded={firmOpen}
                onClick={() => setFirmOpen((v) => !v)}
                style={{ paddingInline: 2 }}
              >
                <ChevronDown size={14} />
              </button>
            </div>

            {firmOpen && (
              <div className="nav-dropdown" role="menu">
                <Link to="/firm" role="menuitem">About MIT Counsel</Link>
                <Link to="/firm#leadership" role="menuitem">Managing Partner</Link>
                <Link to="/firm#clients-directory" role="menuitem">Clients &amp; Partners (50+)</Link>
                <Link to="/profile" role="menuitem">Firm Profile 2026 (PDF)</Link>
              </div>
            )}
          </div>

          {SIMPLE_NAV_ITEMS.map((item) => (
            <NavLink
              key={item.to}
              to={item.to}
              className={({ isActive }) => `nav-link${isActive ? ' active' : ''}`}
            >
              {item.label}
            </NavLink>
          ))}

          {menuOpen && (
            <Link className="btn" to="/contact" style={{ marginTop: 8 }}>
              Contact Us <ArrowUpRight size={15} />
            </Link>
          )}
        </nav>

        <div className="nav-actions">
          <Link className="btn nav-desktop-cta" to="/contact">
            Contact Us <ArrowUpRight size={15} />
          </Link>
          <button
            type="button"
            className="menu-toggle"
            aria-label={menuOpen ? 'Close navigation menu' : 'Open navigation menu'}
            aria-expanded={menuOpen}
            onClick={() => setMenuOpen((prev) => !prev)}
          >
            {menuOpen ? <X size={20} /> : <Menu size={20} />}
          </button>
        </div>
      </div>
    </header>
  );
}

import { useEffect, useState } from 'react';
import { Link, NavLink, useLocation } from 'react-router-dom';
import { ArrowUpRight, Menu, X } from 'lucide-react';
import { FIRM_INFO } from '../data/firmData';
import { assetUrl } from '../utils/assetUrl';

const NAV_ITEMS = [
  { to: '/', label: 'Home', end: true },
  { to: '/firm', label: 'Our Firm' },
  { to: '/expertise', label: 'Expertise' },
  { to: '/insights', label: 'Insights' },
  { to: '/activities', label: 'Our Activities' },
  { to: '/profile', label: 'Firm Profile' },
];

export default function Navbar() {
  const [menuOpen, setMenuOpen] = useState(false);
  const [scrolled, setScrolled] = useState(false);
  const location = useLocation();

  useEffect(() => {
    setMenuOpen(false);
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
          {NAV_ITEMS.map((item) => (
            <NavLink
              key={item.to}
              to={item.to}
              end={item.end}
              className={({ isActive }) => `nav-link${isActive ? ' active' : ''}`}
            >
              {item.label}
            </NavLink>
          ))}
          {menuOpen && (
            <Link className="btn" to="/contact">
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

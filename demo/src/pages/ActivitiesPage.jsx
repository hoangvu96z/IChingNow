import { useState } from 'react';
import { Link } from 'react-router-dom';
import { ArrowRight } from 'lucide-react';
import { ACTIVITIES, NEWS_EVENTS } from '../data/firmData';
import { assetUrl } from '../utils/assetUrl';
import VideoShowcase from '../components/VideoShowcase';
import LightboxModal from '../components/LightboxModal';
import Reveal from '../components/Reveal';

export default function ActivitiesPage() {
  const [activeIndex, setActiveIndex] = useState(null);

  return (
    <>
      <section className="page-hero">
        <div className="wrap">
          <div className="breadcrumbs">
            <Link to="/">Home</Link>
            <span>/</span>
            <span>Our Activities</span>
          </div>
          <div className="eyebrow">Professional Engagement &amp; Media</div>
          <h1>Beyond the practice of law.</h1>
          <p className="page-hero-desc">
            Firm introduction film, international arbitration exchanges, commercial mediation moots, bar congresses, and business networking across Vietnam.
          </p>
        </div>
      </section>

      <section className="section section-ink">
        <div className="wrap">
          <VideoShowcase />
        </div>
      </section>

      <section className="section">
        <div className="wrap">
          <div className="section-intro">
            <div>
              <div className="eyebrow">Photographic Archive</div>
              <h2>17 moments from our professional activities.</h2>
            </div>
            <p>Click any photograph to view full size and navigate across the full sequence.</p>
          </div>

          <div
            style={{
              display: 'grid',
              gridTemplateColumns: 'repeat(auto-fill, minmax(280px, 1fr))',
              gap: 18,
            }}
          >
            {ACTIVITIES.map((item, idx) => (
              <Reveal key={item.id} delay={(idx % 6) * 40}>
                <button
                  type="button"
                  className="gallery-card"
                  style={{ width: '100%' }}
                  onClick={() => setActiveIndex(idx)}
                >
                  <figure>
                    <img src={assetUrl(item.image)} alt={item.caption} loading="lazy" />
                    <figcaption>{item.caption}</figcaption>
                  </figure>
                </button>
              </Reveal>
            ))}
          </div>

          <p className="note">
            Photographs from professional activities. Participation does not imply an institutional partnership or endorsement.
          </p>
        </div>
      </section>

      <section className="section section-warm">
        <div className="wrap">
          <div className="eyebrow">News &amp; Events</div>
          <h2 style={{ marginBottom: 32 }}>Highlighted Engagements</h2>
          <div className="news-grid">
            {NEWS_EVENTS.map((item) => (
              <article key={item.id} className="news-card">
                <img src={assetUrl(item.image)} alt={item.title} loading="lazy" />
                <span className="meta">{item.meta}</span>
                <h3>{item.title}</h3>
                <p>{item.summary}</p>
                {item.articleSlug && (
                  <div style={{ marginTop: 12 }}>
                    <Link className="text-link" to={`/insights/${item.articleSlug}`}>
                      Read briefing <ArrowRight size={14} />
                    </Link>
                  </div>
                )}
              </article>
            ))}
          </div>
        </div>
      </section>

      <LightboxModal
        items={ACTIVITIES}
        activeIndex={activeIndex}
        onClose={() => setActiveIndex(null)}
        onNavigate={setActiveIndex}
      />
    </>
  );
}

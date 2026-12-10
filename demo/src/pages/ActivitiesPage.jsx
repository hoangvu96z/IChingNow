import { useState } from 'react';
import { Link } from 'react-router-dom';
import { ArrowRight } from 'lucide-react';
import { ACTIVITIES, NEWS_EVENTS } from '../data/firmData';
import { assetUrl } from '../utils/assetUrl';
import VideoShowcase from '../components/VideoShowcase';
import LightboxModal from '../components/LightboxModal';
import Reveal from '../components/Reveal';
import SeoHead, {
  buildAbsoluteAssetUrl,
  buildBreadcrumbSchema,
  buildCanonicalUrl,
} from '../components/SeoHead';

const ACTIVITIES_SCHEMA = {
  '@context': 'https://schema.org',
  '@graph': [
    {
      '@type': 'CollectionPage',
      name: 'Our Activities & Media | MIT Counsel',
      url: buildCanonicalUrl('/activities'),
    },
    {
      '@type': 'VideoObject',
      name: 'MIT Counsel — Firm Introduction Film',
      description:
        'Firm introduction video and highlights from international arbitration centres, mediation moots, and legal networking events.',
      thumbnailUrl: buildAbsoluteAssetUrl('images/hero-vifc.jpg'),
      contentUrl: buildAbsoluteAssetUrl('media/mit-counsel-film.mp4'),
      uploadDate: '2026-01-01T00:00:00+07:00',
      duration: 'PT56S',
    },
    buildBreadcrumbSchema([
      { name: 'Home', path: '/' },
      { name: 'Our Activities', path: '/activities' },
    ]),
  ],
};

export default function ActivitiesPage() {
  const [activeIndex, setActiveIndex] = useState(null);

  return (
    <>
      <SeoHead
        title="Our Activities & Firm Media"
        description="Watch MIT Counsel's firm introduction film and explore 17 photographs and events across international arbitration exchanges, mediation moots, and legal conferences."
        path="/activities"
        image="images/activity-01.jpg"
        jsonLd={ACTIVITIES_SCHEMA}
      />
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
                <div className="news-card-body">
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
                </div>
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

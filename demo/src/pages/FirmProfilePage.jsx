import { Link, useSearchParams } from 'react-router-dom';
import { ArrowUpRight } from 'lucide-react';
import PdfViewer from '../components/PdfViewer';
import SeoHead, {
  buildAbsoluteAssetUrl,
  buildBreadcrumbSchema,
  buildCanonicalUrl,
} from '../components/SeoHead';

const PROFILE_SCHEMA = {
  '@context': 'https://schema.org',
  '@graph': [
    {
      '@type': 'WebPage',
      name: 'MIT Counsel — Firm Profile 2026 (Online PDF Viewer)',
      url: buildCanonicalUrl('/profile'),
      mainEntity: {
        '@type': 'DigitalDocument',
        name: 'MIT Counsel Firm Profile 2026',
        encodingFormat: 'application/pdf',
        numberOfPages: 36,
        url: buildAbsoluteAssetUrl('docs/MIT-Counsel-Firm-Profile-2026.pdf'),
      },
    },
    buildBreadcrumbSchema([
      { name: 'Home', path: '/' },
      { name: 'Firm Profile 2026', path: '/profile' },
    ]),
  ],
};

export default function FirmProfilePage() {
  const [searchParams] = useSearchParams();
  const pageParam = Number.parseInt(searchParams.get('page') || '1', 10);
  const initialPage = Number.isNaN(pageParam) ? 1 : Math.max(1, pageParam);

  return (
    <>
      <SeoHead
        title="Firm Profile 2026 — Online PDF Viewer"
        description="Read MIT Counsel's 36-page 2026 Firm Profile online with chapter navigation, zoom, fullscreen mode, and direct PDF download."
        path="/profile"
        jsonLd={PROFILE_SCHEMA}
      />
      <section className="page-hero">
        <div className="wrap">
          <div className="breadcrumbs">
            <Link to="/">Home</Link>
            <span>/</span>
            <span>Firm Profile 2026</span>
          </div>
          <div className="eyebrow">Official Publication · Online Reader</div>
          <h1>MIT Counsel — Firm Profile 2026</h1>
          <p className="page-hero-desc">
            Read all 36 pages online using the interactive document viewer below—complete with chapter navigation, zoom controls, fullscreen reading mode, and direct PDF download.
          </p>
          <div style={{ marginTop: 22 }}>
            <Link className="btn btn-outline" to="/insights">
              Browse Extracted Legal Articles <ArrowUpRight size={15} />
            </Link>
          </div>
        </div>
      </section>

      <section className="section">
        <div className="wrap">
          <PdfViewer initialPage={initialPage} />
        </div>
      </section>
    </>
  );
}

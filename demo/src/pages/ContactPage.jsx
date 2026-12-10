import { Link, useSearchParams } from 'react-router-dom';
import { Mail, MapPin, Phone } from 'lucide-react';
import { FIRM_INFO } from '../data/firmData';
import ConsultationForm from '../components/ConsultationForm';
import SeoHead, { buildBreadcrumbSchema, buildCanonicalUrl } from '../components/SeoHead';

const CONTACT_SCHEMA = {
  '@context': 'https://schema.org',
  '@graph': [
    {
      '@type': 'ContactPage',
      name: 'Contact Us | MIT Counsel',
      url: buildCanonicalUrl('/contact'),
      mainEntity: {
        '@type': 'LegalService',
        name: 'MIT Counsel',
        telephone: [FIRM_INFO.contact.partnerPhone, FIRM_INFO.contact.officePhone],
        email: FIRM_INFO.contact.officeEmail,
        address: {
          '@type': 'PostalAddress',
          streetAddress: 'Sala Town, 20 Nguyen Co Thach St., An Khanh ward',
          addressLocality: 'Ho Chi Minh City',
          addressCountry: 'VN',
        },
      },
    },
    buildBreadcrumbSchema([
      { name: 'Home', path: '/' },
      { name: 'Contact Us', path: '/contact' },
    ]),
  ],
};

export default function ContactPage() {
  const [searchParams] = useSearchParams();
  const initialInterest = searchParams.get('interest') || '';

  return (
    <>
      <SeoHead
        title="Contact Us — Request a Legal Consultation"
        description="Contact MIT Counsel in Ho Chi Minh City (Sala Town) for legal advice on foreign investment, corporate law, technology, IP, and dispute resolution in Vietnam."
        path="/contact"
        jsonLd={CONTACT_SCHEMA}
      />
      <section className="page-hero">
        <div className="wrap">
          <div className="breadcrumbs">
            <Link to="/">Home</Link>
            <span>/</span>
            <span>Contact Us</span>
          </div>
          <div className="eyebrow">Let’s start a conversation</div>
          <h1>Your next opportunity starts in Vietnam.</h1>
          <p className="page-hero-desc">
            Whether you are exploring a new investment, structuring a technology venture, or resolving a commercial dispute, we welcome the opportunity to discuss your legal needs.
          </p>
        </div>
      </section>

      <section className="section section-crimson">
        <div className="wrap">
          <div className="contact-grid" style={{ alignItems: 'start' }}>
            <div style={{ display: 'grid', gap: 28 }}>
              <div>
                <div className="eyebrow">Direct Channels</div>
                <h2>Connect with MIT Counsel</h2>
              </div>

              <div
                style={{
                  border: '1px solid var(--line-dark)',
                  padding: 24,
                  display: 'grid',
                  gap: 14,
                }}
              >
                <div style={{ display: 'flex', gap: 12, alignItems: 'flex-start' }}>
                  <MapPin size={18} color="#e0ad63" style={{ flexShrink: 0, marginTop: 3 }} />
                  <div>
                    <strong style={{ display: 'block', marginBottom: 4 }}>Ho Chi Minh City Office</strong>
                    <span style={{ color: '#f3dad6', fontSize: 14.5 }}>
                      {FIRM_INFO.contact.officeAddress}
                    </span>
                  </div>
                </div>

                <div style={{ display: 'flex', gap: 12, alignItems: 'flex-start' }}>
                  <Phone size={18} color="#e0ad63" style={{ flexShrink: 0, marginTop: 3 }} />
                  <div>
                    <strong style={{ display: 'block', marginBottom: 4 }}>Telephone</strong>
                    <span style={{ color: '#f3dad6', fontSize: 14.5 }}>
                      Managing Partner: {FIRM_INFO.contact.partnerPhone}
                      <br />
                      Firm Office: {FIRM_INFO.contact.officePhone}
                    </span>
                  </div>
                </div>

                <div style={{ display: 'flex', gap: 12, alignItems: 'flex-start' }}>
                  <Mail size={18} color="#e0ad63" style={{ flexShrink: 0, marginTop: 3 }} />
                  <div>
                    <strong style={{ display: 'block', marginBottom: 4 }}>Email</strong>
                    <span style={{ color: '#f3dad6', fontSize: 14.5 }}>
                      {FIRM_INFO.contact.partnerEmail}
                      <br />
                      {FIRM_INFO.contact.officeEmail}
                    </span>
                  </div>
                </div>
              </div>
            </div>

            <ConsultationForm initialInterest={initialInterest} />
          </div>
        </div>
      </section>
    </>
  );
}

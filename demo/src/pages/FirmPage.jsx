import { Link } from 'react-router-dom';
import { ArrowRight, ArrowUpRight, FileText, ShieldCheck } from 'lucide-react';
import {
  FIRM_INFO,
  FIRM_PROFILE_STORY,
  MANAGING_PARTNER,
  REPRESENTATIVE_CLIENTS_LIST,
} from '../data/firmData';
import { assetUrl } from '../utils/assetUrl';
import Reveal from '../components/Reveal';
import SeoHead, {
  buildAbsoluteAssetUrl,
  buildBreadcrumbSchema,
  buildCanonicalUrl,
} from '../components/SeoHead';

const FIRM_SCHEMA = {
  '@context': 'https://schema.org',
  '@graph': [
    {
      '@type': 'AboutPage',
      name: 'Our Firm & Leadership | MIT Counsel',
      url: buildCanonicalUrl('/firm'),
      description: FIRM_PROFILE_STORY.overview,
      mainEntity: {
        '@type': 'Person',
        name: MANAGING_PARTNER.name,
        jobTitle: MANAGING_PARTNER.role,
        image: buildAbsoluteAssetUrl(MANAGING_PARTNER.portraitImage),
        worksFor: { '@type': 'LegalService', name: 'MIT Counsel' },
      },
    },
    buildBreadcrumbSchema([
      { name: 'Home', path: '/' },
      { name: 'Our Firm', path: '/firm' },
    ]),
  ],
};

export default function FirmPage() {
  return (
    <>
      <SeoHead
        title="Our Firm & Leadership"
        description="Learn about MIT Law Firm (MIT Counsel), Vision Fiat Justitia, Managing Partner Wilson J.T. (Tuan Tran), Esq., client confidentiality, and 50+ representative clients."
        path="/firm"
        image={MANAGING_PARTNER.portraitImage}
        jsonLd={FIRM_SCHEMA}
      />
      <section className="page-hero">
        <div className="wrap">
          <div className="breadcrumbs">
            <Link to="/">Home</Link>
            <span>/</span>
            <span>Our Firm</span>
          </div>
          <div className="eyebrow">About MIT Law Firm · {FIRM_INFO.motto}</div>
          <h1>Strategic legal partnership anchored in excellence and ethics.</h1>
          <p className="page-hero-desc">{FIRM_PROFILE_STORY.overview}</p>
          <div style={{ display: 'flex', flexWrap: 'wrap', gap: 16, marginTop: 28 }}>
            <Link className="btn" to="/profile">
              <FileText size={16} /> Read Online Firm Profile 2026 (PDF)
            </Link>
            <Link className="btn btn-outline" to="/contact">
              Schedule a Consultation <ArrowUpRight size={15} />
            </Link>
          </div>
        </div>
      </section>

      {/* Vision & Mission */}
      <section className="section">
        <div className="wrap">
          <div className="section-intro">
            <div>
              <div className="eyebrow">Vision &amp; Mission</div>
              <h2>{FIRM_INFO.latinMotto}</h2>
            </div>
            <p>{FIRM_PROFILE_STORY.vision}</p>
          </div>

          <div className="services-grid">
            {FIRM_PROFILE_STORY.mission.map((item, idx) => (
              <Reveal key={item.title} delay={idx * 65}>
                <div className="service-card" style={{ minHeight: 200 }}>
                  <span className="service-num">0{idx + 1} /</span>
                  <h3>{item.title}</h3>
                  <p>{item.text}</p>
                </div>
              </Reveal>
            ))}
          </div>
        </div>
      </section>

      {/* Core Principles */}
      <section className="section section-warm">
        <div className="wrap">
          <div className="section-intro">
            <div>
              <div className="eyebrow">Core Principles</div>
              <h2>Excellence, Professionalism, and Ethical Lawyering.</h2>
            </div>
            <p>
              Our partners actively mentor our legal team so every memorandum, legal opinion, contract review, and client communication meets global expectations.
            </p>
          </div>

          <div className="services-grid">
            {FIRM_PROFILE_STORY.corePrinciples.map((principle, idx) => (
              <Reveal key={principle.title} delay={idx * 65}>
                <div className="service-card">
                  <span className="service-num">Principle 0{idx + 1}</span>
                  <h3>{principle.title}</h3>
                  <p>{principle.description}</p>
                </div>
              </Reveal>
            ))}
          </div>
        </div>
      </section>

      {/* Managing Partner Full Profile */}
      <section className="section" id="leadership">
        <div className="wrap">
          <div className="partner-grid">
            <div className="portrait-frame">
              <img src={assetUrl(MANAGING_PARTNER.portraitImage)} alt={MANAGING_PARTNER.portraitAlt} />
            </div>
            <div>
              <div className="eyebrow">{MANAGING_PARTNER.eyebrow}</div>
              <h2>{MANAGING_PARTNER.name}</h2>
              <div className="gold-rule" />
              <div className="partner-role">{MANAGING_PARTNER.role}</div>
              <div className="partner-creds">{MANAGING_PARTNER.credentialsLine}</div>
              <p>{MANAGING_PARTNER.bio}</p>
              <p style={{ marginTop: 14 }}>
                Direct Contact: <strong>{FIRM_INFO.contact.partnerPhone}</strong> ·{' '}
                <strong>{FIRM_INFO.contact.partnerEmail}</strong>
              </p>
            </div>
          </div>

          <div className="partner-facts">
            {MANAGING_PARTNER.facts.map((fact) => (
              <div key={fact.title}>
                <strong>{fact.title}</strong>
                <p>
                  {fact.lines.map((line, i) => (
                    <span key={line}>
                      {line}
                      {i < fact.lines.length - 1 && <br />}
                    </span>
                  ))}
                </p>
              </div>
            ))}
          </div>

          <div className="profile-subhead">
            <div className="eyebrow">Professional memberships &amp; credentials</div>
            <h3>International &amp; domestic standing.</h3>
          </div>

          <div className="membership-grid">
            {MANAGING_PARTNER.memberships.map((m) => (
              <div key={m.acronym} className="member-item">
                <strong>{m.acronym}</strong>
                <small>{m.detail}</small>
              </div>
            ))}
          </div>
          <p className="note">{MANAGING_PARTNER.membershipDisclaimer}</p>
        </div>
      </section>

      {/* Client Service & Confidentiality */}
      <section className="section section-crimson">
        <div className="wrap">
          <div className="contact-grid" style={{ alignItems: 'start' }}>
            <div>
              <div className="eyebrow">Client Service Excellence</div>
              <h2>Global Standards, Local Insight.</h2>
              <p style={{ marginTop: 18 }}>{FIRM_PROFILE_STORY.serviceExcellence.summary}</p>
              <p style={{ marginTop: 12 }}>
                Globally-trained legal exposure spanning the <strong>{FIRM_PROFILE_STORY.serviceExcellence.jurisdictions}</strong>.
              </p>
              <ul style={{ marginTop: 18, paddingLeft: 18, display: 'grid', gap: 10, color: '#f3dad6' }}>
                {FIRM_PROFILE_STORY.serviceExcellence.pillars.map((p) => (
                  <li key={p}>{p}</li>
                ))}
              </ul>
            </div>

            <div className="contact-form">
              <div style={{ display: 'flex', alignItems: 'center', gap: 10, color: 'var(--crimson)', marginBottom: 12 }}>
                <ShieldCheck size={22} />
                <span style={{ fontWeight: 700, fontSize: 12, letterSpacing: '0.14em', textTransform: 'uppercase' }}>
                  Confidentiality &amp; Privilege
                </span>
              </div>
              <h3 style={{ marginBottom: 12 }}>Client Confidentiality &amp; Data Security</h3>
              <p style={{ fontSize: 14.5, marginBottom: 14 }}>{FIRM_PROFILE_STORY.confidentiality.summary}</p>
              <ol style={{ paddingLeft: 18, display: 'grid', gap: 8, fontSize: 14, color: 'var(--ink)' }}>
                {FIRM_PROFILE_STORY.confidentiality.exceptions.map((ex) => (
                  <li key={ex}>{ex}</li>
                ))}
              </ol>
              <p className="note" style={{ marginTop: 16 }}>
                {FIRM_PROFILE_STORY.confidentiality.dealPolicy}
              </p>
            </div>
          </div>
        </div>
      </section>

      {/* Training & Social Responsibility */}
      <section className="section section-warm">
        <div className="wrap">
          <div className="section-intro">
            <div>
              <div className="eyebrow">Development &amp; Social Responsibility</div>
              <h2>Legal Education, Vocational Training &amp; Pro Bono Impact.</h2>
            </div>
            <p>
              Delivering practical regulatory briefings for corporate executives, e-commerce sellers, and emerging legal professionals alongside free community legal aid.
            </p>
          </div>

          <div className="services-grid">
            {FIRM_PROFILE_STORY.socialImpact.trainingPrograms.map((prog) => (
              <div key={prog.audience} className="service-card">
                <span className="service-num">Training Track</span>
                <h3>{prog.audience}</h3>
                <ul style={{ paddingLeft: 18, margin: 0, display: 'grid', gap: 8, fontSize: 13.5, color: 'var(--ink-muted)' }}>
                  {prog.items.map((item) => (
                    <li key={item}>{item}</li>
                  ))}
                </ul>
              </div>
            ))}
          </div>

          <div style={{ marginTop: 32, background: '#fff', border: '1px solid var(--line)', padding: 28 }}>
            <div className="eyebrow" style={{ marginBottom: 10 }}>Legal Aid Center</div>
            <h3 style={{ marginBottom: 12 }}>Social Impact &amp; Pro Bono Commitment</h3>
            <ul style={{ paddingLeft: 18, margin: 0, display: 'grid', gap: 8, fontSize: 14.5, color: 'var(--ink-muted)' }}>
              {FIRM_PROFILE_STORY.socialImpact.proBonoPillars.map((pillar) => (
                <li key={pillar}>{pillar}</li>
              ))}
            </ul>
          </div>
        </div>
      </section>

      {/* Full Representative Clients Directory */}
      <section className="section" id="clients-directory">
        <div className="wrap">
          <div className="section-intro">
            <div>
              <div className="eyebrow">Representative Clients &amp; Partners</div>
              <h2>Trusted across 50+ organizations.</h2>
            </div>
            <div>
              <p>
                From the 2026 Firm Profile: representative portfolio spanning multinational corporations, law firms, financial institutions, technology companies, and universities.
              </p>
              <div style={{ marginTop: 14 }}>
                <Link className="text-link" to="/profile?page=13">
                  View page 13 in Firm Profile PDF <ArrowRight size={15} />
                </Link>
              </div>
            </div>
          </div>

          <div
            style={{
              display: 'grid',
              gridTemplateColumns: 'repeat(auto-fill, minmax(210px, 1fr))',
              gap: 12,
            }}
          >
            {REPRESENTATIVE_CLIENTS_LIST.map((org) => (
              <div
                key={org}
                style={{
                  border: '1px solid var(--line)',
                  background: 'var(--paper)',
                  padding: '13px 16px',
                  fontSize: 14,
                  fontWeight: 600,
                  color: 'var(--ink)',
                }}
              >
                {org}
              </div>
            ))}
          </div>
        </div>
      </section>
    </>
  );
}

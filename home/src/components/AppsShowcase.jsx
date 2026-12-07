import React from 'react';
import { getAppLink } from '@shared/utils/appLinks.mjs';
import { APPS_CATALOG } from '../data/appsCatalog.js';

function resolveHref(path) {
  return getAppLink(
    path,
    { DEV: import.meta.env.DEV },
    typeof window !== 'undefined' ? window.location : null,
  );
}

export default function AppsShowcase() {
  return (
    <section id="apps-section" className="hh-section hh-section-surface" aria-labelledby="apps-heading">
      <div className="hh-container">
        {/* Calligraphic Split Header modeled on runechualanh.com */}
        <div className="hh-split-section-head">
          <div className="hh-head-left">
            <span className="hh-eyebrow">Hệ Sinh Thái 6 Công Cụ</span>
            <h2 id="apps-heading" className="hh-section-title">
              Ứng Dụng HuyenHocApp
            </h2>
            <div className="hh-calligraphic-rule" aria-hidden="true" />
          </div>
          <div className="hh-head-right">
            <p className="hh-prompt-strong">Bạn đang tìm công cụ cho khía cạnh nào?</p>
            <p className="hh-prompt-gold">Chọn một ứng dụng bên dưới để bắt đầu ngay</p>
          </div>
        </div>

        {/* 6 App Cards Grid */}
        <div className="hh-apps-grid">
          {APPS_CATALOG.map((app) => (
            <article key={app.id} className="hh-app-card">
              {/* Subtle Traditional Corner Flourishes */}
              <span className="hh-corner hh-corner-tl" aria-hidden="true" />
              <span className="hh-corner hh-corner-tr" aria-hidden="true" />
              <span className="hh-corner hh-corner-bl" aria-hidden="true" />
              <span className="hh-corner hh-corner-br" aria-hidden="true" />

              <div className="hh-app-card-top">
                <div className="hh-app-icon-medallion" aria-hidden="true">
                  <span>{app.icon}</span>
                </div>
                <div className="hh-app-meta">
                  <span className="hh-app-category">{app.category}</span>
                  <h3 className="hh-app-name">{app.name}</h3>
                </div>
              </div>

              <p className="hh-app-tagline">{app.tagline}</p>
              <p className="hh-app-desc">{app.description}</p>

              <ul className="hh-app-highlights" aria-label={`Tính năng nổi bật của ${app.name}`}>
                {app.highlights.map((item) => (
                  <li key={item}>{item}</li>
                ))}
              </ul>

              <div className="hh-app-card-footer">
                <a className="hh-btn hh-btn-primary hh-app-launch-btn" href={resolveHref(app.path)}>
                  <span>{app.ctaLabel}</span>
                  <span aria-hidden="true">→</span>
                </a>
              </div>
            </article>
          ))}
        </div>
      </div>
    </section>
  );
}

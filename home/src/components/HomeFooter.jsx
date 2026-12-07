import React from 'react';
import HuyenHocLogo from '@shared/components/HuyenHocLogo.jsx';
import { getAppLink } from '@shared/utils/appLinks.mjs';
import { APPS_CATALOG } from '../data/appsCatalog.js';

function resolveHref(path) {
  return getAppLink(
    path,
    { DEV: import.meta.env.DEV },
    typeof window !== 'undefined' ? window.location : null,
  );
}

const STUDY_PRINCIPLES = [
  '1. Giữ tâm tĩnh trước khi lập quẻ hay soi lá số.',
  '2. Hiểu gốc Âm Dương – Ngũ Hành trước khi học mẹo.',
  '3. Đối chiếu Tam Phương Tứ Chính, tránh nhìn phiến diện.',
  '4. Phân biệt tiên thiên bản mệnh và vận hạn từng năm.',
  '5. Ghi chép chiêm nghiệm thực tế sau mỗi tháng Âm lịch.',
  '6. Lấy sự chủ động tu tâm và sửa hành vi làm cốt.',
];

export default function HomeFooter({ onNavigateSection, onOpenArticle }) {
  const year = new Date().getFullYear();

  return (
    <footer className="hh-footer" aria-label="Chân trang HuyenHocApp">
      <div className="hh-container">
        <div className="hh-footer-grid">
          {/* Col 1: Brand Seal + Wisdom Verse (echoing runechualanh.com soulfulness) */}
          <div className="hh-footer-col hh-footer-brand-col">
            <HuyenHocLogo size={42} showWordmark subtitle="Cổng Huyền Học Việt" />
            <p className="hh-footer-verse">
              Học Dịch soi lòng lúc động tĩnh,
              <br />
              Xem Sao biết tiết để dung hòa.
              <br />
              Ghi sâu bài học qua năm tháng,
              <br />
              Sáng tâm, vững bước giữa phong ba.
            </p>
          </div>

          {/* Col 2: Six Study Principles */}
          <div className="hh-footer-col">
            <h3 className="hh-footer-heading">Nguyên Tắc Học Đạo</h3>
            <ul className="hh-footer-list hh-footer-principles">
              {STUDY_PRINCIPLES.map((line) => (
                <li key={line}>{line}</li>
              ))}
            </ul>
          </div>

          {/* Col 3: All 6 Ecosystem Apps */}
          <div className="hh-footer-col">
            <h3 className="hh-footer-heading">Ứng Dụng Hệ Sinh Thái</h3>
            <ul className="hh-footer-list">
              {APPS_CATALOG.map((app) => (
                <li key={app.id}>
                  <a className="hh-footer-link" href={resolveHref(app.path)}>
                    <span>{app.icon}</span>
                    <span>{app.name}</span>
                  </a>
                </li>
              ))}
            </ul>
          </div>

          {/* Col 4: Blog & Quick Sections */}
          <div className="hh-footer-col">
            <h3 className="hh-footer-heading">Thư Viện &amp; Kết Nối</h3>
            <ul className="hh-footer-list">
              <li>
                <button
                  type="button"
                  className="hh-footer-btn-link"
                  onClick={() => onNavigateSection?.('library')}
                >
                  Thư viện thuật ngữ
                </button>
              </li>
              <li>
                <button
                  type="button"
                  className="hh-footer-btn-link"
                  onClick={() => onNavigateSection?.('blog')}
                >
                  Tất cả bài học Blog
                </button>
              </li>
              <li>
                <button
                  type="button"
                  className="hh-footer-btn-link"
                  onClick={() => onOpenArticle?.('nhap-mon-12-cung-vi-tam-hop-tu-vi')}
                >
                  Nhập môn Tử Vi 12 Cung
                </button>
              </li>
              <li>
                <button
                  type="button"
                  className="hh-footer-btn-link"
                  onClick={() => onOpenArticle?.('kinh-dich-luc-hao-64-que-va-hao-dong')}
                >
                  Nguyên lý 64 Quẻ Dịch
                </button>
              </li>
              <li>
                <a className="hh-footer-link" href={resolveHref('/talk/')}>
                  💬 Gửi góp ý qua TalkWithMe
                </a>
              </li>
            </ul>
          </div>
        </div>

        <hr className="hh-footer-divider" />

        <div className="hh-footer-bottom">
          <p className="hh-footer-disclaimer">
            Nội dung trên HuyenHocApp phục vụ nghiên cứu văn hóa, tự chiêm nghiệm và định hướng hành động tích cực; không thay thế tư vấn y tế, pháp lý hoặc tài chính chuyên môn.
          </p>
          <p className="hh-footer-copy">
            © {year} HuyenHocApp · vunph.id.vn/home/ · Đồng bộ giao diện &amp; SSO toàn hệ sinh thái
          </p>
        </div>
      </div>
    </footer>
  );
}

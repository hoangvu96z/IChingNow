import React, { useEffect, useMemo, useState } from 'react';
import { getAppLink } from '@shared/utils/appLinks.mjs';
import {
  getCountdownToTet,
  getTetOverview,
  getXuatHanhDays,
  scoreXongDatCandidates,
} from '@shared/utils/tetCalendar.mjs';
import '../tet.css';

export const TET_LUNAR_YEAR = 2027;
export const TET_HASH = '#tet-2027';
const HOST_YEAR_STORAGE_KEY = 'huyenhoc_tet_host_year';

function appUrl(path, suffix = '') {
  const base = getAppLink(
    path,
    { DEV: import.meta.env.DEV },
    typeof window !== 'undefined' ? window.location : null,
  );
  return `${base}${suffix}`;
}

function scrollToId(id) {
  const el = typeof document !== 'undefined' ? document.getElementById(id) : null;
  if (el) el.scrollIntoView({ behavior: 'smooth', block: 'start' });
}

const SUB_NAV = [
  { id: 'tet-lich', label: '📅 Lịch Tết' },
  { id: 'tet-xong-dat', label: '🧧 Tuổi xông đất' },
  { id: 'tet-xuat-hanh', label: '🧭 Giờ xuất hành' },
  { id: 'tet-phi-tinh', label: '🏮 Phi tinh 2027' },
  { id: 'tet-khai-xuan', label: '🎋 Khai xuân' },
  { id: 'tet-bai-viet', label: '📜 Bài viết Tết' },
];

export function TetLantern({ className = '', delay = 0 }) {
  return (
    <svg
      className={`hh-tet-lantern ${className}`}
      style={{ animationDelay: `${delay}s` }}
      viewBox="0 0 60 120"
      aria-hidden="true"
    >
      <line x1="30" y1="0" x2="30" y2="18" stroke="#f2c14e" strokeWidth="2" />
      <rect x="20" y="16" width="20" height="7" rx="2" fill="#f2c14e" />
      <ellipse cx="30" cy="52" rx="26" ry="30" fill="#c8102e" />
      <ellipse cx="30" cy="52" rx="16" ry="30" fill="none" stroke="#f7d774" strokeWidth="1.5" opacity="0.7" />
      <ellipse cx="30" cy="52" rx="6" ry="30" fill="none" stroke="#f7d774" strokeWidth="1.5" opacity="0.7" />
      <text x="30" y="60" textAnchor="middle" fontSize="20" fill="#ffe08a" fontFamily="serif">福</text>
      <rect x="20" y="80" width="20" height="7" rx="2" fill="#f2c14e" />
      <line x1="24" y1="87" x2="22" y2="114" stroke="#f2c14e" strokeWidth="1.5" />
      <line x1="30" y1="87" x2="30" y2="118" stroke="#f2c14e" strokeWidth="1.5" />
      <line x1="36" y1="87" x2="38" y2="114" stroke="#f2c14e" strokeWidth="1.5" />
    </svg>
  );
}

function Petals({ count = 14 }) {
  return (
    <div className="hh-tet-petals" aria-hidden="true">
      {Array.from({ length: count }, (_, i) => (
        <span
          key={i}
          className={`hh-tet-petal ${i % 3 === 0 ? 'is-mai' : ''}`}
          style={{
            left: `${(i * 73) % 100}%`,
            animationDelay: `${(i * 1.7) % 9}s`,
            animationDuration: `${9 + (i % 5) * 1.6}s`,
          }}
        />
      ))}
    </div>
  );
}

function Countdown({ tetIsoDate }) {
  const [now, setNow] = useState(() => Date.now());
  useEffect(() => {
    const timer = setInterval(() => setNow(Date.now()), 1000);
    return () => clearInterval(timer);
  }, []);
  const c = getCountdownToTet(tetIsoDate, now);
  if (c.done) {
    return <p className="hh-tet-countdown-done">🎉 Chúc Mừng Năm Mới Đinh Mùi — An Khang Thịnh Vượng!</p>;
  }
  const units = [
    { label: 'Ngày', value: c.days },
    { label: 'Giờ', value: c.hours },
    { label: 'Phút', value: c.minutes },
    { label: 'Giây', value: c.seconds },
  ];
  return (
    <div className="hh-tet-countdown" role="timer" aria-label="Đếm ngược tới Giao thừa">
      {units.map((u) => (
        <div key={u.label} className="hh-tet-count-box">
          <span className="hh-tet-count-value">{String(u.value).padStart(2, '0')}</span>
          <span className="hh-tet-count-label">{u.label}</span>
        </div>
      ))}
    </div>
  );
}

function SectionHead({ eyebrow, title, desc }) {
  return (
    <div className="hh-tet-section-head">
      <span className="hh-tet-eyebrow">{eyebrow}</span>
      <h2 className="hh-tet-title">{title}</h2>
      {desc && <p className="hh-tet-desc">{desc}</p>}
    </div>
  );
}

function XongDatTool() {
  const [hostYear, setHostYear] = useState(() => {
    if (typeof window === 'undefined') return '';
    return window.localStorage.getItem(HOST_YEAR_STORAGE_KEY) || '';
  });
  const [submitted, setSubmitted] = useState(() => hostYear);
  const [error, setError] = useState('');

  const result = useMemo(() => {
    if (!submitted) return null;
    try {
      return scoreXongDatCandidates(Number(submitted), TET_LUNAR_YEAR);
    } catch {
      return null;
    }
  }, [submitted]);

  const handleSubmit = (event) => {
    event.preventDefault();
    const year = Number(hostYear);
    if (!Number.isInteger(year) || year < 1920 || year > TET_LUNAR_YEAR) {
      setError(`Vui lòng nhập năm sinh âm lịch từ 1920 đến ${TET_LUNAR_YEAR}.`);
      return;
    }
    setError('');
    setSubmitted(String(year));
    try {
      window.localStorage.setItem(HOST_YEAR_STORAGE_KEY, String(year));
    } catch {
      // ignore storage errors (private mode)
    }
  };

  return (
    <div className="hh-tet-card hh-tet-tool">
      <form className="hh-tet-form" onSubmit={handleSubmit}>
        <label htmlFor="tet-host-year" className="hh-tet-label">
          Năm sinh âm lịch của gia chủ
        </label>
        <div className="hh-tet-form-row">
          <input
            id="tet-host-year"
            className="hh-tet-input"
            type="number"
            inputMode="numeric"
            min="1920"
            max={TET_LUNAR_YEAR}
            placeholder="Ví dụ: 1985"
            value={hostYear}
            onChange={(e) => setHostYear(e.target.value)}
          />
          <button type="submit" className="hh-tet-btn">Xem tuổi hợp</button>
        </div>
        <p className="hh-tet-hint">
          Lưu ý: người sinh tháng Chạp hoặc trước Tết dương lịch nên dùng năm âm lịch (ví dụ sinh 20/01/1996 thì thuộc năm Ất Hợi 1995).
        </p>
        {error && <p className="hh-tet-error" role="alert">{error}</p>}
      </form>

      {result && (
        <div className="hh-tet-result" aria-live="polite">
          <p className="hh-tet-result-head">
            Gia chủ tuổi <strong>{result.host.canChi}</strong> ({result.host.conGiap}) · mệnh{' '}
            <strong>{result.host.napAm}</strong> · năm <strong>{result.year.canChi}</strong> ({result.year.napAm})
          </p>
          <div className="hh-tet-result-grid">
            <div>
              <h3 className="hh-tet-subtitle is-cat">✨ Tuổi nên mời xông đất</h3>
              {result.best.length === 0 && <p className="hh-tet-hint">Không có tuổi nào đạt điểm dương — hãy ưu tiên người thân vui vẻ, khỏe mạnh.</p>}
              <ol className="hh-tet-candidates">
                {result.best.map((c) => (
                  <li key={c.year} className="hh-tet-candidate is-cat">
                    <div className="hh-tet-candidate-top">
                      <span className="hh-tet-candidate-name">
                        {c.canChi} {c.year}
                      </span>
                      <span className="hh-tet-score">+{c.score}</span>
                    </div>
                    <span className="hh-tet-candidate-meta">
                      {c.age} tuổi (tuổi mụ) · {c.conGiap} · {c.napAm}
                    </span>
                    <ul className="hh-tet-reasons">
                      {c.reasons.map((r) => (
                        <li key={r.text} className={`is-${r.tone}`}>{r.text}</li>
                      ))}
                    </ul>
                  </li>
                ))}
              </ol>
            </div>
            <div>
              <h3 className="hh-tet-subtitle is-hung">⚠️ Tuổi nên tránh xông đất</h3>
              <ul className="hh-tet-avoid">
                {result.avoid.map((c) => (
                  <li key={c.year}>
                    <span>
                      <strong>{c.canChi} {c.year}</strong> · {c.conGiap}
                    </span>
                    <span className="hh-tet-score is-hung">{c.score}</span>
                    <small>{c.reasons.filter((r) => r.tone === 'hung').map((r) => r.text).join(' · ')}</small>
                  </li>
                ))}
              </ul>
            </div>
          </div>
          <details className="hh-tet-rules">
            <summary>📐 Công thức chấm điểm (minh bạch, dân gian)</summary>
            <ul>
              {result.rules.map((rule) => (
                <li key={rule}>{rule}</li>
              ))}
            </ul>
            <p>Chỉ xét người từ 18 đến 65 tuổi (tuổi mụ). Điểm mang tính tham khảo — người xông đất vui vẻ, khỏe mạnh, quý mến gia đình mới là quan trọng nhất.</p>
          </details>
        </div>
      )}
    </div>
  );
}

function XuatHanhPanel({ days }) {
  return (
    <div className="hh-tet-days">
      {days.map((d) => (
        <article key={d.lunarDay} className={`hh-tet-card hh-tet-day ${d.isHoangDaoDay ? 'is-good' : 'is-caution'}`}>
          <header className="hh-tet-day-head">
            <span className="hh-tet-day-label">{d.label}</span>
            <span className="hh-tet-day-date">{d.weekday}, {d.solarDate}</span>
          </header>
          <p className="hh-tet-day-canchi">
            Ngày <strong>{d.dayCanChi}</strong> · {d.dayTianShen}{' '}
            <span className={`hh-tet-badge ${d.isHoangDaoDay ? 'is-cat' : 'is-hung'}`}>
              {d.isHoangDaoDay ? 'Hoàng Đạo' : 'Hắc Đạo'}
            </span>
          </p>
          <dl className="hh-tet-dirs">
            <div><dt>Hỷ Thần</dt><dd>{d.hyThan}</dd></div>
            <div><dt>Tài Thần</dt><dd>{d.taiThan}</dd></div>
            <div><dt>Xung tuổi</dt><dd>{d.xungTuoi}</dd></div>
          </dl>
          <p className="hh-tet-hours-title">Giờ Hoàng Đạo</p>
          <ul className="hh-tet-hours">
            {d.hoangDaoHours.map((h) => (
              <li key={h.branch} title={h.tianShen}>
                <strong>{h.branch}</strong>
                <span>{h.range}</span>
              </li>
            ))}
          </ul>
        </article>
      ))}
    </div>
  );
}

function PhiTinhGrid({ overview }) {
  const { flyingStars } = overview;
  return (
    <div className="hh-tet-phitinh">
      <div className="hh-tet-grid-wrap">
        <span className="hh-tet-compass is-top">Nam ↑</span>
        <div className="hh-tet-grid" role="grid" aria-label="Phi tinh năm 2027">
          {flyingStars.grid.flat().map((s) => (
            <div key={s.palace} className={`hh-tet-cell is-${s.tone}`} role="gridcell">
              <span className="hh-tet-cell-num">{s.number}</span>
              <span className="hh-tet-cell-name">{s.name}</span>
              <span className="hh-tet-cell-dir">{s.label}</span>
            </div>
          ))}
        </div>
        <span className="hh-tet-compass is-bottom">Bắc ↓</span>
      </div>
      <div className="hh-tet-phitinh-notes">
        <ul className="hh-tet-star-list">
          {flyingStars.grid.flat().map((s) => (
            <li key={s.palace} className={`is-${s.tone}`}>
              <strong>{s.label} · {s.name}</strong>
              <span>{s.meaning}</span>
              <small>{s.advice}</small>
            </li>
          ))}
        </ul>
        <div className="hh-tet-warning">
          <p>
            🐐 <strong>Thái Tuế</strong> ở cung {overview.thaiTue.branch} ({overview.thaiTue.direction}) · <strong>Tuế Phá</strong> ở{' '}
            {overview.tuePha.branch} ({overview.tuePha.direction}) · <strong>Tam Sát</strong> ở {overview.tamSat}.
          </p>
          <p>Tránh động thổ, khoan đục lớn ở các phương này và phương Ngũ Hoàng trong năm.</p>
        </div>
        <a className="hh-tet-btn is-outline" href={appUrl('/tuvi/', '#huyen-khong')}>
          🧭 Đặt hướng nhà thật trên la bàn Huyền Không →
        </a>
      </div>
    </div>
  );
}

function TetArticleCard({ article, onOpenArticle }) {
  return (
    <article className="hh-tet-card hh-tet-post">
      <span className="hh-tet-post-icon" aria-hidden="true">{article.accentIcon}</span>
      <div>
        <span className="hh-tet-post-meta">{article.level} · {article.readMinutes} phút đọc</span>
        <h3 className="hh-tet-post-title">
          <button type="button" onClick={() => onOpenArticle(article.slug)}>
            {article.title}
          </button>
        </h3>
        <p className="hh-tet-post-excerpt">{article.excerpt}</p>
      </div>
    </article>
  );
}

export function TetPromoBanner({ onOpenTet }) {
  return (
    <section className="hh-tet-promo" aria-label="Chuyên mục Tết Đinh Mùi 2027">
      <div className="hh-container hh-tet-promo-inner">
        <TetLantern className="is-small" />
        <div className="hh-tet-promo-copy">
          <strong>🧧 Chuyên mục Xuân Đinh Mùi 2027</strong>
          <span>Xem tuổi xông đất, giờ & hướng xuất hành, phi tinh dọn nhà và bài viết Tết — tất cả trong một nơi.</span>
        </div>
        <button type="button" className="hh-tet-btn" onClick={onOpenTet}>
          Khám phá ngay →
        </button>
      </div>
    </section>
  );
}

export default function TetHub({ articles = [], onOpenArticle }) {
  const overview = useMemo(() => getTetOverview(TET_LUNAR_YEAR), []);
  const days = useMemo(() => getXuatHanhDays(TET_LUNAR_YEAR), []);
  const tetArticles = useMemo(() => articles.filter((a) => a.category === 'tet-2027'), [articles]);

  return (
    <div className="hh-tet">
      <section className="hh-tet-hero" aria-labelledby="tet-hero-title">
        <Petals />
        <TetLantern className="is-left" />
        <TetLantern className="is-right" delay={1.2} />
        <div className="hh-container hh-tet-hero-inner">
          <span className="hh-tet-hero-pill">🌸 Chuyên mục Tết Nguyên Đán · {overview.canChi} {TET_LUNAR_YEAR}</span>
          <h1 id="tet-hero-title" className="hh-tet-hero-title">
            Xuân {overview.canChi}
            <span>An Khang · Thịnh Vượng</span>
          </h1>
          <p className="hh-tet-hero-intro">
            Mùng 1 Tết rơi vào <strong>{overview.tetWeekday}, {overview.tetDate}</strong>. Năm nay không có ngày 30 Tết —
            Giao thừa vào tối {overview.lastLunarDayOfYear} tháng Chạp ({overview.giaoThuaDate}).
          </p>
          <Countdown tetIsoDate={overview.tetIsoDate} />
          <ul className="hh-tet-chips">
            <li>💧 Nạp Âm: {overview.napAm}</li>
            <li>🌱 Lập Xuân: {overview.lapXuanDate}</li>
            <li>✨ Tứ Hóa: {overview.tuHoa.loc} Lộc · {overview.tuHoa.ky} Kỵ</li>
            <li>🏮 Cửu Tử nhập trung cung</li>
          </ul>
        </div>
      </section>

      <nav className="hh-tet-subnav" aria-label="Mục lục chuyên mục Tết">
        <div className="hh-container hh-tet-subnav-inner">
          {SUB_NAV.map((item) => (
            <button key={item.id} type="button" onClick={() => scrollToId(item.id)}>
              {item.label}
            </button>
          ))}
        </div>
      </nav>

      <section id="tet-lich" className="hh-tet-section">
        <div className="hh-container">
          <SectionHead
            eyebrow="Lịch Tết 2027"
            title="Những mốc thời gian cần nhớ"
            desc="Tất cả ngày tháng được quy đổi trực tiếp từ lịch Âm Dương và 24 tiết khí."
          />
          <ol className="hh-tet-timeline">
            {overview.keyDates.map((d) => (
              <li key={d.id}>
                <span className="hh-tet-timeline-date">{d.date}</span>
                <span className="hh-tet-timeline-label">{d.label}</span>
              </li>
            ))}
          </ol>
          <div className="hh-tet-overview-grid">
            <div className="hh-tet-card">
              <h3>💧 Nạp Âm {overview.napAm}</h3>
              <p>Nước mưa trên trời — thấm dần, nuôi dưỡng. Hợp tinh thần gieo hạt, tích lũy, vun đắp quan hệ.</p>
            </div>
            <div className="hh-tet-card">
              <h3>✨ Tứ Hóa can Đinh</h3>
              <p>
                {overview.tuHoa.loc} hóa Lộc · {overview.tuHoa.quyen} hóa Quyền · {overview.tuHoa.khoa} hóa Khoa · {overview.tuHoa.ky} hóa Kỵ.
              </p>
            </div>
            <div className="hh-tet-card">
              <h3>🐐 Thái Tuế & Tam Sát</h3>
              <p>
                Thái Tuế {overview.thaiTue.direction} · Tuế Phá {overview.tuePha.direction} · Tam Sát {overview.tamSat}.
              </p>
            </div>
          </div>
        </div>
      </section>

      <section id="tet-xong-dat" className="hh-tet-section is-soft">
        <div className="hh-container">
          <SectionHead
            eyebrow="Công cụ 1"
            title="Xem tuổi xông đất Tết Đinh Mùi"
            desc="Chấm điểm theo Can Chi – Ngũ Hành giữa người xông đất, gia chủ và năm mới, kèm lý do cho từng điểm."
          />
          <XongDatTool />
        </div>
      </section>

      <section id="tet-xuat-hanh" className="hh-tet-section">
        <div className="hh-container">
          <SectionHead
            eyebrow="Công cụ 2"
            title="Giờ Hoàng Đạo & hướng xuất hành Mùng 1 – Mùng 4"
            desc="Hướng Hỷ Thần (niềm vui) và Tài Thần (tài lộc) tính theo Can ngày, giờ Hoàng Đạo theo 12 vị thần trực."
          />
          <XuatHanhPanel days={days} />
        </div>
      </section>

      <section id="tet-phi-tinh" className="hh-tet-section is-soft">
        <div className="hh-container">
          <SectionHead
            eyebrow="Công cụ 3"
            title="Phi tinh 2027 — dọn nhà đón Tết"
            desc="Sao năm đổi tại tiết Lập Xuân. Phương sao tốt giữ sáng sủa, thông thoáng; phương sao xấu giữ yên tĩnh, gọn gàng."
          />
          <PhiTinhGrid overview={overview} />
        </div>
      </section>

      <section id="tet-khai-xuan" className="hh-tet-section">
        <div className="hh-container">
          <SectionHead
            eyebrow="Nghi thức đầu năm"
            title="Khai xuân cùng hệ sinh thái HuyenHocApp"
            desc="Gieo một quẻ, rút vài lá bài và xem vận năm trên chính lá số của bạn — tất cả được lưu lại để cuối năm đối chiếu."
          />
          <div className="hh-tet-cta-grid">
            <a className="hh-tet-card hh-tet-cta" href={appUrl('/kinhdich/')}>
              <span className="hh-tet-cta-icon" aria-hidden="true">☯️</span>
              <h3>Gieo quẻ khai xuân</h3>
              <p>Đặt một câu hỏi mở cho năm mới và gieo 3 đồng xu Lục Hào. Ghi Nghiệm Lý mỗi quý.</p>
              <span className="hh-tet-cta-link">Mở IChingNow →</span>
            </a>
            <a className="hh-tet-card hh-tet-cta" href={appUrl('/tarot/', '?spread=tet-year-ahead')}>
              <span className="hh-tet-cta-icon" aria-hidden="true">🎴</span>
              <h3>Tarot · Bản đồ năm mới 4 mùa</h3>
              <p>5 lá: năng lượng chủ đạo cùng Xuân – Hạ – Thu – Đông để vạch kế hoạch cả năm.</p>
              <span className="hh-tet-cta-link">Mở TarotNow →</span>
            </a>
            <a className="hh-tet-card hh-tet-cta" href={appUrl('/tuvi/', '#van-han-nam')}>
              <span className="hh-tet-cta-icon" aria-hidden="true">🔮</span>
              <h3>Tử Vi năm {TET_LUNAR_YEAR}</h3>
              <p>Điểm 12 tháng âm lịch, Lưu Niên Tứ Hóa và lời khuyên 6 chủ đề trên lá số của bạn.</p>
              <span className="hh-tet-cta-link">Mở TuViNow →</span>
            </a>
          </div>
        </div>
      </section>

      <section id="tet-bai-viet" className="hh-tet-section is-soft">
        <div className="hh-container">
          <SectionHead
            eyebrow="Đọc trước Tết"
            title="Bài viết chuyên đề Xuân Đinh Mùi"
            desc="Giải thích nguồn gốc, công thức và cách ứng xử tỉnh táo — không hù dọa, không mê tín."
          />
          <div className="hh-tet-posts">
            {tetArticles.map((article) => (
              <TetArticleCard key={article.slug} article={article} onOpenArticle={onOpenArticle} />
            ))}
          </div>
        </div>
      </section>
    </div>
  );
}

import React, { useCallback, useEffect, useId, useMemo, useRef, useState } from 'react';
import { toPng } from 'html-to-image';
import { attachDialogLightDismiss } from '@shared/utils/pwaInstall.mjs';
import { buildAnnualShareSummary } from '../utils/annualShareSummary.mjs';
import './AnnualShareCard.css';

/**
 * Thẻ ảnh chia sẻ 9:16 "Vận trình Năm / Xuân Đinh Mùi 2027" trong TuViNow.
 * Dùng HTML/CSS thuần + html-to-image để xuất PNG sắc nét không phụ thuộc <canvas>.
 */
export default function AnnualShareCard({ forecast }) {
  const summary = useMemo(() => buildAnnualShareSummary(forecast), [forecast]);
  const [isOpen, setIsOpen] = useState(false);
  const [isGenerating, setIsGenerating] = useState(false);
  const [shareMessage, setShareMessage] = useState('');
  const dialogRef = useRef(null);
  const cardRef = useRef(null);
  const titleId = useId();

  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog) return undefined;
    if (isOpen && !dialog.open && typeof dialog.showModal === 'function') {
      try {
        dialog.showModal();
      } catch {
        // Ignore in SSR/non-interactive DOM
      }
    } else if (!isOpen && dialog.open) {
      dialog.close();
    }
    return undefined;
  }, [isOpen]);

  useEffect(() => {
    if (!isOpen) return undefined;
    return attachDialogLightDismiss(dialogRef.current);
  }, [isOpen]);

  const generatePngDataUrl = useCallback(async () => {
    if (!cardRef.current || isGenerating) return null;
    setIsGenerating(true);
    setShareMessage('Đang kết xuất ảnh thẻ 9:16...');
    try {
      await new Promise((r) => setTimeout(r, 80));
      return await toPng(cardRef.current, {
        cacheBust: true,
        pixelRatio: 3,
        backgroundColor: 'transparent',
        skipFonts: true,
      });
    } catch (err) {
      console.error('Annual share card export failed:', err);
      setShareMessage('Không tạo được ảnh lúc này. Vui lòng thử lại.');
      setTimeout(() => setShareMessage(''), 3500);
      return null;
    } finally {
      setIsGenerating(false);
    }
  }, [isGenerating]);

  const handleDownload = useCallback(async () => {
    if (!summary) return;
    const dataUrl = await generatePngDataUrl();
    if (!dataUrl) return;
    const link = document.createElement('a');
    link.download = summary.downloadName;
    link.href = dataUrl;
    link.click();
    setShareMessage('Đã tải ảnh thẻ 9:16 thành công! 🎉');
    setTimeout(() => setShareMessage(''), 3500);
  }, [generatePngDataUrl, summary]);

  const handleCopy = useCallback(async () => {
    const dataUrl = await generatePngDataUrl();
    if (!dataUrl) return;
    try {
      const res = await fetch(dataUrl);
      const blob = await res.blob();
      await navigator.clipboard.write([new ClipboardItem({ 'image/png': blob })]);
      setShareMessage('Đã chép ảnh thẻ vào clipboard! Dán vào Facebook/Zalo ngay 📋');
    } catch {
      setShareMessage('Trình duyệt chưa hỗ trợ chép ảnh trực tiếp — đã tải ảnh thay thế.');
      handleDownload();
      return;
    }
    setTimeout(() => setShareMessage(''), 3500);
  }, [generatePngDataUrl, handleDownload]);

  const handleShare = useCallback(async () => {
    if (!summary) return;
    const dataUrl = await generatePngDataUrl();
    if (!dataUrl) return;
    try {
      const res = await fetch(dataUrl);
      const blob = await res.blob();
      const file = new File([blob], summary.downloadName, { type: 'image/png' });
      if (navigator.share && navigator.canShare?.({ files: [file] })) {
        await navigator.share({
          title: `Vận Trình Năm ${summary.targetYear} (${summary.yearCanChi}) — ${summary.name}`,
          text: `Tổng quan Tử Vi năm ${summary.targetYear}: ${summary.overallScore}/100 (${summary.postureLabel}) tại tuvi.huyenhocapp.com`,
          files: [file],
        });
        setShareMessage('Đã mở trình chia sẻ hệ thống! ✨');
      } else {
        await handleCopy();
        return;
      }
    } catch (err) {
      if (err?.name !== 'AbortError') {
        handleDownload();
        return;
      }
    }
    setTimeout(() => setShareMessage(''), 3500);
  }, [generatePngDataUrl, summary, handleCopy, handleDownload]);

  if (!summary) return null;

  return (
    <div className="tv-annual-share-trigger">
      <button
        type="button"
        className={`tv-annual-share-btn ${summary.isTetYear ? 'is-tet' : ''}`}
        onClick={() => {
          setShareMessage('');
          setIsOpen(true);
        }}
      >
        <span aria-hidden="true">{summary.isTetYear ? '🧧' : '🖼️'}</span>
        <span>Tạo ảnh thẻ 9:16</span>
      </button>

      {isOpen && (
        <dialog
          ref={dialogRef}
          className="tv-annual-share-dialog"
          aria-labelledby={titleId}
          onClose={() => setIsOpen(false)}
        >
          <div className="tv-annual-share-dialog-inner">
            <div className="tv-annual-share-dialog-head">
              <div>
                <h3 id={titleId}>
                  {summary.isTetYear
                    ? '🧧 Thẻ ảnh Vận trình Xuân Đinh Mùi 2027 (9:16)'
                    : `🖼️ Thẻ ảnh Vận trình Năm ${summary.targetYear} (9:16)`}
                </h3>
                <p>Tỉ lệ dọc chuẩn Story Facebook / Zalo / TikTok.</p>
              </div>
              <button
                type="button"
                className="tv-annual-share-close"
                aria-label="Đóng hộp thoại thẻ ảnh"
                onClick={() => setIsOpen(false)}
              >
                ✕
              </button>
            </div>

            <div className="tv-annual-share-stage">
              <div
                ref={cardRef}
                className={`tv-story-card ${summary.isTetYear ? 'is-tet-2027' : 'is-classic'}`}
              >
                <div className="tv-story-bg-glow" />
                <header className="tv-story-head">
                  <span className="tv-story-brand">✦ HuyenHocApp · TuViNow</span>
                  <span className="tv-story-badge">
                    {summary.isTetYear ? '🧧 Xuân Đinh Mùi 2027' : `📅 Năm ${summary.targetYear}`}
                  </span>
                </header>

                <div className="tv-story-identity">
                  <div className="tv-story-year-title">
                    Vận Trình {summary.targetYear} · {summary.yearCanChi}
                  </div>
                  <div className="tv-story-person">
                    <strong>{summary.name}</strong>
                    <span>
                      {summary.genderLabel}
                      {summary.age ? ` · ${summary.age} tuổi âm` : ''}
                    </span>
                  </div>
                </div>

                <div className="tv-story-score-box">
                  <div className="tv-story-score-left">
                    <div className="tv-story-score-num">
                      {summary.overallScore}
                      <span>/100</span>
                    </div>
                    <div className="tv-story-stars">{summary.overallStars} / 5.0 ★</div>
                  </div>
                  <span className={`tv-story-posture is-${summary.posture}`}>
                    {summary.postureLabel}
                  </span>
                </div>

                <div className="tv-story-bars-block">
                  <div className="tv-story-block-label">Nhịp 12 tháng Âm lịch</div>
                  <div className="tv-story-bars" role="img" aria-label="Biểu đồ 12 tháng âm lịch">
                    {summary.months.map((m) => (
                      <div key={m.month} className="tv-story-bar-col">
                        <span className="tv-story-bar-val">{m.score}</span>
                        <div className="tv-story-bar-track">
                          <div
                            className={`tv-story-bar-fill is-${m.posture}`}
                            style={{ height: `${Math.max(18, Math.min(100, m.score))}%` }}
                          />
                        </div>
                        <span className="tv-story-bar-lbl">T{m.month}</span>
                      </div>
                    ))}
                  </div>
                </div>

                <div className="tv-story-highlights">
                  <div className="tv-story-highlight-col">
                    <div className="tv-story-block-label">🌟 Tháng vượng nhất</div>
                    <div className="tv-story-pill-row">
                      {summary.topMonths.map((m) => (
                        <span key={`top-${m.month}`} className="tv-story-month-pill is-top">
                          T{m.month} · {m.score}đ
                        </span>
                      ))}
                    </div>
                  </div>
                  <div className="tv-story-highlight-col">
                    <div className="tv-story-block-label">🛡️ Tháng giữ nhịp</div>
                    <div className="tv-story-pill-row">
                      {summary.cautionMonths.map((m) => (
                        <span key={`caut-${m.month}`} className="tv-story-month-pill is-caution">
                          T{m.month} · {m.score}đ
                        </span>
                      ))}
                    </div>
                  </div>
                </div>

                <div className="tv-story-sihua">
                  <div className="tv-story-block-label">Tứ Hóa Lưu Niên</div>
                  <div className="tv-story-sihua-grid">
                    {summary.sihuaItems.map((item) => (
                      <div key={item.key} className="tv-story-sihua-item">
                        <span>{item.label}</span>
                        <strong>{item.star}</strong>
                        {item.palace && <small>{item.palace}</small>}
                      </div>
                    ))}
                  </div>
                </div>

                {summary.overviewSnippet && (
                  <p className="tv-story-summary">{summary.overviewSnippet}</p>
                )}

                <footer className="tv-story-footer">
                  <span>tuvi.huyenhocapp.com</span>
                  <span>Lá số &amp; Lưu niên cá nhân</span>
                </footer>
              </div>
            </div>

            <div className="tv-annual-share-actions">
              <button
                type="button"
                className="tv-annual-action-btn is-primary"
                onClick={handleDownload}
                disabled={isGenerating}
              >
                ⬇️ Tải ảnh PNG
              </button>
              <button
                type="button"
                className="tv-annual-action-btn"
                onClick={handleCopy}
                disabled={isGenerating}
              >
                📋 Chép ảnh
              </button>
              <button
                type="button"
                className="tv-annual-action-btn"
                onClick={handleShare}
                disabled={isGenerating}
              >
                📤 Chia sẻ
              </button>
            </div>

            {shareMessage && (
              <div className="tv-annual-share-status" role="status" aria-live="polite">
                {shareMessage}
              </div>
            )}
          </div>
        </dialog>
      )}
    </div>
  );
}

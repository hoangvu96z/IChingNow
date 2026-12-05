import React, { useEffect, useRef } from 'react';
import { attachDialogLightDismiss } from '../../../shared/src/utils/pwaInstall.mjs';
import { useLanguage } from '../context/useLanguage.js';

/**
 * Modal hướng dẫn cách tịnh tâm trước khi gieo quẻ, cách chọn tờ tiền cho Mai Hoa (Số seri),
 * và gợi ý chọn phương pháp gieo phù hợp theo từng mục đích.
 */
export default function CalmMindGuideModal({ isOpen, onClose }) {
  const { language } = useLanguage();
  const isEn = language === 'en';
  const dialogRef = useRef(null);

  useEffect(() => {
    const el = dialogRef.current;
    if (!el) return undefined;
    const detach = attachDialogLightDismiss(el);
    if (isOpen) {
      if (!el.open && typeof el.showModal === 'function') {
        el.showModal();
      }
    } else if (el.open && typeof el.close === 'function') {
      el.close();
    }
    return () => {
      detach();
    };
  }, [isOpen]);

  const calmSteps = isEn
    ? [
        {
          step: '1',
          title: 'Settle your breath (15–30 seconds)',
          desc: 'Sit still and take 3 slow breaths (4s inhale, 4s exhale). Put aside distractions and rushing thoughts.',
        },
        {
          step: '2',
          title: 'Hold ONE clear question in mind',
          desc: 'Silently focus on the single situation you want clarity on. Avoid mixing multiple unrelated questions into one cast.',
        },
        {
          step: '3',
          title: 'Cast sincerely ONCE',
          desc: 'Trust the first cast and do not repeatedly re-cast hoping for a “better” hexagram.',
        },
      ]
    : [
        {
          step: '1',
          title: 'Thở chậm & gác tạp niệm (~30 giây)',
          desc: 'Ngồi yên, hít vào 4 giây – thở ra 4 giây khoảng 3 nhịp để tâm lắng xuống, tạm bỏ điện thoại hoặc việc khác qua một bên.',
        },
        {
          step: '2',
          title: 'Nghĩ thật rõ 1 câu hỏi duy nhất',
          desc: 'Tập trung trong đầu đúng việc bạn đang băn khoăn (ví dụ: “Dự án X tháng này nên tiến hay giữ?”), không hỏi gộp nhiều việc cùng lúc.',
        },
        {
          step: '3',
          title: 'Thành tâm gieo 1 lần duy nhất',
          desc: 'Khi tâm đã định mới bấm gieo. Chỉ gieo 1 lần cho mỗi việc, không gieo lặp lại để chọn quẻ đẹp.',
        },
      ];

  const banknoteSteps = isEn
    ? [
        'Hold a few real banknotes in hand or lay them face-down / naturally on a table in front of you.',
        'Keep your eyes relaxed, think clearly in your mind about your question for a few seconds.',
        'Follow your first intuition and pick 1 single banknote without counting or hunting for “lucky digits”.',
        'Take 2–8 digits from that banknote’s serial number and enter them into “Mai Hoa — Số seri tiền (Serial Number)”.',
      ]
    : [
        'Cầm vài tờ tiền mặt trên tay hoặc trải tự nhiên trước mặt (không cần sắp thứ tự).',
        'Nhắm mắt hoặc thả lỏng ánh nhìn, suy nghĩ thật tập trung trong đầu về câu hỏi bạn đang muốn xem.',
        'Theo trực giác đầu tiên, rút hoặc chọn lấy 1 tờ tiền duy nhất (không đếm nhẩm hay cố lựa dãy số đẹp).',
        'Đọc 2–8 chữ số trên dãy số seri của tờ tiền vừa chọn để nhập vào mục “Mai Hoa — Số seri tiền”.',
      ];

  const methodGuide = isEn
    ? [
        {
          badge: 'LỤC HÀO',
          color: 'var(--color-vermillion, #c0392b)',
          bg: 'rgba(192,57,43,0.08)',
          title: '🪙 Line-by-Line · 🖱️ Mouse Entropy · ⚡ Quick Cast',
          when: 'Best for important decisions, complex life questions, or when you need deep analysis (Useful God, Moving lines & Timing / Ứng Kỳ).',
          note: 'Pick Line-by-Line or Mouse Entropy when you want maximum focus; pick Quick Cast when short on time.',
        },
        {
          badge: 'MAI HOA',
          color: 'var(--color-jade, #1a6b4a)',
          bg: 'rgba(26,107,74,0.08)',
          title: '🕐 Date & Time of Intent',
          when: 'Best when an event suddenly happens or a question flashes into your mind right now and you want an instant directional check by Lunar hour.',
        },
        {
          badge: 'MAI HOA',
          color: 'var(--color-gold, #b8860b)',
          bg: 'rgba(184,134,11,0.09)',
          title: '💵 Banknote Serial Number',
          when: 'Best when you have cash on hand and want a calm, tactile way to cast intuitively (focus on question → pick 1 note → enter serial).',
        },
        {
          badge: 'SỔ TAY',
          color: 'var(--color-ink, #2c2621)',
          bg: 'rgba(184,134,11,0.06)',
          title: '📜 Manual Hexagram Input',
          when: 'Best when you already tossed 3 physical coins in real life or want to look up & export a classic hexagram chart.',
        },
      ]
    : [
        {
          badge: 'LỤC HÀO',
          color: 'var(--color-vermillion, #c0392b)',
          bg: 'rgba(192,57,43,0.08)',
          title: '🪙 Gieo từng hào · 🖱️ Chuột ngẫu nhiên · ⚡ Gieo nhanh',
          when: 'Dùng cho việc quan trọng, cần phân tích sâu & xem ngày ứng nghiệm (Ứng Kỳ): công việc, tài lộc, tình cảm, sức khỏe, kiện tụng.',
          note: 'Muốn tĩnh tâm sâu chọn “Gieo từng hào” hoặc “Chuột ngẫu nhiên”; cần gọn nhanh chọn “Gieo nhanh”.',
        },
        {
          badge: 'MAI HOA',
          color: 'var(--color-jade, #1a6b4a)',
          bg: 'rgba(26,107,74,0.08)',
          title: '🕐 Mai Hoa — Ngày giờ động tâm',
          when: 'Dùng khi vừa bất chợt khởi tâm hỏi hoặc gặp sự việc bất ngờ cần xem nhanh xu hướng tức thời theo đúng giờ Âm lịch.',
        },
        {
          badge: 'MAI HOA',
          color: 'var(--color-gold, #b8860b)',
          bg: 'rgba(184,134,11,0.09)',
          title: '💵 Mai Hoa — Số seri tiền',
          when: 'Rất hợp khi bạn có tiền mặt bên mình và muốn gieo bằng trực giác: tịnh tâm nghĩ câu hỏi → rút chọn 1 tờ tiền → nhập số seri.',
        },
        {
          badge: 'SỔ TAY',
          color: 'var(--color-ink, #2c2621)',
          bg: 'rgba(184,134,11,0.06)',
          title: '📜 Nhập Quẻ Thực Tế / Sổ Tay',
          when: 'Dùng khi bạn đã tự gieo bằng 3 đồng xu thật ngoài đời hoặc muốn tra lại quẻ trong sách cổ để lấy bảng Lục Hào & prompt AI.',
        },
      ];

  return (
    <dialog
      ref={dialogRef}
      closedby="any"
      aria-labelledby="calm-guide-title"
      onClose={() => onClose?.()}
      className="calm-guide-dialog"
      style={{
        width: 'min(680px, calc(100vw - 24px))',
        maxWidth: 'calc(100vw - 24px)',
        maxHeight: 'min(88vh, 820px)',
        margin: 'auto',
        padding: 0,
        borderRadius: 18,
        border: '1.5px solid rgba(184,134,11,0.42)',
        background: 'var(--color-paper-card, var(--color-paper, #faf6ee))',
        color: 'var(--color-ink, #2c2621)',
        boxShadow: '0 24px 64px rgba(0,0,0,0.45)',
        overflow: 'hidden',
      }}
    >
      <div style={{ display: 'flex', flexDirection: 'column', maxHeight: 'min(88vh, 820px)' }}>
        {/* Header */}
        <div
          style={{
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            gap: 12,
            padding: '16px 20px',
            borderBottom: '1px solid rgba(184,134,11,0.22)',
            background: 'linear-gradient(135deg, rgba(26,107,74,0.12), rgba(184,134,11,0.08))',
          }}
        >
          <div>
            <h2
              id="calm-guide-title"
              style={{
                margin: 0,
                fontSize: '1.08rem',
                fontWeight: 800,
                color: 'var(--color-ink, #2c2621)',
              }}
            >
              {isEn
                ? '🧘 Calm Mind Guide & Method Selection'
                : '🧘 Cách tịnh tâm & Chọn phương pháp gieo quẻ'}
            </h2>
            <p
              style={{
                margin: '4px 0 0',
                fontSize: '0.8rem',
                color: 'var(--color-ink-muted, #6b5d4d)',
              }}
            >
              {isEn
                ? 'Prepare a clear mind in 30 seconds before casting or picking a banknote.'
                : 'Chuẩn bị tâm tĩnh trong 30 giây để lấy quẻ sáng và chọn đúng phép gieo.'}
            </p>
          </div>
          <button
            type="button"
            id="btn-calm-guide-close"
            onClick={() => onClose?.()}
            aria-label={isEn ? 'Close' : 'Đóng'}
            style={{
              width: 34,
              height: 34,
              borderRadius: 8,
              border: '1px solid rgba(184,134,11,0.35)',
              background: 'rgba(184,134,11,0.1)',
              color: 'var(--color-ink, #2c2621)',
              fontSize: '1rem',
              fontWeight: 700,
              cursor: 'pointer',
              flexShrink: 0,
            }}
          >
            ✕
          </button>
        </div>

        {/* Scrollable Body */}
        <div
          style={{
            padding: '16px 20px 18px',
            overflowY: 'auto',
            display: 'flex',
            flexDirection: 'column',
            gap: 16,
          }}
        >
          {/* Section 1: Tịnh tâm 3 bước */}
          <section
            style={{
              padding: '12px 14px',
              borderRadius: 12,
              background: 'rgba(26,107,74,0.07)',
              border: '1px solid rgba(26,107,74,0.25)',
            }}
          >
            <h3
              style={{
                margin: '0 0 10px',
                fontSize: '0.92rem',
                fontWeight: 800,
                color: 'var(--color-jade, #1a6b4a)',
              }}
            >
              {isEn ? '1. How to calm your mind (3 quick steps)' : '1. Cách tịnh tâm trước khi gieo (3 bước ngắn)'}
            </h3>
            <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
              {calmSteps.map((s) => (
                <div
                  key={s.step}
                  style={{
                    display: 'flex',
                    alignItems: 'flex-start',
                    gap: 10,
                    fontSize: '0.84rem',
                    lineHeight: 1.5,
                  }}
                >
                  <span
                    style={{
                      width: 22,
                      height: 22,
                      borderRadius: '50%',
                      background: 'var(--color-jade, #1a6b4a)',
                      color: '#fff',
                      fontSize: '0.75rem',
                      fontWeight: 800,
                      display: 'inline-flex',
                      alignItems: 'center',
                      justifyContent: 'center',
                      flexShrink: 0,
                      marginTop: 2,
                    }}
                  >
                    {s.step}
                  </span>
                  <div>
                    <div style={{ fontWeight: 700, color: 'var(--color-ink)' }}>{s.title}</div>
                    <div style={{ color: 'var(--color-ink-muted)' }}>{s.desc}</div>
                  </div>
                </div>
              ))}
            </div>
          </section>

          {/* Section 2: Thực hành chọn tờ tiền (Mai Hoa Seri) */}
          <section
            style={{
              padding: '12px 14px',
              borderRadius: 12,
              background: 'rgba(184,134,11,0.09)',
              border: '1px solid rgba(184,134,11,0.32)',
            }}
          >
            <h3
              style={{
                margin: '0 0 8px',
                fontSize: '0.92rem',
                fontWeight: 800,
                color: 'var(--color-gold, #b8860b)',
              }}
            >
              {isEn
                ? '2. Banknote Ritual (for Mai Hoa Serial Number 💵)'
                : '2. Cách tịnh tâm chọn 1 tờ tiền (cho Mai Hoa — Số seri tiền 💵)'}
            </h3>
            <ol
              style={{
                margin: 0,
                paddingLeft: 20,
                display: 'flex',
                flexDirection: 'column',
                gap: 5,
                fontSize: '0.84rem',
                lineHeight: 1.5,
                color: 'var(--color-ink)',
              }}
            >
              {banknoteSteps.map((line, i) => (
                <li key={i}>{line}</li>
              ))}
            </ol>
          </section>

          {/* Section 3: Chọn phương pháp gieo nào cho việc gì */}
          <section>
            <h3
              style={{
                margin: '0 0 8px',
                fontSize: '0.92rem',
                fontWeight: 800,
                color: 'var(--color-vermillion, #c0392b)',
              }}
            >
              {isEn
                ? '3. Which casting method should you choose?'
                : '3. Nên chọn phương pháp gieo nào cho việc gì?'}
            </h3>
            <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
              {methodGuide.map((item, idx) => (
                <div
                  key={idx}
                  style={{
                    padding: '10px 12px',
                    borderRadius: 10,
                    background: item.bg,
                    border: `1px solid rgba(184,134,11,0.24)`,
                  }}
                >
                  <div
                    style={{
                      display: 'flex',
                      alignItems: 'center',
                      gap: 8,
                      flexWrap: 'wrap',
                      marginBottom: 4,
                    }}
                  >
                    <span
                      style={{
                        fontSize: '0.68rem',
                        fontWeight: 800,
                        letterSpacing: '0.06em',
                        padding: '2px 7px',
                        borderRadius: 999,
                        color: '#fff',
                        background: item.color,
                      }}
                    >
                      {item.badge}
                    </span>
                    <span style={{ fontWeight: 700, fontSize: '0.85rem', color: 'var(--color-ink)' }}>
                      {item.title}
                    </span>
                  </div>
                  <div style={{ fontSize: '0.82rem', lineHeight: 1.48, color: 'var(--color-ink-muted)' }}>
                    {item.when}
                  </div>
                  {item.note && (
                    <div
                      style={{
                        marginTop: 4,
                        fontSize: '0.78rem',
                        fontWeight: 600,
                        color: 'var(--color-ink)',
                      }}
                    >
                      👉 {item.note}
                    </div>
                  )}
                </div>
              ))}
            </div>
          </section>
        </div>

        {/* Footer */}
        <div
          style={{
            display: 'flex',
            justifyContent: 'flex-end',
            padding: '12px 20px',
            borderTop: '1px solid rgba(184,134,11,0.2)',
            background: 'var(--color-paper, rgba(0,0,0,0.02))',
          }}
        >
          <button
            type="button"
            id="btn-calm-guide-done"
            onClick={() => onClose?.()}
            style={{
              padding: '8px 18px',
              borderRadius: 9,
              border: 'none',
              background: 'var(--color-jade, #1a6b4a)',
              color: '#fff',
              fontWeight: 700,
              fontSize: '0.86rem',
              cursor: 'pointer',
            }}
          >
            {isEn ? '✓ Close & Start Casting' : '✓ Đóng & Bắt đầu gieo quẻ'}
          </button>
        </div>
      </div>
    </dialog>
  );
}

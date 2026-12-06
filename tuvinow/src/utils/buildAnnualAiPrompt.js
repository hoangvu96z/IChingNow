/**
 * buildAnnualAiPrompt.js — Tạo prompt có cấu trúc & parse JSON cho Luận giải Tử Vi 12 Tháng bằng AI
 */

export function buildAnnualAiPrompt(forecast) {
  if (!forecast || !Array.isArray(forecast.months)) {
    return '';
  }

  const bp = forecast.birthProfile || {};
  const genderLabel = bp.gender === 0 ? 'Nữ' : 'Nam';
  const birthLine = `${bp.name || 'Đương số'} | Giới tính: ${genderLabel} | Âm lịch: ${bp.lunarDay}/${bp.lunarMonth}/${bp.lunarYear}${bp.isLeapMonth ? ' (Nhuận)' : ''} | Giờ sinh: ${bp.hourBranch || 'Tý'}`;

  const monthLines = forecast.months
    .map((m) => {
      const flags = [
        m.overlaps?.songLoc ? 'SongLộc' : '',
        m.overlaps?.kyTrungKy ? 'KỵTrùngKỵ' : '',
        m.overlaps?.thaiTueTangHoClash ? 'XungTangHổ' : '',
      ]
        .filter(Boolean)
        .join(',');
      const topDo = m.shouldDo?.[0]?.title || '';
      const topAvoid = m.avoid?.[0]?.title || '';
      return `T${m.month} (${m.canChiMonth}, ${m.solarRangeLabel}) | LNg.Mệnh@${m.palaceChiName}(${m.natalPalaceRole}) | Điểm:${m.scores100.overall}/100 [SN:${m.scores100.career},TL:${m.scores100.wealth},TC:${m.scores100.love},SK:${m.scores100.health}] | Lộc:${m.activeSihua?.Loc?.star}->${m.activeSihua?.Loc?.natalPalace}, Kỵ:${m.activeSihua?.Ky?.star}->${m.activeSihua?.Ky?.natalPalace}${flags ? ` | Cờ:[${flags}]` : ''} | Gợi ý gốc: Nên "${topDo}" / Tránh "${topAvoid}"`;
    })
    .join('\n');

  return [
    'Bạn là chuyên gia Tử Vi Đẩu Số thực chiến. Hãy diễn giải chi tiết, thực tế và dễ áp dụng cho dự báo Tử Vi 12 tháng Âm lịch dựa trên dữ liệu ĐÃ TÍNH SẴN dưới đây.',
    '',
    'QUY TẮC BẮT BUỘC:',
    '1. Không tự an lại sao, không sửa điểm số hoặc bịa thêm sao không có trong dữ liệu.',
    '2. Chỉ trả về DUY NHẤT 1 JSON hợp lệ (không thêm giải thích ngoài JSON), khớp schema sau:',
    '{"yearHeadline":"string (<=120 ký tự)","yearOverview":"string (3-4 câu tổng quan năm)","keyOpportunities":["string","string","string"],"keyWarnings":["string","string","string"],"domainAdvice":{"overall":"string (lời khuyên tổng thể)","career":"string (công việc)","wealth":"string (tài chính)","love":"string (tình duyên)","health":"string (sức khỏe)","social":"string (quý nhân)"},"months":{"1":{"theme":"string ngắn","shouldDo":["string","string"],"avoid":["string","string"],"advice":"string 1-2 câu"},...,"12":{...}}}',
    '',
    `ĐƯƠNG SỐ: ${birthLine}`,
    `NĂM XEM: ${forecast.targetYear} (${forecast.yearCanChi}, ${forecast.age} tuổi âm) | Điểm tổng năm: ${forecast.annualOverallScore100}/100 (${forecast.annualPostureLabel})`,
    `ĐẠI HẠN: ${forecast.activeDaXian?.label || 'Chưa xác định'} | TIỂU HẠN: ${forecast.tieuHanCung || '—'} | LƯU THÁI TUẾ: ${forecast.luuThaiTueCung || '—'}`,
    `LƯU NIÊN TỨ HÓA: Lộc=${forecast.liuNianSihua?.Loc?.star}(${forecast.liuNianSihua?.Loc?.palace}), Quyền=${forecast.liuNianSihua?.Quyen?.star}(${forecast.liuNianSihua?.Quyen?.palace}), Khoa=${forecast.liuNianSihua?.Khoa?.star}(${forecast.liuNianSihua?.Khoa?.palace}), Kỵ=${forecast.liuNianSihua?.Ky?.star}(${forecast.liuNianSihua?.Ky?.palace})`,
    '',
    'CHI TIẾT 12 THÁNG:',
    monthLines,
  ].join('\n');
}

function normalizeStringList(arr, maxItems = 4) {
  if (!Array.isArray(arr)) return [];
  return arr
    .map((item) => (typeof item === 'string' ? item.trim() : String(item || '').trim()))
    .filter(Boolean)
    .slice(0, maxItems);
}

/**
 * Parse an toàn phản hồi JSON từ AI (hỗ trợ bóc code fence ```json ... ``` và JSON lồng trong text).
 */
export function parseAnnualAiResponse(rawText) {
  if (typeof rawText !== 'string' || !rawText.trim()) {
    return { ok: false, data: null, error: 'AI chưa trả về nội dung.' };
  }

  let cleaned = rawText.trim();
  const fenced = cleaned.match(/```(?:json)?\s*([\s\S]*?)```/i);
  if (fenced && fenced[1]) {
    cleaned = fenced[1].trim();
  }

  const firstBrace = cleaned.indexOf('{');
  const lastBrace = cleaned.lastIndexOf('}');
  if (firstBrace >= 0 && lastBrace > firstBrace) {
    cleaned = cleaned.slice(firstBrace, lastBrace + 1);
  }

  try {
    const parsed = JSON.parse(cleaned);
    if (!parsed || typeof parsed !== 'object') {
      return { ok: false, data: null, error: 'Cấu trúc JSON không hợp lệ.' };
    }

    const months = {};
    const rawMonths = parsed.months && typeof parsed.months === 'object' ? parsed.months : {};
    for (let m = 1; m <= 12; m++) {
      const entry = rawMonths[String(m)] || rawMonths[m];
      if (entry && typeof entry === 'object') {
        months[String(m)] = {
          theme: typeof entry.theme === 'string' ? entry.theme.trim() : '',
          shouldDo: normalizeStringList(entry.shouldDo, 4),
          avoid: normalizeStringList(entry.avoid, 4),
          advice: typeof entry.advice === 'string' ? entry.advice.trim() : '',
        };
      }
    }

    const domainAdvice = {};
    if (parsed.domainAdvice && typeof parsed.domainAdvice === 'object') {
      for (const key of ['overall', 'career', 'wealth', 'love', 'health', 'social']) {
        const val = parsed.domainAdvice[key];
        if (typeof val === 'string' && val.trim()) {
          domainAdvice[key] = val.trim();
        }
      }
    }

    const normalized = {
      yearHeadline: typeof parsed.yearHeadline === 'string' ? parsed.yearHeadline.trim() : '',
      yearOverview: typeof parsed.yearOverview === 'string' ? parsed.yearOverview.trim() : '',
      keyOpportunities: normalizeStringList(parsed.keyOpportunities, 5),
      keyWarnings: normalizeStringList(parsed.keyWarnings, 5),
      domainAdvice,
      months,
    };

    if (!normalized.yearOverview && Object.keys(months).length === 0) {
      return { ok: false, data: null, error: 'Phản hồi AI thiếu dữ liệu tổng quan và các tháng.' };
    }

    return { ok: true, data: normalized, error: null };
  } catch (err) {
    return { ok: false, data: null, error: `Không thể phân tích JSON từ AI: ${err.message}` };
  }
}

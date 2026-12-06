/**
 * buildAnnualAiPrompt.js — Tạo prompt chuẩn chuyên gia Tử Vi & parse JSON cho Luận giải Tử Vi 12 Tháng bằng AI
 */

export const ANNUAL_AI_DOMAIN_KEYS = ['overall', 'career', 'wealth', 'love', 'health', 'social'];

const DOMAIN_PROMPT_LABELS = {
  overall: 'Tổng thể định hướng & tâm thế cả năm',
  career: 'Công việc, Sự nghiệp & Vị thế',
  wealth: 'Tài chính, Dòng tiền & Tích sản',
  love: 'Tình duyên, Gia đạo & Cảm xúc',
  health: 'Sức khỏe, Thể trạng & Tinh thần',
  social: 'Quý nhân, Đối tác & Mạng lưới quan hệ',
};

function buildAnnualPromptDataBlock(forecast) {
  const bp = forecast.birthProfile || {};
  const ni = forecast.natalInfo || {};
  const genderLabel = bp.gender === 0 ? 'Nữ' : 'Nam';
  const birthLine = `${bp.name || 'Đương số'} (${genderLabel}), sinh Âm lịch ${bp.lunarDay}/${bp.lunarMonth}/${bp.lunarYear} giờ ${bp.hourBranch || ''}`;

  const natalParts = [
    ni.canChiNam ? `Can Chi năm sinh: ${ni.canChiNam}` : '',
    ni.amDuongNamNu || '',
    ni.banMenhNapAm ? `Bản Mệnh: ${ni.banMenhNapAm}` : '',
    ni.cucName ? `Cục: ${ni.cucName}` : '',
    ni.menhCung ? `Mệnh gốc: ${ni.menhCung}` : '',
    ni.thanCung ? `Thân cư: ${ni.thanCung}` : '',
    ni.menhChu ? `Mệnh chủ: ${ni.menhChu}` : '',
    ni.thanChu ? `Thân chủ: ${ni.thanChu}` : '',
  ].filter(Boolean);

  const lnSihua = forecast.liuNianSihua || {};
  const sihuaLine = `Lộc=${lnSihua.Loc?.star || '—'}(${lnSihua.Loc?.palace || '—'}), Quyền=${lnSihua.Quyen?.star || '—'}(${lnSihua.Quyen?.palace || '—'}), Khoa=${lnSihua.Khoa?.star || '—'}(${lnSihua.Khoa?.palace || '—'}), Kỵ=${lnSihua.Ky?.star || '—'}(${lnSihua.Ky?.palace || '—'})`;

  const domainLines = (Array.isArray(forecast.annualDomainGuidance) ? forecast.annualDomainGuidance : [])
    .map((dom) => {
      const bestStr = (dom.bestMonths || []).map((b) => `T${b.month}(${b.score100}đ)`).join(', ') || '—';
      const watchStr = (dom.watchMonths || []).map((w) => `T${w.month}(${w.score100}đ)`).join(', ') || '—';
      const palaceDetail = (dom.palaceContext || [])
        .map(
          (pc) =>
            `${pc.role}[${pc.chiName}|gốc ${pc.natalPalace}: ${pc.majorStars}${pc.auxStars?.length ? ` + ${pc.auxStars.join(', ')}` : ''}]`,
        )
        .join(' ; ');
      return [
        `- ${dom.label || DOMAIN_PROMPT_LABELS[dom.id] || dom.id} [${dom.id}]: ${dom.score100}/100 (${dom.stars}★ · ${dom.tierLabel} · ${dom.postureLabel})`,
        `  Căn cứ cung & sao năm: ${palaceDetail || dom.classicalBasis || '—'}`,
        `  Tháng sáng: ${bestStr} | Tháng cần giữ nhịp: ${watchStr}`,
        `  Định hướng nền: ${dom.headline || ''}`,
      ].join('\n');
    })
    .join('\n');

  const monthLines = forecast.months
    .map((m) => {
      const sh = m.activeSihua || {};
      const shStr = `Lộc=${sh.Loc?.star}(${sh.Loc?.natalPalace}), Quyền=${sh.Quyen?.star}(${sh.Quyen?.natalPalace}), Khoa=${sh.Khoa?.star}(${sh.Khoa?.natalPalace}), Kỵ=${sh.Ky?.star}(${sh.Ky?.natalPalace})`;
      const flags = [];
      if (m.overlaps?.songLoc) flags.push('Song Lộc');
      if (m.overlaps?.kyTrungKy) flags.push('Kỵ Trùng Kỵ');
      if (m.overlaps?.thaiTueTangHoClash) flags.push('Xung Tang Hổ');
      const sc = m.scores100 || {};
      return `T${m.month} (${m.canChiMonth}, ${m.solarRangeLabel}) · LNg.Mệnh:${m.monthPalaceChiName}(gốc ${m.natalPalaceRole}) | Điểm:[Tổng=${sc.overall}, Nghiệp=${sc.career}, Tài=${sc.wealth}, Tình=${sc.love}, Khỏe=${sc.health}, QuýNhân=${sc.social}] | Trọng tâm:${m.focusDomainLabel} | TứHóa:[${shStr}]${flags.length ? ` | Cờ:${flags.join(',')}` : ''}`;
    })
    .join('\n');

  return [
    `ĐƯƠNG SỐ: ${birthLine}`,
    natalParts.length ? `HỒ SƠ BẢN MỆNH: ${natalParts.join(' · ')}` : '',
    `NĂM XEM: ${forecast.targetYear} (${forecast.yearCanChi}, ${forecast.age} tuổi âm) | Điểm tổng năm: ${forecast.annualOverallScore100}/100 (${forecast.annualOverallStars}★ · ${forecast.annualPostureLabel})`,
    `VẬN HẠN: Đại Hạn=${forecast.activeDaXian?.label || 'Chưa xác định'} | Tiểu Hạn=${forecast.tieuHanCung || '—'} | Lưu Thái Tuế=${forecast.luuThaiTueCung || '—'}${forecast.douJunChiName ? ` | Đẩu Quân=${forecast.douJunChiName}` : ''}`,
    `LƯU NIÊN TỨ HÓA: ${sihuaLine}`,
    '',
    'DỮ LIỆU 6 CHỦ ĐỀ LƯU NIÊN ĐÃ TÍNH SẴN:',
    domainLines || '(Chưa có dữ liệu phân tách 6 chủ đề)',
    '',
    'DIỄN TIẾN 12 THÁNG ÂM LỊCH:',
    monthLines,
  ]
    .filter((line) => line !== undefined && line !== null)
    .join('\n');
}

/**
 * Tạo prompt chuẩn chuyên gia Tử Vi Đẩu Số.
 * - `outputMode: 'json'` (mặc định): Trả về 1 JSON hợp lệ giàu cấu trúc cho ứng dụng phân tích và lưu DB.
 * - `outputMode: 'markdown'`: Tạo prompt chuẩn để người dùng sao chép trực tiếp sang Gemini / ChatGPT / Claude.
 */
export function buildAnnualAiPrompt(forecast, options = {}) {
  if (!forecast || !Array.isArray(forecast.months)) {
    return '';
  }

  const outputMode = options?.outputMode === 'markdown' ? 'markdown' : 'json';
  const dataBlock = buildAnnualPromptDataBlock(forecast);

  const methodologyRules = [
    'NGUYÊN TẮC LUẬN GIẢI BẮT BUỘC:',
    '1. TUYỆT ĐỐI không tự an lại lá số, không thay đổi điểm số, không bịa sao hoặc cung không có trong dữ liệu.',
    '2. PHƯƠNG PHÁP 3 LỚP cho từng chủ đề: (a) Nêu đích danh cung Lưu Niên, chính tinh, Tứ Hóa và phụ tinh đang tác động; (b) Giải mã cơ chế đó biểu hiện thế nào vào đời sống thực tế (cơ hội, nút thắt, tâm lý); (c) Đưa ra hành động cụ thể, thực tế, dễ áp dụng kèm điểm rơi tháng Âm lịch.',
    '3. CHỐNG SÁO RỖNG: Không viết lời khuyên chung chung kiểu "cần cố gắng hơn" hay "tránh nóng vội". Phải nêu rõ tình huống cụ thể (ví dụ: đàm phán lương/chỉ tiêu, cơ cấu tiền mặt/công nợ, cách giao tiếp gia đạo, lịch kiểm tra sức khỏe/giấc ngủ, lọc đối tác/quý nhân).',
    '4. VĂN PHONG NHÂN VĂN & CÂN BẰNG: Khách quan, sâu sắc, tích cực nhưng thẳng thắn chỉ ra điểm cần phòng ngừa và giải pháp hóa giải.',
  ];

  if (outputMode === 'markdown') {
    return [
      `Bạn là bậc thầy Tử Vi Đẩu Số thực chiến (tinh thông Tam Hợp Phái, Phi Tinh Tứ Hóa và ứng dụng quản trị cuộc sống hiện đại). Hãy lập bản luận giải chuyên sâu năm ${forecast.targetYear} (${forecast.yearCanChi}) thật chi tiết theo từng chủ đề dựa hoàn toàn vào lá số ĐÃ TÍNH SẴN dưới đây.`,
      '',
      ...methodologyRules,
      '',
      'YÊU CẦU CẤU TRÚC TRÌNH BÀY (tiếng Việt, rõ ràng bằng Markdown):',
      '### I. Bức Tranh Tổng Cục Cả Năm',
      '- Phân tích sự giao thoa giữa Bản Mệnh gốc, Đại Hạn hiện hành, Tiểu Hạn, Lưu Thái Tuế và Tứ Hóa Lưu Niên.',
      '- Nêu rõ 3–4 cơ hội vàng lớn nhất (ghi rõ tháng/sao) và 3–4 rủi ro cốt lõi cần khóa chặt (ghi rõ tháng/sao + cách hóa giải).',
      '',
      '### II. Luận Giải Chuyên Sâu Theo 6 Chủ Đề',
      'Với MỖI chủ đề dưới đây: (1) Tổng thể định hướng; (2) Công việc & Sự nghiệp; (3) Tài chính & Tích sản; (4) Tình duyên & Gia đạo; (5) Sức khỏe & Tinh thần; (6) Quý nhân & Quan hệ — hãy trình bày đủ 5 mục:',
      '- **Kết luận cốt lõi (1 câu sắc nét)**',
      '- **Căn cứ sao chiếu & Phân tích chuyên sâu (4–6 câu gắn đúng cung Lưu Niên, chính tinh, Tứ Hóa, phụ tinh)**',
      '- **3 việc nên chủ động làm cụ thể**',
      '- **2 điều cần tránh / quản trị rủi ro**',
      '- **Thời điểm vàng tăng tốc & Tháng cần giữ nhịp (Âm lịch)**',
      '',
      '### III. Lộ Trình Hành Động 12 Tháng Âm Lịch (Tháng 1 – Tháng 12)',
      '- Với mỗi tháng: Chủ đề chính · Chiến lược ngắn gọn (2–3 câu gắn sao tháng) · Việc nên làm · Điều cần tránh.',
      '',
      '--- DỮ LIỆU LÁ SỐ ĐÃ TÍNH SẴN ---',
      dataBlock,
    ].join('\n');
  }

  const jsonSchema = JSON.stringify({
    yearHeadline: 'string (<=130 ký tự, câu chủ đề đắt giá nhất của năm)',
    yearOverview: 'string (4-6 câu phân tích sâu cấu trúc Đại Hạn, Lưu Thái Tuế, Tứ Hóa năm và nhịp 4 quý)',
    keyOpportunities: ['string ([Tháng/Sao] Cơ hội & hành động)', 'string', 'string', 'string'],
    keyWarnings: ['string ([Tháng/Sao] Rủi ro & cách hóa giải)', 'string', 'string', 'string'],
    domainInsights: {
      overall: {
        headline: 'string (1 câu kết luận cốt lõi cho Tổng thể)',
        analysis: 'string (3-5 câu phân tích sao/cung Lưu Niên & Đại Hạn tác động)',
        shouldDo: ['hành động cụ thể 1', 'hành động cụ thể 2', 'hành động cụ thể 3'],
        avoid: ['điều cần tránh cụ thể 1', 'điều cần tránh cụ thể 2'],
        timing: 'string (Tháng Âm lịch thuận lợi nhất vs tháng cần thủ)',
      },
      career: { headline: '...', analysis: '...', shouldDo: ['...', '...', '...'], avoid: ['...', '...'], timing: '...' },
      wealth: { headline: '...', analysis: '...', shouldDo: ['...', '...', '...'], avoid: ['...', '...'], timing: '...' },
      love: { headline: '...', analysis: '...', shouldDo: ['...', '...', '...'], avoid: ['...', '...'], timing: '...' },
      health: { headline: '...', analysis: '...', shouldDo: ['...', '...', '...'], avoid: ['...', '...'], timing: '...' },
      social: { headline: '...', analysis: '...', shouldDo: ['...', '...', '...'], avoid: ['...', '...'], timing: '...' },
    },
    months: {
      1: {
        theme: 'string ngắn gọn',
        shouldDo: ['việc cụ thể 1', 'việc cụ thể 2'],
        avoid: ['điều tránh 1', 'điều tránh 2'],
        advice: 'string (2-3 câu thực chiến gắn sao tháng)',
      },
      12: { theme: '...', shouldDo: ['...', '...'], avoid: ['...', '...'], advice: '...' },
    },
  });

  return [
    'Bạn là chuyên gia Tử Vi Đẩu Số thực chiến (kết hợp Tam Hợp Phái, Phi Tinh Tứ Hóa và ứng dụng thực tế). Hãy luận giải chuyên sâu theo từng chủ đề và từng tháng Âm lịch dựa hoàn toàn vào dữ liệu ĐÃ TÍNH SẴN dưới đây.',
    '',
    ...methodologyRules,
    '5. ĐỊNH DẠNG ĐẦU RA: Chỉ trả về DUY NHẤT 1 đối tượng JSON hợp lệ (không bọc markdown thừa ngoài JSON), điền đầy đủ cả 6 key trong domainInsights (overall, career, wealth, love, health, social) và đủ 12 key tháng ("1" đến "12") trong months theo đúng schema sau:',
    jsonSchema,
    '',
    dataBlock,
  ].join('\n');
}

function normalizeStringList(arr, maxItems = 4) {
  if (!Array.isArray(arr)) return [];
  return arr
    .map((item) => (typeof item === 'string' ? item.trim() : String(item || '').trim()))
    .filter(Boolean)
    .slice(0, maxItems);
}

function normalizeDomainInsight(rawEntry) {
  if (!rawEntry) return null;
  if (typeof rawEntry === 'string') {
    const text = rawEntry.trim();
    if (!text) return null;
    return {
      headline: '',
      analysis: text,
      shouldDo: [],
      avoid: [],
      timing: '',
    };
  }
  if (typeof rawEntry !== 'object') return null;

  const headline = typeof rawEntry.headline === 'string' ? rawEntry.headline.trim() : '';
  const analysis = typeof rawEntry.analysis === 'string'
    ? rawEntry.analysis.trim()
    : typeof rawEntry.summary === 'string'
      ? rawEntry.summary.trim()
      : '';
  const shouldDo = normalizeStringList(rawEntry.shouldDo, 4);
  const avoid = normalizeStringList(rawEntry.avoid, 4);
  const timing = typeof rawEntry.timing === 'string' ? rawEntry.timing.trim() : '';

  if (!headline && !analysis && shouldDo.length === 0 && avoid.length === 0 && !timing) {
    return null;
  }
  return { headline, analysis, shouldDo, avoid, timing };
}

function buildCompactAdviceSummary(insight) {
  if (!insight) return '';
  const parts = [];
  if (insight.headline) parts.push(insight.headline);
  if (insight.analysis) {
    const firstSentenceMatch = insight.analysis.match(/^[^.!?]+[.!?]/);
    const snippet = firstSentenceMatch ? firstSentenceMatch[0].trim() : insight.analysis;
    if (snippet && snippet !== insight.headline) {
      parts.push(snippet);
    }
  }
  return parts.join(' ').trim();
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

  const parseJsonSafely = (str) => {
    try {
      return JSON.parse(str);
    } catch {
      const noTrailingComma = str.replace(/,\s*([}\]])/g, '$1');
      return JSON.parse(noTrailingComma);
    }
  };

  try {
    const parsed = parseJsonSafely(cleaned);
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

    const domainInsights = {};
    const domainAdvice = {};
    const rawInsights = parsed.domainInsights && typeof parsed.domainInsights === 'object' ? parsed.domainInsights : {};
    const rawAdvice = parsed.domainAdvice && typeof parsed.domainAdvice === 'object' ? parsed.domainAdvice : {};

    for (const key of ANNUAL_AI_DOMAIN_KEYS) {
      const normalizedInsight = normalizeDomainInsight(rawInsights[key]) ||
        (rawAdvice[key] && typeof rawAdvice[key] === 'object' ? normalizeDomainInsight(rawAdvice[key]) : null);
      if (normalizedInsight) {
        domainInsights[key] = normalizedInsight;
      }

      const rawAdviceStr = typeof rawAdvice[key] === 'string' ? rawAdvice[key].trim() : '';
      if (rawAdviceStr) {
        domainAdvice[key] = rawAdviceStr;
      } else if (normalizedInsight) {
        const compact = buildCompactAdviceSummary(normalizedInsight);
        if (compact) domainAdvice[key] = compact;
      }
    }

    const normalized = {
      yearHeadline: typeof parsed.yearHeadline === 'string' ? parsed.yearHeadline.trim() : '',
      yearOverview: typeof parsed.yearOverview === 'string' ? parsed.yearOverview.trim() : '',
      keyOpportunities: normalizeStringList(parsed.keyOpportunities, 5),
      keyWarnings: normalizeStringList(parsed.keyWarnings, 5),
      domainAdvice,
      domainInsights,
      months,
    };

    if (
      !normalized.yearOverview &&
      Object.keys(months).length === 0 &&
      Object.keys(domainInsights).length === 0
    ) {
      return { ok: false, data: null, error: 'Phản hồi AI thiếu dữ liệu tổng quan, chủ đề và các tháng.' };
    }

    return { ok: true, data: normalized, error: null };
  } catch (err) {
    return { ok: false, data: null, error: `Không thể phân tích JSON từ AI: ${err.message}` };
  }
}

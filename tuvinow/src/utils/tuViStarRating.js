/**
 * tuViStarRating.js — Bộ Định Lượng Tử Vi Chuẩn Học Thuật (Tam Phương Tứ Chính & Thiên–Địa–Nhân)
 * TuViNow Monorepo Adapter
 *
 * Cơ sở học thuật:
 * 1. Tam Phương Tứ Chính (Thái Thứ Lang - Tử Vi Đẩu Số Tân Biên & Lượng hóa học thuật):
 *    Năng lượng một cung là tổ hợp mạng:
 *    S_TPTC(P) = 0.45 * E0(Bản cung) + 0.25 * E0(Xung chiếu) + 0.15 * E0(Tam hợp 1) + 0.15 * E0(Tam hợp 2).
 * 2. Chuẩn hóa Chính Tinh (Đơn/Song tinh) & Vô Chính Diệu mượn 70% đối cung, có xét Tuần/Triệt:
 *    - Dùng trung bình độ sáng chính tinh tại cung (không cộng dồn thô 2 sao thành gấp đôi 1 sao).
 *    - Chính tinh Miếu Vượng gặp Tuần/Triệt giảm lực; chính tinh Hãm hoặc Vô Chính Diệu gặp Tuần/Triệt được chế hóa.
 * 3. Độ sáng & Chế hóa Lục Sát / Tứ Hóa (`getSchoolStarBrightness`):
 *    - Sát tinh Miếu Vượng ("hung xứ tàng cát", ví dụ Kình Dương Tứ Mộ, Hỏa Tham Miếu Vượng) khác hẳn Lạc Hãm.
 *    - Xét Kỵ Xung đối cung ("bất phùng xung bất phát, phùng xung tắc hung") & Khoa giải Kỵ.
 * 4. Tầng vận hạn Thiên – Địa – Nhân (*Tử Vi Đẩu Số Tân Biên* & *Toàn Thư*):
 *    - Bản Mệnh = 100% Gốc; Đại Hạn = 30% Gốc + 70% Đại Hạn;
 *    - Lưu Niên = 20% Gốc + 35% Đại Hạn + 45% (65% Lưu Thái Tuế + 35% Tiểu Hạn);
 *    - Lưu Nguyệt = 15% Gốc + 25% Đại Hạn + 25% Lưu Niên + 35% Lưu Nguyệt (Đẩu Quân).
 */

import {
  buildYunxianOverlay,
  detectPatterns,
  getSchoolStarBrightness,
  getDaXianPalaceNames,
  DIA_CHI,
} from './tuViZiweiModule.js';
import { anLaSoTuVi, getLiuYueExtraStars } from './tuViEngine.js';

function resolveEffectiveChartForRating(result, inputData = {}, yunxianState = null) {
  if (!result || !yunxianState) return result;
  const mode = yunxianState.mode;

  if (mode === 'mingpan' || mode === 'daxian') {
    const hasAnnualStars = Array.isArray(result.palates) && result.palates.some(
      (p) => Array.isArray(p.phuTinh) && p.phuTinh.some((s) => String(s).startsWith('L.')),
    );
    if (!hasAnnualStars) return result;
    return {
      ...result,
      viewYear: undefined,
      palates: result.palates.map((p) => ({
        ...p,
        phuTinh: (p.phuTinh || []).filter((s) => !String(s).startsWith('L.')),
      })),
    };
  }

  if (mode !== 'liunian' && mode !== 'liuyue') return result;

  const targetYear = yunxianState.viewYear !== undefined && yunxianState.viewYear !== null
    ? Number(yunxianState.viewYear)
    : null;
  if (!targetYear || !Number.isFinite(targetYear)) return result;

  const viewYearCanIndex = ((targetYear - 4) % 10 + 10) % 10;
  const viewYearChiIndex = ((targetYear - 4) % 12 + 12) % 12;
  const hasExactAnnualChart =
    result.viewYear === targetYear &&
    Array.isArray(result.palates?.[viewYearChiIndex]?.phuTinh) &&
    result.palates[viewYearChiIndex].phuTinh.includes('L.Thái Tuế');
  if (hasExactAnnualChart) return result;

  const lunarYear = Number(inputData?.lunarYear ?? inputData?.namSinh ?? inputData?.year);
  const lunarMonth = Number(inputData?.lunarMonth ?? inputData?.month);
  const lunarDay = Number(inputData?.lunarDay ?? inputData?.day);
  const lunarHourIndex = Number(inputData?.lunarHourIndex ?? inputData?.hourIndex);
  const yearCanIndex = Number.isInteger(inputData?.yearCanIndex)
    ? inputData.yearCanIndex
    : Number.isInteger(lunarYear)
      ? ((lunarYear - 4) % 10 + 10) % 10
      : null;
  const yearChiIndex = Number.isInteger(inputData?.yearChiIndex)
    ? inputData.yearChiIndex
    : Number.isInteger(lunarYear)
      ? ((lunarYear - 4) % 12 + 12) % 12
      : null;
  const gender =
    inputData?.gender === 1 || inputData?.gender === 'nam' || inputData?.gender === 'male'
      ? 1
      : inputData?.gender === 0 || inputData?.gender === 'nu' || inputData?.gender === 'female'
        ? 0
        : null;

  if (
    Number.isInteger(yearCanIndex) &&
    Number.isInteger(yearChiIndex) &&
    Number.isInteger(lunarMonth) &&
    Number.isInteger(lunarDay) &&
    Number.isInteger(lunarHourIndex) &&
    Number.isInteger(gender) &&
    Number.isInteger(lunarYear) &&
    targetYear >= lunarYear
  ) {
    try {
      return anLaSoTuVi({
        ...inputData,
        lunarYear,
        namSinh: lunarYear,
        lunarMonth,
        lunarDay,
        lunarHourIndex,
        yearCanIndex,
        yearChiIndex,
        gender,
        viewYear: targetYear,
        namXem: targetYear,
        viewYearCanIndex,
        viewYearChiIndex,
      });
    } catch {
      return result;
    }
  }
  return result;
}

function palaceHasStarName(palace, targetStar) {
  if (!palace || !targetStar) return false;
  const all = [...(palace.chinhTinh || []), ...(palace.phuTinh || [])];
  return all.some((s) => String(s).split('(')[0].trim() === targetStar);
}

export const STAR_BRIGHTNESS_DELTAS = {
  M: 0.54,
  V: 0.38,
  Đ: 0.18,
  B: 0.00,
  H: -0.46,
};

export const LUC_CAT_STARS = new Set([
  'Tả Phụ',
  'Hữu Bật',
  'Văn Xương',
  'Văn Khúc',
  'Thiên Khôi',
  'Thiên Việt',
]);

export const MINOR_AUSPICIOUS_STARS = new Set([
  'Thiên Mã',
  'Ân Quang',
  'Thiên Quý',
  'Thiên Quan',
  'Thiên Phúc',
  'Hồng Loan',
  'Thiên Hỷ',
  'Đào Hoa',
  'Long Trì',
  'Phượng Các',
  'Giải Thần',
  'Thiên Giải',
  'Địa Giải',
  'Bác Sỹ',
]);

export const AUSPICIOUS_SECONDARY_STARS = [
  ...LUC_CAT_STARS,
  ...MINOR_AUSPICIOUS_STARS,
];

export const MINOR_MALEFIC_PENALTIES = {
  'Thiên Hình': -0.12,
  'Thiên Riêu': -0.10,
  'Kiếp Sát': -0.10,
  'Đại Hao': -0.12,
  'Tiểu Hao': -0.08,
  'Tang Môn': -0.11,
  'Bạch Hổ': -0.11,
  'Thiên Khốc': -0.08,
  'Thiên Hư': -0.08,
  'Cô Thần': -0.08,
  'Quả Tú': -0.08,
  'Tuế Phá': -0.10,
  'Phá Toái': -0.06,
  'Lưu Hà': -0.08,
  'Quan Phù': -0.06,
};

/**
 * Hàm biên mềm tiệm cận giúp bảo toàn phân biệt cao-thấp tự nhiên
 * nhưng không bao giờ đẩy lá số hay vận hạn xuống dưới mức trung bình 3.0★ (60/100).
 */
function softBoundStars(raw, floor = 3.0, ceil = 4.8) {
  if (raw < floor + 0.32) {
    const d = raw - (floor + 0.32);
    return floor + 0.32 * Math.exp(d / 0.50);
  }
  if (raw > ceil - 0.25) {
    const d = raw - (ceil - 0.25);
    return ceil - 0.25 * Math.exp(-d / 0.45);
  }
  return raw;
}

const SI_MUA_BRANCHES = new Set([1, 4, 7, 10]); // Sửu, Thìn, Mùi, Tuất

/**
 * Làm sạch tên cung, loại bỏ thẻ phụ như <THÂN>.
 */
export function cleanPalaceName(chucNang) {
  return String(chucNang || '').replace(/\s*<THÂN>/g, '').trim();
}

/**
 * Trả về chuỗi sao trực quan (ví dụ 4.3 -> '★★★★½', 4.0 -> '★★★★☆', 3.8 -> '★★★★☆').
 */
export function renderStarsText(stars) {
  const numeric = typeof stars === 'number' ? stars : parseFloat(stars) || 0;
  const clamped = Math.max(0, Math.min(5, Math.round(numeric * 2) / 2));
  const fullStars = Math.floor(clamped);
  const hasHalf = (clamped % 1) >= 0.5;
  const emptyStars = 5 - fullStars - (hasHalf ? 1 : 0);
  return '★'.repeat(fullStars) + (hasHalf ? '½' : '') + '☆'.repeat(Math.max(0, emptyStars));
}

/**
 * Phân hạng nhân văn chuẩn học thuật (thang 60–96đ / 3.0★–4.8★, không đánh rớt dưới trung bình):
 * - >= 4.2★ (>= 84đ): Thượng Cát
 * - >= 3.8★ (76–83đ): Cát Lợi
 * - >= 3.5★ (70–75đ): Khá Tốt
 * - >= 3.3★ (66–69đ): Bình Hòa
 * - <  3.3★ (60–65đ): Cần Lưu Ý
 */
export function getRatingTier(stars) {
  const num = typeof stars === 'number' ? stars : parseFloat(stars) || 0;
  if (num >= 4.2) {
    return {
      tierKey: 'thuong-cat',
      tierLabel: 'Thượng Cát',
      color: '#10b981',
      badgeClass: 'tier-thuong-cat',
    };
  }
  if (num >= 3.8) {
    return {
      tierKey: 'cat-loi',
      tierLabel: 'Cát Lợi',
      color: '#22c55e',
      badgeClass: 'tier-cat-loi',
    };
  }
  if (num >= 3.5) {
    return {
      tierKey: 'kha-tot',
      tierLabel: 'Khá Tốt',
      color: '#3b82f6',
      badgeClass: 'tier-kha-tot',
    };
  }
  if (num >= 3.3) {
    return {
      tierKey: 'binh-hoa',
      tierLabel: 'Bình Hòa',
      color: '#f59e0b',
      badgeClass: 'tier-binh-hoa',
    };
  }
  return {
    tierKey: 'can-luu-y',
    tierLabel: 'Cần Lưu Ý',
    color: '#d97706',
    badgeClass: 'tier-can-luu-y',
  };
}

function hasMieuVuongInStars(starList) {
  if (!Array.isArray(starList)) return false;
  return starList.some((s) => {
    const m = String(s).match(/\(([MVĐBH])\)/);
    return m && (m[1] === 'M' || m[1] === 'V');
  });
}

function allHamInStars(starList) {
  if (!Array.isArray(starList) || starList.length === 0) return false;
  return starList.every((s) => {
    const m = String(s).match(/\(([MVĐBH])\)/);
    return m && m[1] === 'H';
  });
}

function getNormalizedMajorDelta(starList) {
  if (!Array.isArray(starList) || starList.length === 0) return 0;
  const deltas = starList
    .map((star) => {
      const m = String(star).match(/\(([MVĐBH])\)/);
      return m && STAR_BRIGHTNESS_DELTAS[m[1]] !== undefined ? STAR_BRIGHTNESS_DELTAS[m[1]] : null;
    })
    .filter((v) => v !== null);
  if (deltas.length === 0) return 0;
  const avgDelta = deltas.reduce((s, d) => s + d, 0) / deltas.length;
  // Hai chính tinh đồng cung cùng Miếu/Vượng được cộng thêm lực tương hỗ nhẹ (+0.10), tránh cộng gấp đôi thô
  const synergy = deltas.length >= 2 && deltas.every((d) => d >= 0.36) ? 0.10 : 0;
  return avgDelta + synergy;
}

function getStarBrightnessTier(starName, chiIndex, school = 'v11') {
  const b = getSchoolStarBrightness(starName, chiIndex, school);
  if (!b) return 'normal';
  if (b.code === 'M' || b.code === 'V') return 'bright';
  if (b.code === 'H' || b.code === 'Bt' || b.code === 'N') return 'dim';
  return 'normal';
}

/**
 * Tính nội lực bản thân của 1 cung đơn lẻ E0(P) theo đúng sách vở:
 * - Điểm gốc 3.00.
 * - Chính tinh (trung bình độ sáng + tương hỗ song tinh) hoặc Vô Chính Diệu mượn 70% đối cung.
 * - Tuần / Triệt (giảm lực chính tinh Miếu/Vượng, giải cứu chính tinh Hãm hoặc Vô Chính Diệu).
 * - Tứ Hóa gốc & Lộc Tồn (Lộc Tồn bị Tuần/Triệt/Không/Kiếp giảm phân nửa).
 * - Phụ tinh Lục Cát (có cộng điểm thành cặp Tả–Hữu, Xương–Khúc, Khôi–Việt).
 * - Lục Sát xét theo độ sáng tại cung (Hỏa/Linh Tham Miếu Vượng; Kình Dương Tứ Mộ nhập Miếu; Khoa chế Kỵ).
 */
function evaluateIntrinsicPalaceEnergy(palace, allPalaces = [], school = 'v11') {
  if (!palace) return { e0: 3.24, isVoChinhDieu: true, hasMieuVuong: false };

  let e0 = 3.24;
  const chinhTinh = Array.isArray(palace.chinhTinh) ? palace.chinhTinh : [];
  const phuTinh = Array.isArray(palace.phuTinh) ? palace.phuTinh : [];
  const nonAnnual = phuTinh.filter((s) => !String(s).startsWith('L.'));
  const cleanNonAnnual = nonAnnual.map((s) => String(s).split('(')[0].trim());

  const isVoChinhDieu = chinhTinh.length === 0;
  let hasMieuVuong = false;
  let allHam = false;

  if (!isVoChinhDieu) {
    hasMieuVuong = hasMieuVuongInStars(chinhTinh);
    allHam = allHamInStars(chinhTinh);
    e0 += getNormalizedMajorDelta(chinhTinh);

    if (palace.isTuan || palace.isTriet) {
      if (hasMieuVuong) e0 -= 0.18;
      else if (allHam) e0 += 0.22;
      else e0 -= 0.04;
    }
  } else {
    const oppChiIndex = (palace.chiIndex + 6) % 12;
    const oppPalace = allPalaces.find((p) => p.chiIndex === oppChiIndex);
    if (oppPalace && Array.isArray(oppPalace.chinhTinh) && oppPalace.chinhTinh.length > 0) {
      hasMieuVuong = hasMieuVuongInStars(oppPalace.chinhTinh);
      e0 += getNormalizedMajorDelta(oppPalace.chinhTinh) * 0.70;
    }
    e0 += (palace.isTuan || palace.isTriet) ? 0.20 : -0.06;
  }

  const hasKongJie = cleanNonAnnual.includes('Địa Không') || cleanNonAnnual.includes('Địa Kiếp');
  const hasKhoa = nonAnnual.some((s) => s.includes('Hóa Khoa'));

  // Cát hóa & Lộc Tồn tại bản cung
  if (nonAnnual.some((s) => s.includes('Hóa Lộc'))) e0 += 0.38;
  if (nonAnnual.some((s) => s.includes('Hóa Quyền'))) e0 += 0.28;
  if (hasKhoa) e0 += 0.26;
  if (cleanNonAnnual.includes('Lộc Tồn')) {
    const locPoisedByVoid = Boolean(palace.isTuan || palace.isTriet || hasKongJie);
    e0 += locPoisedByVoid ? 0.02 : 0.32;
  }

  // Phụ tinh cát tường + Hình–Ám–Bại–Hao đối xứng không thiên lệch
  let catBonus = 0;
  let hungPen = 0;
  for (const sName of cleanNonAnnual) {
    if (LUC_CAT_STARS.has(sName)) catBonus += 0.14;
    else if (MINOR_AUSPICIOUS_STARS.has(sName)) catBonus += 0.06;
    if (MINOR_MALEFIC_PENALTIES[sName] !== undefined) {
      hungPen += MINOR_MALEFIC_PENALTIES[sName];
    }
  }
  if (cleanNonAnnual.includes('Tả Phụ') && cleanNonAnnual.includes('Hữu Bật')) catBonus += 0.10;
  if (cleanNonAnnual.includes('Văn Xương') && cleanNonAnnual.includes('Văn Khúc')) catBonus += 0.10;
  if (cleanNonAnnual.includes('Thiên Khôi') && cleanNonAnnual.includes('Thiên Việt')) catBonus += 0.10;
  e0 += Math.min(0.56, catBonus) + Math.max(-0.46, hungPen);

  // Chế hóa Sát tinh: Tham Lang Miếu/Vượng đồng cung Hỏa/Linh thành cách Hỏa/Linh Tham bạo phát
  const thamLangEntry = chinhTinh.find((s) => String(s).startsWith('Tham Lang'));
  const isThamMieuVuong = thamLangEntry && /\([MV]\)/.test(thamLangEntry);
  const hasHuoLing = cleanNonAnnual.includes('Hỏa Tinh') || cleanNonAnnual.includes('Linh Tinh');
  const skipHuoLingPenalty = Boolean(isThamMieuVuong && hasHuoLing);
  if (skipHuoLingPenalty) {
    e0 += 0.30;
  }

  // Sát tinh & Hóa Kỵ gốc (xét độ sáng 7 cấp + chính tinh chế hóa)
  const shaMod = hasMieuVuong ? 0.78 : allHam ? 1.08 : 0.96;
  if (nonAnnual.some((s) => s.includes('Hóa Kỵ'))) {
    const kyBase = hasKhoa ? -0.24 : -0.46;
    e0 += kyBase * shaMod;
  }

  for (const rawName of cleanNonAnnual) {
    if (rawName === 'Địa Không' || rawName === 'Địa Kiếp') {
      const t = getStarBrightnessTier(rawName, palace.chiIndex, school);
      const base = t === 'bright' ? -0.18 : t === 'dim' ? -0.34 : -0.28;
      e0 += base * shaMod;
    } else if (rawName === 'Kình Dương' || rawName === 'Đà La') {
      if (rawName === 'Kình Dương' && SI_MUA_BRANCHES.has(palace.chiIndex)) {
        // Dương Nhẫn Nhập Miếu tại Tứ Mộ: có cát tinh thành uy quyền, thiếu cát tinh giảm sát lực
        e0 += catBonus > 0 ? 0.10 : -0.05;
      } else {
        const t = getStarBrightnessTier(rawName, palace.chiIndex, school);
        const base = t === 'bright' ? -0.16 : t === 'dim' ? -0.31 : -0.25;
        e0 += base * shaMod;
      }
    } else if (rawName === 'Hỏa Tinh' || rawName === 'Linh Tinh') {
      if (!skipHuoLingPenalty) {
        const t = getStarBrightnessTier(rawName, palace.chiIndex, school);
        const base = t === 'bright' ? -0.14 : t === 'dim' ? -0.28 : -0.22;
        e0 += base * shaMod;
      }
    }
  }

  return { e0, isVoChinhDieu, hasMieuVuong, shaMod };
}

function buildHumanTransformText(transformsList) {
  if (!Array.isArray(transformsList) || transformsList.length === 0) return '';
  return transformsList.join(', ');
}

/**
 * Đánh giá 1 cung số theo mô hình mạng Tam Phương Tứ Chính chuẩn học thuật:
 *   S_TPTC(P) = 0.45 * E0(Bản cung) + 0.25 * E0(Xung chiếu) + 0.15 * E0(Tam hợp 1) + 0.15 * E0(Tam hợp 2)
 *   + Kỵ Xung đối cung + Giáp cung ±1 + Tứ Hóa vận hạn & Sao Lưu động trên cả Tam Phương Tứ Chính.
 */
export function evaluatePalaceRating(palace, allPalaces = [], result = null, yunxianContext = null, precomputedIntrinsicMap = null) {
  if (!palace) return null;

  const school = result?.ziweiMeta?.schoolConfig?.brightnessSchool || 'v11';
  let intrinsicMap = precomputedIntrinsicMap;
  if (!intrinsicMap) {
    intrinsicMap = new Map();
    if (allPalaces.length > 0) {
      for (const item of allPalaces) {
        intrinsicMap.set(item.chiIndex, evaluateIntrinsicPalaceEnergy(item, allPalaces, school));
      }
    } else {
      intrinsicMap.set(palace.chiIndex, evaluateIntrinsicPalaceEnergy(palace, [palace], school));
    }
  }

  const selfInfo = intrinsicMap.get(palace.chiIndex) || evaluateIntrinsicPalaceEnergy(palace, allPalaces, school);
  const { isVoChinhDieu, hasMieuVuong, shaMod } = selfInfo;

  const xungChi = (palace.chiIndex + 6) % 12;
  const hop1Chi = (palace.chiIndex + 4) % 12;
  const hop2Chi = (palace.chiIndex + 8) % 12;

  const eSelf = selfInfo.e0;
  const eXung = intrinsicMap.get(xungChi)?.e0 ?? 3.24;
  const eHop1 = intrinsicMap.get(hop1Chi)?.e0 ?? 3.24;
  const eHop2 = intrinsicMap.get(hop2Chi)?.e0 ?? 3.24;

  let score = allPalaces.length >= 4
    ? eSelf * 0.40 + eXung * 0.30 + eHop1 * 0.15 + eHop2 * 0.15
    : eSelf;

  if (allPalaces.length >= 4) {
    const supportAvg = (eXung + eHop1 + eHop2) / 3;
    if (eSelf >= 3.50 && supportAvg >= 3.42) score += 0.18;
    else if (eSelf <= 2.98 && supportAvg <= 3.06) score -= 0.18;
  }

  // Đối cung Hóa Kỵ xung thẳng ("Kỵ xung nặng hơn Kỵ tọa")
  const selfHasNatalKy = (palace.phuTinh || []).some((s) => !String(s).startsWith('L.') && s.includes('Hóa Kỵ'));
  const oppPalace = allPalaces.find((p) => p.chiIndex === xungChi);
  let oppHasNatalKy = false;
  if (oppPalace) {
    const oppNonAnnual = (oppPalace.phuTinh || []).filter((s) => !String(s).startsWith('L.'));
    if (oppNonAnnual.some((s) => s.includes('Hóa Kỵ'))) {
      oppHasNatalKy = true;
      const shieldFactor = isVoChinhDieu && (palace.isTuan || palace.isTriet) ? 0.65 : 1.0;
      score -= 0.26 * shieldFactor;
    }
  }

  // Xét Giáp Cung (±1)
  if (allPalaces.length >= 12) {
    const prevP = allPalaces.find((p) => p.chiIndex === (palace.chiIndex + 11) % 12);
    const nextP = allPalaces.find((p) => p.chiIndex === (palace.chiIndex + 1) % 12);
    if (prevP && nextP) {
      const jiaCát =
        (palaceHasStarName(prevP, 'Tả Phụ') && palaceHasStarName(nextP, 'Hữu Bật')) ||
        (palaceHasStarName(prevP, 'Hữu Bật') && palaceHasStarName(nextP, 'Tả Phụ')) ||
        (palaceHasStarName(prevP, 'Văn Xương') && palaceHasStarName(nextP, 'Văn Khúc')) ||
        (palaceHasStarName(prevP, 'Văn Khúc') && palaceHasStarName(nextP, 'Văn Xương')) ||
        (palaceHasStarName(prevP, 'Thái Âm') && palaceHasStarName(nextP, 'Thái Dương'));
      if (jiaCát) score += 0.16;

      const jiaHung =
        (palaceHasStarName(prevP, 'Địa Không') && palaceHasStarName(nextP, 'Địa Kiếp')) ||
        (palaceHasStarName(prevP, 'Địa Kiếp') && palaceHasStarName(nextP, 'Địa Không')) ||
        ((palaceHasStarName(prevP, 'Kình Dương') || palaceHasStarName(nextP, 'Kình Dương')) &&
          (palaceHasStarName(prevP, 'Đà La') || palaceHasStarName(nextP, 'Đà La')) &&
          (palace.phuTinh || []).some((s) => s.includes('Hóa Kỵ')));
      if (jiaHung) score -= 0.16;
    }
  }

  // Tác động Vận Hạn động (Đại Hạn / Lưu Niên / Lưu Nguyệt) qua Tam Phương Tứ Chính
  let rotatedRole = null;
  const activeTransforms = [];
  if (yunxianContext && yunxianContext.mode && yunxianContext.mode !== 'mingpan') {
    const { mode, overlay, liuYueExtraStars } = yunxianContext;
    if (mode === 'daxian') {
      rotatedRole = overlay?.daXianPalaceMap?.[palace.chiIndex] || null;
    } else if (mode === 'liunian') {
      rotatedRole = overlay?.luuNienPalaceMap?.[palace.chiIndex] || null;
    } else if (mode === 'liuyue') {
      rotatedRole = overlay?.luuNguyetPalaceMap?.[palace.chiIndex] || null;
    }

    const activeLayers = [];
    if (mode === 'daxian' && overlay?.sihuaLayers?.daXian?.transforms) {
      activeLayers.push({ transforms: overlay.sihuaLayers.daXian.transforms, weight: 0.90, humanSuffix: 'đại hạn' });
    } else if (mode === 'liunian') {
      if (overlay?.sihuaLayers?.daXian?.transforms) {
        activeLayers.push({ transforms: overlay.sihuaLayers.daXian.transforms, weight: 0.35, humanSuffix: 'đại hạn' });
      }
      if (overlay?.sihuaLayers?.liuNian?.transforms) {
        activeLayers.push({ transforms: overlay.sihuaLayers.liuNian.transforms, weight: 1.15, humanSuffix: 'năm' });
      }
    } else if (mode === 'liuyue') {
      if (overlay?.sihuaLayers?.daXian?.transforms) {
        activeLayers.push({ transforms: overlay.sihuaLayers.daXian.transforms, weight: 0.20, humanSuffix: 'đại hạn' });
      }
      if (overlay?.sihuaLayers?.liuNian?.transforms) {
        activeLayers.push({ transforms: overlay.sihuaLayers.liuNian.transforms, weight: 0.35, humanSuffix: 'năm' });
      }
      if (overlay?.sihuaLayers?.liuYue?.transforms) {
        activeLayers.push({ transforms: overlay.sihuaLayers.liuYue.transforms, weight: 1.15, humanSuffix: 'tháng' });
      }
    }

    const hopPalaces = [hop1Chi, hop2Chi]
      .map((b) => allPalaces.find((item) => item.chiIndex === b))
      .filter(Boolean);

    let kyHits = selfHasNatalKy || oppHasNatalKy ? 1 : 0;
    let dynKyHits = 0;

    for (const { transforms, weight, humanSuffix } of activeLayers) {
      const locStar = transforms['Hóa Lộc'];
      const quyenStar = transforms['Hóa Quyền'];
      const khoaStar = transforms['Hóa Khoa'];
      const kyStar = transforms['Hóa Kỵ'];

      if (palaceHasStarName(palace, locStar)) {
        score += 0.52 * weight;
        activeTransforms.push(`Hóa Lộc ${humanSuffix}`);
      } else if (oppPalace && palaceHasStarName(oppPalace, locStar)) {
        score += 0.24 * weight;
      } else if (hopPalaces.some((hp) => palaceHasStarName(hp, locStar))) {
        score += 0.13 * weight;
      }

      if (palaceHasStarName(palace, quyenStar)) {
        score += 0.38 * weight;
        activeTransforms.push(`Hóa Quyền ${humanSuffix}`);
      } else if (oppPalace && palaceHasStarName(oppPalace, quyenStar)) {
        score += 0.16 * weight;
      } else if (hopPalaces.some((hp) => palaceHasStarName(hp, quyenStar))) {
        score += 0.09 * weight;
      }

      if (palaceHasStarName(palace, khoaStar)) {
        score += 0.34 * weight;
        activeTransforms.push(`Hóa Khoa ${humanSuffix}`);
      } else if (oppPalace && palaceHasStarName(oppPalace, khoaStar)) {
        score += 0.14 * weight;
      } else if (hopPalaces.some((hp) => palaceHasStarName(hp, khoaStar))) {
        score += 0.08 * weight;
      }

      if (palaceHasStarName(palace, kyStar)) {
        score -= 0.68 * weight;
        kyHits += 1;
        dynKyHits += 1;
        activeTransforms.push(`Hóa Kỵ ${humanSuffix}`);
      } else if (oppPalace && palaceHasStarName(oppPalace, kyStar)) {
        // Kỵ xung đối cung tác động mạnh hơn Tam hợp xung quanh
        score -= 0.74 * weight;
        kyHits += 1;
        dynKyHits += 1;
      } else if (hopPalaces.some((hp) => palaceHasStarName(hp, kyStar))) {
        score -= 0.22 * weight;
      }
    }

    if (dynKyHits >= 1 && kyHits >= 2) {
      score -= 0.36;
      if (!activeTransforms.includes('Điệp Kỵ hội chiếu')) {
        activeTransforms.push('Điệp Kỵ hội chiếu');
      }
    }

    // Sao Lưu Niên (`L.`) trên Bản cung (1.0) & Xung chiếu (0.45)
    if (mode === 'liunian' || mode === 'liuyue') {
      const annualWeight = mode === 'liunian' ? 0.90 : 0.40;
      const evalAnnualStars = (targetPalace, ratio) => {
        if (!targetPalace) return;
        const stars = (targetPalace.phuTinh || []).filter((s) => String(s).startsWith('L.'));
        for (const s of stars) {
          const raw = String(s).trim();
          if (raw === 'L.Lộc Tồn') score += 0.36 * annualWeight * ratio;
          else if (raw === 'L.Thiên Khôi' || raw === 'L.Thiên Việt') {
            score += 0.24 * annualWeight * ratio;
          } else if (raw === 'L.Thiên Mã') {
            score += 0.22 * annualWeight * ratio;
          } else if (raw === 'L.Hồng Loan' || raw === 'L.Thiên Hỷ') {
            score += 0.12 * annualWeight * ratio;
          } else if (raw === 'L.Kình Dương' || raw === 'L.Đà La') {
            score -= 0.28 * annualWeight * ratio;
          } else if (raw === 'L.Bạch Hổ' || raw === 'L.Tang Môn') {
            score -= 0.14 * annualWeight * ratio;
          } else if (raw === 'L.Thiên Khốc' || raw === 'L.Thiên Hư') {
            score -= 0.12 * annualWeight * ratio;
          }
        }
      };
      evalAnnualStars(palace, 1.0);
      evalAnnualStars(oppPalace, 0.45);
    }

    // Sao Lưu Nguyệt (Lộc Tồn / Kình Đà / Thiên Mã của tháng)
    if (mode === 'liuyue' && liuYueExtraStars) {
      if (liuYueExtraStars.locTonChi === palace.chiIndex) score += 0.32;
      else if (liuYueExtraStars.locTonChi === xungChi) score += 0.14;

      if (liuYueExtraStars.thienMaChi === palace.chiIndex) score += 0.16;

      if (liuYueExtraStars.kinhDuongChi === palace.chiIndex || liuYueExtraStars.daLaChi === palace.chiIndex) {
        score -= 0.30;
      } else if (liuYueExtraStars.kinhDuongChi === xungChi || liuYueExtraStars.daLaChi === xungChi) {
        score -= 0.14;
      }
    }
  }

  // Giới hạn biên mềm [3.0, 4.8] (>= 60/100), làm tròn đúng 0.1★; vẫn giữ rawScore tuyến tính cho tầng tổng hợp
  const rawScore = score;
  const bounded = softBoundStars(rawScore, 3.00, 4.80);
  const stars = Math.round(bounded * 10) / 10;
  const score100 = Math.round(stars * 20);
  const tier = getRatingTier(stars);
  const starsText = renderStarsText(stars);

  const pName = cleanPalaceName(palace.chucNang);
  const chinhTinh = Array.isArray(palace.chinhTinh) ? palace.chinhTinh : [];
  const transformSuffix = activeTransforms.length > 0
    ? ` (Kích hoạt: ${buildHumanTransformText(activeTransforms)})`
    : '';
  let summary = '';
  if (isVoChinhDieu) {
    if (palace.isTuan || palace.isTriet) {
      summary = `Cung ${pName} Vô Chính Diệu đắc Tuần/Triệt, mượn chính tinh xung chiếu vững vàng, trong thử thách tự tạo cơ đồ.${transformSuffix}`;
    } else {
      summary = `Cung ${pName} Vô Chính Diệu mượn chính tinh đối cung, cần dựa vào thực lực tích lũy và sự trợ lực của Tam hợp.${transformSuffix}`;
    }
  } else {
    const starNames = chinhTinh.map((s) => String(s).split('(')[0].trim()).join(', ');
    if (stars >= 4.2) {
      summary = `Chính tinh ${starNames} sáng đẹp đắc cách, Tam Phương hội cát khí dồi dào, là điểm sáng nổi bật.${transformSuffix}`;
    } else if (stars >= 3.8) {
      summary = `Chính tinh ${starNames} thế cung cát lợi, khí sắc vững vàng, thuận lợi phát triển bền bỉ.${transformSuffix}`;
    } else if (stars >= 3.5) {
      summary = `Chính tinh ${starNames} ổn định hài hòa, giữ nhịp đều và phát huy sở trường sẽ đạt kết quả tốt.${transformSuffix}`;
    } else if (stars >= 3.3) {
      summary = `Chính tinh ${starNames} ở thế bình hòa, nên kiên trì bồi đắp nền tảng và cân nhắc kỹ trước thay đổi lớn.${transformSuffix}`;
    } else {
      summary = `Chính tinh ${starNames} đang ở nhịp rèn giũa & tích lũy, ưu tiên đi chậm chắc, giữ hòa khí và chủ động dự phòng.${transformSuffix}`;
    }
  }

  return {
    palaceName: pName,
    rawPalaceName: palace.chucNang,
    rotatedRole,
    activeTransforms,
    chiIndex: palace.chiIndex,
    chiName: palace.chiName,
    canName: palace.canName,
    stars,
    starsText,
    score100,
    rawScore,
    tierKey: tier.tierKey,
    tierLabel: tier.tierLabel,
    tierColor: tier.color,
    badgeClass: tier.badgeClass,
    summary,
    isVoChinhDieu,
    chinhTinh,
    hasMieuVuong,
    isTuan: Boolean(palace.isTuan),
    isTriet: Boolean(palace.isTriet),
    isMenh: Boolean(palace.isMenh),
    isThan: Boolean(palace.isThan),
  };
}

export function extractElementFromNapAm(napAm) {
  const str = String(napAm || '');
  if (str.includes('Kim')) return 'Kim';
  if (str.includes('Mộc')) return 'Mộc';
  if (str.includes('Thủy')) return 'Thủy';
  if (str.includes('Hỏa')) return 'Hỏa';
  if (str.includes('Thổ')) return 'Thổ';
  return null;
}

export function extractElementFromCucName(cucName) {
  const str = String(cucName || '');
  if (str.includes('Kim')) return 'Kim';
  if (str.includes('Mộc')) return 'Mộc';
  if (str.includes('Thủy')) return 'Thủy';
  if (str.includes('Hỏa')) return 'Hỏa';
  if (str.includes('Thổ')) return 'Thổ';
  return null;
}

export function getElementRelation(cucElement, menhElement) {
  if (!cucElement || !menhElement) return null;
  if (cucElement === menhElement) return 'Mệnh Cục Tỷ Hòa';

  const sinh = { Thủy: 'Mộc', Mộc: 'Hỏa', Hỏa: 'Thổ', Thổ: 'Kim', Kim: 'Thủy' };
  const khac = { Thủy: 'Hỏa', Hỏa: 'Kim', Kim: 'Mộc', Mộc: 'Thổ', Thổ: 'Thủy' };

  if (sinh[cucElement] === menhElement) return 'Cục Sinh Mệnh';
  if (sinh[menhElement] === cucElement) return 'Mệnh Sinh Cục';
  if (khac[menhElement] === cucElement) return 'Mệnh Khắc Cục';
  if (khac[cucElement] === menhElement) return 'Cục Khắc Mệnh';
  return null;
}

function findRatingByPalaceName(ratings, targetName, rotatedSuffix = null, rotatedPrefix = null) {
  if (rotatedSuffix) {
    const rotFound = ratings.find((r) => {
      if (!r.rotatedRole || !r.rotatedRole.endsWith(`.${rotatedSuffix}`)) return false;
      if (rotatedPrefix && !r.rotatedRole.startsWith(`${rotatedPrefix}.`)) return false;
      return true;
    });
    if (rotFound) return rotFound;
  }
  const found = ratings.find((r) => r.palaceName === targetName || r.palaceName.includes(targetName));
  return found || { rawScore: 3.24, stars: 3.2, score100: 64, tierLabel: 'Cần Lưu Ý' };
}

function buildLayerRatingsFromMap(ratings, palaceMap, prefix) {
  return ratings.map((r) => ({
    ...r,
    rotatedRole: palaceMap?.[r.chiIndex] || (prefix ? `${prefix}.Khác` : r.rotatedRole),
  }));
}

function evaluateTatAchSafety(palace, includeAnnual = false) {
  let healthSafety = 3.28;
  if (!palace) return healthSafety;
  const allTatAchStars = [
    ...(palace.chinhTinh || []),
    ...(palace.phuTinh || []).filter((s) => includeAnnual || !String(s).startsWith('L.')),
  ];
  if (allTatAchStars.some((s) => s.includes('Hóa Khoa'))) healthSafety += 0.36;
  if (allTatAchStars.some((s) => s.includes('Thiên Lương'))) healthSafety += 0.32;
  if (allTatAchStars.some((s) => s.includes('Thiên Đồng'))) healthSafety += 0.26;
  if (palace.isTuan || palace.isTriet) healthSafety += 0.20;
  if (allTatAchStars.some((s) => s.includes('Bác Sỹ') || s.includes('Ân Quang') || s.includes('Thiên Quý'))) {
    healthSafety += 0.16;
  }
  for (const s of allTatAchStars) {
    const raw = String(s).split('(')[0].trim().replace(/^L\./, '');
    if (raw === 'Địa Không' || raw === 'Địa Kiếp') healthSafety -= 0.24;
    else if (raw === 'Kình Dương' || raw === 'Đà La') healthSafety -= 0.22;
    else if (raw === 'Hỏa Tinh' || raw === 'Linh Tinh' || raw === 'Hóa Kỵ') healthSafety -= 0.20;
    else if (raw === 'Bạch Hổ' || raw === 'Tang Môn' || raw === 'Thiên Khốc' || raw === 'Thiên Hư') healthSafety -= 0.12;
  }
  return softBoundStars(healthSafety, 3.00, 4.80);
}

function computeSixAspectsVector(result, ratings, { rotatedPrefix = null, includeAnnual = false, patternDelta = 0 } = {}) {
  const useRot = Boolean(rotatedPrefix);
  const menh = findRatingByPalaceName(ratings, 'Mệnh', useRot ? 'Mệnh' : null, rotatedPrefix);
  const quanLoc = findRatingByPalaceName(ratings, 'Quan Lộc', useRot ? 'Quan' : null, rotatedPrefix);
  const taiBach = findRatingByPalaceName(ratings, 'Tài Bạch', useRot ? 'Tài' : null, rotatedPrefix);
  const dienTrach = findRatingByPalaceName(ratings, 'Điền Trạch', useRot ? 'Điền' : null, rotatedPrefix);
  const phucDuc = findRatingByPalaceName(ratings, 'Phúc Đức', useRot ? 'Phúc' : null, rotatedPrefix);
  const phuThe = findRatingByPalaceName(ratings, 'Phu Thê', useRot ? 'Phối' : null, rotatedPrefix);
  const tuTuc = findRatingByPalaceName(ratings, 'Tử Tức', useRot ? 'Tử' : null, rotatedPrefix);
  const thienDi = findRatingByPalaceName(ratings, 'Thiên Di', useRot ? 'Di' : null, rotatedPrefix);
  const noBoc = findRatingByPalaceName(ratings, 'Nô Bộc', useRot ? 'Nô' : null, rotatedPrefix);
  const huynhDe = findRatingByPalaceName(ratings, 'Huynh Đệ', useRot ? 'Huynh' : null, rotatedPrefix);
  const tatAchRating = findRatingByPalaceName(ratings, 'Tật Ách', useRot ? 'Tật' : null, rotatedPrefix);

  const palates = result?.palates || [];
  const tatAchPalace = tatAchRating?.chiIndex !== undefined
    ? palates.find((p) => p.chiIndex === tatAchRating.chiIndex)
    : palates.find((p) => cleanPalaceName(p.chucNang) === 'Tật Ách');

  let thuanLyScore = 3.30;
  if (result?.isThuan !== undefined) thuanLyScore += result.isThuan ? 0.18 : -0.18;
  const menhEl = extractElementFromNapAm(result?.banMenhNapAm);
  const cucEl = extractElementFromCucName(result?.cucName);
  const rel = getElementRelation(cucEl, menhEl);
  if (rel === 'Cục Sinh Mệnh') thuanLyScore += 0.22;
  else if (rel === 'Mệnh Cục Tỷ Hòa') thuanLyScore += 0.12;
  else if (rel === 'Mệnh Sinh Cục') thuanLyScore += 0.05;
  else if (rel === 'Mệnh Khắc Cục') thuanLyScore -= 0.08;
  else if (rel === 'Cục Khắc Mệnh') thuanLyScore -= 0.20;
  const clampedThuanLy = softBoundStars(thuanLyScore, 3.00, 4.80);

  const healthSafety = evaluateTatAchSafety(tatAchPalace, includeAnnual) * 0.55 + (tatAchRating?.rawScore ?? 3.24) * 0.45;

  const career = quanLoc.rawScore * 0.70 + menh.rawScore * 0.30 + patternDelta * 0.4;
  const wealth = taiBach.rawScore * 0.70 + dienTrach.rawScore * 0.30 + patternDelta * 0.3;
  const love = phuThe.rawScore * 0.72 + phucDuc.rawScore * 0.28 + (tuTuc.rawScore - 3.24) * 0.05;
  const fortune = phucDuc.rawScore * 0.70 + menh.rawScore * 0.15 + clampedThuanLy * 0.15 + patternDelta * 0.4;
  const social = thienDi.rawScore * 0.70 + noBoc.rawScore * 0.30 + (huynhDe.rawScore - 3.24) * 0.05;
  const health = healthSafety * 0.68 + menh.rawScore * 0.32;

  return {
    career,
    wealth,
    love,
    fortune,
    social,
    health,
    focusPalaces: { quanLoc, taiBach, phuThe, phucDuc, thienDi, tatAch: tatAchRating },
  };
}

function getNatalPatternAdjustment(result) {
  if (!result || !Array.isArray(result.palates) || result.palates.length < 12) {
    return { delta: 0, highlightNames: [] };
  }
  try {
    const patterns = detectPatterns(result);
    const exc = patterns.filter((p) => p.level === 'excellent');
    const cau = patterns.filter((p) => p.level === 'caution');
    const delta = Math.max(-0.20, Math.min(0.20, exc.length * 0.08 - cau.length * 0.08));
    const highlightNames = patterns
      .filter((p) => p.level === 'excellent' || p.level === 'caution')
      .slice(0, 3)
      .map((p) => p.name);
    return { delta, highlightNames };
  } catch {
    return { delta: 0, highlightNames: [] };
  }
}

/**
 * Đánh giá 6 phương diện cuộc đời theo mô hình Thiên – Địa – Nhân (*Tử Vi Đẩu Số Tân Biên*):
 * - Bản Mệnh (Gốc): 100% Bản Mệnh + Cách Cục
 * - Đại Hạn (10 năm): 30% Bản Mệnh + 70% Đại Hạn
 * - Lưu Niên (1 năm): 20% Bản Mệnh + 35% Đại Hạn + 45% Lưu Niên (65% Lưu Thái Tuế + 35% Tiểu Hạn)
 * - Lưu Nguyệt (1 tháng): 15% Bản Mệnh + 25% Đại Hạn + 25% Lưu Niên + 35% Lưu Nguyệt (Đẩu Quân)
 */
export function evaluateSixLifeAspects(result, palaceRatings, yunxianContext = null, natalAspects = null) {
  const mode = yunxianContext?.mode || 'mingpan';
  const isDynamic = Boolean(mode && mode !== 'mingpan');
  const overlay = yunxianContext?.overlay || null;
  const { delta: patternDelta } = getNatalPatternAdjustment(result);

  const natalVec = computeSixAspectsVector(result, palaceRatings, {
    rotatedPrefix: null,
    includeAnnual: false,
    patternDelta,
  });

  let finalVec = natalVec;
  let focusVec = natalVec;

  if (isDynamic && palaceRatings.length >= 12) {
    // 1. Tầng Đại Hạn 10 năm
    const daXianRatings = overlay?.daXianPalaceMap
      ? buildLayerRatingsFromMap(palaceRatings, overlay.daXianPalaceMap, 'ĐH')
      : palaceRatings;
    const daXianVec = computeSixAspectsVector(result, daXianRatings, {
      rotatedPrefix: overlay?.daXianPalaceMap ? 'ĐH' : null,
      includeAnnual: false,
      patternDelta: patternDelta * 0.5,
    });

    if (mode === 'daxian') {
      focusVec = daXianVec;
      finalVec = {
        career: natalVec.career * 0.40 + daXianVec.career * 0.60,
        wealth: natalVec.wealth * 0.40 + daXianVec.wealth * 0.60,
        love: natalVec.love * 0.40 + daXianVec.love * 0.60,
        fortune: natalVec.fortune * 0.40 + daXianVec.fortune * 0.60,
        social: natalVec.social * 0.40 + daXianVec.social * 0.60,
        health: natalVec.health * 0.40 + daXianVec.health * 0.60,
      };
    } else {
      // 2. Tầng Lưu Niên: 72% Lưu Thái Tuế + 28% Tiểu Hạn (chuẩn Nam Phái Tân Biên)
      const lnRatings = overlay?.luuNienPalaceMap
        ? buildLayerRatingsFromMap(palaceRatings, overlay.luuNianPalaceMap, 'LN')
        : palaceRatings;
      const lnThaiTueVec = computeSixAspectsVector(result, lnRatings, {
        rotatedPrefix: overlay?.luuNienPalaceMap ? 'LN' : null,
        includeAnnual: true,
        patternDelta: 0,
      });

      let lnCombinedVec = lnThaiTueVec;
      const tieuHanChi = result?.tieuHanCung ? DIA_CHI.indexOf(result.tieuHanCung) : -1;
      if (tieuHanChi >= 0) {
        const tieuHanRawMap = getDaXianPalaceNames(tieuHanChi);
        const tieuHanMap = {};
        for (const [k, v] of Object.entries(tieuHanRawMap)) {
          tieuHanMap[k] = String(v).replace(/^ĐH\./, 'TH.');
        }
        const thRatings = buildLayerRatingsFromMap(palaceRatings, tieuHanMap, 'TH');
        const thVec = computeSixAspectsVector(result, thRatings, {
          rotatedPrefix: 'TH',
          includeAnnual: true,
          patternDelta: 0,
        });
        lnCombinedVec = {
          career: lnThaiTueVec.career * 0.72 + thVec.career * 0.28,
          wealth: lnThaiTueVec.wealth * 0.72 + thVec.wealth * 0.28,
          love: lnThaiTueVec.love * 0.72 + thVec.love * 0.28,
          fortune: lnThaiTueVec.fortune * 0.72 + thVec.fortune * 0.28,
          social: lnThaiTueVec.social * 0.72 + thVec.social * 0.28,
          health: lnThaiTueVec.health * 0.72 + thVec.health * 0.28,
        };
      }

      const annualVec = {
        career: natalVec.career * 0.30 + daXianVec.career * 0.25 + lnCombinedVec.career * 0.45,
        wealth: natalVec.wealth * 0.30 + daXianVec.wealth * 0.25 + lnCombinedVec.wealth * 0.45,
        love: natalVec.love * 0.30 + daXianVec.love * 0.25 + lnCombinedVec.love * 0.45,
        fortune: natalVec.fortune * 0.30 + daXianVec.fortune * 0.25 + lnCombinedVec.fortune * 0.45,
        social: natalVec.social * 0.30 + daXianVec.social * 0.25 + lnCombinedVec.social * 0.45,
        health: natalVec.health * 0.30 + daXianVec.health * 0.25 + lnCombinedVec.health * 0.45,
      };

      if (mode === 'liunian') {
        focusVec = lnThaiTueVec;
        finalVec = annualVec;
      } else {
        // 3. Tầng Lưu Nguyệt (Đẩu Quân): 32% nền năm + 68% năng lượng tháng Âm lịch
        const lgnRatings = overlay?.luuNguyetPalaceMap
          ? buildLayerRatingsFromMap(palaceRatings, overlay.luuNguyetPalaceMap, 'LNg')
          : palaceRatings;
        const lgnVec = computeSixAspectsVector(result, lgnRatings, {
          rotatedPrefix: overlay?.luuNguyetPalaceMap ? 'LNg' : null,
          includeAnnual: true,
          patternDelta: 0,
        });
        focusVec = lgnVec;
        finalVec = {
          career: annualVec.career * 0.32 + lgnVec.career * 0.68,
          wealth: annualVec.wealth * 0.32 + lgnVec.wealth * 0.68,
          love: annualVec.love * 0.32 + lgnVec.love * 0.68,
          fortune: annualVec.fortune * 0.32 + lgnVec.fortune * 0.68,
          social: annualVec.social * 0.32 + lgnVec.social * 0.68,
          health: annualVec.health * 0.32 + lgnVec.health * 0.68,
        };
      }
    }
  }

  const formatFocus = (pRating) => {
    if (!isDynamic || !pRating || !pRating.chiName) return null;
    return `Ứng vào cung ${pRating.palaceName} (${pRating.chiName})`;
  };

  const aspectConfigs = [
    {
      id: 'career',
      shortName: 'Sự Nghiệp',
      name: 'Công Danh & Sự Nghiệp',
      icon: '💼',
      raw: finalVec.career,
      rotatedFocus: formatFocus(focusVec.focusPalaces.quanLoc),
      getComment: (s) =>
        s >= 4.2
          ? 'Công danh rộng mở, có cơ hội thăng tiến và khẳng định uy tín vững chắc trong sự nghiệp.'
          : s >= 3.8
            ? 'Sự nghiệp tiến triển thuận lợi, dễ gặt hái thành quả tốt khi chuyên tâm theo đuổi mục tiêu.'
            : s >= 3.5
              ? 'Công việc tiến triển ổn định, làm việc kiên trì và tích lũy sẽ đạt vị trí xứng đáng.'
              : s >= 3.3
                ? 'Sự nghiệp ở mức bình hòa, nên trau dồi chuyên môn và chuẩn bị kỹ trước các bước chuyển đổi.'
                : 'Sự nghiệp đang ở nhịp rèn nghề & tích lũy, ưu tiên hoàn thiện chuyên môn và kiểm tra kỹ kế hoạch.',
    },
    {
      id: 'wealth',
      shortName: 'Tài Lộc',
      name: 'Tài Lộc & Điền Sản',
      icon: '💰',
      raw: finalVec.wealth,
      rotatedFocus: formatFocus(focusVec.focusPalaces.taiBach),
      getComment: (s) =>
        s >= 4.2
          ? 'Tài vận dồi dào hanh thông, có duyên tụ tài và khả năng gầy dựng điền sản hưng thịnh.'
          : s >= 3.8
            ? 'Tài chính vững vàng, nguồn thu mở rộng, có cơ hội gia tăng tích lũy tài sản tốt.'
            : s >= 3.5
              ? 'Tài chính ổn định, thu chi cân đối, của cải tích lũy bền vững theo thời gian.'
              : s >= 3.3
                ? 'Tiền bạc bình ổn đủ dùng, nên quản lý chi tiêu hợp lý và giữ quỹ dự phòng an toàn.'
                : 'Nên ưu tiên bảo toàn dòng tiền, hạn chế đòn bẩy cao và thận trọng trước giao dịch lớn.',
    },
    {
      id: 'love',
      shortName: 'Tình Duyên',
      name: 'Tình Duyên & Gia Đạo',
      icon: '💕',
      raw: finalVec.love,
      rotatedFocus: formatFocus(focusVec.focusPalaces.phuThe),
      getComment: (s) =>
        s >= 4.2
          ? 'Tình cảm thấu hiểu hài hòa, bạn đời là chỗ dựa tinh thần và đồng hành tin cậy trọn đời.'
          : s >= 3.8
            ? 'Gia đạo êm ấm vui tươi, đời sống hôn nhân thuận hòa và hỗ trợ nhau cùng tiến bộ.'
            : s >= 3.5
              ? 'Gia đạo yên vui, hai bên biết lắng nghe và cùng nhau vun đắp hạnh phúc gia đình.'
              : s >= 3.3
                ? 'Tình duyên bình hòa, cần dành thêm thời gian chia sẻ để duy trì sự gắn kết ấm áp.'
                : 'Nên kiên nhẫn lắng nghe, giảm nóng nảy khi bất đồng để giữ hòa khí ấm êm trong gia đạo.',
    },
    {
      id: 'fortune',
      shortName: 'Phúc Đức',
      name: 'Phúc Đức & Nội Tâm',
      icon: '🌿',
      raw: finalVec.fortune,
      rotatedFocus: formatFocus(focusVec.focusPalaces.phucDuc),
      getComment: (s) =>
        s >= 4.2
          ? 'Phúc đức dày dặn, tâm hồn thanh thản an lạc, gặp hung hóa cát nhờ năng lượng thiện lành bền bỉ.'
          : s >= 3.8
            ? 'Nội tâm an ổn vững vàng, luôn tìm thấy điểm tựa bình yên và niềm vui trong cuộc sống.'
            : s >= 3.5
              ? 'Tâm thế bình an, cuộc sống thanh thản, giữ tâm thiện lành sẽ luôn đón nhận nhiều may mắn.'
              : s >= 3.3
                ? 'Nội tâm đôi lúc còn suy tư, nên dành thời gian tĩnh tâm và nuôi dưỡng lòng biết ơn.'
                : 'Nên giữ nhịp sống điều độ, thực hành thư giãn và bồi đắp phúc khí để tâm trí thêm vững vàng.',
    },
    {
      id: 'social',
      shortName: 'Quý Nhân',
      name: 'Quý Nhân & Xã Giao',
      icon: '🤝',
      raw: finalVec.social,
      rotatedFocus: formatFocus(focusVec.focusPalaces.thienDi),
      getComment: (s) =>
        s >= 4.2
          ? 'Quý nhân nâng đỡ, đối tác và bạn hữu trợ lực đắc lực, ra ngoài mưu sự dễ gặp vận may lớn.'
          : s >= 3.8
            ? 'Mối quan hệ bạn bè rộng rãi, dễ tạo được thiện cảm và nhận được sự giúp đỡ khi cần thiết.'
            : s >= 3.5
              ? 'Giao tiếp hòa nhã, các mối quan hệ xã hội thuận hòa và tạo môi trường làm việc dễ chịu.'
              : s >= 3.3
                ? 'Mạng lưới bạn bè ở mức vừa đủ, nên mở rộng giao lưu và chọn người tin cậy để đồng hành.'
                : 'Nên giữ giao tiếp chừng mực, rõ ràng quyền hạn trong hợp tác và kiểm chứng kỹ cam kết.',
    },
    {
      id: 'health',
      shortName: 'Sức Khỏe',
      name: 'Sức Khỏe & Bình An',
      icon: '❤️‍🩹',
      raw: finalVec.health,
      rotatedFocus: formatFocus(focusVec.focusPalaces.tatAch),
      getComment: (s) =>
        s >= 4.2
          ? 'Sức khỏe dồi dào, thân tâm an ổn, có sao cứu giải bảo vệ trước đau ốm và tai ương.'
          : s >= 3.8
            ? 'Thể lực tốt, khả năng hồi phục nhanh, duy trì sinh hoạt điều độ sẽ rất trường thọ.'
            : s >= 3.5
              ? 'Thể trạng tương đối tốt, chỉ cần duy trì lối sống lành mạnh và tập luyện thể thao đều đặn.'
              : s >= 3.3
                ? 'Sức khỏe bình thường, cần chú ý giấc ngủ và chế độ dinh dưỡng để tránh mệt mỏi.'
                : 'Cần ưu tiên nghỉ ngơi đúng giờ, giữ ấm cơ thể và kiểm tra sức khỏe định kỳ để luôn an tâm.',
    },
  ];

  return aspectConfigs.map((cfg) => {
    const bounded = softBoundStars(cfg.raw, 3.00, 4.80);
    const stars = Math.round(bounded * 10) / 10;
    const score100 = Math.round(stars * 20);
    const tier = getRatingTier(stars);
    const natalItem = Array.isArray(natalAspects) ? natalAspects.find((n) => n.id === cfg.id) : null;
    const natalStars = natalItem ? natalItem.stars : stars;
    const deltaStars = Math.round((stars - natalStars) * 10) / 10;

    return {
      id: cfg.id,
      shortName: cfg.shortName,
      name: cfg.name,
      icon: cfg.icon,
      rawScore: cfg.raw,
      stars,
      starsText: renderStarsText(stars),
      score100,
      natalStars,
      deltaStars,
      rotatedFocus: cfg.rotatedFocus,
      tierKey: tier.tierKey,
      tierLabel: tier.tierLabel,
      tierColor: tier.color,
      badgeClass: tier.badgeClass,
      comment: cfg.getComment(stars),
    };
  });
}

/**
 * Đánh giá nhanh vận hạn đang chọn trên lá số (Bản Mệnh, Đại Hạn, Lưu Niên, Lưu Nguyệt).
 */
export function evaluateActiveYunxianRating(result, inputData, yunxianState, palaceRatings = []) {
  const mode = yunxianState?.mode || (result?.viewYear ? 'liunian' : 'mingpan');
  const overlay = buildYunxianOverlay(result, {
    mode,
    daXianChiIndex: yunxianState?.daXianChiIndex,
    viewYear: yunxianState?.viewYear || result?.viewYear,
    lunarMonth: yunxianState?.lunarMonth || 1,
    birthLunarMonth: inputData?.lunarMonth,
    birthHourIndex: inputData?.lunarHourIndex,
    schoolConfig: inputData?.schoolConfig,
    birthYear: inputData?.lunarYear,
  });

  const palates = result?.palates || [];
  const menhPalace = palates.find((p) => p.isMenh) || palates[0];
  const menhRating = palaceRatings.find((r) => r.isMenh) || palaceRatings[0] || {
    stars: 3.5,
    score100: 70,
    tierLabel: 'Khá Tốt',
    tierColor: '#3b82f6',
    badgeClass: 'tier-kha-tot',
    summary: 'Chủ Mệnh ổn định, tích lũy nội lực bền vững.',
  };

  if (mode === 'mingpan') {
    return {
      mode: 'mingpan',
      modeLabel: 'Bản Mệnh',
      title: 'Bản Mệnh Trọn Đời',
      stars: menhRating.stars,
      starsText: renderStarsText(menhRating.stars),
      score100: menhRating.score100,
      tierLabel: menhRating.tierLabel,
      tierColor: menhRating.tierColor,
      badgeClass: menhRating.badgeClass,
      highlights: [
        `Cung Mệnh an tại ${menhPalace?.chiName || ''} (${menhPalace?.chinhTinh?.join(', ') || 'Vô Chính Diệu'}): nền tảng cốt lõi định hình tính cách và nội lực.`,
        menhRating.summary,
        'Định hướng dài hạn: Phát huy sở trường tự nhiên, giữ tâm bình an và kiên định với mục tiêu.',
      ],
    };
  }

  if (mode === 'daxian') {
    const adx = overlay?.activeDaXian;
    const targetChi = adx ? adx.chiIndex : (menhPalace?.chiIndex || 0);
    const pRating = palaceRatings.find((p) => p.chiIndex === targetChi) || menhRating;
    const p = palates.find((x) => x.chiIndex === targetChi);
    const title = adx
      ? `Đại Hạn ${adx.startAge}–${adx.endAge} tuổi (${adx.chiName} · Cung ${adx.natalChucNang})`
      : 'Đại Hạn 10 Năm';

    return {
      mode: 'daxian',
      modeLabel: 'Đại Hạn',
      title,
      stars: pRating.stars,
      starsText: renderStarsText(pRating.stars),
      score100: pRating.score100,
      tierLabel: pRating.tierLabel,
      tierColor: pRating.tierColor,
      badgeClass: pRating.badgeClass,
      highlights: [
        `Chặng đường 10 năm chuyển vận vào cung ${cleanPalaceName(p?.chucNang)} (${p?.chiName || ''}), tạo bối cảnh chủ đạo cho cả thập kỷ.`,
        `Trạng thái đại hạn: ${pRating.summary}`,
        pRating.stars >= 3.8
          ? 'Định hướng 10 năm: Thời cơ thuận lợi để mở rộng quy mô, triển khai dự định lớn.'
          : pRating.stars >= 3.0
            ? 'Định hướng 10 năm: Tiến bước vững chắc, ưu tiên tích lũy chuyên môn và tài sản.'
            : 'Định hướng 10 năm: Giữ thế phòng thủ an toàn, kiểm soát rủi ro và chăm lo sức khỏe.',
      ],
    };
  }

  if (mode === 'liunian') {
    const vYear = Number(yunxianState?.viewYear || result?.viewYear || new Date().getFullYear());
    const liuNianLayer = overlay?.sihuaLayers?.liuNian || overlay?.liuNianSiHua;
    const targetChi = liuNianLayer?.branchIndex ?? (((vYear - 4) % 12 + 12) % 12);
    const pRating = palaceRatings.find((p) => p.chiIndex === targetChi) || menhRating;
    const p = palates.find((x) => x.chiIndex === targetChi);
    const stemName = liuNianLayer?.stemName || '';
    const branchName = liuNianLayer?.branchName || '';
    const yearCanChi = stemName && branchName ? ` (${stemName} ${branchName})` : '';
    const title = `Lưu Niên Năm ${vYear}${yearCanChi}`.trim();

    return {
      mode: 'liunian',
      modeLabel: 'Lưu Niên',
      title,
      stars: pRating.stars,
      starsText: renderStarsText(pRating.stars),
      score100: pRating.score100,
      tierLabel: pRating.tierLabel,
      tierColor: pRating.tierColor,
      badgeClass: pRating.badgeClass,
      highlights: [
        `Vận trình năm ${vYear} hội chiếu cung ${cleanPalaceName(p?.chucNang)} (${p?.chiName || ''}), kết hợp cùng Đại Hạn và cung Tiểu Hạn (${result?.tieuHanCung || '—'}).`,
        `Khí vận năm: ${pRating.summary}`,
        pRating.stars >= 3.8
          ? 'Lời khuyên năm: Khí vận hanh thông, thích hợp triển khai kế hoạch mới và nắm bắt cơ hội.'
          : pRating.stars >= 3.0
            ? 'Lời khuyên năm: Giữ nhịp ổn định, hoàn thiện công việc hiện tại và tích lũy đều đặn.'
            : 'Lời khuyên năm: Thận trọng trong chi tiêu, hợp đồng và giữ gìn sức khỏe, hòa khí.',
      ],
    };
  }

  // mode === 'liuyue'
  const lMonth = Number(yunxianState?.lunarMonth || 1);
  const liuYueLayer = overlay?.sihuaLayers?.liuYue || overlay?.liuYueSiHua;
  const targetChi = liuYueLayer?.branchIndex ?? (((lMonth + 1) % 12 + 12) % 12);
  const pRating = palaceRatings.find((p) => p.chiIndex === targetChi) || menhRating;
  const p = palates.find((x) => x.chiIndex === targetChi);
  const monthStem = liuYueLayer?.stemName || '';
  const monthBranch = liuYueLayer?.branchName || '';
  const monthCanChi = monthStem && monthBranch ? ` (${monthStem} ${monthBranch})` : '';
  const title = `Lưu Nguyệt Tháng ${lMonth} Âm Lịch${monthCanChi}`.trim();

  return {
    mode: 'liuyue',
    modeLabel: 'Lưu Nguyệt',
    title,
    stars: pRating.stars,
    starsText: renderStarsText(pRating.stars),
    score100: pRating.score100,
    tierLabel: pRating.tierLabel,
    tierColor: pRating.tierColor,
    badgeClass: pRating.badgeClass,
    highlights: [
      `Khí vận tháng ${lMonth} Âm Lịch (tính từ Lưu Niên Đẩu Quân) ứng vào cung ${cleanPalaceName(p?.chucNang)} (${p?.chiName || ''}).`,
      `Diễn biến trong tháng: ${pRating.summary}`,
      pRating.stars >= 3.8
        ? 'Lời khuyên tháng: Nhiều năng lượng tích cực, nên chủ động giải quyết việc trọng điểm.'
        : 'Lời khuyên tháng: Giữ nhịp sinh hoạt điều độ, cân nhắc kỹ trong các khoản chi tiêu phát sinh.',
    ],
  };
}

function buildMethodologyReasons(result, mode, overlay, patternInfo) {
  const reasons = [];
  if (patternInfo.highlightNames.length > 0) {
    reasons.push(`Cách cục bản mệnh nổi bật: ${patternInfo.highlightNames.join(', ')}.`);
  } else {
    reasons.push('Cân đối năng lượng Tam Phương Tứ Chính chuẩn học thuật (40% Bản cung + 30% Xung chiếu + 30% hai cung Tam hợp).');
  }
  reasons.push('Áp dụng chuẩn toàn bàn Bản Mệnh nhân văn (45% Mệnh + 25% Thân + 15% Phúc + 15% cặp cung sở trường nổi trội), mượn 70% đối cung khi Vô Chính Diệu và điều tiết biên mềm không đánh rớt dưới trung bình.');

  if (mode === 'daxian' && overlay?.activeDaXian) {
    reasons.push(`Đang xét Đại Hạn ${overlay.activeDaXian.startAge}–${overlay.activeDaXian.endAge} tuổi (${overlay.activeDaXian.chiName} · cung ${overlay.activeDaXian.natalChucNang}) với tỷ trọng 60% Đại Hạn + 40% Bản Mệnh.`);
  } else if (mode === 'liunian') {
    const dxLabel = overlay?.activeDaXian
      ? `Đại Hạn ${overlay.activeDaXian.startAge}–${overlay.activeDaXian.endAge} tuổi`
      : 'Đại Hạn đương thời';
    const thLabel = result?.tieuHanCung ? `Tiểu Hạn tại ${result.tieuHanCung}` : 'Tiểu Hạn';
    reasons.push(`Phối hợp Thiên–Địa–Nhân (Tử Vi Đẩu Số Tân Biên): 30% Bản Mệnh + 25% ${dxLabel} + 45% Lưu Niên (72% Lưu Thái Tuế + 28% ${thLabel}).`);
  } else if (mode === 'liuyue') {
    reasons.push('Tầng Lưu Nguyệt khởi từ Lưu Niên Đẩu Quân (Toàn Thư): 32% nền năm + 68% năng lượng tháng Âm lịch (đồng xét Song Lộc, Kỵ Trùng Kỵ và Lộc–Kình–Đà–Mã theo tháng).');
  }

  return reasons;
}

function buildScoreBreakdown({
  result,
  mode,
  overlay,
  patternInfo,
  natalScore,
  overallScore,
  natalPalaceRatings,
  palaceRatings,
}) {
  const breakdown = [];
  const menhRating = (palaceRatings || []).find((r) => r.isMenh) || (natalPalaceRatings || []).find((r) => r.isMenh);
  const menhBase = (natalPalaceRatings || []).find((r) => r.isMenh);

  if (menhBase) {
    const chinhDesc = menhBase.chinhTinh?.length
      ? menhBase.chinhTinh.map((s) => String(s).trim()).join(', ')
      : `Vô Chính Diệu${menhBase.isTuan || menhBase.isTriet ? ' (đắc Tuần/Triệt)' : ' (mượn 70% đối cung)'}`;
    breakdown.push({
      label: `Nền tảng Toàn bàn Bản Mệnh (${chinhDesc})`,
      value: `${Number(natalScore).toFixed(1)}/5.0★ (${Math.round(natalScore * 20)}/100)`,
      tone: natalScore >= 3.8 ? 'positive' : natalScore < 3.3 ? 'negative' : 'neutral',
      source: '45% Mệnh · 25% Thân · 15% Phúc · 15% Sở trường (Tam Phương 40/30/15/15)',
    });
  }

  if (patternInfo.highlightNames.length > 0) {
    const tone = patternInfo.delta > 0 ? 'positive' : patternInfo.delta < 0 ? 'negative' : 'neutral';
    breakdown.push({
      label: `Cách cục 《Toàn Thư》: ${patternInfo.highlightNames.join(', ')}`,
      value: patternInfo.delta !== 0 ? `${patternInfo.delta > 0 ? '+' : ''}${patternInfo.delta.toFixed(2)}★` : 'Cân bằng',
      tone,
      source: 'Tử Vi Đẩu Số Toàn Thư · Quyển 1',
    });
  }

  if (mode !== 'mingpan' && overlay?.activeDaXian) {
    const dx = overlay.activeDaXian;
    const dxPalaceRating = (palaceRatings || []).find((r) => r.chiIndex === dx.chiIndex);
    breakdown.push({
      label: `Đại Hạn 10 năm (${dx.startAge}–${dx.endAge} tuổi · Cung ${dx.natalChucNang} tại ${dx.chiName})`,
      value: dxPalaceRating ? `${Number(dxPalaceRating.stars).toFixed(1)}/5.0★` : 'Đang hành vận',
      tone: dxPalaceRating && dxPalaceRating.stars >= 3.8 ? 'positive' : dxPalaceRating && dxPalaceRating.stars < 3.3 ? 'negative' : 'neutral',
      source: 'Nguyên tắc Thiên – Địa – Nhân (25% Đại Hạn trong năm)',
    });
  }

  if ((mode === 'liunian' || mode === 'liuyue') && overlay?.sihuaLayers?.liuNian) {
    const ln = overlay.sihuaLayers.liuNian;
    const lnPalaceRating = (palaceRatings || []).find((r) => r.chiIndex === ln.branchIndex);
    const thText = result?.tieuHanCung ? ` · Tiểu Hạn ${result.tieuHanCung}` : '';
    const t = ln.transforms || {};
    breakdown.push({
      label: `Lưu Thái Tuế ${ln.branchName}${thText} (Hóa Lộc: ${t['Hóa Lộc'] || '—'}, Hóa Kỵ: ${t['Hóa Kỵ'] || '—'})`,
      value: lnPalaceRating ? `${Number(lnPalaceRating.stars).toFixed(1)}/5.0★` : 'Đang xét',
      tone: overallScore >= 3.8 ? 'positive' : overallScore < 3.3 ? 'negative' : 'neutral',
      source: 'Tân Biên (72% Lưu Thái Tuế + 28% Tiểu Hạn · 45% tỷ trọng năm)',
    });
  }

  if (mode === 'liuyue' && overlay?.sihuaLayers?.liuYue) {
    const ly = overlay.sihuaLayers.liuYue;
    const lyPalaceRating = (palaceRatings || []).find((r) => r.chiIndex === ly.branchIndex);
    const t = ly.transforms || {};
    breakdown.push({
      label: `Lưu Nguyệt khởi Đẩu Quân tại ${ly.branchName} (Hóa Lộc: ${t['Hóa Lộc'] || '—'}, Hóa Kỵ: ${t['Hóa Kỵ'] || '—'})`,
      value: lyPalaceRating ? `${Number(lyPalaceRating.stars).toFixed(1)}/5.0★` : 'Đang xét',
      tone: lyPalaceRating && lyPalaceRating.stars >= 3.8 ? 'positive' : lyPalaceRating && lyPalaceRating.stars < 3.3 ? 'negative' : 'neutral',
      source: 'Tử Vi Đẩu Số Toàn Thư · Lưu Niên Đẩu Quân (68% trọng số tháng)',
    });
  }

  if (menhRating && menhRating.activeTransforms?.length > 0) {
    breakdown.push({
      label: `Tứ Hóa chiếu trực tiếp vào cung Mệnh`,
      value: menhRating.activeTransforms.join(', '),
      tone: menhRating.activeTransforms.some((x) => x.includes('Kỵ')) ? 'negative' : 'positive',
      source: 'Tứ Hóa Phi Tinh',
    });
  }

  return breakdown;
}

/**
 * Hàm tổng hợp trả về toàn bộ điểm số, đánh giá 6 phương diện, 12 cung và vận hạn đang kích hoạt.
 */
export function buildChartStarEvaluation(result, inputData, yunxianState) {
  if (!result || !Array.isArray(result.palates)) return null;

  const effectiveResult = resolveEffectiveChartForRating(result, inputData, yunxianState);
  const palates = effectiveResult.palates;
  const mode = yunxianState?.mode || (effectiveResult?.viewYear ? 'liunian' : 'mingpan');
  const isDynamic = mode !== 'mingpan';

  const overlay = buildYunxianOverlay(effectiveResult, {
    mode,
    daXianChiIndex: yunxianState?.daXianChiIndex,
    viewYear: yunxianState?.viewYear || effectiveResult?.viewYear,
    lunarMonth: yunxianState?.lunarMonth || 1,
    birthLunarMonth: inputData?.lunarMonth,
    birthHourIndex: inputData?.lunarHourIndex,
    schoolConfig: inputData?.schoolConfig,
    birthYear: inputData?.lunarYear,
  });

  const school = inputData?.schoolConfig?.brightnessSchool || effectiveResult?.ziweiMeta?.schoolConfig?.brightnessSchool || 'v11';
  const patternInfo = getNatalPatternAdjustment(effectiveResult);

  // 1. Natal baseline (Bản Mệnh gốc theo trục Mệnh – Thân – Phúc + Cách Cục)
  const natalIntrinsicMap = new Map();
  for (const p of palates) {
    natalIntrinsicMap.set(p.chiIndex, evaluateIntrinsicPalaceEnergy(p, palates, school));
  }
  const natalPalaceRatings = palates.map((p) =>
    evaluatePalaceRating(p, palates, effectiveResult, null, natalIntrinsicMap),
  );
  const natalAspects = evaluateSixLifeAspects(effectiveResult, natalPalaceRatings, { mode: 'mingpan', overlay }, null);

  const natalMenhRating = natalPalaceRatings.find((r) => r.isMenh) || natalPalaceRatings[0];
  const natalThanRating = natalPalaceRatings.find((r) => r.isThan) || natalMenhRating;
  const natalPhucRating = natalPalaceRatings.find((r) => r.palaceName.includes('Phúc Đức')) || natalMenhRating;
  const sortedNatalRawScores = natalPalaceRatings.map((r) => r.rawScore ?? 3.24).sort((a, b) => b - a);
  const top2NatAvg =
    sortedNatalRawScores.length >= 2
      ? (sortedNatalRawScores[0] + sortedNatalRawScores[1]) / 2
      : (natalMenhRating?.rawScore ?? 3.24);
  const natalCoreRaw =
    (natalMenhRating?.rawScore ?? 3.24) * 0.45 +
    (natalThanRating?.rawScore ?? 3.24) * 0.25 +
    (natalPhucRating?.rawScore ?? 3.24) * 0.15 +
    top2NatAvg * 0.15 +
    patternInfo.delta;
  const natalCoreBounded = softBoundStars(natalCoreRaw, 3.30, 4.80);
  const natalScore = Math.round(natalCoreBounded * 10) / 10;
  const natalStars = natalScore;

  // 2. Active period evaluation (Bản Mệnh / Đại Hạn / Lưu Niên / Lưu Nguyệt)
  const liuYueExtraStars =
    mode === 'liuyue' && overlay?.sihuaLayers?.liuYue?.stemIndex !== undefined
      ? getLiuYueExtraStars(
          overlay.sihuaLayers.liuYue.stemIndex,
          overlay.sihuaLayers.liuYue.nguyetKienBranchIndex,
        )
      : null;
  const yunxianContext = isDynamic
    ? { mode, overlay, liuYueExtraStars }
    : { mode: 'mingpan', overlay, liuYueExtraStars: null };
  const palaceRatings = isDynamic
    ? palates.map((p) => evaluatePalaceRating(p, palates, effectiveResult, yunxianContext, natalIntrinsicMap))
    : natalPalaceRatings;
  const aspects = isDynamic
    ? evaluateSixLifeAspects(effectiveResult, palaceRatings, yunxianContext, natalAspects)
    : natalAspects;
  const activeYunxian = evaluateActiveYunxianRating(effectiveResult, inputData, yunxianState, palaceRatings);

  // 3. Điểm tổng quan theo Trục Thái Cực + Biên mềm nhân văn (>= 3.0★ / >= 60đ)
  let overallBounded = natalCoreBounded;
  if (isDynamic) {
    const dxChi = overlay?.activeDaXian?.chiIndex ?? (natalMenhRating?.chiIndex ?? 0);
    const dxRatings =
      mode === 'daxian'
        ? palaceRatings
        : palates.map((p) =>
            evaluatePalaceRating(p, palates, effectiveResult, { mode: 'daxian', overlay }, natalIntrinsicMap),
          );
    const dxMenh = dxRatings.find((r) => r.chiIndex === dxChi) || natalMenhRating;
    const dxPhuc = dxRatings.find((r) => r.chiIndex === (dxChi + 2) % 12) || dxMenh;
    const daXianLayerRaw = (dxMenh?.rawScore ?? 3.24) * 0.85 + (dxPhuc?.rawScore ?? 3.24) * 0.15;
    const daXianCoreBounded = softBoundStars(
      natalCoreBounded * 0.40 + daXianLayerRaw * 0.60,
      3.10,
      4.80,
    );

    if (mode === 'daxian') {
      overallBounded = daXianCoreBounded;
    } else {
      const lnChi = overlay?.sihuaLayers?.liuNian?.branchIndex ?? (natalMenhRating?.chiIndex ?? 0);
      const thChi = effectiveResult?.tieuHanCung ? DIA_CHI.indexOf(effectiveResult.tieuHanCung) : lnChi;
      const lnRatings =
        mode === 'liunian'
          ? palaceRatings
          : palates.map((p) =>
              evaluatePalaceRating(p, palates, effectiveResult, { mode: 'liunian', overlay }, natalIntrinsicMap),
            );
      const lnMenh = lnRatings.find((r) => r.chiIndex === lnChi) || natalMenhRating;
      const lnTh = (thChi >= 0 ? lnRatings.find((r) => r.chiIndex === thChi) : null) || lnMenh;
      const liuNianLayerRaw = (lnMenh?.rawScore ?? 3.24) * 0.72 + (lnTh?.rawScore ?? 3.24) * 0.28;
      const annualCoreBounded = softBoundStars(
        natalCoreBounded * 0.30 + daXianCoreBounded * 0.25 + liuNianLayerRaw * 0.45,
        3.05,
        4.80,
      );

      if (mode === 'liunian') {
        overallBounded = annualCoreBounded;
      } else {
        const lgnChi = overlay?.sihuaLayers?.liuYue?.branchIndex ?? lnChi;
        const lgnMenh = palaceRatings.find((r) => r.chiIndex === lgnChi) || palaceRatings[0];
        overallBounded = softBoundStars(
          annualCoreBounded * 0.32 + (lgnMenh?.rawScore ?? 3.24) * 0.68,
          3.00,
          4.80,
        );

        // Kỵ Trùng Kỵ / Điệp Kỵ trọng yếu tại tháng giữ ở mức Cần lưu ý / Bình hòa (tối đa 3.35★ = 67đ, không xếp Cát >= 76đ)
        const lgnKyStar = overlay?.sihuaLayers?.liuYue?.transforms?.['Hóa Kỵ'];
        const lnKyStar = overlay?.sihuaLayers?.liuNian?.transforms?.['Hóa Kỵ'];
        const lgnKyPalace = palates.find((p) => palaceHasStarName(p, lgnKyStar));
        const lnKyPalace = palates.find((p) => palaceHasStarName(p, lnKyStar));
        if (lgnKyPalace) {
          const sanFangSet = new Set([
            lgnChi,
            (lgnChi + 4) % 12,
            (lgnChi + 6) % 12,
            (lgnChi + 8) % 12,
          ]);
          const rotRole = overlay?.luuNguyetPalaceMap?.[lgnKyPalace.chiIndex] || '';
          const hitsCoreRole = ['LNg.Mệnh', 'LNg.Tài', 'LNg.Quan', 'LNg.Tật'].includes(rotRole);
          const sameAsLnKy = lnKyPalace && lgnKyPalace.chiIndex === lnKyPalace.chiIndex;
          const overlapsNatalKyInSanFang =
            hitsCoreRole &&
            sanFangSet.has(lgnKyPalace.chiIndex) &&
            ((lgnKyPalace.phuTinh || []).some((s) => !String(s).startsWith('L.') && s.includes('Hóa Kỵ')) ||
              (lnKyPalace && sanFangSet.has(lnKyPalace.chiIndex)));
          if (sameAsLnKy || overlapsNatalKyInSanFang) {
            overallBounded = Math.min(overallBounded, 3.35);
          }
        }
      }
    }
  }

  // Overall score đồng nhất 100% giữa thang 5.0★ và thang 100 điểm (score100 = round(score * 20), luôn >= 3.0★ = 60đ)
  const overallScore = Math.round(Math.max(3.0, Math.min(4.8, overallBounded)) * 10) / 10;
  const overallStars = overallScore;
  const overallScore100 = Math.round(overallScore * 20);
  const overallTier = getRatingTier(overallScore);
  const deltaScore = Math.round((overallScore - natalScore) * 10) / 10;

  if (activeYunxian) {
    activeYunxian.stars = overallScore;
    activeYunxian.starsText = renderStarsText(overallStars);
    activeYunxian.score100 = overallScore100;
    activeYunxian.tierLabel = overallTier.tierLabel;
    activeYunxian.tierColor = overallTier.color;
    activeYunxian.badgeClass = overallTier.badgeClass;
  }

  const sortedAspects = [...aspects].sort((a, b) => b.stars - a.stars || b.rawScore - a.rawScore);
  const topStrengths = sortedAspects.slice(0, 2).map((a) => ({
    name: a.name,
    icon: a.icon,
    stars: a.stars,
    starsText: a.starsText,
    rotatedFocus: a.rotatedFocus || null,
    summary: a.comment,
  }));

  const lowestAspect = sortedAspects[sortedAspects.length - 1];
  const periodPrefix = isDynamic && activeYunxian?.title ? `Trong ${activeYunxian.title}: ` : '';
  const coreAdvice = `${periodPrefix}Phát huy thế mạnh ở ${sortedAspects[0].name.toLowerCase()} và ${sortedAspects[1].name.toLowerCase()}, đồng thời chú ý chăm lo ${lowestAspect.name.toLowerCase()} để giữ cân bằng trọn vẹn.`;

  const methodologyReasons = buildMethodologyReasons(effectiveResult, mode, overlay, patternInfo);
  const scoreBreakdown = buildScoreBreakdown({
    result: effectiveResult,
    mode,
    overlay,
    patternInfo,
    natalScore,
    overallScore,
    natalPalaceRatings,
    palaceRatings,
  });

  const quickTags = [];
  if (effectiveResult.isThuan !== undefined) {
    quickTags.push(effectiveResult.isThuan ? 'Âm Dương Thuận Lý' : 'Âm Dương Nghịch Lý');
  }
  const menhEl = extractElementFromNapAm(effectiveResult.banMenhNapAm);
  const cucEl = extractElementFromCucName(effectiveResult.cucName);
  if (menhEl && cucEl) {
    const relation = getElementRelation(cucEl, menhEl);
    if (relation) quickTags.push(relation);
  }
  if (effectiveResult.banMenhNapAm) {
    quickTags.push(`Mệnh: ${effectiveResult.banMenhNapAm}`);
  }
  const thanPalace = palates.find((p) => p.isThan);
  if (thanPalace) {
    quickTags.push(`Thân: Cư ${cleanPalaceName(thanPalace.chucNang)}`);
  }
  if (effectiveResult.canLuongStr) {
    quickTags.push(`Cân lượng: ${effectiveResult.canLuongStr}`);
  }

  return {
    overall: {
      score: overallScore,
      stars: overallStars,
      starsText: renderStarsText(overallStars),
      score100: overallScore100,
      natalScore,
      natalStars,
      deltaScore,
      isDynamic,
      mode,
      contextLabel: activeYunxian?.title || 'Bản Mệnh Trọn Đời',
      tierKey: overallTier.tierKey,
      tierLabel: overallTier.tierLabel,
      tierColor: overallTier.color,
      badgeClass: overallTier.badgeClass,
      topStrengths,
      coreAdvice,
      methodologyReasons,
      scoreBreakdown,
    },
    aspects,
    natalAspects,
    palaceRatings,
    activeYunxian,
    quickTags,
  };
}

/**
 * tuviAnnualEngine.js — Công thức tính Tử Vi 12 Tháng & Định danh lá số
 *
 * Kết hợp:
 * - Định danh lá số duy nhất (`buildChartKey`) theo ngày sinh Âm lịch chuẩn + giờ sinh + giới tính + trường phái
 * - Lưu Niên Đẩu Quân (`getLuuNienDauQuanChi`) + Ngũ Hổ Độn Lưu Nguyệt Tứ Hóa (`getLiuYueSiHua`) + Lưu Nguyệt Phụ Tinh (`getLiuYueExtraStars`)
 * - Chấm điểm 4 tầng (Bản Mệnh · Đại Hạn · Lưu Niên · Lưu Nguyệt) + Hiệu ứng Trùng Điệp (Song Lộc, Kỵ Trùng Kỵ, Xung Thái Tuế / Tang Hổ)
 * - Ma trận Luật "Nên Làm" vs "Hạn Chế / Tránh Né" có dẫn chứng sao rõ ràng
 */

import { Lunar, LunarMonth, LunarYear, Solar } from 'lunar-javascript';
import {
  anLaSoTuVi,
  DIA_CHI,
  THIEN_CAN,
  getActiveDaXianForAge,
  getLuuNienDauQuanChi,
  getLiuNianSiHua,
  getLiuYueSiHua,
  getLiuYueExtraStars,
  getLuuNguyetPalaceNames,
  getTamPhuongTuChinh,
} from './tuViEngine.js';
import { solarToLunar, validateLunarDate, validateSolarDate } from './lunarConverter.js';
import { buildChartStarEvaluation, cleanPalaceName, getRatingTier, renderStarsText } from './tuViStarRating.js';

export const ANNUAL_FORMULA_VERSION = 'annual-v1';

export const ANNUAL_SERIES = [
  { id: 'overall', label: 'Tổng Quan', shortLabel: 'Tổng', color: '#f59e0b' },
  { id: 'career', label: 'Sự Nghiệp', shortLabel: 'Sự Nghiệp', color: '#8b5cf6' },
  { id: 'wealth', label: 'Tài Lộc', shortLabel: 'Tài Lộc', color: '#10b981' },
  { id: 'love', label: 'Tình Duyên', shortLabel: 'Tình Duyên', color: '#ec4899' },
  { id: 'health', label: 'Sức Khỏe', shortLabel: 'Sức Khỏe', color: '#06b6d4' },
];

const STEMS_ZH = ['甲', '乙', '丙', '丁', '戊', '己', '庚', '辛', '壬', '癸'];
const BRANCHES_ZH = ['子', '丑', '寅', '卯', '辰', '巳', '午', '未', '申', '酉', '戌', '亥'];

function pad2(n) {
  return String(Math.trunc(Number(n) || 0)).padStart(2, '0');
}

function stripStarName(s) {
  return String(s || '').split('(')[0].trim();
}

function formatSolarDdMm(solarObj) {
  if (!solarObj) return '';
  return `${pad2(solarObj.getDay())}/${pad2(solarObj.getMonth())}`;
}

function formatSolarDdMmYyyy(solarObj) {
  if (!solarObj) return '';
  return `${pad2(solarObj.getDay())}/${pad2(solarObj.getMonth())}/${solarObj.getYear()}`;
}

/**
 * Chuẩn hóa dữ liệu sinh (từ BirthInputForm, SavedProfile, hoặc inputData đã quy đổi)
 * về đầy đủ tọa độ Âm lịch + Can Chi năm sinh + giờ sinh + giới tính cho `anLaSoTuVi`.
 */
export function normalizeBirthInputForAnnual(rawInput = {}) {
  if (!rawInput || typeof rawInput !== 'object') {
    throw new Error('Thiếu thông tin ngày giờ sinh.');
  }

  const gender = rawInput.gender === 0 || rawInput.gender === '0' || rawInput.gender === 'Nữ' || rawInput.gender === 'nu' ? 0 : 1;
  const lunarHourIndex = ((Math.trunc(Number(rawInput.lunarHourIndex ?? rawInput.hourIndex ?? rawInput.hourValue ?? 0)) % 12) + 12) % 12;
  const schoolConfig = rawInput.schoolConfig && typeof rawInput.schoolConfig === 'object' ? rawInput.schoolConfig : undefined;

  // Đã có sẵn lunarYear/lunarMonth/lunarDay + yearCanIndex/yearChiIndex
  if (
    Number.isInteger(rawInput.lunarYear) &&
    Number.isInteger(rawInput.lunarMonth) &&
    Number.isInteger(rawInput.lunarDay)
  ) {
    const lYear = rawInput.lunarYear;
    const lMonth = rawInput.lunarMonth;
    const lDay = rawInput.lunarDay;
    const isLeap = Boolean(rawInput.isLeap || rawInput.isLeapMonth);
    const yearCanIndex = Number.isInteger(rawInput.yearCanIndex)
      ? rawInput.yearCanIndex
      : ((lYear - 4) % 10 + 10) % 10;
    const yearChiIndex = Number.isInteger(rawInput.yearChiIndex)
      ? rawInput.yearChiIndex
      : ((lYear - 4) % 12 + 12) % 12;
    return {
      ...rawInput,
      name: String(rawInput.name || 'Đương số').trim() || 'Đương số',
      gender,
      lunarYear: lYear,
      lunarMonth: lMonth,
      lunarDay: lDay,
      isLeap,
      isLeapMonth: isLeap,
      lunarHourIndex,
      yearCanIndex,
      yearChiIndex,
      ...(schoolConfig ? { schoolConfig } : {}),
    };
  }

  const isLunar = rawInput.calendarType === 'lunar' || rawInput.isLunar === true;
  const day = Math.trunc(Number(rawInput.solarInput?.day ?? rawInput.day));
  const month = Math.trunc(Number(rawInput.solarInput?.month ?? rawInput.month));
  const year = Math.trunc(Number(rawInput.solarInput?.year ?? rawInput.year));

  if (!Number.isInteger(year) || !Number.isInteger(month) || !Number.isInteger(day)) {
    throw new Error('Ngày tháng năm sinh không hợp lệ.');
  }

  if (isLunar) {
    const isLeap = Boolean(rawInput.isLeap || rawInput.isLeapMonth);
    if (!isLeap && !validateLunarDate(year, month, day)) {
      throw new Error('Ngày sinh âm lịch không hợp lệ.');
    }
    const yearCanIndex = ((year - 4) % 10 + 10) % 10;
    const yearChiIndex = ((year - 4) % 12 + 12) % 12;
    return {
      ...rawInput,
      name: String(rawInput.name || 'Đương số').trim() || 'Đương số',
      gender,
      calendarType: 'lunar',
      isLunar: true,
      lunarYear: year,
      lunarMonth: month,
      lunarDay: day,
      isLeap,
      isLeapMonth: isLeap,
      lunarHourIndex,
      yearCanIndex,
      yearChiIndex,
      ...(schoolConfig ? { schoolConfig } : {}),
    };
  }

  if (!validateSolarDate(year, month, day)) {
    throw new Error('Ngày sinh dương lịch không hợp lệ.');
  }
  const converted = solarToLunar(year, month, day);
  return {
    ...rawInput,
    name: String(rawInput.name || 'Đương số').trim() || 'Đương số',
    calendarType: 'solar',
    isLunar: false,
    solarInput: { day, month, year },
    ...converted,
    isLeap: Boolean(converted.isLeap),
    isLeapMonth: Boolean(converted.isLeap),
    lunarHourIndex,
    gender,
    ...(schoolConfig ? { schoolConfig } : {}),
  };
}

/**
 * Tạo khóa định danh lá số duy nhất dựa trên:
 * Ngày sinh Âm lịch chuẩn + Giờ sinh (12 canh giờ) + Giới tính + Trường phái.
 * Ví dụ: "tv1:1996-08-15:h06:g1:v11"
 */
export function buildChartKey(rawInput = {}) {
  const norm = normalizeBirthInputForAnnual(rawInput);
  const leapFlag = norm.isLeap || norm.isLeapMonth ? 'L' : '';
  const schoolVariant = norm.schoolConfig?.gengYearSihua || 'v11';
  const anchorCode = norm.schoolConfig?.liuYueAnchor === 'tieu-han' ? 'th' : 'ltt';
  const schoolCode = anchorCode === 'ltt' ? schoolVariant : `${schoolVariant}_${anchorCode}`;
  return `tv1:${norm.lunarYear}-${pad2(norm.lunarMonth)}-${pad2(norm.lunarDay)}${leapFlag}:h${pad2(norm.lunarHourIndex)}:g${norm.gender}:${schoolCode}`;
}

/**
 * Xác định ngữ cảnh Âm lịch hiện tại (hôm nay là tháng mấy, năm nào Âm lịch) và tháng tiếp theo.
 */
export function getCurrentLunarContext(nowDate = new Date()) {
  const dt = nowDate instanceof Date && !Number.isNaN(nowDate.getTime()) ? nowDate : new Date();
  const sYear = dt.getFullYear();
  const sMonth = dt.getMonth() + 1;
  const sDay = dt.getDate();

  const solar = Solar.fromYmd(sYear, sMonth, sDay);
  const lunar = solar.getLunar();

  const lunarYear = lunar.getYear();
  const rawMonth = lunar.getMonth();
  const isLeapMonth = rawMonth < 0;
  const lunarMonth = Math.abs(rawMonth);
  const lunarDay = lunar.getDay();

  const yStemIdx = ((lunarYear - 4) % 10 + 10) % 10;
  const yBranchIdx = ((lunarYear - 4) % 12 + 12) % 12;
  const yearCanChi = `${THIEN_CAN[yStemIdx]} ${DIA_CHI[yBranchIdx]}`;

  const mStemIdx = Math.max(0, STEMS_ZH.indexOf(lunar.getMonthGan()));
  const mBranchIdx = Math.max(0, BRANCHES_ZH.indexOf(lunar.getMonthZhi()));
  const monthCanChi = `${THIEN_CAN[mStemIdx]} ${DIA_CHI[mBranchIdx]}`;

  const nextMonth =
    lunarMonth >= 12
      ? { lunarYear: lunarYear + 1, lunarMonth: 1 }
      : { lunarYear, lunarMonth: lunarMonth + 1 };

  return {
    solarDateIso: `${sYear}-${pad2(sMonth)}-${pad2(sDay)}`,
    solarDisplay: `${pad2(sDay)}/${pad2(sMonth)}/${sYear}`,
    lunarYear,
    lunarMonth,
    isLeapMonth,
    lunarDay,
    yearCanChi,
    monthCanChi,
    nextMonth,
  };
}

/**
 * Tra khoảng ngày Dương lịch tương ứng với một tháng Âm lịch (và kiểm tra xem năm đó có tháng nhuận trùng không).
 */
export function getLunarMonthSolarRange(lunarYear, lunarMonth) {
  const safeYear = Math.trunc(Number(lunarYear));
  const safeMonth = Math.max(1, Math.min(12, Math.trunc(Number(lunarMonth))));
  try {
    const leapMonthOfYear = LunarYear.fromYear(safeYear).getLeapMonth();
    const monthObj = LunarMonth.fromYm(safeYear, safeMonth);
    const dayCount = monthObj?.getDayCount?.() || 29;
    const startSolar = Lunar.fromYmd(safeYear, safeMonth, 1).getSolar();
    const endSolar = Lunar.fromYmd(safeYear, safeMonth, dayCount).getSolar();

    let leapSolarRangeLabel = null;
    const hasLeapVariant = leapMonthOfYear === safeMonth;
    if (hasLeapVariant) {
      try {
        const leapObj = LunarMonth.fromYm(safeYear, -safeMonth);
        const leapDays = leapObj?.getDayCount?.() || 29;
        const lStart = Lunar.fromYmd(safeYear, -safeMonth, 1).getSolar();
        const lEnd = Lunar.fromYmd(safeYear, -safeMonth, leapDays).getSolar();
        leapSolarRangeLabel = `${formatSolarDdMm(lStart)} – ${formatSolarDdMmYyyy(lEnd)}`;
      } catch {
        leapSolarRangeLabel = null;
      }
    }

    return {
      dayCount,
      solarStartIso: `${startSolar.getYear()}-${pad2(startSolar.getMonth())}-${pad2(startSolar.getDay())}`,
      solarEndIso: `${endSolar.getYear()}-${pad2(endSolar.getMonth())}-${pad2(endSolar.getDay())}`,
      solarRangeLabel: `${formatSolarDdMm(startSolar)} – ${formatSolarDdMmYyyy(endSolar)}`,
      hasLeapVariant,
      leapSolarRangeLabel,
      leapMonthOfYear: leapMonthOfYear || 0,
    };
  } catch {
    return {
      dayCount: 29,
      solarStartIso: null,
      solarEndIso: null,
      solarRangeLabel: `Tháng ${safeMonth} ÂL/${safeYear}`,
      hasLeapVariant: false,
      leapSolarRangeLabel: null,
      leapMonthOfYear: 0,
    };
  }
}

function buildStarPalaceMap(chart) {
  const map = new Map();
  for (const p of chart?.palates || []) {
    const stars = [...(p.chinhTinh || []), ...(p.phuTinh || [])].map(stripStarName);
    const info = {
      chiIndex: p.chiIndex,
      chiName: p.chiName || DIA_CHI[p.chiIndex],
      palaceName: cleanPalaceName(p.chucNang),
      isTuan: Boolean(p.isTuan),
      isTriet: Boolean(p.isTriet),
      stars,
    };
    for (const s of stars) {
      if (!s.startsWith('L.') && !s.startsWith('Hóa ')) {
        map.set(s, info);
      }
    }
  }
  return map;
}

function palaceHasCleanStar(palace, starName) {
  if (!palace || !starName) return false;
  const all = [...(palace.chinhTinh || []), ...(palace.phuTinh || [])];
  return all.some((s) => stripStarName(s) === starName);
}

function extractRotatedPalaceMap(chart, luuNguyetPalaceMap) {
  const out = {};
  for (const p of chart?.palates || []) {
    const rotRole = luuNguyetPalaceMap[p.chiIndex];
    if (rotRole) {
      out[rotRole] = p;
    }
  }
  return out;
}

/**
 * Sinh danh sách "Nên làm" (`shouldDo`) và "Hạn chế / Tránh né" (`avoid`) dựa trên sao Lưu Nguyệt,
 * Lưu Niên Tứ Hóa, phụ tinh tháng và chính/sát tinh tọa thủ tại các cung xoay Lưu Nguyệt.
 */
function buildMonthlyActionGuidance({
  month,
  rotatedPalaces,
  starToPalace,
  liuYueSiHua,
  liuNianSiHua,
  extraStars,
  overlaps,
  overallScore100,
}) {
  const shouldDo = [];
  const avoid = [];
  const seenDo = new Set();
  const seenAvoid = new Set();

  const pushDo = (item) => {
    if (seenDo.has(item.key) || shouldDo.length >= 4) return;
    seenDo.add(item.key);
    shouldDo.push({
      domain: item.domain,
      title: item.title,
      detail: item.detail,
      severity: item.severity || 'normal',
      evidence: item.evidence,
    });
  };

  const pushAvoid = (item) => {
    if (seenAvoid.has(item.key) || avoid.length >= 4) return;
    seenAvoid.add(item.key);
    avoid.push({
      domain: item.domain,
      title: item.title,
      detail: item.detail,
      severity: item.severity || 'medium',
      evidence: item.evidence,
    });
  };

  const lgnMenh = rotatedPalaces['LNg.Mệnh'];
  const lgnTai = rotatedPalaces['LNg.Tài'];
  const lgnQuan = rotatedPalaces['LNg.Quan'];
  const lgnPhuThe = rotatedPalaces['LNg.Phối'];
  const lgnPhuc = rotatedPalaces['LNg.Phúc'];
  const lgnDien = rotatedPalaces['LNg.Điền'];
  const lgnNo = rotatedPalaces['LNg.Nô'];
  const lgnPhuMau = rotatedPalaces['LNg.Phụ'];

  const roleOfChi = (chiIdx) => {
    const match = Object.entries(rotatedPalaces).find(([, p]) => p.chiIndex === chiIdx);
    return match ? match[0] : '';
  };

  const lgnLocInfo = starToPalace.get(liuYueSiHua.transforms.Loc);
  const lgnQuyenInfo = starToPalace.get(liuYueSiHua.transforms.Quyen);
  const lgnKhoaInfo = starToPalace.get(liuYueSiHua.transforms.Khoa);
  const lgnKyInfo = starToPalace.get(liuYueSiHua.transforms.Ky);

  const lgnLocRole = lgnLocInfo ? roleOfChi(lgnLocInfo.chiIndex) : '';
  const lgnQuyenRole = lgnQuyenInfo ? roleOfChi(lgnQuyenInfo.chiIndex) : '';
  const lgnKhoaRole = lgnKhoaInfo ? roleOfChi(lgnKhoaInfo.chiIndex) : '';
  const lgnKyRole = lgnKyInfo ? roleOfChi(lgnKyInfo.chiIndex) : '';
  const locTonRole = roleOfChi(extraStars.locTonChi);
  const thienMaRole = roleOfChi(extraStars.thienMaChi);
  const kinhRole = roleOfChi(extraStars.kinhDuongChi);
  const daRole = roleOfChi(extraStars.daLaChi);

  // 1. Song Lộc / Hóa Lộc kích hoạt Tài - Điền - Quan - Mệnh
  if (overlaps.songLoc) {
    pushDo({
      key: 'song-loc',
      domain: 'Tài lộc',
      title: 'Đẩy mạnh kinh doanh, đàm phán thu nhập & chốt giao dịch',
      detail: 'Cát khí Song Lộc hội tụ giúp dòng tiền và cơ hội thương mại hanh thông hơn bình thường.',
      severity: 'high',
      evidence: `Song Lộc hội chiếu (${liuYueSiHua.transforms.Loc} LNg.Lộc + Lộc Tồn/LN.Lộc)`,
    });
  } else if (['LNg.Tài', 'LNg.Điền', 'LNg.Mệnh', 'LNg.Quan'].includes(lgnLocRole)) {
    pushDo({
      key: 'lng-loc-tai-quan',
      domain: 'Tài chính & Sự nghiệp',
      title: 'Chủ động xúc tiến nguồn thu, ký kết hoặc mở rộng khách hàng',
      detail: `Lưu Nguyệt Hóa Lộc chiếu vào ${lgnLocRole} (${lgnLocInfo?.palaceName}), dễ có lộc từ công việc và giao dịch.`,
      severity: 'high',
      evidence: `LNg.Hóa Lộc (${liuYueSiHua.transforms.Loc}) tại ${lgnLocRole}`,
    });
  } else if (['LNg.Tài', 'LNg.Mệnh', 'LNg.Điền'].includes(locTonRole)) {
    pushDo({
      key: 'lng-locton',
      domain: 'Tài lộc',
      title: 'Tích lũy tài sản, thu hồi công nợ & tối ưu dòng tiền',
      detail: `Lưu Nguyệt Lộc Tồn đóng tại ${locTonRole} mang lại lộc giữ của và nguồn thu ổn định.`,
      severity: 'normal',
      evidence: `LNg.Lộc Tồn tại ${locTonRole} (${DIA_CHI[extraStars.locTonChi]})`,
    });
  }

  // 2. Hóa Quyền / Hóa Khoa kích hoạt Quan - Mệnh - Phúc
  if (['LNg.Quan', 'LNg.Mệnh', 'LNg.Di'].includes(lgnQuyenRole)) {
    pushDo({
      key: 'lng-quyen',
      domain: 'Sự nghiệp',
      title: 'Nhận trọng trách, trình bày đề xuất & khẳng định vị thế',
      detail: `Lưu Nguyệt Hóa Quyền nhập ${lgnQuyenRole}, thuận lợi dẫn dắt đội nhóm và thúc đẩy tiến độ công việc.`,
      severity: 'high',
      evidence: `LNg.Hóa Quyền (${liuYueSiHua.transforms.Quyen}) tại ${lgnQuyenRole}`,
    });
  }
  if (['LNg.Mệnh', 'LNg.Quan', 'LNg.Phúc', 'LNg.Phụ'].includes(lgnKhoaRole)) {
    pushDo({
      key: 'lng-khoa',
      domain: 'Học tập & Danh tiếng',
      title: 'Thi cử, học nâng cao chuyên môn, hoàn tất hồ sơ & gặp quý nhân',
      detail: `Lưu Nguyệt Hóa Khoa tại ${lgnKhoaRole} trợ lực minh mẫn, xử lý êm xuôi giấy tờ và dễ gặp người chỉ dẫn.`,
      severity: 'normal',
      evidence: `LNg.Hóa Khoa (${liuYueSiHua.transforms.Khoa}) tại ${lgnKhoaRole}`,
    });
  }

  // 3. Lưu Nguyệt Thiên Mã tại Mệnh / Di / Quan / Tài
  if (['LNg.Di', 'LNg.Mệnh', 'LNg.Quan', 'LNg.Tài'].includes(thienMaRole)) {
    pushDo({
      key: 'lng-thien-ma',
      domain: 'Dịch chuyển & Giao thương',
      title: 'Công tác, mở rộng thị trường ngoài địa bàn hoặc thay đổi cách làm',
      detail: `Lưu Nguyệt Thiên Mã kích hoạt ${thienMaRole}: đi lại, gặp gỡ đối tác bên ngoài sẽ sinh cơ hội mới.`,
      severity: 'normal',
      evidence: `LNg.Thiên Mã tại ${thienMaRole} (${DIA_CHI[extraStars.thienMaChi]})`,
    });
  }

  // 4. Tình duyên / Đào Hồng Hỷ tại Phu Thê hoặc Mệnh tháng
  const loveStars = ['Hồng Loan', 'Thiên Hỷ', 'Đào Hoa', 'L.Hồng Loan', 'L.Thiên Hỷ'];
  if (loveStars.some((st) => palaceHasCleanStar(lgnPhuThe, st) || palaceHasCleanStar(lgnMenh, st))) {
    pushDo({
      key: 'love-cat',
      domain: 'Tình cảm & Gia đạo',
      title: 'Hâm nóng tình cảm, kết nối đối tác tin cậy & tham gia giao lưu',
      detail: 'Cát tinh hỷ sự chiếu trục Mệnh–Phối tháng này, thuận lợi chia sẻ và gắn kết các mối quan hệ.',
      severity: 'normal',
      evidence: 'Hồng Loan / Thiên Hỷ / Đào Hoa tại LNg.Mệnh hoặc LNg.Phối',
    });
  }

  // ─── CÁC CẢNH BÁO HẠN CHẾ / TRÁNH NÉ ─────────────────────────────────────
  // 1. Kỵ Trùng Kỵ (cảnh báo cao nhất)
  if (overlaps.kyTrungKy) {
    pushAvoid({
      key: 'ky-trung-ky',
      domain: 'Cảnh báo trọng điểm',
      title: 'Tránh quyết định đột ngột, đầu tư tất tay hoặc tranh chấp thẳng mặt',
      detail: `Hai tầng Hóa Kỵ giao xung tại ${lgnKyRole || 'trọng cung'} dễ gây hiểu lầm, trì trệ hoặc hao tổn ngoài dự kiến.`,
      severity: 'high',
      evidence: `Kỵ Trùng Kỵ (${liuYueSiHua.transforms.Ky} LNg.Kỵ trùng/xung ${liuNianSiHua.transforms.Ky} LN.Kỵ)`,
    });
  }

  // 2. LNg.Hóa Kỵ theo cung vị
  if (lgnKyRole === 'LNg.Tài' || lgnKyRole === 'LNg.Điền') {
    pushAvoid({
      key: 'ky-tai-dien',
      domain: 'Tiền bạc & Tài sản',
      title: 'Hạn chế cho vay mượn, đầu tư lướt sóng hoặc mua sắm khoản lớn',
      detail: `Lưu Nguyệt Hóa Kỵ nhập ${lgnKyRole} cảnh báo áp lực dòng tiền hoặc kẹt vốn khi chi tiêu thiếu kiểm tra.`,
      severity: 'high',
      evidence: `LNg.Hóa Kỵ (${liuYueSiHua.transforms.Ky}) tại ${lgnKyRole}`,
    });
  } else if (lgnKyRole === 'LNg.Quan' || lgnKyRole === 'LNg.Phụ') {
    pushAvoid({
      key: 'ky-quan-phu',
      domain: 'Công việc & Pháp lý',
      title: 'Tránh nhảy việc cảm tính, cãi vã cấp trên hoặc ký giấy tờ khi chưa đọc kỹ',
      detail: `Lưu Nguyệt Hóa Kỵ đóng tại ${lgnKyRole} dễ phát sinh vướng mắc thủ tục, sai sót văn bản hoặc áp lực KPI.`,
      severity: 'high',
      evidence: `LNg.Hóa Kỵ (${liuYueSiHua.transforms.Ky}) tại ${lgnKyRole}`,
    });
  } else if (lgnKyRole === 'LNg.Tật' || lgnKyRole === 'LNg.Mệnh') {
    pushAvoid({
      key: 'ky-tat-menh',
      domain: 'Sức khỏe & Tâm lý',
      title: 'Không nên thức khuya, làm việc quá sức hoặc ôm đồm nhiều việc cùng lúc',
      detail: `Lưu Nguyệt Hóa Kỵ chiếu ${lgnKyRole} làm dễ suy nhược, mất ngủ hoặc tự tạo áp lực tinh thần.`,
      severity: 'high',
      evidence: `LNg.Hóa Kỵ (${liuYueSiHua.transforms.Ky}) tại ${lgnKyRole}`,
    });
  } else if (lgnKyRole === 'LNg.Phối' || lgnKyRole === 'LNg.Nô' || lgnKyRole === 'LNg.Huynh') {
    pushAvoid({
      key: 'ky-phoi-no',
      domain: 'Quan hệ & Hợp tác',
      title: 'Tránh lời nói nóng vội gây rạn nứt tình cảm; thận trọng khi hùn hạp làm ăn',
      detail: `Lưu Nguyệt Hóa Kỵ tại ${lgnKyRole} dễ gây nghi kỵ, bất đồng quan điểm với bạn đời hoặc cộng sự.`,
      severity: 'medium',
      evidence: `LNg.Hóa Kỵ (${liuYueSiHua.transforms.Ky}) tại ${lgnKyRole}`,
    });
  } else if (lgnKyRole === 'LNg.Di' || lgnKyRole === 'LNg.Phúc') {
    pushAvoid({
      key: 'ky-di-phuc',
      domain: 'Đi lại & Tinh thần',
      title: 'Hạn chế đi xa thiếu chuẩn bị và tránh suy nghĩ tiêu cực kéo dài',
      detail: `Lưu Nguyệt Hóa Kỵ tại ${lgnKyRole} nhắc giữ hòa khí nơi đông người và kiểm tra kỹ lịch trình di chuyển.`,
      severity: 'medium',
      evidence: `LNg.Hóa Kỵ (${liuYueSiHua.transforms.Ky}) tại ${lgnKyRole}`,
    });
  }

  // 3. LNg.Kình Dương / LNg.Đà La / Tang Hổ
  if (['LNg.Mệnh', 'LNg.Tật', 'LNg.Di', 'LNg.Quan'].includes(kinhRole) || ['LNg.Mệnh', 'LNg.Tật', 'LNg.Quan'].includes(daRole)) {
    const satTarget = ['LNg.Mệnh', 'LNg.Tật', 'LNg.Di', 'LNg.Quan'].includes(kinhRole) ? `LNg.Kình Dương tại ${kinhRole}` : `LNg.Đà La tại ${daRole}`;
    pushAvoid({
      key: 'lng-kinh-da',
      domain: 'An toàn & Tiến độ',
      title: 'Tránh nóng vội va chạm, chú ý an toàn giao thông và kiểm tra kỹ vật sắc nhọn/máy móc',
      detail: 'Kình/Đà Lưu Nguyệt kích hoạt dễ tạo xung đột bất ngờ hoặc trì hoãn kế hoạch nếu xử lý hấp tấp.',
      severity: 'medium',
      evidence: satTarget,
    });
  }

  if (overlaps.thaiTueTangHoClash) {
    pushAvoid({
      key: 'tang-ho-clash',
      domain: 'Sức khỏe & Tinh thần',
      title: 'Hạn chế mạo hiểm thể chất, tránh bỏ qua dấu hiệu mệt mỏi của cơ thể',
      detail: 'Trục Lưu Nguyệt gặp Tang Môn / Bạch Hổ lưu niên: nên ưu tiên nghỉ ngơi, khám định kỳ và giữ bình tĩnh.',
      severity: 'medium',
      evidence: 'LNg.Mệnh trùng/xung L.Tang Môn hoặc L.Bạch Hổ',
    });
  }

  // 4. Không Kiếp / Thiên Hình / Đại Hao tại Tài-Quan-Mệnh tháng
  const khongKiepPresent = [lgnMenh, lgnTai, lgnQuan].some(
    (p) => palaceHasCleanStar(p, 'Địa Không') || palaceHasCleanStar(p, 'Địa Kiếp'),
  );
  if (khongKiepPresent) {
    pushAvoid({
      key: 'khong-kiep',
      domain: 'Quản trị rủi ro',
      title: 'Không nên vay mượn đòn bẩy cao hay đặt cược vào dự án thiếu pháp lý rõ ràng',
      detail: 'Không/Kiếp đóng trong tam cung Mệnh–Tài–Quan tháng này dễ gây biến động nhanh, được nhanh mất nhanh.',
      severity: 'medium',
      evidence: 'Địa Không / Địa Kiếp hiện diện tại trục LNg.Mệnh–Tài–Quan',
    });
  }

  // Fallback tối thiểu để mọi tháng đều có đủ 2 gợi ý Nên làm & 2 gợi ý Hạn chế
  if (shouldDo.length < 2) {
    if (overallScore100 >= 75) {
      pushDo({
        key: 'fallback-good-1',
        domain: 'Kế hoạch tháng',
        title: `Triển khai các mục tiêu trọng tâm tháng ${month} Âm lịch theo đúng lộ trình`,
        detail: `Cung LNg.Mệnh tại ${lgnMenh?.chiName} (${cleanPalaceName(lgnMenh?.chucNang)}) có nền cát khí ổn định để thúc đẩy việc đã chuẩn bị.`,
        severity: 'normal',
        evidence: `LNg.Mệnh cư ${lgnMenh?.chiName} (${cleanPalaceName(lgnMenh?.chucNang)})`,
      });
    } else {
      pushDo({
        key: 'fallback-steady-1',
        domain: 'Tích lũy nội lực',
        title: 'Ưu tiên hoàn thiện việc đang dang dở, sắp xếp lại quy trình & nâng cao kỹ năng',
        detail: `Tháng ${month} phù hợp củng cố nền tảng tại cung ${cleanPalaceName(lgnMenh?.chucNang)} hơn là dàn trải.`,
        severity: 'normal',
        evidence: `LNg.Mệnh cư ${lgnMenh?.chiName} (${cleanPalaceName(lgnMenh?.chucNang)})`,
      });
    }
    pushDo({
      key: 'fallback-health-2',
      domain: 'Cân bằng thân tâm',
      title: 'Duy trì nhịp sinh hoạt điều độ, kiểm tra định kỳ tài chính cá nhân & giữ hòa khí',
      detail: 'Tạo bước đệm vững vàng cho tháng kế tiếp bằng kỷ luật công việc và nghỉ ngơi hợp lý.',
      severity: 'normal',
      evidence: `Trục LNg.Phúc (${lgnPhuc?.chiName || '—'}) & LNg.Điền (${lgnDien?.chiName || '—'})`,
    });
  }

  if (avoid.length < 2) {
    pushAvoid({
      key: 'fallback-avoid-1',
      domain: 'Chi tiêu & Cam kết',
      title: 'Tránh cam kết tài chính vượt khả năng dự phòng hoặc quyết định theo cảm xúc nhất thời',
      detail: `Giữ biên độ an toàn tại cung ${cleanPalaceName(lgnTai?.chucNang)} giúp tránh áp lực cuối tháng.`,
      severity: 'normal',
      evidence: `LNg.Tài cư ${lgnTai?.chiName || '—'}`,
    });
    pushAvoid({
      key: 'fallback-avoid-2',
      domain: 'Giao tiếp',
      title: 'Hạn chế chia sẻ kế hoạch chưa chín muồi hoặc tranh luận hơn thua chuyện nhỏ',
      detail: 'Giữ kín chiến lược và kiểm chứng thông tin kỹ trước khi phối hợp.',
      severity: 'normal',
      evidence: `Trục LNg.Nô (${lgnNo?.chiName || '—'}) – LNg.Phụ (${lgnPhuMau?.chiName || '—'})`,
    });
  }

  return { shouldDo, avoid };
}

/**
 * Tính toàn bộ dự báo Tử Vi 12 Tháng Âm Lịch cho một năm xem (`targetYear`).
 */
export function buildAnnual12MonthForecast(rawInput, targetYear, options = {}) {
  const norm = normalizeBirthInputForAnnual(rawInput);
  const yearNum = Math.trunc(Number(targetYear));
  if (!Number.isInteger(yearNum) || yearNum < norm.lunarYear || yearNum > 2150) {
    throw new Error(`Năm xem (${targetYear}) phải từ năm sinh âm lịch (${norm.lunarYear}) trở đi.`);
  }

  const chartKey = buildChartKey(norm);
  const viewYearCanIndex = ((yearNum - 4) % 10 + 10) % 10;
  const viewYearChiIndex = ((yearNum - 4) % 12 + 12) % 12;
  const yearCanChi = `${THIEN_CAN[viewYearCanIndex]} ${DIA_CHI[viewYearChiIndex]}`;
  const age = yearNum - norm.lunarYear + 1;

  const annualChart = anLaSoTuVi({
    ...norm,
    viewYear: yearNum,
    namXem: yearNum,
    viewYearCanIndex,
    viewYearChiIndex,
  });

  const palates = annualChart.palates || [];
  const starToPalace = buildStarPalaceMap(annualChart);
  const activeDaXian = getActiveDaXianForAge(annualChart, age);
  const liuNianSiHua = getLiuNianSiHua(yearNum, norm.schoolConfig);

  const tieuHanChiIndex = annualChart.tieuHanCung ? DIA_CHI.indexOf(annualChart.tieuHanCung) : -1;
  const anchorMode = norm.schoolConfig?.liuYueAnchor || 'luu-thai-tue';
  const douJunChi = getLuuNienDauQuanChi({
    yearBranchIndex: viewYearChiIndex,
    tieuHanChiIndex: tieuHanChiIndex >= 0 ? tieuHanChiIndex : null,
    birthLunarMonth: norm.lunarMonth,
    birthHourIndex: norm.lunarHourIndex,
    anchor: anchorMode,
  });

  // Đánh giá Lưu Niên làm mốc tham khảo năm
  const annualEval = buildChartStarEvaluation(annualChart, norm, {
    mode: 'liunian',
    viewYear: yearNum,
    daXianChiIndex: activeDaXian?.chiIndex ?? null,
  });

  // Các sao Lưu Niên trọng yếu để xét trùng điệp theo tháng
  const lnLocInfo = starToPalace.get(liuNianSiHua.transforms.Loc);
  const lnKyInfo = starToPalace.get(liuNianSiHua.transforms.Ky);
  const bmLocPalace = palates.find((p) => (p.phuTinh || []).some((s) => stripStarName(s) === 'Hóa Lộc'));
  const bmKyPalace = palates.find((p) => (p.phuTinh || []).some((s) => stripStarName(s) === 'Hóa Kỵ'));

  let leapMonthNumber = 0;
  try {
    leapMonthNumber = LunarYear.fromYear(yearNum).getLeapMonth() || 0;
  } catch {
    leapMonthNumber = 0;
  }

  const rawMonthEntries = [];
  for (let m = 1; m <= 12; m++) {
    const monthPalaceChi = (douJunChi + (m - 1)) % 12;
    const liuYueSiHua = getLiuYueSiHua(
      viewYearCanIndex,
      m,
      {
        birthLunarMonth: norm.lunarMonth,
        birthHourIndex: norm.lunarHourIndex,
        yearBranchIndex: viewYearChiIndex,
        tieuHanChiIndex: tieuHanChiIndex >= 0 ? tieuHanChiIndex : null,
      },
      norm.schoolConfig,
    );
    const extraStars = getLiuYueExtraStars(liuYueSiHua.stemIndex, liuYueSiHua.nguyetKienBranchIndex);
    const luuNguyetPalaceMap = getLuuNguyetPalaceNames(monthPalaceChi);
    const rotatedPalaces = extractRotatedPalaceMap(annualChart, luuNguyetPalaceMap);

    const monthEval = buildChartStarEvaluation(annualChart, norm, {
      mode: 'liuyue',
      viewYear: yearNum,
      lunarMonth: m,
      daXianChiIndex: activeDaXian?.chiIndex ?? null,
    });

    const aspectMap = Object.fromEntries((monthEval?.aspects || []).map((a) => [a.id, a]));
    const palaceRatings = monthEval?.palaceRatings || [];
    const ratingByChi = new Map(palaceRatings.map((r) => [r.chiIndex, r.rawScore]));

    const lgnMenhPalace = rotatedPalaces['LNg.Mệnh'] || palates.find((p) => p.chiIndex === monthPalaceChi);
    const lgnQuanPalace = rotatedPalaces['LNg.Quan'];
    const lgnTaiPalace = rotatedPalaces['LNg.Tài'];
    const lgnTatPalace = rotatedPalaces['LNg.Tật'];
    const lgnPhuThePalace = rotatedPalaces['LNg.Phối'];
    const lgnDiPalace = rotatedPalaces['LNg.Di'];

    const lgnLocInfo = starToPalace.get(liuYueSiHua.transforms.Loc);
    const lgnQuyenInfo = starToPalace.get(liuYueSiHua.transforms.Quyen);
    const lgnKhoaInfo = starToPalace.get(liuYueSiHua.transforms.Khoa);
    const lgnKyInfo = starToPalace.get(liuYueSiHua.transforms.Ky);

    const lgnMenhSanFang = new Set(getTamPhuongTuChinh(monthPalaceChi).allSanFangBranches);
    const coreMonthlyBranches = new Set(
      [
        monthPalaceChi,
        lgnQuanPalace?.chiIndex,
        lgnTaiPalace?.chiIndex,
        lgnTatPalace?.chiIndex,
        lgnPhuThePalace?.chiIndex,
        lgnDiPalace?.chiIndex,
      ].filter((v) => v !== undefined),
    );
    const lgnLocInMenhSanFang = Boolean(lgnLocInfo && lgnMenhSanFang.has(lgnLocInfo.chiIndex));
    const lgnLocSanFang = lgnLocInfo ? new Set(getTamPhuongTuChinh(lgnLocInfo.chiIndex).allSanFangBranches) : new Set();

    // Song Lộc chỉ tính khi LNg.Hóa Lộc nhập Tam Phương Tứ Chính của LNg.Mệnh và hội thêm Lộc khác trong Tam Phương
    const songLoc = Boolean(
      lgnLocInMenhSanFang &&
        ((lnLocInfo && lgnLocSanFang.has(lnLocInfo.chiIndex)) ||
          (bmLocPalace && lgnLocSanFang.has(bmLocPalace.chiIndex)) ||
          lgnLocSanFang.has(extraStars.locTonChi)),
    );

    const kySameOrOpp = (aChi, bChi) =>
      aChi !== undefined && bChi !== undefined && (aChi === bChi || (aChi + 6) % 12 === bChi);
    const lgnKyInCore = Boolean(lgnKyInfo && coreMonthlyBranches.has(lgnKyInfo.chiIndex));

    // Kỵ Trùng Kỵ chỉ kích hoạt khi LNg.Kỵ nhập cung trọng yếu tháng và trực xung/đồng cung với LN.Kỵ hoặc BM.Kỵ
    const kyTrungKy = Boolean(
      lgnKyInCore &&
        ((lnKyInfo && kySameOrOpp(lgnKyInfo.chiIndex, lnKyInfo.chiIndex)) ||
          (bmKyPalace && kySameOrOpp(lgnKyInfo.chiIndex, bmKyPalace.chiIndex)) ||
          (lnKyInfo && kySameOrOpp(monthPalaceChi, lnKyInfo.chiIndex))),
    );

    const tangMonChi = (viewYearChiIndex + 2) % 12;
    const bachHoChi = (viewYearChiIndex + 8) % 12;
    const thaiTueTangHoClash =
      monthPalaceChi === tangMonChi ||
      monthPalaceChi === bachHoChi ||
      (monthPalaceChi + 6) % 12 === tangMonChi ||
      (monthPalaceChi + 6) % 12 === bachHoChi;

    const khongKiepInMenh =
      palaceHasCleanStar(lgnMenhPalace, 'Địa Không') || palaceHasCleanStar(lgnMenhPalace, 'Địa Kiếp');

    const getRotRaw = (pal) => (pal ? (ratingByChi.get(pal.chiIndex) ?? 3.0) : 3.0);
    const rawEnergyBase =
      getRotRaw(lgnMenhPalace) * 0.32 +
      getRotRaw(lgnQuanPalace) * 0.20 +
      getRotRaw(lgnTaiPalace) * 0.20 +
      getRotRaw(lgnTatPalace) * 0.14 +
      getRotRaw(lgnPhuThePalace) * 0.07 +
      getRotRaw(lgnDiPalace) * 0.07;

    let energyModifier = 0;
    if (lgnLocInMenhSanFang) energyModifier += 0.32;
    if (lgnQuyenInfo && lgnMenhSanFang.has(lgnQuyenInfo.chiIndex)) energyModifier += 0.20;
    if (lgnKhoaInfo && lgnMenhSanFang.has(lgnKhoaInfo.chiIndex)) energyModifier += 0.18;
    if (lgnMenhSanFang.has(extraStars.locTonChi)) energyModifier += 0.18;
    if (lgnMenhSanFang.has(extraStars.thienMaChi)) energyModifier += 0.12;
    if (songLoc) energyModifier += 0.38;

    if (lgnKyInCore) energyModifier -= 0.35;
    if (kyTrungKy) energyModifier -= 0.72;
    if (thaiTueTangHoClash) energyModifier -= 0.26;
    if (khongKiepInMenh) energyModifier -= 0.30;
    if (extraStars.kinhDuongChi === monthPalaceChi || extraStars.daLaChi === monthPalaceChi) {
      energyModifier -= 0.28;
    }

    const rawEnergy = rawEnergyBase + energyModifier;
    rawMonthEntries.push({
      m,
      monthPalaceChi,
      liuYueSiHua,
      extraStars,
      rotatedPalaces,
      aspectMap,
      lgnMenhPalace,
      lgnLocInfo,
      lgnQuyenInfo,
      lgnKhoaInfo,
      lgnKyInfo,
      lgnKyInCore,
      khongKiepInMenh,
      songLoc,
      kyTrungKy,
      thaiTueTangHoClash,
      rawEnergy,
    });
  }

  // Pass 2: Chuẩn hóa độ lệch giữa 12 tháng để phân hóa rõ Cát (≥75đ), Bình hòa (55–74đ), Hung (<55đ)
  const energyMean = rawMonthEntries.reduce((s, e) => s + e.rawEnergy, 0) / 12;
  const energyVariance =
    rawMonthEntries.reduce((s, e) => s + (e.rawEnergy - energyMean) ** 2, 0) / 12;
  const energyStd = Math.max(0.22, Math.sqrt(energyVariance));
  const annualBaselineRaw =
    (annualEval?.overall?.score ?? 3.4);
  const yearAnchor = Math.max(60, Math.min(70, 62 + (annualBaselineRaw - 3.2) * 5));

  const months = [];
  for (const entry of rawMonthEntries) {
    const {
      m,
      monthPalaceChi,
      liuYueSiHua,
      extraStars,
      rotatedPalaces,
      aspectMap,
      lgnMenhPalace,
      lgnLocInfo,
      lgnKyInfo,
      lgnKyInCore,
      khongKiepInMenh,
      songLoc,
      kyTrungKy,
      thaiTueTangHoClash,
      rawEnergy,
    } = entry;

    const zDelta = ((rawEnergy - energyMean) / energyStd) * 14;
    let triggerShift = 0;
    if (songLoc) triggerShift += 8;
    if (kyTrungKy) triggerShift -= 16;
    else if (lgnKyInCore) triggerShift -= 5;
    if (thaiTueTangHoClash) triggerShift -= 5;
    if (khongKiepInMenh) triggerShift -= 5;

    let overallScore100 = Math.round(yearAnchor + zDelta + triggerShift);
    overallScore100 = Math.max(28, Math.min(96, overallScore100));
    if (kyTrungKy) {
      overallScore100 = Math.min(overallScore100, 52);
    }

    const scaleAxis = (baseRaw, axisBonus = 0) => {
      const axisOffset = (Number(baseRaw || 3.2) - 3.4) * 18;
      const val = Math.round(overallScore100 + axisOffset * 0.45 + axisBonus);
      return Math.max(25, Math.min(98, val));
    };

    const careerScore = scaleAxis(
      aspectMap.career?.rawScore,
      (lgnLocInfo && lgnLocInfo.chiIndex === rotatedPalaces['LNg.Quan']?.chiIndex ? 8 : 0) -
        (lgnKyInfo && lgnKyInfo.chiIndex === rotatedPalaces['LNg.Quan']?.chiIndex ? 12 : 0),
    );
    const wealthScore = scaleAxis(
      aspectMap.wealth?.rawScore,
      (songLoc ? 10 : 0) +
        (extraStars.locTonChi === rotatedPalaces['LNg.Tài']?.chiIndex ? 8 : 0) -
        (lgnKyInfo && lgnKyInfo.chiIndex === rotatedPalaces['LNg.Tài']?.chiIndex ? 14 : 0),
    );
    const loveScore = scaleAxis(
      aspectMap.love?.rawScore,
      -(lgnKyInfo && lgnKyInfo.chiIndex === rotatedPalaces['LNg.Phối']?.chiIndex ? 12 : 0),
    );
    const healthScore = scaleAxis(
      aspectMap.health?.rawScore,
      -(thaiTueTangHoClash ? 8 : 0) -
        (extraStars.kinhDuongChi === rotatedPalaces['LNg.Tật']?.chiIndex ? 8 : 0) -
        (lgnKyInfo && lgnKyInfo.chiIndex === rotatedPalaces['LNg.Tật']?.chiIndex ? 12 : 0),
    );
    const socialScore = scaleAxis(
      aspectMap.social?.rawScore,
      (extraStars.thienMaChi === rotatedPalaces['LNg.Di']?.chiIndex ? 7 : 0) -
        (lgnKyInfo && lgnKyInfo.chiIndex === rotatedPalaces['LNg.Di']?.chiIndex ? 10 : 0),
    );

    const overallStars = Math.max(1.4, Math.min(4.9, Math.round((overallScore100 / 20) * 10) / 10));

    let posture = 'steady';
    let postureLabel = '⚖️ Bình hòa · Giữ nhịp';
    let tier = {
      tierKey: 'binh-hoa',
      tierLabel: 'Bình Hòa',
      color: '#d97706',
      badgeClass: 'tier-binh-hoa',
    };
    if (overallScore100 >= 75) {
      posture = 'expand';
      postureLabel = '🚀 Cát · Thuận lợi mở rộng';
      tier =
        overallScore100 >= 86
          ? { tierKey: 'thuong-cat', tierLabel: 'Thượng Cát', color: '#059669', badgeClass: 'tier-thuong-cat' }
          : { tierKey: 'cat-loi', tierLabel: 'Cát Lợi', color: '#10b981', badgeClass: 'tier-cat-loi' };
    } else if (overallScore100 < 55) {
      posture = 'defend';
      postureLabel = '🛡️ Hung · Hạn chế / Phòng thủ';
      tier = {
        tierKey: 'can-luu-y',
        tierLabel: overallScore100 < 45 ? 'Hung · Đại Kỵ' : 'Hung · Cần Lưu Ý',
        color: '#dc2626',
        badgeClass: 'tier-can-luu-y',
      };
    }

    const overlaps = {
      songLoc,
      kyTrungKy,
      thaiTueTangHoClash,
    };

    const guidance = buildMonthlyActionGuidance({
      month: m,
      rotatedPalaces,
      starToPalace,
      liuYueSiHua,
      liuNianSiHua,
      extraStars,
      overlaps,
      overallScore100,
    });

    const solarInfo = getLunarMonthSolarRange(yearNum, m);
    const monthCanChi = `${liuYueSiHua.stemName} ${DIA_CHI[liuYueSiHua.nguyetKienBranchIndex]}`;

    months.push({
      month: m,
      label: `Tháng ${m}`,
      lunarLabel: `Tháng ${m} Âm lịch`,
      canChiMonth: monthCanChi,
      palaceChiIndex: monthPalaceChi,
      palaceChiName: DIA_CHI[monthPalaceChi],
      natalPalaceRole: cleanPalaceName(lgnMenhPalace?.chucNang),
      solarRangeLabel: solarInfo.solarRangeLabel,
      solarStartIso: solarInfo.solarStartIso,
      solarEndIso: solarInfo.solarEndIso,
      hasLeapVariant: solarInfo.hasLeapVariant,
      leapSolarRangeLabel: solarInfo.leapSolarRangeLabel,
      scores100: {
        overall: overallScore100,
        career: careerScore,
        wealth: wealthScore,
        love: loveScore,
        health: healthScore,
        social: socialScore,
      },
      ratings: {
        overall: overallStars,
        career: Math.round((careerScore / 20) * 10) / 10,
        wealth: Math.round((wealthScore / 20) * 10) / 10,
        love: Math.round((loveScore / 20) * 10) / 10,
        health: Math.round((healthScore / 20) * 10) / 10,
        social: Math.round((socialScore / 20) * 10) / 10,
      },
      starsText: renderStarsText(Math.round(overallStars * 2) / 2),
      tierKey: tier.tierKey,
      tierLabel: tier.tierLabel,
      tierColor: tier.color,
      badgeClass: tier.badgeClass,
      posture,
      postureLabel,
      activeSihua: {
        Loc: {
          star: liuYueSiHua.transforms.Loc,
          palaceChiName: lgnLocInfo?.chiName || '—',
          natalPalace: lgnLocInfo?.palaceName || '—',
        },
        Quyen: {
          star: liuYueSiHua.transforms.Quyen,
          palaceChiName: starToPalace.get(liuYueSiHua.transforms.Quyen)?.chiName || '—',
          natalPalace: starToPalace.get(liuYueSiHua.transforms.Quyen)?.palaceName || '—',
        },
        Khoa: {
          star: liuYueSiHua.transforms.Khoa,
          palaceChiName: starToPalace.get(liuYueSiHua.transforms.Khoa)?.chiName || '—',
          natalPalace: starToPalace.get(liuYueSiHua.transforms.Khoa)?.palaceName || '—',
        },
        Ky: {
          star: liuYueSiHua.transforms.Ky,
          palaceChiName: lgnKyInfo?.chiName || '—',
          natalPalace: lgnKyInfo?.palaceName || '—',
        },
      },
      extraStars: {
        locTonChiName: DIA_CHI[extraStars.locTonChi],
        kinhDuongChiName: DIA_CHI[extraStars.kinhDuongChi],
        daLaChiName: DIA_CHI[extraStars.daLaChi],
        thienMaChiName: DIA_CHI[extraStars.thienMaChi],
      },
      overlaps,
      shouldDo: guidance.shouldDo,
      avoid: guidance.avoid,
    });
  }

  const avgScore100 = Math.round(months.reduce((sum, item) => sum + item.scores100.overall, 0) / 12);
  const annualStars = Math.round((avgScore100 / 20) * 10) / 10;
  const annualHalfStars = Math.round((avgScore100 / 20) * 2) / 2;
  const annualTier = getRatingTier(annualHalfStars);
  let annualPosture = 'steady';
  let annualPostureLabel = '⚖️ Năm Bình Hòa & Tích Lũy';
  if (avgScore100 >= 75) {
    annualPosture = 'expand';
    annualPostureLabel = '🚀 Năm Cát Lợi Mở Rộng';
  } else if (avgScore100 < 55) {
    annualPosture = 'defend';
    annualPostureLabel = '🛡️ Năm Hung · Thận Trọng & Phòng Thủ';
  }

  const rankedByScore = [...months].sort((a, b) => b.scores100.overall - a.scores100.overall || a.month - b.month);
  const topMonths = rankedByScore.slice(0, 3);
  const cautionMonths = [...rankedByScore].reverse().slice(0, 3);

  const luuThaiTuePalace = palates.find((p) => p.chiIndex === viewYearChiIndex);

  return {
    formulaVersion: ANNUAL_FORMULA_VERSION,
    chartKey,
    targetYear: yearNum,
    yearCanChi,
    age,
    birthProfile: {
      name: norm.name,
      gender: norm.gender,
      calendarType: norm.calendarType || (norm.isLunar ? 'lunar' : 'solar'),
      lunarYear: norm.lunarYear,
      lunarMonth: norm.lunarMonth,
      lunarDay: norm.lunarDay,
      isLeapMonth: Boolean(norm.isLeap || norm.isLeapMonth),
      lunarHourIndex: norm.lunarHourIndex,
      hourBranch: DIA_CHI[norm.lunarHourIndex],
      solarInput: norm.solarInput || null,
      schoolConfig: norm.schoolConfig || null,
    },
    tieuHanCung: annualChart.tieuHanCung || '',
    luuThaiTueCung: `${DIA_CHI[viewYearChiIndex]} (${cleanPalaceName(luuThaiTuePalace?.chucNang)})`,
    douJunChiIndex: douJunChi,
    douJunChiName: DIA_CHI[douJunChi],
    activeDaXian: activeDaXian
      ? {
          label: activeDaXian.label,
          chiName: activeDaXian.chiName,
          natalChucNang: activeDaXian.natalChucNang,
          startAge: activeDaXian.startAge,
          endAge: activeDaXian.endAge,
        }
      : null,
    liuNianSihua: {
      Loc: { star: liuNianSiHua.transforms.Loc, palace: lnLocInfo?.palaceName || '—', chiName: lnLocInfo?.chiName || '' },
      Quyen: { star: liuNianSiHua.transforms.Quyen, palace: starToPalace.get(liuNianSiHua.transforms.Quyen)?.palaceName || '—' },
      Khoa: { star: liuNianSiHua.transforms.Khoa, palace: starToPalace.get(liuNianSiHua.transforms.Khoa)?.palaceName || '—' },
      Ky: { star: liuNianSiHua.transforms.Ky, palace: lnKyInfo?.palaceName || '—', chiName: lnKyInfo?.chiName || '' },
    },
    annualBaselineScore100: annualEval?.overall?.score100 ?? avgScore100,
    annualOverallScore100: avgScore100,
    annualOverallStars: annualStars,
    annualStarsText: renderStarsText(annualHalfStars),
    annualTier,
    annualPosture,
    annualPostureLabel,
    leapMonthNumber,
    topMonths,
    cautionMonths,
    months,
    generatedAt: options.generatedAt || new Date().toISOString(),
  };
}

/**
 * Xây dựng cặp tiêu điểm "Tháng Hiện Tại & Tháng Tiếp Theo" (tự động nối Tháng 12 -> Tháng 1 năm sau).
 */
export function buildSpotlightPair(rawInput, nowDate = new Date()) {
  const currentLunar = getCurrentLunarContext(nowDate);
  const currentYearForecast = buildAnnual12MonthForecast(rawInput, currentLunar.lunarYear);
  const currentMonthData =
    currentYearForecast.months.find((m) => m.month === currentLunar.lunarMonth) || currentYearForecast.months[0];

  const nextMonthCrossesYear = currentLunar.nextMonth.lunarYear !== currentLunar.lunarYear;
  const nextYearForecast = nextMonthCrossesYear
    ? buildAnnual12MonthForecast(rawInput, currentLunar.nextMonth.lunarYear)
    : currentYearForecast;
  const nextMonthData =
    nextYearForecast.months.find((m) => m.month === currentLunar.nextMonth.lunarMonth) || nextYearForecast.months[0];

  return {
    currentLunar,
    currentYearForecast,
    currentMonthData,
    nextMonthData,
    nextMonthCrossesYear,
    nextYearForecast,
  };
}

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
  getLiuNianSiHua,
  getLuuNienDauQuanChi,
  getLiuYueExtraStars,
  getChartDaXianList,
  getActiveDaXianForAge,
  buildYunxianOverlay,
} from './tuViEngine.js';
import { solarToLunar, validateLunarDate, validateSolarDate } from './lunarConverter.js';
import {
  cleanPalaceName,
  buildChartStarEvaluation,
  getRatingTier,
  renderStarsText,
} from './tuViStarRating.js';

export const ANNUAL_FORMULA_VERSION = 'annual-v4';

const PALACE_TO_HUMAN_DOMAIN = {
  Mệnh: 'Định hướng bản thân',
  'Phụ Mẫu': 'Gia đình & Người thân',
  'Phúc Đức': 'Tinh thần & Phúc khí',
  'Điền Trạch': 'Nhà cửa & Tích lũy',
  'Quan Lộc': 'Công việc & Sự nghiệp',
  'Nô Bộc': 'Quan hệ & Cộng sự',
  'Thiên Di': 'Mở rộng & Di chuyển',
  'Tật Ách': 'Sức khỏe & Nghỉ ngơi',
  'Tài Bạch': 'Tài chính & Dòng tiền',
  'Tử Tức': 'Con cái & Sáng tạo',
  'Phu Thê': 'Tình cảm & Gia đạo',
  'Huynh Đệ': 'Anh em & Bạn bè',
};

const ROTATED_ROLE_HUMAN = {
  'LNg.Mệnh': 'cung chủ tháng',
  'LNg.Phụ': 'cung Phụ Mẫu tháng',
  'LNg.Phúc': 'cung Phúc Đức tháng',
  'LNg.Điền': 'cung Điền Trạch tháng',
  'LNg.Quan': 'cung Quan Lộc tháng',
  'LNg.Nô': 'cung Nô Bộc tháng',
  'LNg.Di': 'cung Thiên Di tháng',
  'LNg.Tật': 'cung Tật Ách tháng',
  'LNg.Tài': 'cung Tài Bạch tháng',
  'LNg.Tử': 'cung Tử Tức tháng',
  'LNg.Phối': 'cung Phu Thê tháng',
  'LNg.Huynh': 'cung Huynh Đệ tháng',
};

function humanizeRotatedRole(role) {
  return ROTATED_ROLE_HUMAN[role] || String(role || '').replace(/^LNg\./, '');
}

function getHumanFocusDomain(palaceRole) {
  const clean = cleanPalaceName(palaceRole);
  return PALACE_TO_HUMAN_DOMAIN[clean] || clean || 'Tổng quan vận trình';
}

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

function palaceHasCleanStar(palace, starName) {
  if (!palace || !starName) return false;
  const all = [...(palace.chinhTinh || []), ...(palace.phuTinh || [])];
  return all.some((s) => stripStarName(s) === starName);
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
      evidence: `Song Lộc hội chiếu (Hóa Lộc tháng tại sao ${liuYueSiHua.transforms.Loc} cùng Lộc Tồn)`,
    });
  } else if (['LNg.Tài', 'LNg.Điền', 'LNg.Mệnh', 'LNg.Quan'].includes(lgnLocRole)) {
    const locHuman = humanizeRotatedRole(lgnLocRole);
    pushDo({
      key: 'lng-loc-tai-quan',
      domain: 'Tài chính & Sự nghiệp',
      title: 'Chủ động xúc tiến nguồn thu, ký kết hoặc mở rộng khách hàng',
      detail: `Sao Hóa Lộc tháng chiếu vào ${locHuman} (${lgnLocInfo?.palaceName}), dễ có lộc từ công việc và giao dịch.`,
      severity: 'high',
      evidence: `Hóa Lộc tháng (${liuYueSiHua.transforms.Loc}) tại ${locHuman}`,
    });
  } else if (['LNg.Tài', 'LNg.Mệnh', 'LNg.Điền'].includes(locTonRole)) {
    const ltHuman = humanizeRotatedRole(locTonRole);
    pushDo({
      key: 'lng-locton',
      domain: 'Tài lộc',
      title: 'Tích lũy tài sản, thu hồi công nợ & tối ưu dòng tiền',
      detail: `Sao Lộc Tồn tháng đóng tại ${ltHuman} mang lại lộc giữ của và nguồn thu ổn định.`,
      severity: 'normal',
      evidence: `Lộc Tồn tháng tại ${ltHuman} (${DIA_CHI[extraStars.locTonChi]})`,
    });
  }

  // 2. Hóa Quyền / Hóa Khoa kích hoạt Quan - Mệnh - Phúc
  if (['LNg.Quan', 'LNg.Mệnh', 'LNg.Di'].includes(lgnQuyenRole)) {
    const qHuman = humanizeRotatedRole(lgnQuyenRole);
    pushDo({
      key: 'lng-quyen',
      domain: 'Sự nghiệp',
      title: 'Nhận trọng trách, trình bày đề xuất & khẳng định vị thế',
      detail: `Sao Hóa Quyền tháng nhập ${qHuman}, thuận lợi dẫn dắt đội nhóm và thúc đẩy tiến độ công việc.`,
      severity: 'high',
      evidence: `Hóa Quyền tháng (${liuYueSiHua.transforms.Quyen}) tại ${qHuman}`,
    });
  }
  if (['LNg.Mệnh', 'LNg.Quan', 'LNg.Phúc', 'LNg.Phụ'].includes(lgnKhoaRole)) {
    const kHuman = humanizeRotatedRole(lgnKhoaRole);
    pushDo({
      key: 'lng-khoa',
      domain: 'Học tập & Danh tiếng',
      title: 'Thi cử, học nâng cao chuyên môn, hoàn tất hồ sơ & gặp quý nhân',
      detail: `Sao Hóa Khoa tháng tại ${kHuman} trợ lực minh mẫn, xử lý êm xuôi giấy tờ và dễ gặp người chỉ dẫn.`,
      severity: 'normal',
      evidence: `Hóa Khoa tháng (${liuYueSiHua.transforms.Khoa}) tại ${kHuman}`,
    });
  }

  // 3. Lưu Nguyệt Thiên Mã tại Mệnh / Di / Quan / Tài
  if (['LNg.Di', 'LNg.Mệnh', 'LNg.Quan', 'LNg.Tài'].includes(thienMaRole)) {
    const maHuman = humanizeRotatedRole(thienMaRole);
    pushDo({
      key: 'lng-thien-ma',
      domain: 'Dịch chuyển & Giao thương',
      title: 'Công tác, mở rộng thị trường ngoài địa bàn hoặc thay đổi cách làm',
      detail: `Thiên Mã tháng kích hoạt ${maHuman}: đi lại, gặp gỡ đối tác bên ngoài sẽ sinh cơ hội mới.`,
      severity: 'normal',
      evidence: `Thiên Mã tháng tại ${maHuman} (${DIA_CHI[extraStars.thienMaChi]})`,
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
      evidence: 'Hồng Loan / Thiên Hỷ / Đào Hoa chiếu trục Mệnh–Phu Thê tháng',
    });
  }

  // ─── CÁC CẢNH BÁO HẠN CHẾ / TRÁNH NÉ ─────────────────────────────────────
  // 1. Kỵ Trùng Kỵ (cảnh báo cao nhất)
  if (overlaps.kyTrungKy) {
    const kyHuman = humanizeRotatedRole(lgnKyRole) || 'cung trọng tâm';
    pushAvoid({
      key: 'ky-trung-ky',
      domain: 'Cảnh báo trọng điểm',
      title: 'Tránh quyết định đột ngột, đầu tư tất tay hoặc tranh chấp thẳng mặt',
      detail: `Hai tầng Hóa Kỵ giao xung tại ${kyHuman} dễ gây hiểu lầm, trì trệ hoặc hao tổn ngoài dự kiến.`,
      severity: 'high',
      evidence: `Hóa Kỵ tháng (${liuYueSiHua.transforms.Ky}) gặp Hóa Kỵ năm (${liuNianSiHua.transforms.Ky})`,
    });
  }

  // 2. LNg.Hóa Kỵ theo cung vị
  const kyRoleHuman = humanizeRotatedRole(lgnKyRole);
  if (lgnKyRole === 'LNg.Tài' || lgnKyRole === 'LNg.Điền') {
    pushAvoid({
      key: 'ky-tai-dien',
      domain: 'Tiền bạc & Tài sản',
      title: 'Hạn chế cho vay mượn, đầu tư lướt sóng hoặc mua sắm khoản lớn',
      detail: `Sao Hóa Kỵ tháng nhập ${kyRoleHuman} cảnh báo áp lực dòng tiền hoặc kẹt vốn khi chi tiêu thiếu kiểm tra.`,
      severity: 'high',
      evidence: `Hóa Kỵ tháng (${liuYueSiHua.transforms.Ky}) tại ${kyRoleHuman}`,
    });
  } else if (lgnKyRole === 'LNg.Quan' || lgnKyRole === 'LNg.Phụ') {
    pushAvoid({
      key: 'ky-quan-phu',
      domain: 'Công việc & Pháp lý',
      title: 'Tránh nhảy việc cảm tính, cãi vã cấp trên hoặc ký giấy tờ khi chưa đọc kỹ',
      detail: `Sao Hóa Kỵ tháng đóng tại ${kyRoleHuman} dễ phát sinh vướng mắc thủ tục, sai sót văn bản hoặc áp lực công việc.`,
      severity: 'high',
      evidence: `Hóa Kỵ tháng (${liuYueSiHua.transforms.Ky}) tại ${kyRoleHuman}`,
    });
  } else if (lgnKyRole === 'LNg.Tật' || lgnKyRole === 'LNg.Mệnh') {
    pushAvoid({
      key: 'ky-tat-menh',
      domain: 'Sức khỏe & Tâm lý',
      title: 'Không nên thức khuya, làm việc quá sức hoặc ôm đồm nhiều việc cùng lúc',
      detail: `Sao Hóa Kỵ tháng chiếu ${kyRoleHuman} làm dễ suy nhược, mất ngủ hoặc tự tạo áp lực tinh thần.`,
      severity: 'high',
      evidence: `Hóa Kỵ tháng (${liuYueSiHua.transforms.Ky}) tại ${kyRoleHuman}`,
    });
  } else if (lgnKyRole === 'LNg.Phối' || lgnKyRole === 'LNg.Nô' || lgnKyRole === 'LNg.Huynh') {
    pushAvoid({
      key: 'ky-phoi-no',
      domain: 'Quan hệ & Hợp tác',
      title: 'Tránh lời nói nóng vội gây rạn nứt tình cảm; thận trọng khi hùn hạp làm ăn',
      detail: `Sao Hóa Kỵ tháng tại ${kyRoleHuman} dễ gây nghi kỵ, bất đồng quan điểm với bạn đời hoặc cộng sự.`,
      severity: 'medium',
      evidence: `Hóa Kỵ tháng (${liuYueSiHua.transforms.Ky}) tại ${kyRoleHuman}`,
    });
  } else if (lgnKyRole === 'LNg.Di' || lgnKyRole === 'LNg.Phúc') {
    pushAvoid({
      key: 'ky-di-phuc',
      domain: 'Đi lại & Tinh thần',
      title: 'Hạn chế đi xa thiếu chuẩn bị và tránh suy nghĩ tiêu cực kéo dài',
      detail: `Sao Hóa Kỵ tháng tại ${kyRoleHuman} nhắc giữ hòa khí nơi đông người và kiểm tra kỹ lịch trình di chuyển.`,
      severity: 'medium',
      evidence: `Hóa Kỵ tháng (${liuYueSiHua.transforms.Ky}) tại ${kyRoleHuman}`,
    });
  }

  // 3. Kình Dương / Đà La / Tang Hổ tháng
  if (['LNg.Mệnh', 'LNg.Tật', 'LNg.Di', 'LNg.Quan'].includes(kinhRole) || ['LNg.Mệnh', 'LNg.Tật', 'LNg.Quan'].includes(daRole)) {
    const satTarget = ['LNg.Mệnh', 'LNg.Tật', 'LNg.Di', 'LNg.Quan'].includes(kinhRole)
      ? `Kình Dương tháng tại ${humanizeRotatedRole(kinhRole)}`
      : `Đà La tháng tại ${humanizeRotatedRole(daRole)}`;
    pushAvoid({
      key: 'lng-kinh-da',
      domain: 'An toàn & Tiến độ',
      title: 'Tránh nóng vội va chạm, chú ý an toàn giao thông và kiểm tra kỹ vật sắc nhọn/máy móc',
      detail: 'Kình/Đà tháng kích hoạt dễ tạo xung đột bất ngờ hoặc trì hoãn kế hoạch nếu xử lý hấp tấp.',
      severity: 'medium',
      evidence: satTarget,
    });
  }

  if (overlaps.thaiTueTangHoClash) {
    pushAvoid({
      key: 'tang-ho-clash',
      domain: 'Sức khỏe & Tinh thần',
      title: 'Hạn chế mạo hiểm thể chất, tránh bỏ qua dấu hiệu mệt mỏi của cơ thể',
      detail: 'Trục tháng gặp Tang Môn / Bạch Hổ: nên ưu tiên nghỉ ngơi, khám định kỳ và giữ bình tĩnh.',
      severity: 'medium',
      evidence: 'Cung chủ tháng trùng/xung Tang Môn hoặc Bạch Hổ',
    });
  }

  // 4. Không Kiếp tại Tài-Quan-Mệnh tháng
  const khongKiepPresent = [lgnMenh, lgnTai, lgnQuan].some(
    (p) => palaceHasCleanStar(p, 'Địa Không') || palaceHasCleanStar(p, 'Địa Kiếp'),
  );
  if (khongKiepPresent) {
    pushAvoid({
      key: 'khong-kiep',
      domain: 'Quản trị rủi ro',
      title: 'Không nên vay mượn đòn bẩy cao hay đặt cược vào dự án thiếu pháp lý rõ ràng',
      detail: 'Địa Không / Địa Kiếp đóng trong trục Mệnh–Tài–Quan tháng này dễ gây biến động nhanh.',
      severity: 'medium',
      evidence: 'Địa Không / Địa Kiếp hiện diện tại trục Mệnh–Tài–Quan tháng',
    });
  }

  // Fallback tối thiểu để mọi tháng đều có đủ 2 gợi ý Nên làm & 2 gợi ý Hạn chế
  const lgnMenhClean = cleanPalaceName(lgnMenh?.chucNang);
  if (shouldDo.length < 2) {
    if (overallScore100 >= 70) {
      pushDo({
        key: 'fallback-good-1',
        domain: 'Kế hoạch tháng',
        title: `Triển khai các mục tiêu trọng tâm tháng ${month} Âm lịch theo đúng lộ trình`,
        detail: `Vận tháng ứng vào cung ${lgnMenhClean} (${lgnMenh?.chiName}) có nền cát khí ổn định để thúc đẩy việc đã chuẩn bị.`,
        severity: 'normal',
        evidence: `Cung chủ tháng tại ${lgnMenh?.chiName} (${lgnMenhClean})`,
      });
    } else {
      pushDo({
        key: 'fallback-steady-1',
        domain: 'Tích lũy nội lực',
        title: 'Ưu tiên hoàn thiện việc đang dang dở, sắp xếp lại quy trình & nâng cao kỹ năng',
        detail: `Tháng ${month} phù hợp củng cố nền tảng tại cung ${lgnMenhClean} hơn là dàn trải.`,
        severity: 'normal',
        evidence: `Cung chủ tháng tại ${lgnMenh?.chiName} (${lgnMenhClean})`,
      });
    }
    pushDo({
      key: 'fallback-health-2',
      domain: 'Cân bằng thân tâm',
      title: 'Duy trì nhịp sinh hoạt điều độ, kiểm tra định kỳ tài chính cá nhân & giữ hòa khí',
      detail: 'Tạo bước đệm vững vàng cho tháng kế tiếp bằng kỷ luật công việc và nghỉ ngơi hợp lý.',
      severity: 'normal',
      evidence: `Trục Phúc Đức (${lgnPhuc?.chiName || '—'}) & Điền Trạch (${lgnDien?.chiName || '—'}) tháng`,
    });
  }

  if (avoid.length < 2) {
    pushAvoid({
      key: 'fallback-avoid-1',
      domain: 'Chi tiêu & Cam kết',
      title: 'Tránh cam kết tài chính vượt khả năng dự phòng hoặc quyết định theo cảm xúc nhất thời',
      detail: `Giữ biên độ an toàn tài chính giúp tránh áp lực cuối tháng.`,
      severity: 'normal',
      evidence: `Cung Tài Bạch tháng cư ${lgnTai?.chiName || '—'}`,
    });
    pushAvoid({
      key: 'fallback-avoid-2',
      domain: 'Giao tiếp',
      title: 'Hạn chế chia sẻ kế hoạch chưa chín muồi hoặc tranh luận hơn thua chuyện nhỏ',
      detail: 'Giữ kín chiến lược và kiểm chứng thông tin kỹ trước khi phối hợp.',
      severity: 'normal',
      evidence: `Trục Nô Bộc (${lgnNo?.chiName || '—'}) – Phụ Mẫu (${lgnPhuMau?.chiName || '—'}) tháng`,
    });
  }

  return { shouldDo, avoid };
}

function postureFromScore100(score100) {
  if (score100 >= 70) return 'expand';
  if (score100 < 56) return 'defend';
  return 'steady';
}

function buildStarLookupMap(chart) {
  const map = new Map();
  for (const p of chart?.palates || []) {
    const cleanRole = cleanPalaceName(p.chucNang);
    const allStars = [...(p.chinhTinh || []), ...(p.phuTinh || [])].map(stripStarName);
    const entry = {
      chiIndex: p.chiIndex,
      chiName: p.chiName || DIA_CHI[p.chiIndex],
      palaceName: cleanRole,
      stars: allStars,
    };
    for (const s of allStars) {
      if (!s.startsWith('L.') && !s.startsWith('Hóa ')) {
        map.set(s, entry);
      }
    }
  }
  return map;
}

/**
 * Tính toàn bộ dự báo Tử Vi 12 Tháng Âm Lịch cho một năm xem (`targetYear`).
 * Đồng bộ 100% điểm Tổng Quan Năm, Sao & Cấp Bậc Cát/Bình Hòa/Hung với `buildChartStarEvaluation` (Lá số cá nhân).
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
  const starToPalace = buildStarLookupMap(annualChart);
  const daXianList = getChartDaXianList(annualChart);
  const activeDaXian = getActiveDaXianForAge(annualChart, age) || daXianList[0] || null;
  const liuNianSiHua = getLiuNianSiHua(yearNum, norm.schoolConfig);
  const douJunChi = getLuuNienDauQuanChi({
    yearBranchIndex: viewYearChiIndex,
    birthLunarMonth: norm.lunarMonth,
    birthHourIndex: norm.lunarHourIndex,
  });

  // Đọc trực tiếp từ core `buildChartStarEvaluation` để Lá số cá nhân & Tử Vi Năm hoàn toàn khớp 1:1
  const annualEval = buildChartStarEvaluation(annualChart, norm, {
    mode: 'liunian',
    viewYear: yearNum,
  });

  const annualScore100 = annualEval.overall.score100;
  const annualScore = annualEval.overall.score;
  const annualHalfStars = annualEval.overall.stars;
  const annualPosture = postureFromScore100(annualScore100);
  const annualTier = {
    tierKey: annualEval.overall.tierKey,
    tierLabel: annualEval.overall.tierLabel,
    color: annualEval.overall.tierColor,
    badgeClass: annualEval.overall.badgeClass,
    posture: annualPosture,
  };

  let leapMonthNumber = 0;
  try {
    leapMonthNumber = LunarYear.fromYear(yearNum).getLeapMonth() || 0;
  } catch {
    leapMonthNumber = 0;
  }

  // Pha 1: Tính điểm thô từng tháng từ core `buildChartStarEvaluation(..., { mode: 'liuyue' })` + tín hiệu trùng điệp
  const draftMonths = [];
  for (let m = 1; m <= 12; m++) {
    const monthEval = buildChartStarEvaluation(annualChart, norm, {
      mode: 'liuyue',
      viewYear: yearNum,
      lunarMonth: m,
    });
    const monthOverlay = buildYunxianOverlay(annualChart, {
      mode: 'liuyue',
      viewYear: yearNum,
      lunarMonth: m,
      birthLunarMonth: norm.lunarMonth,
      birthHourIndex: norm.lunarHourIndex,
      schoolConfig: norm.schoolConfig,
      birthYear: norm.lunarYear,
    });

    const liuYueSiHua = monthOverlay.sihuaLayers.liuYue;
    const monthPalaceChi = liuYueSiHua.branchIndex;
    const extraStars = getLiuYueExtraStars(liuYueSiHua.stemIndex, liuYueSiHua.nguyetKienBranchIndex);

    const rotatedPalaces = {};
    for (const [chiIdxStr, roleName] of Object.entries(monthOverlay.luuNguyetPalaceMap || {})) {
      const pObj = palates.find((p) => p.chiIndex === Number(chiIdxStr));
      if (pObj) rotatedPalaces[roleName] = pObj;
    }

    const sanFangSet = new Set([
      monthPalaceChi,
      (monthPalaceChi + 4) % 12,
      (monthPalaceChi + 8) % 12,
      (monthPalaceChi + 6) % 12,
    ]);

    const lgnLocInfo = starToPalace.get(liuYueSiHua.transforms.Loc);
    const lgnKyInfo = starToPalace.get(liuYueSiHua.transforms.Ky);
    const lnLocInfoMonth = starToPalace.get(liuNianSiHua.transforms.Loc);
    const lnKyInfoMonth = starToPalace.get(liuNianSiHua.transforms.Ky);
    const natalLocTonChi = starToPalace.get('Lộc Tồn')?.chiIndex ?? -1;

    const songLoc = Boolean(
      lgnLocInfo &&
        sanFangSet.has(lgnLocInfo.chiIndex) &&
        ((lnLocInfoMonth && sanFangSet.has(lnLocInfoMonth.chiIndex)) ||
          sanFangSet.has(extraStars.locTonChi) ||
          (natalLocTonChi >= 0 && sanFangSet.has(natalLocTonChi))),
    );

    const roleByChi = new Map(Object.entries(rotatedPalaces).map(([r, p]) => [p.chiIndex, r]));
    const lgnKyRole = lgnKyInfo ? roleByChi.get(lgnKyInfo.chiIndex) || '' : '';
    const kyTrungKy = Boolean(
      lgnKyInfo &&
        ((lnKyInfoMonth && lgnKyInfo.chiIndex === lnKyInfoMonth.chiIndex) ||
          (['LNg.Mệnh', 'LNg.Tài', 'LNg.Quan', 'LNg.Tật'].includes(lgnKyRole) &&
            sanFangSet.has(lgnKyInfo.chiIndex) &&
            (palaceHasCleanStar(palates[lgnKyInfo.chiIndex], 'Hóa Kỵ') ||
              (lnKyInfoMonth && sanFangSet.has(lnKyInfoMonth.chiIndex))))),
    );

    const lgnMenhPalace = palates.find((p) => p.chiIndex === monthPalaceChi);
    const oppPalace = palates.find((p) => p.chiIndex === (monthPalaceChi + 6) % 12);
    const thaiTueTangHoClash = Boolean(
      [lgnMenhPalace, oppPalace].some(
        (p) =>
          palaceHasCleanStar(p, 'Tang Môn') ||
          palaceHasCleanStar(p, 'Bạch Hổ') ||
          palaceHasCleanStar(p, 'L.Tang Môn') ||
          palaceHasCleanStar(p, 'L.Bạch Hổ'),
      ),
    );

    const overlaps = { songLoc, kyTrungKy, thaiTueTangHoClash };
    const overlapDelta = (songLoc ? 4 : 0) - (kyTrungKy ? 8 : 0) - (thaiTueTangHoClash ? 4 : 0);
    const evalOverall100 = monthEval.overall.score100 ?? 60;
    const evalActive100 = monthEval.activeYunxian?.score100 ?? evalOverall100;
    const directMonthScore100 = Math.max(
      28,
      Math.min(96, Math.round(0.55 * evalOverall100 + 0.45 * evalActive100 + overlapDelta)),
    );

    draftMonths.push({
      m,
      monthPalaceChi,
      monthEval,
      liuYueSiHua,
      extraStars,
      rotatedPalaces,
      lgnMenhPalace,
      lgnLocInfo,
      lgnKyInfo,
      overlaps,
      overallScore100: directMonthScore100,
    });
  }

  // Pha 2: Hoàn thiện dữ liệu từng tháng trực tiếp từ kết quả chuẩn học thuật (không dịch trung bình nhân tạo)
  const months = [];
  for (const entry of draftMonths) {
    const {
      m,
      monthPalaceChi,
      monthEval,
      liuYueSiHua,
      extraStars,
      rotatedPalaces,
      lgnMenhPalace,
      lgnLocInfo,
      lgnKyInfo,
      overlaps,
      overallScore100,
    } = entry;

    const monthScore = Math.round((overallScore100 / 20) * 10) / 10;
    const monthVisualStars = Math.round((overallScore100 / 20) * 2) / 2;
    const baseTier = getRatingTier(monthScore);
    const posture = postureFromScore100(overallScore100);
    const tier = { ...baseTier, posture };

    const aspectMap = Object.fromEntries((monthEval.aspects || []).map((a) => [a.id, a]));
    const axisScoreFromEval = (aspectObj, bonus = 0) => {
      const base100 = aspectObj?.score100 ?? overallScore100;
      return Math.max(25, Math.min(96, Math.round(base100 + bonus)));
    };

    const careerScore = axisScoreFromEval(
      aspectMap.career,
      (lgnLocInfo && lgnLocInfo.chiIndex === rotatedPalaces['LNg.Quan']?.chiIndex ? 6 : 0) -
        (lgnKyInfo && lgnKyInfo.chiIndex === rotatedPalaces['LNg.Quan']?.chiIndex ? 8 : 0),
    );
    const wealthScore = axisScoreFromEval(
      aspectMap.wealth,
      (overlaps.songLoc ? 7 : 0) +
        (extraStars.locTonChi === rotatedPalaces['LNg.Tài']?.chiIndex ? 5 : 0) -
        (lgnKyInfo && lgnKyInfo.chiIndex === rotatedPalaces['LNg.Tài']?.chiIndex ? 9 : 0),
    );
    const loveScore = axisScoreFromEval(
      aspectMap.love,
      -(lgnKyInfo && lgnKyInfo.chiIndex === rotatedPalaces['LNg.Phối']?.chiIndex ? 8 : 0),
    );
    const healthScore = axisScoreFromEval(
      aspectMap.health,
      -(overlaps.thaiTueTangHoClash ? 5 : 0) -
        (extraStars.kinhDuongChi === rotatedPalaces['LNg.Tật']?.chiIndex ? 5 : 0) -
        (lgnKyInfo && lgnKyInfo.chiIndex === rotatedPalaces['LNg.Tật']?.chiIndex ? 8 : 0),
    );
    const socialScore = axisScoreFromEval(
      aspectMap.social,
      (extraStars.thienMaChi === rotatedPalaces['LNg.Di']?.chiIndex ? 5 : 0) -
        (lgnKyInfo && lgnKyInfo.chiIndex === rotatedPalaces['LNg.Di']?.chiIndex ? 7 : 0),
    );

    let postureLabel = '⚖️ Bình hòa · Giữ nhịp';
    if (posture === 'expand') {
      postureLabel = '🚀 Cát · Thuận lợi mở rộng';
    } else if (posture === 'defend') {
      postureLabel = '🛡️ Hung · Hạn chế / Phòng thủ';
    }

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
    const natalPalaceRole = cleanPalaceName(lgnMenhPalace?.chucNang);
    const focusDomainLabel = getHumanFocusDomain(natalPalaceRole);

    months.push({
      month: m,
      label: `Tháng ${m}`,
      lunarLabel: `Tháng ${m} Âm lịch`,
      canChiMonth: monthCanChi,
      palaceChiIndex: monthPalaceChi,
      palaceChiName: DIA_CHI[monthPalaceChi],
      natalPalaceRole,
      focusDomainLabel,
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
        overall: monthScore,
        career: Math.round((careerScore / 20) * 10) / 10,
        wealth: Math.round((wealthScore / 20) * 10) / 10,
        love: Math.round((loveScore / 20) * 10) / 10,
        health: Math.round((healthScore / 20) * 10) / 10,
        social: Math.round((socialScore / 20) * 10) / 10,
      },
      starsText: renderStarsText(monthVisualStars),
      tierKey: tier.tierKey,
      tierLabel: tier.tierLabel,
      tierColor: tier.color,
      badgeClass: tier.badgeClass,
      posture,
      postureLabel,
      methodologyReasons: monthEval.overall.methodologyReasons || [],
      scoreBreakdown: monthEval.overall.scoreBreakdown || [],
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

  let annualPostureLabel = '⚖️ Năm Bình Hòa & Tích Lũy';
  if (annualPosture === 'expand') {
    annualPostureLabel = `🚀 Năm Cát (${annualTier.tierLabel}) · Thuận Lợi Mở Rộng`;
  } else if (annualPosture === 'defend') {
    annualPostureLabel = `🛡️ Năm Hung (${annualTier.tierLabel}) · Phòng Thủ`;
  }

  const rankedByScore = [...months].sort((a, b) => b.scores100.overall - a.scores100.overall || a.month - b.month);
  const topMonths = rankedByScore.slice(0, 3);
  const cautionMonths = [...rankedByScore].reverse().slice(0, 3);

  const luuThaiTuePalace = palates.find((p) => p.chiIndex === viewYearChiIndex);
  const lnLocInfo = starToPalace.get(liuNianSiHua.transforms.Loc);
  const lnKyInfo = starToPalace.get(liuNianSiHua.transforms.Ky);
  const focusDomainYear = getHumanFocusDomain(luuThaiTuePalace?.chucNang);
  const topMonthNums = topMonths.map((item) => `Tháng ${item.month}`).join(', ');
  const cautionMonthNums = cautionMonths.map((item) => `Tháng ${item.month}`).join(', ');
  const yearHumanSummary = {
    focusDomain: focusDomainYear,
    overviewText: annualPosture === 'expand'
      ? `Năm ${yearNum} (${yearCanChi}) đạt ${annualScore100}/100 điểm (${annualTier.tierLabel}), vận khí thiên về thuận lợi và mở rộng, đặc biệt ở mảng ${focusDomainYear.toLowerCase()}.`
      : annualPosture === 'defend'
        ? `Năm ${yearNum} (${yearCanChi}) đạt ${annualScore100}/100 điểm (${annualTier.tierLabel}), nên đi chậm chắc, ưu tiên bảo toàn sức khỏe và dòng tiền trong các vấn đề ${focusDomainYear.toLowerCase()}.`
        : `Năm ${yearNum} (${yearCanChi}) đạt ${annualScore100}/100 điểm (${annualTier.tierLabel}), nhịp vận cân bằng ổn định; tập trung tích lũy thực lực ở ${focusDomainYear.toLowerCase()}.`,
    opportunityText: `Các tháng sáng nhất trong năm là ${topMonthNums}; thuận lợi triển khai việc quan trọng, mở rộng thu nhập hoặc chốt kế hoạch lớn.`,
    cautionText: `Các tháng cần đi chậm giữ nhịp là ${cautionMonthNums}; nên kiểm tra kỹ cam kết tài chính, giấy tờ và nghỉ ngơi điều độ.`,
  };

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
    focusDomainLabel: focusDomainYear,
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
    annualBaselineScore100: annualScore100,
    annualOverallScore100: annualScore100,
    annualOverallStars: annualScore,
    annualStarsText: renderStarsText(annualHalfStars),
    annualTier,
    annualPosture,
    annualPostureLabel,
    yearHumanSummary,
    methodologyReasons: annualEval.overall.methodologyReasons || [],
    scoreBreakdown: annualEval.overall.scoreBreakdown || [],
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

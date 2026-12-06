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
  getBorrowedStarsForPalace,
  buildYunxianOverlay,
} from './tuViEngine.js';
import { solarToLunar, validateLunarDate, validateSolarDate } from './lunarConverter.js';
import {
  cleanPalaceName,
  buildChartStarEvaluation,
  getRatingTier,
  renderStarsText,
} from './tuViStarRating.js';

export const ANNUAL_FORMULA_VERSION = 'annual-v7';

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

function palaceHasAnyStar(palace, names = []) {
  return names.some((name) => palaceHasCleanStar(palace, name));
}

const DOMAIN_META = [
  { id: 'overall', icon: '🧭', label: 'Tổng Thể & Định Hướng Năm', shortLabel: 'Tổng thể' },
  { id: 'career', icon: '💼', label: 'Công Việc & Sự Nghiệp', shortLabel: 'Công việc' },
  { id: 'wealth', icon: '💰', label: 'Tài Chính & Tích Sản', shortLabel: 'Tài chính' },
  { id: 'love', icon: '💕', label: 'Tình Duyên & Gia Đạo', shortLabel: 'Tình duyên' },
  { id: 'health', icon: '🌿', label: 'Sức Khỏe & Tinh Thần', shortLabel: 'Sức khỏe' },
  { id: 'social', icon: '🤝', label: 'Quý Nhân & Mối Quan Hệ', shortLabel: 'Quý nhân' },
];

const STAR_DOMAIN_ARCHETYPES = {
  'Tử Vi': {
    overall: {
      tone: 'chủ về vị thế, tự chủ và giữ vững trọng tâm dài hạn',
      doTitle: 'Định vị vai trò dẫn dắt & chọn mục tiêu cốt lõi trong năm',
      doDetail: 'Tử Vi tọa trục giúp bạn có uy tín tự nhiên; nên ưu tiên 1–2 dự án chủ lực thay vì dàn trải nhiều việc nhỏ.',
      avoidTitle: 'Tránh tự quyết cực đoan hoặc thiếu lắng nghe đội ngũ',
      avoidDetail: 'Đế tinh dễ mang tính độc lập cao; tham khảo thêm ý kiến người có kinh nghiệm sẽ tránh sai số chủ quan.',
    },
    career: {
      doTitle: 'Nhận vai trò điều phối, quản trị hoặc xây thương hiệu cá nhân',
      doDetail: 'Tử Vi hợp môi trường có chuẩn mực cao, thích hợp đứng mũi chịu sào và chuẩn hóa quy trình làm việc.',
      avoidTitle: 'Không nên tranh chấp quyền hạn trực diện khi chưa đủ thực lực hỗ trợ',
    },
    wealth: {
      doTitle: 'Tích lũy tài sản bền vững & ưu tiên kênh đầu tư giá trị thật',
      doDetail: 'Lộc của Tử Vi đi theo uy tín và vị thế dài hạn hơn là các kèo lướt sóng ngắn ngày.',
      avoidTitle: 'Tránh vung tay chi tiêu vì sĩ diện hoặc hình thức bên ngoài',
    },
    love: {
      doTitle: 'Giữ sự tôn trọng, bình đẳng & chia sẻ trách nhiệm gia đình',
      doDetail: 'Độc thân dễ thu hút người chững chạc; có đôi nên bớt nguyên tắc cứng nhắc để tăng sự ấm áp.',
      avoidTitle: 'Tránh im lặng giữ cái tôi khiến khoảng cách cảm xúc lớn dần',
    },
    health: {
      doTitle: 'Điều độ tiêu hóa (Tỳ Vị), ăn đúng giờ & giải tỏa áp lực gánh vác',
      doDetail: 'Tử Vi thuộc Thổ: giữ nhịp ăn ngủ ổn định giúp tinh thần minh mẫn và hệ tiêu hóa khỏe.',
    },
    social: {
      doTitle: 'Chủ động kết nối bậc tiền bối, quản lý cấp cao hoặc người chung tầm nhìn',
      doDetail: 'Tử Vi cần Tả Hữu/cộng sự tin cậy; xây dựng vòng kết nối chất lượng quan trọng hơn số lượng.',
    },
  },
  'Thiên Cơ': {
    overall: {
      tone: 'chủ về trí tuệ linh hoạt, đổi mới phương pháp và chuyển động kế hoạch',
      doTitle: 'Nâng cấp kỹ năng chuyên môn, tối ưu hệ thống & ứng dụng công nghệ',
      doDetail: 'Thiên Cơ nhạy bén với tri thức mới; đầu tư cho học thuật, nghiên cứu và hoạch định chiến lược sinh hiệu quả rõ.',
      avoidTitle: 'Tránh suy nghĩ quá nhiều dẫn đến chần chừ lỡ nhịp cơ hội',
      avoidDetail: 'Thiên Cơ dễ đổi ý giữa chừng; nên đặt hạn chót rõ ràng cho từng đầu việc.',
    },
    career: {
      doTitle: 'Phát triển vai trò tham mưu, phân tích, công nghệ hoặc thiết kế giải pháp',
      doDetail: 'Khả năng xoay chuyển tình thế và tối ưu quy trình giúp bạn ghi điểm với cấp trên hoặc khách hàng.',
      avoidTitle: 'Không ôm quá nhiều đầu việc song song làm phân tán năng lượng',
    },
    wealth: {
      doTitle: 'Kiếm tiền bằng chất xám, dịch vụ tư vấn & luân chuyển vốn linh hoạt',
      doDetail: 'Chia nhỏ danh mục tài chính và cập nhật thông tin thị trường giúp tối ưu dòng tiền thông minh.',
      avoidTitle: 'Tránh lướt sóng theo tin đồn khi tâm lý còn băn khoăn',
    },
    love: {
      doTitle: 'Đối thoại tinh tế, cùng bạn đời chia sẻ kế hoạch học hỏi hoặc du lịch ngắn',
      doDetail: 'Thiên Cơ hợp người đồng điệu trí tuệ; độc thân dễ gặp nhân duyên qua lớp học, hội thảo hoặc mạng lưới chuyên môn.',
      avoidTitle: 'Tránh suy diễn ý nghĩ đối phương khi chưa trao đổi thẳng thắn',
    },
    health: {
      doTitle: 'Chăm sóc giấc ngủ, hệ thần kinh & gan mật (hành Mộc) bằng vận động nhẹ',
      doDetail: 'Giảm thời gian màn hình buổi tối, tập thở sâu hoặc đi bộ giúp hạ tải căng thẳng trí não.',
    },
    social: {
      doTitle: 'Mở rộng kết nối với giới chuyên gia, cố vấn & bạn hữu cùng chí hướng',
      doDetail: 'Ý tưởng hay của bạn dễ được chắp cánh khi gặp đúng người có khả năng thực thi.',
    },
  },
  'Thái Dương': {
    overall: {
      tone: 'chủ về sự minh bạch, danh tiếng, cống hiến và mở rộng tầm ảnh hưởng',
      doTitle: 'Xuất hiện nhiều hơn trước công chúng, chia sẻ giá trị & xây dựng uy tín',
      doDetail: 'Thái Dương chiếu rọi giúp công sức dễ được ghi nhận; càng minh bạch và hào sảng càng hút quý nhân.',
      avoidTitle: 'Tránh làm việc quá sức vì muốn gánh hết phần người khác',
      avoidDetail: 'Mặt trời tỏa sáng liên tục dễ hao tổn năng lượng; cần biết phân quyền hợp lý.',
    },
    career: {
      doTitle: 'Đảm nhận mảng đối ngoại, truyền thông, đào tạo hoặc quản lý đội nhóm',
      doDetail: 'Lợi thế truyền cảm hứng và giải trình thuyết phục giúp thúc đẩy thăng tiến hoặc ký kết thuận lợi.',
      avoidTitle: 'Tránh hứa hẹn vượt quá nguồn lực thời gian thực tế',
    },
    wealth: {
      doTitle: 'Lấy uy tín và thương hiệu làm đòn bẩy thu nhập chính quy',
      doDetail: 'Tài lộc đến sau khi khẳng định giá trị cho khách hàng hoặc tổ chức; minh bạch sổ sách càng vượng.',
      avoidTitle: 'Tránh chi tiền hào phóng quá mức cho xã giao hoặc cho vay theo cảm tình',
    },
    love: {
      doTitle: 'Chủ động thể hiện sự quan tâm ấm áp, rõ ràng trong dự định chung',
      doDetail: 'Độc thân nên bước ra các hoạt động cộng đồng; gia đạo cần dành thời gian chất lượng ban ngày/cuối tuần.',
      avoidTitle: 'Tránh áp đặt quan điểm cá nhân khiến người thương cảm thấy bị lấn át',
    },
    health: {
      doTitle: 'Theo dõi huyết áp, tim mạch & bảo vệ thị lực (hành Dương Hỏa)',
      doDetail: 'Bổ sung nước, ngủ đủ giấc và hạn chế thức khuya giúp giảm nóng trong và mỏi mắt.',
    },
    social: {
      doTitle: 'Tích cực tham gia sự kiện cộng đồng, hiệp hội hoặc hỗ trợ người mới',
      doDetail: 'Thái Dương mang khí cho đi: giúp đỡ người xung quanh đúng cách sẽ tạo mạng lưới ủng hộ bền lâu.',
    },
  },
  'Vũ Khúc': {
    overall: {
      tone: 'chủ về thực chiến, kỷ luật tài chính và hành động dứt khoát',
      doTitle: 'Biến kế hoạch thành kết quả đo lường được & siết chặt kỷ luật thực thi',
      doDetail: 'Vũ Khúc là chính tài tinh chuộng hành động thực tế; năm nay làm thật ăn thật sẽ tích lũy rõ rệt.',
      avoidTitle: 'Tránh cứng nhắc, khô khan khiến mối quan hệ xung quanh căng thẳng',
      avoidDetail: 'Tính Kim thẳng thắn đôi lúc dễ làm người nghe chạnh lòng nếu thiếu sự mềm dẻo.',
    },
    career: {
      doTitle: 'Tập trung mục tiêu doanh số, vận hành, tài chính hoặc dự án kỹ thuật cốt lõi',
      doDetail: 'Sức bền và khả năng quyết đoán giúp bạn xử lý dứt điểm những nút thắt tồn đọng lâu ngày.',
      avoidTitle: 'Không xử lý mâu thuẫn công sở bằng thái độ nóng nảy một mất một còn',
    },
    wealth: {
      doTitle: 'Tái cấu trúc dòng tiền, cắt khoản chi lãng phí & tăng quỹ đầu tư sinh lời',
      doDetail: 'Vũ Khúc rất có duyên với thực nghiệp và tài sản hữu hình khi quản lý ngân sách chặt chẽ.',
      avoidTitle: 'Tránh góp vốn thiếu điều khoản thoái lui hoặc đồng tiền chung thiếu minh bạch',
    },
    love: {
      doTitle: 'Thể hiện tình cảm bằng hành động chăm sóc thiết thực & lời nói dịu dàng hơn',
      doDetail: 'Độc thân dễ có duyên qua môi trường công việc/tài chính; người có đôi nên hẹn hò riêng để hâm nóng cảm xúc.',
      avoidTitle: 'Tránh biến chuyện tiền bạc hay đúng–sai thành lý do tranh cãi trong nhà',
    },
    health: {
      doTitle: 'Chú ý hệ hô hấp, phế (phổi) & xương khớp (hành Kim)',
      doDetail: 'Tập thể dục tăng dung tích phổi, giữ ấm cổ họng và giãn cơ sau giờ làm việc cường độ cao.',
    },
    social: {
      doTitle: 'Hợp tác với người trọng chữ tín, giữ lời hứa & rõ ràng quyền lợi ngay từ đầu',
      doDetail: 'Vũ Khúc hợp cộng sự thực tế, ít nói nhiều làm và tôn trọng nguyên tắc chuyên nghiệp.',
    },
  },
  'Thiên Đồng': {
    overall: {
      tone: 'chủ về phúc khí ôn hòa, nghệ thuật, sáng tạo và hồi phục tinh thần',
      doTitle: 'Cân bằng giữa công việc và tận hưởng cuộc sống, nuôi dưỡng sáng tạo mới',
      doDetail: 'Thiên Đồng là phúc tinh mang lại sự dễ chịu và quý nhân ngầm; giữ tâm thư thái giúp vận mở tự nhiên.',
      avoidTitle: 'Tránh ỷ lại sự thuận lợi mà trì hoãn mục tiêu dài hạn',
      avoidDetail: 'Thiên Đồng cần tự tạo kỷ luật nhỏ hằng tuần để biến ý tưởng hay thành thành quả.',
    },
    career: {
      doTitle: 'Phát triển mảng dịch vụ, giáo dục, nghệ thuật, truyền thông hoặc chăm sóc khách hàng',
      doDetail: 'Sự khéo léo và thái độ ôn hòa giúp hòa giải bất đồng và giữ chân đối tác dài lâu.',
      avoidTitle: 'Tránh nể nang nhận thêm việc vặt khiến tiến độ việc chính chậm lại',
    },
    wealth: {
      doTitle: 'Ưu tiên nguồn thu đều đặn, sản phẩm/dịch vụ trải nghiệm & quỹ tiết kiệm tự động',
      doDetail: 'Tiền bạc đến theo hướng thuận dòng khi bạn không đặt áp lực ăn thua ngắn hạn.',
      avoidTitle: 'Tránh chi tiêu mua sắm giải tỏa cảm xúc vượt ngân sách tháng',
    },
    love: {
      doTitle: 'Tạo không gian lãng mạn nhẹ nhàng, lắng nghe cảm xúc và gắn kết gia đình',
      doDetail: 'Thiên Đồng giàu cảm xúc, rất thuận hòa khí hôn nhân hoặc thu hút nhân duyên chân thành.',
      avoidTitle: 'Tránh giận dỗi âm thầm hoặc né tránh những cuộc trao đổi nghiêm túc cần thiết',
    },
    health: {
      doTitle: 'Chăm sóc thận, đường tiết niệu, nội tiết & cân bằng ẩm thực (hành Thủy)',
      doDetail: 'Uống đủ nước, hạn chế đồ ngọt/mặn quá mức và duy trì vận động vừa sức.',
    },
    social: {
      doTitle: 'Kết giao rộng mở qua sở thích, nghệ thuật, thiện nguyện & bạn bè lâu năm',
      doDetail: 'Năng lượng dễ gần giúp bạn nhận được sự giúp đỡ tự nhiên khi cần kết nối mới.',
    },
  },
  'Liêm Trinh': {
    overall: {
      tone: 'chủ về kỷ luật, nguyên tắc, giao tế chiến lược và đột phá có kiểm soát',
      doTitle: 'Chuẩn hóa quy trình, giữ vững nguyên tắc pháp lý & bứt phá đúng thời điểm',
      doDetail: 'Liêm Trinh giúp tinh thần sắc sảo và giàu khát vọng; kết hợp lý trí với thái độ mềm mỏng sẽ sinh thành tựu lớn.',
      avoidTitle: 'Tránh nóng nảy, cố chấp hoặc vướng vào rắc rối giấy tờ/tình cảm phức tạp',
      avoidDetail: 'Cẩn trọng mọi chữ ký và giữ ranh giới rõ ràng trong quan hệ công – tư.',
    },
    career: {
      doTitle: 'Tập trung kiểm soát chất lượng, pháp chế, thương mại, thiết kế hoặc điều hành',
      doDetail: 'Sự quyết liệt và khả năng đọc tình huống giúp bạn giải quyết tốt nhiệm vụ đòi hỏi chuẩn cao.',
      avoidTitle: 'Không phản ứng gay gắt khi bị góp ý; tách bạch việc công với cảm xúc cá nhân',
    },
    wealth: {
      doTitle: 'Kiểm tra kỹ hợp đồng, thuế phí & ưu tiên kênh đầu tư minh bạch pháp lý',
      doDetail: 'Quản trị rủi ro chặt giúp bảo vệ thành quả và nắm bắt cơ hội thương mại giá trị cao.',
      avoidTitle: 'Tránh đầu tư theo kiểu liều lĩnh, vùng xám hoặc tin lời hứa miệng',
    },
    love: {
      doTitle: 'Giữ sự chung thủy, rõ ràng ranh giới & trò chuyện thẳng thắn nhưng tôn trọng',
      doDetail: 'Liêm Trinh mang sức hút mạnh (thứ đào hoa); biết tiết chế cái tôi giúp tình cảm sâu sắc bền chặt.',
      avoidTitle: 'Tránh ghen tuông suy diễn hoặc giữ quan hệ mập mờ ngoài luồng',
    },
    health: {
      doTitle: 'Giữ mát gan, lưu thông khí huyết & hạ hỏa tinh thần (hành Âm Hỏa)',
      doDetail: 'Hạn chế chất kích thích, ngủ sớm trước 23h và tập thể thao ra mồ hôi đều đặn.',
    },
    social: {
      doTitle: 'Xây dựng quan hệ chuyên nghiệp, sòng phẳng & chọn bạn đồng hành có nguyên tắc',
      doDetail: 'Sự tin cậy đến từ việc nói đi đôi với làm và tôn trọng ranh giới đôi bên.',
    },
  },
  'Thiên Phủ': {
    overall: {
      tone: 'chủ về kho tàng tích lũy, sự điềm tĩnh và bảo toàn thành quả',
      doTitle: 'Củng cố nền tảng vững chắc, chuẩn bị dự phòng & mở rộng có bảo chứng',
      doDetail: 'Thiên Phủ là sao Thiên Khố: vận trình thiên về ổn định, càng chuẩn bị kỹ hậu phương càng thắng chắc.',
      avoidTitle: 'Tránh tâm lý quá an toàn mà bỏ lỡ bước chuyển mình cần thiết',
      avoidDetail: 'Giữ quỹ dự phòng nhưng vẫn nên dành một phần hợp lý cho học hỏi và nâng cấp.',
    },
    career: {
      doTitle: 'Xây dựng hệ thống vận hành bền vững, quản lý nguồn lực & chăm sóc khách cũ',
      doDetail: 'Vai trò quản trị, tài chính, bất động sản hoặc cố vấn giữ nhịp giúp uy tín tăng đều.',
      avoidTitle: 'Tránh trì trệ theo lối mòn khi môi trường công việc đã thay đổi',
    },
    wealth: {
      doTitle: 'Tăng tỷ trọng tài sản tích trữ an toàn, bất động sản hoặc quỹ dự phòng',
      doDetail: 'Thiên Phủ giữ của rất khéo; phù hợp tái đầu tư vào tài sản tạo dòng tiền ổn định.',
      avoidTitle: 'Tránh bảo lãnh nợ hoặc để tài sản nằm im mà không theo dõi hiệu suất',
    },
    love: {
      doTitle: 'Vun đắp mái ấm, chăm lo đời sống vật chất–tinh thần và kết nối gia đình hai bên',
      doDetail: 'Thiên Phủ ưa sự vững vàng, ấm cúng; các buổi sum họp hay kế hoạch nhà cửa gắn kết tình cảm rất tốt.',
      avoidTitle: 'Tránh kiểm soát người thân quá kỹ khiến đối phương thiếu không gian thở',
    },
    health: {
      doTitle: 'Dưỡng Tỳ Vị, kiểm soát cân nặng & duy trì chế độ ăn thanh đạm (hành Dương Thổ)',
      doDetail: 'Ăn chậm nhai kỹ, hạn chế tiệc tùng nhiều dầu mỡ để bảo vệ dạ dày và chuyển hóa.',
    },
    social: {
      doTitle: 'Giữ mối quan hệ ân tình với người đáng tin, cộng tác viên lâu năm',
      doDetail: 'Sự điềm đạm và biết giữ bí mật giúp bạn trở thành chỗ dựa đáng tin trong tập thể.',
    },
  },
  'Thái Âm': {
    overall: {
      tone: 'chủ về tích lũy thầm lặng, điền sản, thẩm mỹ và đời sống nội tâm sâu sắc',
      doTitle: 'Âm thầm tích lũy thực lực, chăm chút nhà cửa & đầu tư cho chiều sâu',
      doDetail: 'Thái Âm là sao Tài Phú điền sản mang nét tinh tế; tiến chắc từng bước trong thầm lặng lại gặt hái bền.',
      avoidTitle: 'Tránh lo âu thái quá hoặc khép mình khi gặp áp lực tâm lý',
      avoidDetail: 'Thái Âm nhạy cảm; chia sẻ với người tin cậy hoặc viết nhật ký giúp tâm trí sáng tỏ.',
    },
    career: {
      doTitle: 'Phát triển mảng tài chính, bất động sản, thiết kế, nội dung, giáo dục hoặc chăm sóc',
      doDetail: 'Khả năng lắng nghe, tổ chức hậu cần và tinh tế giúp bạn tạo giá trị khác biệt bền vững.',
      avoidTitle: 'Tránh ôm buồn phiền từ chuyện công sở về nhà gây mệt mỏi kéo dài',
    },
    wealth: {
      doTitle: 'Tích sản dài hạn, chăm chút bất động sản/nơi ở & đa dạng thu nhập thụ động',
      doDetail: 'Thái Âm vượng về tài sản tích cóp đều đặn; hợp kế hoạch tiết kiệm và đầu tư có kỳ hạn.',
      avoidTitle: 'Tránh đầu tư mạo hiểm thiếu dữ liệu hoặc chi vì mềm lòng trước lời năn nỉ',
    },
    love: {
      doTitle: 'Nuôi dưỡng sự dịu dàng, thấu hiểu nội tâm & tạo không gian sống ấm áp',
      doDetail: 'Rất thuận vun đắp tình cảm sâu lắng, chăm lo gia đình và chữa lành hiểu lầm cũ.',
      avoidTitle: 'Tránh giữ ấm ức trong lòng không nói khiến đối phương không hiểu để điều chỉnh',
    },
    health: {
      doTitle: 'Ưu tiên giấc ngủ sâu, dưỡng Thận Thủy, nội tiết & sức khỏe mắt',
      doDetail: 'Giữ phòng ngủ yên tĩnh, uống trà thảo mộc nhẹ buổi tối và tránh thức đêm kéo dài.',
    },
    social: {
      doTitle: 'Kết nối sâu với ít người chất lượng, đặc biệt quý nhân nữ hoặc bạn tâm giao',
      doDetail: 'Sự tinh tế và chân thành giúp bạn xây dựng mạng lưới hỗ trợ rất bền bỉ.',
    },
  },
  'Tham Lang': {
    overall: {
      tone: 'chủ về giao tế rộng, đa tài, khát vọng trải nghiệm và nắm bắt xu hướng mới',
      doTitle: 'Khai thác khả năng giao tiếp, học kỹ năng mới & mở rộng mạng lưới cơ hội',
      doDetail: 'Tham Lang là đệ nhất đào hoa kiêm tài nghệ; năm nay năng động kết nối đúng hướng sẽ mở nhiều cửa mới.',
      avoidTitle: 'Tránh chạy theo quá nhiều thú vui hoặc ham muốn ngắn hạn làm phân tâm',
      avoidDetail: 'Đặt ưu tiên rõ: việc nào tạo giá trị lâu dài làm trước, giải trí chừng mực.',
    },
    career: {
      doTitle: 'Đẩy mạnh kinh doanh, marketing, ngoại giao, nghệ thuật hoặc lĩnh vực mới mẻ',
      doDetail: 'Sự linh hoạt và nhạy bén xu hướng giúp bạn dễ tạo đột phá nếu giữ được sự kiên trì đến cùng.',
      avoidTitle: 'Tránh cả thèm chóng chán, bỏ dở kế hoạch khi sắp tới giai đoạn gặt hái',
    },
    wealth: {
      doTitle: 'Mở rộng kênh thu từ kỹ năng phụ, giao thương & hợp tác thương mại',
      doDetail: 'Tiền đến từ quan hệ và cơ hội thị trường; cần tách rạch ròi ngân sách đầu tư với chi tiêu giao lưu.',
      avoidTitle: 'Tránh mua sắm bốc đồng, tiệc tùng quá đà hoặc thử vận may rủi ro cao',
    },
    love: {
      doTitle: 'Độc thân dễ gặp nhân duyên thu hút; có đôi nên làm mới lịch hẹn & giữ lòng thủy chung',
      doDetail: 'Sức hấp dẫn cá nhân tăng cao; hãy dùng sự chân thành và minh bạch để nuôi dưỡng mối quan hệ bền lâu.',
      avoidTitle: 'Tránh say nắng cảm xúc nhất thời hoặc xã giao mập mờ gây hiểu lầm cho bạn đời',
    },
    health: {
      doTitle: 'Điều tiết ăn uống tiệc tùng, chăm sóc gan (Mộc) & thận (Thủy)',
      doDetail: 'Hạn chế rượu bia, đồ cay nóng và giữ lịch vận động giải phóng năng lượng dư thừa.',
    },
    social: {
      doTitle: 'Tham gia cộng đồng nghề nghiệp, sự kiện kết nối & xây dựng nhân hiệu cuốn hút',
      doDetail: 'Lợi thế ăn nói và nắm bắt tâm lý người đối diện giúp bạn kết bạn nhanh ở nhiều tầng lớp.',
    },
  },
  'Cự Môn': {
    overall: {
      tone: 'chủ về khẩu tài, nghiên cứu chuyên sâu, minh bạch chứng cứ và hóa giải thị phi',
      doTitle: 'Dùng lời nói thuyết phục có căn cứ, đào sâu chuyên môn & kiểm chứng thông tin',
      doDetail: 'Cự Môn biến áp lực thành sức bật khi bạn chuẩn bị dữ liệu kỹ càng và giao tiếp điềm tĩnh.',
      avoidTitle: 'Tránh tranh luận thắng thua bằng lời hoặc tin lời đồn chưa xác thực',
      avoidDetail: 'Mọi thỏa thuận quan trọng nên ghi nhận bằng văn bản/email rõ ràng.',
    },
    career: {
      doTitle: 'Phát huy thế mạnh giảng dạy, luật, tư vấn, phân tích, viết lách hoặc thương lượng',
      doDetail: 'Khả năng nhìn ra kẽ hở vấn đề giúp bạn xử lý xuất sắc các công việc đòi hỏi sự chặt chẽ.',
      avoidTitle: 'Không tham gia bàn tán chuyện nội bộ công sở hay nói lời thiếu cân nhắc',
    },
    wealth: {
      doTitle: 'Kiếm tiền từ tri thức, đàm phán giá trị & kiểm tra kỹ điều khoản tài chính',
      doDetail: 'Sự cẩn trọng từng con số giúp tránh thất thoát và nâng hiệu quả hợp đồng.',
      avoidTitle: 'Tránh ký giấy bảo lãnh, hợp đồng mờ mịt hoặc tranh chấp tiền bạc qua miệng',
    },
    love: {
      doTitle: 'Lắng nghe trọn vẹn trước khi phản hồi, nói lời ghi nhận thay vì soi xét lỗi nhỏ',
      doDetail: 'Giao tiếp chân thành xóa tan nghi ngờ; chia sẻ sâu giúp hai người hiểu suy nghĩ thật của nhau.',
      avoidTitle: 'Tránh nhắc lại chuyện cũ hay dùng lời sắc bén làm tổn thương nhau khi nóng giận',
    },
    health: {
      doTitle: 'Chú ý tiêu hóa (Dạ dày), hô hấp–họng & giải tỏa âu lo nội tâm',
      doDetail: 'Tránh suy nghĩ miên man trước giờ ngủ; giữ chế độ ăn ấm, nhẹ và đều bữa.',
    },
    social: {
      doTitle: 'Chọn bạn hiểu chuyện, giao tiếp rõ ràng kỳ vọng & giữ chữ tín lời nói',
      doDetail: 'Nói ít hơn một nhịp và hỏi rõ ngữ cảnh giúp giảm 90% hiểu lầm không đáng có.',
    },
  },
  'Thiên Tướng': {
    overall: {
      tone: 'chủ về ấn tín, điều hòa lợi ích, uy tín phụng sự và bảo chứng trách nhiệm',
      doTitle: 'Giữ chuẩn mực ứng xử, làm cầu nối tin cậy & hoàn thiện thủ tục chuyên nghiệp',
      doDetail: 'Thiên Tướng mang phong thái công bằng và đáng tin cậy; đứng ở vị trí điều phối sẽ gặt uy tín cao.',
      avoidTitle: 'Tránh ôm giùm trách nhiệm pháp lý hay bảo lãnh hộ người khác',
      avoidDetail: 'Thiện tâm giúp người nhưng vẫn phải giữ ranh giới quy trình và giấy tờ.',
    },
    career: {
      doTitle: 'Phát triển vai trò quản lý trung cấp/cấp cao, nhân sự, điều phối hoặc đối tác tin cậy',
      doDetail: 'Sự điềm đạm, lịch thiệp và tổ chức bài bản giúp bạn được giao việc quan trọng.',
      avoidTitle: 'Tránh thiếu quyết đoán vì muốn làm hài lòng tất cả mọi phía cùng lúc',
    },
    wealth: {
      doTitle: 'Tài lộc gắn với lương thưởng ổn định, hợp đồng chuẩn chỉnh & tích lũy bền',
      doDetail: 'Quản lý hóa đơn, thuế và tài sản có giấy tờ rõ ràng giúp dòng tiền an toàn.',
      avoidTitle: 'Tuyệt đối tránh đứng tên vay mượn hoặc ký bảo lãnh tài chính cho người khác',
    },
    love: {
      doTitle: 'Giữ tác phong quan tâm chu đáo, đồng hành bình đẳng & tôn trọng gia đình hai bên',
      doDetail: 'Thiên Tướng rất coi trọng hình ảnh và sự ổn định; chăm chút những nghi thức nhỏ giúp tình cảm bền lâu.',
      avoidTitle: 'Tránh vì giữ thể diện bên ngoài mà nén bất ổn thật trong mối quan hệ',
    },
    health: {
      doTitle: 'Chăm sóc da liễu, thận–bài tiết (hành Dương Thủy) & giữ môi trường sống sạch gọn',
      doDetail: 'Uống đủ nước, giữ vệ sinh hô hấp và cân bằng giờ nghỉ trưa.',
    },
    social: {
      doTitle: 'Làm cầu nối uy tín giữa các nhóm bạn hữu, đồng nghiệp & đối tác',
      doDetail: 'Phong thái lịch sự và biết giữ lời hứa giúp bạn được nhiều người kính trọng.',
    },
  },
  'Thiên Lương': {
    overall: {
      tone: 'chủ về ấm tinh che chở, giải ách, chuẩn mực đạo lý và sự thông tuệ từng trải',
      doTitle: 'Làm việc tử tế bền bỉ, tìm kiếm cố vấn giàu kinh nghiệm & giữ tâm an nhiên',
      doDetail: 'Thiên Lương là sao che chở hóa giải; đi đúng chuẩn mực đạo đức và giữ tầm nhìn dài hạn sẽ hóa dữ thành lành.',
      avoidTitle: 'Tránh tỏ ra giảng giải quá nhiều hoặc lo lắng hộ chuyện ngoài tầm kiểm soát',
      avoidDetail: 'Giúp người bằng gợi ý chân thành thay vì áp đặt chuẩn mực của mình.',
    },
    career: {
      doTitle: 'Hợp ngành giáo dục, y tế, kiểm toán, giám sát, tư vấn hoặc chuyên gia lâu năm',
      doDetail: 'Thế mạnh chiều sâu kinh nghiệm và sự điềm tĩnh giúp bạn xử lý khủng hoảng rất tốt.',
      avoidTitle: 'Tránh quá bảo thủ trước phương pháp mới của đồng nghiệp trẻ',
    },
    wealth: {
      doTitle: 'Tích lũy chắc chắn, chú trọng bảo hiểm/dự phòng & tài sản phục vụ an cư',
      doDetail: 'Không ham lợi nhuận bất thường; thu nhập vững từ chuyên môn và phúc hậu tạo nguồn lộc bền.',
      avoidTitle: 'Tránh tham gia kèo đầu cơ nhanh hoặc mạo hiểm vốn dưỡng lão/dự phòng',
    },
    love: {
      doTitle: 'Bao dung, nâng đỡ tinh thần lẫn nhau & chăm lo nếp nhà ấm êm',
      doDetail: 'Độc thân dễ gặp người chín chắn, biết quan tâm; có đôi tăng sự thấu hiểu qua chăm sóc sức khỏe cùng nhau.',
      avoidTitle: 'Tránh nói chuyện với bạn đời theo tông giáo huấn hay nhắc lỗi quá khứ',
    },
    health: {
      doTitle: 'Chăm sóc Tỳ Vị (hệ tiêu hóa), cột sống & duy trì thói quen dưỡng sinh',
      doDetail: 'Thiên Lương rất hợp thiền nhẹ, khí công, đi bộ sáng và kiểm tra sức khỏe định kỳ.',
    },
    social: {
      doTitle: 'Gần gũi bậc trưởng bối, thầy cô, mentor & tham gia việc thiện lành',
      doDetail: 'Quý nhân của Thiên Lương thường là người lớn tuổi hơn hoặc giàu trải nghiệm sống.',
    },
  },
  'Thất Sát': {
    overall: {
      tone: 'chủ về bản lĩnh tiên phong, cải cách mạnh mẽ và tự lực vượt ngưỡng',
      doTitle: 'Dám cắt bỏ việc kém hiệu quả, dồn lực vào mục tiêu mũi nhọn & rèn thể lực',
      doDetail: 'Thất Sát mang khí phách đột phá; khi có mục tiêu rõ và kỷ luật thép, bạn vượt thử thách rất nhanh.',
      avoidTitle: 'Tránh quyết định nóng vội trong cơn bức xúc hoặc đi đường tắt rủi ro',
      avoidDetail: 'Luôn kiểm tra phương án dự phòng trước khi xoay trục lớn.',
    },
    career: {
      doTitle: 'Nhận dự án khó, mở thị trường mới, tái cấu trúc hoặc nâng cấp quy trình',
      doDetail: 'Khả năng chịu áp lực cao giúp bạn tỏa sáng ở những bài toán cần người dám làm thật.',
      avoidTitle: 'Tránh xung đột trực diện với cấp trên/đồng nghiệp khi bất đồng cách làm',
    },
    wealth: {
      doTitle: 'Quản trị tiền theo từng chiến dịch rõ ràng, trích lập quỹ phòng rủi ro trước',
      doDetail: 'Dòng tiền Thất Sát hay lên xuống theo nhịp dự án; biết chốt lời đúng lúc giúp giữ trọn thành quả.',
      avoidTitle: 'Không tất tay toàn bộ vốn vào một thương vụ đơn lẻ hoặc vay nóng',
    },
    love: {
      doTitle: 'Học cách hạ giọng mềm mỏng, chia sẻ áp lực thật thay vì gồng mình một mình',
      doDetail: 'Sự chân thành và chung thủy sau vẻ ngoài mạnh mẽ sẽ khiến đối phương tin cậy sâu sắc.',
      avoidTitle: 'Tránh nói lời chia tay hay buông câu dứt khoát lúc đang nóng đầu',
    },
    health: {
      doTitle: 'Bảo vệ hô hấp, phổi (Kim), xương khớp & chú ý an toàn khi đi lại/vận động mạnh',
      doDetail: 'Khởi động kỹ trước khi tập thể thao và giữ tâm bình tĩnh khi lái xe.',
    },
    social: {
      doTitle: 'Kết giao người thẳng thắn, trọng nghĩa khí & sẵn sàng hành động cùng nhau',
      doDetail: 'Tránh môi trường nhiều lời bàn tán; môi trường thực chiến sẽ cho bạn đồng đội chất lượng.',
    },
  },
  'Phá Quân': {
    overall: {
      tone: 'chủ về đổi mới triệt để, phá cũ lập mới và sáng tạo tiên phong',
      doTitle: 'Chủ động làm mới bản thân, cải tổ thói quen cũ & thử nghiệm hướng đi khả thi',
      doDetail: 'Phá Quân thúc đẩy thay đổi; chủ động đổi mới có lộ trình tốt hơn nhiều so với bị hoàn cảnh ép đổi.',
      avoidTitle: 'Tránh đập bỏ nền tảng cũ khi phương án thay thế chưa vận hành thử',
      avoidDetail: 'Mọi thay đổi lớn nên thực hiện theo từng giai đoạn kiểm chứng được.',
    },
    career: {
      doTitle: 'Khởi động sản phẩm mới, chuyển đổi mô hình, sáng tạo nội dung hoặc kỹ thuật',
      doDetail: 'Phá Quân rất giỏi khai phá từ số 0 và tạo dấu ấn riêng khác biệt với số đông.',
      avoidTitle: 'Tránh nghỉ việc đột ngột hay thay đổi hướng đi liên tục làm hao mòn uy tín',
    },
    wealth: {
      doTitle: 'Luân chuyển vốn có mục đích, đầu tư vào công cụ/kỹ năng tạo thu nhập mới',
      doDetail: 'Chi tiêu theo ngân sách đổi mới có trần cụ thể giúp biến khoản chi thành đòn bẩy sinh lời.',
      avoidTitle: 'Tránh mua sắm theo hứng thú mới mẻ hoặc tháo vốn dự phòng cho ý tưởng chưa test',
    },
    love: {
      doTitle: 'Cùng nhau làm mới trải nghiệm sống, chuyển hóa thói quen gây nhàm chán',
      doDetail: 'Độc thân dễ có cuộc gặp gỡ bất ngờ; người có đôi nên cùng lên dự định cải thiện không gian sống.',
      avoidTitle: 'Tránh hành xử bốc đồng, thích thì nhiệt tình quá mức còn chán lại lạnh nhạt',
    },
    health: {
      doTitle: 'Chú ý thận–bài tiết (hành Thủy), răng xương & điều tiết nhịp sinh học thất thường',
      doDetail: 'Giữ giờ ngủ cố định hơn và cẩn trọng khi sửa chữa, di chuyển nhiều.',
    },
    social: {
      doTitle: 'Mở lòng với những nhóm bạn mới ở lĩnh vực sáng tạo hoặc tiên phong',
      doDetail: 'Góc nhìn mới từ người ngoài ngành có thể gợi cho bạn giải pháp đột phá.',
    },
  },
};

const PALACE_MONTHLY_BLUEPRINTS = {
  Mệnh: {
    doDomain: 'Định hướng bản thân',
    doTitle: 'Tự chủ sắp xếp lại mục tiêu cá nhân & tập trung vào việc quan trọng nhất',
    doDetail: 'Tháng quay về cung Mệnh nên ưu tiên làm chủ lịch trình, rà soát năng lực cốt lõi và giữ nhịp kỷ luật.',
    avoidDomain: 'Tâm lý & Quyết định',
    avoidTitle: 'Tránh dao động trước lời nhận xét trái chiều hoặc tự tạo áp lực quá mức',
    avoidDetail: 'Giữ vững tiêu chuẩn cá nhân nhưng linh hoạt điều chỉnh cách làm.',
  },
  'Phụ Mẫu': {
    doDomain: 'Gia đình & Giấy tờ',
    doTitle: 'Quan tâm bậc trưởng bối, hoàn tất hồ sơ hành chính & hỏi ý kiến cố vấn',
    doDetail: 'Trục Phụ Mẫu sáng cho việc học hỏi người đi trước, củng cố hậu phương gia đình và xử lý thủ tục chuẩn chỉnh.',
    avoidDomain: 'Thủ tục & Phản ứng',
    avoidTitle: 'Tránh ký giấy tờ vội vàng hoặc cãi lý gay gắt với người lớn / cấp trên',
    avoidDetail: 'Kiểm tra kỹ điều khoản và giữ thái độ cầu thị khi trao đổi.',
  },
  'Phúc Đức': {
    doDomain: 'Tinh thần & Chiều sâu',
    doTitle: 'Dành thời gian tái tạo nội lực, đọc sách, tri ân nguồn cội & nuôi dưỡng bình an',
    doDetail: 'Cung Phúc Đức vượng khi bạn chậm lại một nhịp để lọc nhiễu tâm trí và lập kế hoạch quý kế tiếp.',
    avoidDomain: 'Tâm trí & Suy tư',
    avoidTitle: 'Hạn chế lo xa quá mức hay giữ suy nghĩ tiêu cực kéo dài một mình',
    avoidDetail: 'Nên đi bộ ngoài trời hoặc trò chuyện với người đáng tin.',
  },
  'Điền Trạch': {
    doDomain: 'Nhà cửa & Tích sản',
    doTitle: 'Sắp xếp không gian sống gọn gàng, kiểm tra thiết bị nhà cửa & hoạch định tích lũy',
    doDetail: 'Tháng Điền Trạch rất hợp tối ưu môi trường làm việc tại nhà, bảo trì tài sản hoặc xem xét kế hoạch an cư.',
    avoidDomain: 'Tài sản & Giao dịch nhà đất',
    avoidTitle: 'Tránh xuống tiền mua tài sản giá trị lớn khi chưa kiểm chứng đủ pháp lý',
    avoidDetail: 'Đọc kỹ hiện trạng và cân đối quỹ dự phòng trước mọi khoản chi cố định.',
  },
  'Quan Lộc': {
    doDomain: 'Công việc & Sự nghiệp',
    doTitle: 'Đẩy mạnh hiệu suất chuyên môn, chủ động báo cáo tiến độ & nhận việc trọng tâm',
    doDetail: 'Cung Quan Lộc kích hoạt trực tiếp nhịp sự nghiệp: làm bài bản, rõ KPI sẽ tạo dấu ấn nổi bật.',
    avoidDomain: 'Môi trường công sở',
    avoidTitle: 'Tránh ôm đồm việc ngoài phạm vi hoặc nhảy việc thiếu phương án dự phòng',
    avoidDetail: 'Tập trung hoàn thành cam kết hiện có trước khi mở thêm nhánh mới.',
  },
  'Nô Bộc': {
    doDomain: 'Cộng sự & Mạng lưới',
    doTitle: 'Phối hợp nhịp nhàng với đồng nghiệp, chăm sóc khách hàng cũ & mở rộng bạn hữu',
    doDetail: 'Tháng Nô Bộc cần sức mạnh tập thể: chia sẻ thông tin rõ ràng giúp tăng hiệu quả gấp đôi.',
    avoidDomain: 'Hợp tác & Cho vay',
    avoidTitle: 'Tránh hùn hạp tiền bạc theo nể nang hoặc chia sẻ bí mật riêng tư bừa bãi',
    avoidDetail: 'Giữ ranh giới quyền lợi minh bạch ngay cả với bạn thân.',
  },
  'Thiên Di': {
    doDomain: 'Mở rộng & Di chuyển',
    doTitle: 'Bước ra khỏi vùng quen thuộc, đi công tác, gặp đối tác mới & học hỏi bên ngoài',
    doDetail: 'Cung Thiên Di mang vận khí dịch chuyển và mở rộng tầm nhìn: ra ngoài giao lưu dễ gặp cơ hội tươi mới.',
    avoidDomain: 'Đi lại & Giao tiếp xa',
    avoidTitle: 'Hạn chế di chuyển khi mệt mỏi hoặc đặt niềm tin vội vào người mới quen',
    avoidDetail: 'Chuẩn bị kỹ lịch trình, phương tiện và kiểm chứng thông tin đối tác.',
  },
  'Tật Ách': {
    doDomain: 'Sức khỏe & Phục hồi',
    doTitle: 'Ưu tiên ngủ đủ, khám sức khỏe định kỳ & dọn sạch áp lực tồn đọng nhẹ nhàng',
    doDetail: 'Tháng cư Tật Ách là trạm bảo dưỡng tự nhiên giúp cơ thể và tinh thần nạp lại năng lượng sạch.',
    avoidDomain: 'Thể lực & Nhịp sinh hoạt',
    avoidTitle: 'Không thức khuya liên tục, bỏ bữa hay thử sức các hoạt động mạo hiểm thể chất',
    avoidDetail: 'Lắng nghe tín hiệu mệt mỏi sớm của cơ thể để điều chỉnh kịp thời.',
  },
  'Tài Bạch': {
    doDomain: 'Tài chính & Dòng tiền',
    doTitle: 'Rà soát thu–chi, thúc đẩy nguồn thu chính, thu hồi công nợ & tối ưu ngân sách',
    doDetail: 'Cung Tài Bạch đặt tiêu điểm trực tiếp vào dòng tiền thực: quản chặt đầu ra sẽ giữ lộc đầu vào.',
    avoidDomain: 'Chi tiêu & Rủi ro vốn',
    avoidTitle: 'Tránh đầu tư lướt sóng, dùng đòn bẩy cao hay chi mua sắm theo cảm hứng',
    avoidDetail: 'Giữ nguyên tắc dự phòng 3–6 tháng chi tiêu thiết yếu.',
  },
  'Tử Tức': {
    doDomain: 'Sáng tạo & Hậu duệ',
    doTitle: 'Triển khai ý tưởng sáng tạo, đào tạo đàn em hoặc dành thời gian cho con cái/gia đình',
    doDetail: 'Tháng Tử Tức thuận gieo hạt dự án mới, chia sẻ kiến thức và gắn kết thế hệ trẻ.',
    avoidDomain: 'Cảm xúc & Trách nhiệm',
    avoidTitle: 'Tránh thiếu kiên nhẫn với người ít kinh nghiệm hoặc chạy theo dự án ngẫu hứng',
    avoidDetail: 'Lập tiêu chí đánh giá thực tế trước khi đầu tư công sức lâu dài.',
  },
  'Phu Thê': {
    doDomain: 'Tình cảm & Đối tác 1-1',
    doTitle: 'Dành thời gian chất lượng cho người thương, lắng nghe và thống nhất kế hoạch chung',
    doDetail: 'Tháng Phu Thê làm nổi bật các kết nối 1–1 (bạn đời, người yêu hoặc đối tác song hành tin cậy).',
    avoidDomain: 'Ứng xử tình cảm',
    avoidTitle: 'Tránh nói lời nóng nảy vì tự ái hoặc so sánh người thương với người ngoài',
    avoidDetail: 'Ưu tiên giải quyết bất đồng trong ngày thay vì im lặng kéo dài.',
  },
  'Huynh Đệ': {
    doDomain: 'Anh em & Đồng hành',
    doTitle: 'Kết nối anh chị em, bạn đồng trang lứa & củng cố liên minh hỗ trợ lẫn nhau',
    doDetail: 'Cung Huynh Đệ mang lại cơ hội trao đổi kinh nghiệm thực tế và chia sẻ nguồn lực cùng bạn bè ngang hàng.',
    avoidDomain: 'Tiền bạc & So bì',
    avoidTitle: 'Tránh để chuyện tiền bạc, hơn thua nhỏ làm sứt mẻ tình thân và bạn hữu',
    avoidDetail: 'Rõ ràng khi hợp tác và chân thành khi hỏi thăm nhau.',
  },
};

function resolvePalaceStarProfile(chart, palace) {
  if (!palace) {
    return {
      palaceName: 'Mệnh',
      chiName: '',
      majorNames: [],
      majorRawLabel: 'chính tinh trung hòa',
      isBorrowed: false,
      starsText: 'cân bằng',
    };
  }
  const cleanName = cleanPalaceName(palace.chucNang);
  const directMajors = Array.isArray(palace.chinhTinh) ? palace.chinhTinh : [];
  if (directMajors.length > 0) {
    const cleanMajors = directMajors.map(stripStarName).filter(Boolean);
    return {
      palaceName: cleanName,
      chiName: palace.chiName || DIA_CHI[palace.chiIndex] || '',
      majorNames: cleanMajors,
      majorRawLabel: directMajors.map((s) => String(s).trim()).join(', '),
      isBorrowed: false,
      starsText: cleanMajors.join(' · '),
    };
  }
  const borrowed = Number.isInteger(palace.chiIndex)
    ? getBorrowedStarsForPalace(chart, palace.chiIndex)
    : null;
  const borrowedNames = (borrowed?.borrowedMajorNames || []).filter(Boolean);
  return {
    palaceName: cleanName,
    chiName: palace.chiName || DIA_CHI[palace.chiIndex] || '',
    majorNames: borrowedNames,
    majorRawLabel: borrowedNames.length
      ? `Vô Chính Diệu (mượn ${borrowedNames.join(', ')} từ đối cung)`
      : 'Vô Chính Diệu',
    isBorrowed: borrowedNames.length > 0,
    starsText: borrowedNames.length ? `${borrowedNames.join(' · ')} (mượn đối cung)` : 'Vô Chính Diệu',
  };
}

function getStarAdvice(starName, domainId) {
  const entry = STAR_DOMAIN_ARCHETYPES[starName];
  if (!entry) return null;
  return entry[domainId] || entry.overall || null;
}

/**
 * Sinh danh sách "Nên làm" (`shouldDo`) và "Hạn chế / Tránh né" (`avoid`) dựa trên sao Lưu Nguyệt,
 * Lưu Niên Tứ Hóa, phụ tinh tháng và chính/sát tinh tọa thủ tại các cung xoay Lưu Nguyệt.
 */
function buildMonthlyActionGuidance({
  chart,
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
    if (!item || seenDo.has(item.key) || shouldDo.length >= 5) return;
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
    if (!item || seenAvoid.has(item.key) || avoid.length >= 4) return;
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

  const lgnMenhClean = cleanPalaceName(lgnMenh?.chucNang);
  const menhProfile = resolvePalaceStarProfile(chart, lgnMenh);
  const quanProfile = resolvePalaceStarProfile(chart, lgnQuan);
  const taiProfile = resolvePalaceStarProfile(chart, lgnTai);
  const phoiProfile = resolvePalaceStarProfile(chart, lgnPhuThe);
  const palaceBp = PALACE_MONTHLY_BLUEPRINTS[lgnMenhClean] || PALACE_MONTHLY_BLUEPRINTS['Mệnh'];

  // 1. Song Lộc / Hóa Lộc kích hoạt Tài - Điền - Quan - Mệnh
  if (overlaps.songLoc) {
    pushDo({
      key: 'song-loc',
      domain: 'Tài chính',
      title: 'Đẩy mạnh kinh doanh, đàm phán thu nhập & chốt giao dịch',
      detail: 'Cát khí Song Lộc hội tụ giúp dòng tiền và cơ hội thương mại hanh thông hơn bình thường.',
      severity: 'high',
      evidence: `Song Lộc hội chiếu (Hóa Lộc tháng tại sao ${liuYueSiHua.transforms.Loc} cùng Lộc Tồn)`,
    });
  } else if (['LNg.Tài', 'LNg.Điền', 'LNg.Mệnh', 'LNg.Quan'].includes(lgnLocRole)) {
    const locHuman = humanizeRotatedRole(lgnLocRole);
    pushDo({
      key: 'lng-loc-tai-quan',
      domain: 'Tài chính',
      title: 'Chủ động xúc tiến nguồn thu, ký kết hoặc mở rộng khách hàng',
      detail: `Sao Hóa Lộc tháng chiếu vào ${locHuman} (${lgnLocInfo?.palaceName}), dễ có lộc từ công việc và giao dịch.`,
      severity: 'high',
      evidence: `Hóa Lộc tháng (${liuYueSiHua.transforms.Loc}) tại ${locHuman}`,
    });
  } else if (['LNg.Tài', 'LNg.Mệnh', 'LNg.Điền'].includes(locTonRole)) {
    const ltHuman = humanizeRotatedRole(locTonRole);
    pushDo({
      key: 'lng-locton',
      domain: 'Tài chính',
      title: 'Tích lũy tài sản, thu hồi công nợ & tối ưu dòng tiền',
      detail: `Sao Lộc Tồn tháng đóng tại ${ltHuman} mang lại lộc giữ của và nguồn thu ổn định.`,
      severity: 'normal',
      evidence: `Lộc Tồn tháng tại ${ltHuman} (${DIA_CHI[extraStars.locTonChi]})`,
    });
  } else if (lgnLocInfo) {
    const locHuman = humanizeRotatedRole(lgnLocRole) || `cung ${lgnLocInfo.palaceName}`;
    pushDo({
      key: 'lng-loc-other',
      domain: lgnLocRole === 'LNg.Phối' ? 'Tình duyên' : lgnLocRole === 'LNg.Phúc' ? 'Sức khỏe' : 'Quý nhân',
      title: `Mở khóa cơ hội & lộc khí từ ${locHuman}`,
      detail: `Hóa Lộc tháng (${liuYueSiHua.transforms.Loc}) đóng tại ${locHuman}, thuận lợi cải thiện kết nối và tạo nguồn thu gián tiếp qua mảng này.`,
      severity: 'normal',
      evidence: `Hóa Lộc tháng (${liuYueSiHua.transforms.Loc}) tại ${locHuman}`,
    });
  }

  // 2. Hóa Quyền / Hóa Khoa kích hoạt Quan - Mệnh - Phúc - Tài - Di
  if (['LNg.Quan', 'LNg.Mệnh', 'LNg.Di', 'LNg.Tài'].includes(lgnQuyenRole)) {
    const qHuman = humanizeRotatedRole(lgnQuyenRole);
    pushDo({
      key: 'lng-quyen',
      domain: 'Công việc',
      title: 'Nhận trọng trách, trình bày đề xuất & khẳng định vị thế',
      detail: `Sao Hóa Quyền tháng nhập ${qHuman}, thuận lợi dẫn dắt đội nhóm và thúc đẩy tiến độ công việc.`,
      severity: 'high',
      evidence: `Hóa Quyền tháng (${liuYueSiHua.transforms.Quyen}) tại ${qHuman}`,
    });
  }
  if (['LNg.Mệnh', 'LNg.Quan', 'LNg.Phúc', 'LNg.Phụ', 'LNg.Di'].includes(lgnKhoaRole)) {
    const kHuman = humanizeRotatedRole(lgnKhoaRole);
    pushDo({
      key: 'lng-khoa',
      domain: 'Công việc',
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
      domain: 'Quý nhân',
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
      domain: 'Tình duyên',
      title: 'Hâm nóng tình cảm, kết nối đối tác tin cậy & tham gia giao lưu',
      detail: 'Cát tinh hỷ sự chiếu trục Mệnh–Phu Thê tháng này, thuận lợi chia sẻ và gắn kết các mối quan hệ.',
      severity: 'normal',
      evidence: 'Hồng Loan / Thiên Hỷ / Đào Hoa chiếu trục Mệnh–Phu Thê tháng',
    });
  }

  // 5. Lời khuyên đặc thù theo Chính Tinh tọa thủ tại Cung chủ tháng & Cung Quan/Tài/Phối tháng
  if (menhProfile.majorNames[0]) {
    const menhStarAdv = getStarAdvice(menhProfile.majorNames[0], 'overall');
    if (menhStarAdv) {
      pushDo({
        key: `star-menh-${menhProfile.majorNames[0]}`,
        domain: 'Tổng thể',
        title: menhStarAdv.doTitle,
        detail: `${menhStarAdv.doDetail} (Ứng tại cung ${menhProfile.palaceName} · ${menhProfile.majorRawLabel}).`,
        severity: 'normal',
        evidence: `Chính tinh cung chủ tháng: ${menhProfile.majorRawLabel}`,
      });
    }
  }
  if (quanProfile.majorNames[0] && shouldDo.length < 4) {
    const quanAdv = getStarAdvice(quanProfile.majorNames[0], 'career');
    if (quanAdv) {
      pushDo({
        key: `star-quan-${quanProfile.majorNames[0]}`,
        domain: 'Công việc',
        title: quanAdv.doTitle,
        detail: quanAdv.doDetail,
        severity: 'normal',
        evidence: `Sao chủ công việc tháng: ${quanProfile.majorRawLabel}`,
      });
    }
  }
  if (phoiProfile.majorNames[0] && shouldDo.length < 5) {
    const phoiAdv = getStarAdvice(phoiProfile.majorNames[0], 'love');
    if (phoiAdv) {
      pushDo({
        key: `star-phoi-${phoiProfile.majorNames[0]}`,
        domain: 'Tình duyên',
        title: phoiAdv.doTitle,
        detail: phoiAdv.doDetail,
        severity: 'normal',
        evidence: `Sao cung Phu Thê tháng: ${phoiProfile.majorRawLabel}`,
      });
    }
  }

  // Chiến lược riêng theo cung gốc mà Tháng đó rơi vào (tránh tháng nào cũng giống nhau)
  pushDo({
    key: `palace-bp-do-${lgnMenhClean}-${month}`,
    domain: palaceBp.doDomain,
    title: palaceBp.doTitle,
    detail: `${palaceBp.doDetail} (Tháng ${month} trọng tâm ${lgnMenhClean} tại ${lgnMenh?.chiName || ''}).`,
    severity: overallScore100 >= 76 ? 'high' : 'normal',
    evidence: `Cung chủ tháng tại ${lgnMenh?.chiName || '—'} (${lgnMenhClean})`,
  });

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
      domain: 'Tài chính',
      title: 'Hạn chế cho vay mượn, đầu tư lướt sóng hoặc mua sắm khoản lớn',
      detail: `Sao Hóa Kỵ tháng nhập ${kyRoleHuman} cảnh báo áp lực dòng tiền hoặc kẹt vốn khi chi tiêu thiếu kiểm tra.`,
      severity: 'high',
      evidence: `Hóa Kỵ tháng (${liuYueSiHua.transforms.Ky}) tại ${kyRoleHuman}`,
    });
  } else if (lgnKyRole === 'LNg.Quan' || lgnKyRole === 'LNg.Phụ') {
    pushAvoid({
      key: 'ky-quan-phu',
      domain: 'Công việc',
      title: 'Tránh nhảy việc cảm tính, cãi vã cấp trên hoặc ký giấy tờ khi chưa đọc kỹ',
      detail: `Sao Hóa Kỵ tháng đóng tại ${kyRoleHuman} dễ phát sinh vướng mắc thủ tục, sai sót văn bản hoặc áp lực công việc.`,
      severity: 'high',
      evidence: `Hóa Kỵ tháng (${liuYueSiHua.transforms.Ky}) tại ${kyRoleHuman}`,
    });
  } else if (lgnKyRole === 'LNg.Tật' || lgnKyRole === 'LNg.Mệnh') {
    pushAvoid({
      key: 'ky-tat-menh',
      domain: 'Sức khỏe',
      title: 'Không nên thức khuya, làm việc quá sức hoặc ôm đồm nhiều việc cùng lúc',
      detail: `Sao Hóa Kỵ tháng chiếu ${kyRoleHuman} làm dễ suy nhược, mất ngủ hoặc tự tạo áp lực tinh thần.`,
      severity: 'high',
      evidence: `Hóa Kỵ tháng (${liuYueSiHua.transforms.Ky}) tại ${kyRoleHuman}`,
    });
  } else if (lgnKyRole === 'LNg.Phối' || lgnKyRole === 'LNg.Nô' || lgnKyRole === 'LNg.Huynh') {
    pushAvoid({
      key: 'ky-phoi-no',
      domain: 'Tình duyên',
      title: 'Tránh lời nói nóng vội gây rạn nứt tình cảm; thận trọng khi hùn hạp làm ăn',
      detail: `Sao Hóa Kỵ tháng tại ${kyRoleHuman} dễ gây nghi kỵ, bất đồng quan điểm với bạn đời hoặc cộng sự.`,
      severity: 'medium',
      evidence: `Hóa Kỵ tháng (${liuYueSiHua.transforms.Ky}) tại ${kyRoleHuman}`,
    });
  } else if (lgnKyRole === 'LNg.Di' || lgnKyRole === 'LNg.Phúc') {
    pushAvoid({
      key: 'ky-di-phuc',
      domain: 'Quý nhân',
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
      domain: 'Sức khỏe',
      title: 'Tránh nóng vội va chạm, chú ý an toàn giao thông và kiểm tra kỹ vật sắc nhọn/máy móc',
      detail: 'Kình/Đà tháng kích hoạt dễ tạo xung đột bất ngờ hoặc trì hoãn kế hoạch nếu xử lý hấp tấp.',
      severity: 'medium',
      evidence: satTarget,
    });
  }

  if (overlaps.thaiTueTangHoClash) {
    pushAvoid({
      key: 'tang-ho-clash',
      domain: 'Sức khỏe',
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
      domain: 'Tài chính',
      title: 'Không nên vay mượn đòn bẩy cao hay đặt cược vào dự án thiếu pháp lý rõ ràng',
      detail: 'Địa Không / Địa Kiếp đóng trong trục Mệnh–Tài–Quan tháng này dễ gây biến động nhanh.',
      severity: 'medium',
      evidence: 'Địa Không / Địa Kiếp hiện diện tại trục Mệnh–Tài–Quan tháng',
    });
  }

  // Cảnh báo riêng theo Chính Tinh cung chủ tháng hoặc Tài Bạch tháng
  if (menhProfile.majorNames[0] && avoid.length < 3) {
    const mAdv = getStarAdvice(menhProfile.majorNames[0], 'overall');
    if (mAdv?.avoidTitle) {
      pushAvoid({
        key: `star-avoid-menh-${menhProfile.majorNames[0]}`,
        domain: 'Tổng thể',
        title: mAdv.avoidTitle,
        detail: mAdv.avoidDetail,
        severity: 'normal',
        evidence: `Chính tinh cung chủ tháng: ${menhProfile.majorRawLabel}`,
      });
    }
  }
  if (taiProfile.majorNames[0] && avoid.length < 4) {
    const tAdv = getStarAdvice(taiProfile.majorNames[0], 'wealth');
    if (tAdv?.avoidTitle) {
      pushAvoid({
        key: `star-avoid-tai-${taiProfile.majorNames[0]}`,
        domain: 'Tài chính',
        title: tAdv.avoidTitle,
        detail: `Cung Tài Bạch tháng có ${taiProfile.majorRawLabel}, cần quản trị chặt ngân sách.`,
        severity: 'normal',
        evidence: `Sao Tài Bạch tháng: ${taiProfile.majorRawLabel}`,
      });
    }
  }

  // Bảo đảm luôn có góc nhìn riêng của cung chủ tháng ở phần tránh né (hạn chế)
  pushAvoid({
    key: `palace-bp-avoid-${lgnMenhClean}-${month}`,
    domain: palaceBp.avoidDomain,
    title: palaceBp.avoidTitle,
    detail: palaceBp.avoidDetail,
    severity: 'normal',
    evidence: `Cung chủ tháng tại ${lgnMenh?.chiName || '—'} (${lgnMenhClean})`,
  });

  if (shouldDo.length < 3) {
    pushDo({
      key: `fallback-balance-${lgnMenhClean}`,
      domain: 'Sức khỏe',
      title: `Giữ nhịp sinh hoạt điều độ & bồi đắp hậu phương trong tháng ${month}`,
      detail: `Cân bằng thời gian nghỉ ngơi tại trục Phúc Đức (${lgnPhuc?.chiName || '—'}) – Điền Trạch (${lgnDien?.chiName || '—'}) giúp duy trì sức bền.`,
      severity: 'normal',
      evidence: `Trục Phúc Đức (${lgnPhuc?.chiName || '—'}) & Điền Trạch (${lgnDien?.chiName || '—'}) tháng`,
    });
  }

  if (avoid.length < 2) {
    pushAvoid({
      key: `fallback-social-${lgnMenhClean}`,
      domain: 'Quý nhân',
      title: 'Hạn chế chia sẻ kế hoạch chưa chín muồi hoặc tranh luận chuyện nhỏ nhặt',
      detail: 'Giữ kín chiến lược và kiểm chứng thông tin kỹ trước khi phối hợp.',
      severity: 'normal',
      evidence: `Trục Nô Bộc (${lgnNo?.chiName || '—'}) – Phụ Mẫu (${lgnPhuMau?.chiName || '—'}) tháng`,
    });
  }

  return { shouldDo, avoid };
}

/**
 * Tạo lời khuyên 5 chủ đề cụ thể cho từng tháng (`domainTips`) dựa trên 12 cung xoay Lưu Nguyệt & Tứ Hóa tháng.
 */
function buildMonthlyDomainTips({
  chart,
  rotatedPalaces,
  liuYueSiHua,
  extraStars,
  overlaps,
  scores100,
  starToPalace,
}) {
  const roleOfChi = (chiIdx) => {
    const match = Object.entries(rotatedPalaces).find(([, p]) => p.chiIndex === chiIdx);
    return match ? match[0] : '';
  };
  const lgnLocRole = roleOfChi(starToPalace.get(liuYueSiHua.transforms.Loc)?.chiIndex);
  const lgnQuyenRole = roleOfChi(starToPalace.get(liuYueSiHua.transforms.Quyen)?.chiIndex);
  const lgnKhoaRole = roleOfChi(starToPalace.get(liuYueSiHua.transforms.Khoa)?.chiIndex);
  const lgnKyRole = roleOfChi(starToPalace.get(liuYueSiHua.transforms.Ky)?.chiIndex);

  const configs = [
    {
      id: 'career',
      icon: '💼',
      label: 'Công việc',
      palaceRole: 'LNg.Quan',
      palaceLabel: 'Cung Quan Lộc tháng',
      hitRoles: ['LNg.Quan', 'LNg.Mệnh'],
      defaultDo: 'Hoàn thành dứt điểm đầu việc trọng tâm và cập nhật tiến độ minh bạch.',
      defaultAvoid: 'Tránh nhận quá nhiều việc vặt ngoài kế hoạch làm giảm chất lượng việc chính.',
    },
    {
      id: 'wealth',
      icon: '💰',
      label: 'Tài chính',
      palaceRole: 'LNg.Tài',
      palaceLabel: 'Cung Tài Bạch tháng',
      hitRoles: ['LNg.Tài', 'LNg.Điền'],
      defaultDo: 'Kiểm soát dòng tiền thu–chi hàng tuần và ưu tiên tích lũy phần dư.',
      defaultAvoid: 'Tránh chi tiêu theo cảm hứng hoặc đặt cọc giao dịch thiếu giấy tờ.',
    },
    {
      id: 'love',
      icon: '💕',
      label: 'Tình duyên',
      palaceRole: 'LNg.Phối',
      palaceLabel: 'Cung Phu Thê tháng',
      hitRoles: ['LNg.Phối', 'LNg.Tử', 'LNg.Phúc'],
      defaultDo: 'Chủ động lắng nghe, giữ thái độ dịu dàng và tạo buổi hẹn trò chuyện riêng.',
      defaultAvoid: 'Tránh mang bực dọc bên ngoài về trút lên người thân hoặc nói lời tự ái.',
    },
    {
      id: 'health',
      icon: '🌿',
      label: 'Sức khỏe',
      palaceRole: 'LNg.Tật',
      palaceLabel: 'Cung Tật Ách tháng',
      hitRoles: ['LNg.Tật', 'LNg.Mệnh'],
      defaultDo: 'Ngủ đủ giấc, duy trì vận động nhẹ và kiểm tra sức khỏe khi có dấu hiệu mỏi.',
      defaultAvoid: 'Tránh thức đêm kéo dài, bỏ bữa hoặc cố làm quá ngưỡng hồi phục.',
    },
    {
      id: 'social',
      icon: '🤝',
      label: 'Quý nhân',
      palaceRole: 'LNg.Di',
      palaceLabel: 'Cung Thiên Di tháng',
      hitRoles: ['LNg.Di', 'LNg.Nô', 'LNg.Huynh'],
      defaultDo: 'Chủ động giữ liên lạc với người đáng tin và cởi mở chia sẻ giá trị cùng có lợi.',
      defaultAvoid: 'Tránh tin vội lời hứa chưa kiểm chứng hoặc bàn chuyện nội bộ nơi đông người.',
    },
  ];

  return configs.map((cfg) => {
    const pObj = rotatedPalaces[cfg.palaceRole];
    const prof = resolvePalaceStarProfile(chart, pObj);
    const primaryStar = prof.majorNames[0];
    const starAdv = primaryStar ? getStarAdvice(primaryStar, cfg.id) : null;

    let doText = starAdv?.doTitle ? `${starAdv.doTitle}.` : cfg.defaultDo;
    let avoidText = starAdv?.avoidTitle ? `${starAdv.avoidTitle}.` : cfg.defaultAvoid;
    const basisTags = [];

    if (cfg.hitRoles.includes(lgnLocRole)) {
      basisTags.push('Hội Hóa Lộc tháng');
      if (cfg.id === 'wealth') {
        doText = 'Tài khí vượng: chủ động mở rộng doanh thu, thu hồi công nợ hoặc chốt giao dịch tốt.';
      } else if (cfg.id === 'love') {
        doText = 'Duyên khí cởi mở: thuận lợi tỏ bày, kết nối người mới hoặc tạo niềm vui chung.';
      }
    }
    if (cfg.hitRoles.includes(lgnQuyenRole)) {
      basisTags.push('Hội Hóa Quyền tháng');
      if (cfg.id === 'career') {
        doText = 'Có lực nắm quyền chủ động: mạnh dạn đề xuất phương án và dẫn dắt tiến độ.';
      }
    }
    if (cfg.hitRoles.includes(lgnKhoaRole)) {
      basisTags.push('Hội Hóa Khoa tháng');
      if (cfg.id === 'career' || cfg.id === 'social') {
        doText = 'Quý nhân và tri thức trợ lực: thuận lợi thi cử, học hỏi, giải quyết giấy tờ êm đẹp.';
      }
    }
    if (cfg.hitRoles.includes(lgnKyRole)) {
      basisTags.push('Gặp Hóa Kỵ tháng');
      if (cfg.id === 'career') {
        avoidText = 'Dễ vướng thủ tục hoặc hiểu lầm sếp/đồng nghiệp: đọc kỹ văn bản và giữ bình tĩnh.';
      } else if (cfg.id === 'wealth') {
        avoidText = 'Tránh cho vay, bảo lãnh hoặc đầu tư lướt sóng vì dễ kẹt vốn bất ngờ.';
      } else if (cfg.id === 'love') {
        avoidText = 'Dễ nảy sinh nghi kỵ chuyện nhỏ: nên hỏi rõ thay vì im lặng suy diễn.';
      } else if (cfg.id === 'health') {
        avoidText = 'Giảm thức khuya và căng thẳng; ưu tiên nghỉ ngơi đúng giờ.';
      } else if (cfg.id === 'social') {
        avoidText = 'Thận trọng lời ăn tiếng nói và rà soát kỹ cam kết trước khi hợp tác.';
      }
    }

    if (cfg.id === 'wealth' && overlaps.songLoc) {
      basisTags.push('Song Lộc hội chiếu');
      doText = 'Song Lộc nâng đỡ: rất hợp đàm phán giá trị hợp đồng, kinh doanh và mở rộng nguồn thu.';
    } else if (cfg.id === 'wealth' && (extraStars.locTonChi === pObj?.chiIndex)) {
      basisTags.push('Lộc Tồn tháng');
    }
    if (cfg.id === 'health' && overlaps.thaiTueTangHoClash) {
      basisTags.push('Tang Môn / Bạch Hổ');
      avoidText = 'Chú ý đi lại an toàn, nghỉ ngơi sớm và không làm việc quá sức.';
    }
    if (
      cfg.id === 'love' &&
      palaceHasAnyStar(pObj, ['Hồng Loan', 'Thiên Hỷ', 'Đào Hoa', 'L.Hồng Loan', 'L.Thiên Hỷ'])
    ) {
      basisTags.push('Đào Hồng Hỷ chiếu');
      doText = 'Đào Hồng Hỷ chiếu: rất đẹp cho hẹn hò, kết giao và hâm nóng tình cảm.';
    } else if (cfg.id === 'love' && palaceHasAnyStar(pObj, ['Cô Thần', 'Quả Tú'])) {
      basisTags.push('Cô Quả đồng độ');
      doText = 'Chủ động nhắn tin, chia sẻ suy nghĩ nhiều hơn để tránh cảm giác xa cách.';
    }

    const scoreVal = Number(scores100?.[cfg.id] ?? scores100?.overall ?? 66);
    const posture = scoreVal >= 76 ? 'expand' : scoreVal < 66 ? 'defend' : 'steady';
    const basisParts = [
      `${cfg.palaceLabel} tại ${prof.chiName || '—'} (${prof.majorRawLabel})`,
      ...basisTags,
    ];

    return {
      id: cfg.id,
      icon: cfg.icon,
      label: cfg.label,
      score100: scoreVal,
      posture,
      doText,
      avoidText,
      basis: basisParts.join(' · '),
    };
  });
}

/**
 * Xây dựng Bộ Cẩm Nang Hành Động Theo 6 Chủ Đề Cả Năm (`annualDomainGuidance`)
 * dựa trực tiếp trên Lưu Niên (12 cung xoay năm, Tứ Hóa năm, Đại Hạn, Tiểu Hạn và 12 tháng Âm lịch).
 */
function buildAnnualDomainGuidance({
  chart,
  yearNum,
  yearCanChi,
  annualEval,
  activeDaXian,
  tieuHanCung,
  liuNianSihua,
  months,
  norm,
}) {
  const palates = chart?.palates || [];
  const lnOverlay = buildYunxianOverlay(chart, {
    mode: 'liunian',
    viewYear: yearNum,
    birthLunarMonth: norm.lunarMonth,
    birthHourIndex: norm.lunarHourIndex,
    schoolConfig: norm.schoolConfig,
    birthYear: norm.lunarYear,
  });

  const lnRotated = {};
  for (const [chiIdxStr, roleName] of Object.entries(lnOverlay?.luuNienPalaceMap || {})) {
    const pObj = palates.find((p) => p.chiIndex === Number(chiIdxStr));
    if (pObj) lnRotated[roleName] = pObj;
  }

  const aspectMap = Object.fromEntries((annualEval?.aspects || []).map((a) => [a.id, a]));
  const starMap = buildStarLookupMap(chart);
  const roleOfLnChi = (chiIdx) => {
    const found = Object.entries(lnRotated).find(([, p]) => p.chiIndex === chiIdx);
    return found ? found[0] : '';
  };

  const lnLocRole = roleOfLnChi(starMap.get(liuNianSihua.transforms.Loc)?.chiIndex);
  const lnQuyenRole = roleOfLnChi(starMap.get(liuNianSihua.transforms.Quyen)?.chiIndex);
  const lnKhoaRole = roleOfLnChi(starMap.get(liuNianSihua.transforms.Khoa)?.chiIndex);
  const lnKyRole = roleOfLnChi(starMap.get(liuNianSihua.transforms.Ky)?.chiIndex);

  const lnRoleHumanMap = {
    'LN.Mệnh': 'cung Lưu Thái Tuế (Mệnh năm)',
    'LN.Phụ': 'cung Phụ Mẫu năm',
    'LN.Phúc': 'cung Phúc Đức năm',
    'LN.Điền': 'cung Điền Trạch năm',
    'LN.Quan': 'cung Quan Lộc năm',
    'LN.Nô': 'cung Nô Bộc năm',
    'LN.Di': 'cung Thiên Di năm',
    'LN.Tật': 'cung Tật Ách năm',
    'LN.Tài': 'cung Tài Bạch năm',
    'LN.Tử': 'cung Tử Tức năm',
    'LN.Phối': 'cung Phu Thê năm',
    'LN.Huynh': 'cung Huynh Đệ năm',
  };

  const domainSpecs = {
    overall: {
      roles: ['LN.Mệnh', 'LN.Phúc'],
      primaryRole: 'LN.Mệnh',
      palaceTitle: 'Cung Lưu Thái Tuế năm',
      expandHeadline: `Năm ${yearNum} thuận mở rộng định hướng cá nhân & tận dụng cao điểm quý nhân.`,
      steadyHeadline: `Năm ${yearNum} cân bằng ổn định: vừa củng cố nội lực vừa tiến bước có chọn lọc.`,
      defendHeadline: `Năm ${yearNum} ưu tiên đi chậm chắc, giữ sức bền và bảo toàn thành quả cốt lõi.`,
    },
    career: {
      roles: ['LN.Quan', 'LN.Mệnh', 'LN.Phụ'],
      primaryRole: 'LN.Quan',
      palaceTitle: 'Cung Quan Lộc năm',
      expandHeadline: 'Sự nghiệp rộng cửa bứt phá, thuận thăng tiến, đảm nhận trọng trách hoặc mở dự án.',
      steadyHeadline: 'Công việc duy trì nhịp ổn định; phù hợp chuẩn hóa năng lực và nâng cấp chuyên môn.',
      defendHeadline: 'Sự nghiệp cần thận trọng trong thay đổi lớn; ưu tiên giữ ổn định và rà soát quy trình.',
    },
    wealth: {
      roles: ['LN.Tài', 'LN.Điền'],
      primaryRole: 'LN.Tài',
      palaceTitle: 'Cung Tài Bạch năm',
      expandHeadline: 'Tài chính sáng rõ với cơ hội tăng thu nhập chính, ký kết sinh lời và tích lũy tài sản.',
      steadyHeadline: 'Dòng tiền ổn định vừa tầm; lấy tiết kiệm kỷ luật và tích sản an toàn làm gốc.',
      defendHeadline: 'Quản trị chặt chi tiêu, giữ quỹ dự phòng tiền mặt và hạn chế đầu tư mạo hiểm.',
    },
    love: {
      roles: ['LN.Phối', 'LN.Tử', 'LN.Phúc'],
      primaryRole: 'LN.Phối',
      palaceTitle: 'Cung Phu Thê năm',
      expandHeadline: 'Nhân duyên cởi mở, gia đạo hài hòa; thuận kết nối người tâm đầu ý hợp hoặc tin vui nhà cửa.',
      steadyHeadline: 'Tình cảm bình hòa êm ấm; sự quan tâm nhỏ hằng ngày giữ lửa gắn kết bền chặt.',
      defendHeadline: 'Chuyện tình cảm cần kiên nhẫn lắng nghe, giảm cái tôi để tránh hiểu lầm tích tụ.',
    },
    health: {
      roles: ['LN.Tật', 'LN.Phúc'],
      primaryRole: 'LN.Tật',
      palaceTitle: 'Cung Tật Ách năm',
      expandHeadline: 'Thể trạng và tinh thần vững vàng, khả năng hồi phục tốt để đáp ứng mục tiêu lớn.',
      steadyHeadline: 'Sức khỏe ở mức ổn định; duy trì nhịp ăn ngủ đều và vận động vừa phải sẽ rất dẻo dai.',
      defendHeadline: 'Cần đặt chế độ nghỉ ngơi và khám định kỳ lên hàng đầu, tránh vắt kiệt sức lực.',
    },
    social: {
      roles: ['LN.Di', 'LN.Nô', 'LN.Huynh'],
      primaryRole: 'LN.Di',
      palaceTitle: 'Cung Thiên Di – Nô Bộc năm',
      expandHeadline: 'Quý nhân và đối tác trợ lực đắc lực; ra ngoài giao thương dễ gặp người nâng đỡ.',
      steadyHeadline: 'Mạng lưới quan hệ hài hòa; chọn lọc người cùng chí hướng để hợp tác dài lâu.',
      defendHeadline: 'Giữ giao tiếp chừng mực, minh bạch quyền lợi và tránh tin cam kết miệng vội vàng.',
    },
  };

  return DOMAIN_META.map((meta) => {
    const spec = domainSpecs[meta.id];
    const score100 =
      meta.id === 'overall'
        ? annualEval.overall.score100
        : aspectMap[meta.id]?.score100 ?? annualEval.overall.score100;
    const stars = Math.round((score100 / 20) * 10) / 10;
    const tier = getRatingTier(stars);
    const posture = postureFromScore100(score100);
    const postureLabel =
      posture === 'expand'
        ? '🚀 Thuận lợi mở rộng'
        : posture === 'defend'
          ? '🌿 Chậm nhịp · Giữ vững'
          : '⚖️ Bình hòa · Tích lũy';

    const primaryPalace = lnRotated[spec.primaryRole];
    const primaryProf = resolvePalaceStarProfile(chart, primaryPalace);
    const secondaryPalace = spec.roles[1] ? lnRotated[spec.roles[1]] : null;
    const secondaryProf = secondaryPalace ? resolvePalaceStarProfile(chart, secondaryPalace) : null;
    const primaryStar = primaryProf.majorNames[0] || secondaryProf?.majorNames[0] || 'Thiên Phủ';
    const starAdv = getStarAdvice(primaryStar, meta.id) || getStarAdvice(primaryStar, 'overall');

    const rankedMonths = [...months].sort(
      (a, b) =>
        (b.scores100?.[meta.id] ?? b.scores100.overall) -
          (a.scores100?.[meta.id] ?? a.scores100.overall) || a.month - b.month,
    );
    const bestMonths = rankedMonths.slice(0, 2).map((m) => ({
      month: m.month,
      canChiMonth: m.canChiMonth,
      score100: m.scores100?.[meta.id] ?? m.scores100.overall,
      note: m.focusDomainLabel,
    }));
    const watchMonths = [...rankedMonths]
      .reverse()
      .slice(0, 2)
      .map((m) => ({
        month: m.month,
        canChiMonth: m.canChiMonth,
        score100: m.scores100?.[meta.id] ?? m.scores100.overall,
        note: m.focusDomainLabel,
      }));

    const sihuaNotes = [];
    if (spec.roles.includes(lnLocRole)) {
      sihuaNotes.push(`Hóa Lộc năm (${liuNianSihua.transforms.Loc}) nhập ${lnRoleHumanMap[lnLocRole]}`);
    }
    if (spec.roles.includes(lnQuyenRole)) {
      sihuaNotes.push(`Hóa Quyền năm (${liuNianSihua.transforms.Quyen}) kích hoạt ${lnRoleHumanMap[lnQuyenRole]}`);
    }
    if (spec.roles.includes(lnKhoaRole)) {
      sihuaNotes.push(`Hóa Khoa năm (${liuNianSihua.transforms.Khoa}) trợ lực ${lnRoleHumanMap[lnKhoaRole]}`);
    }
    if (spec.roles.includes(lnKyRole)) {
      sihuaNotes.push(`Hóa Kỵ năm (${liuNianSihua.transforms.Ky}) lưu tâm tại ${lnRoleHumanMap[lnKyRole]}`);
    }

    const activeAuxiliary = [];
    const checkAux = (name) => spec.roles.some((r) => palaceHasAnyStar(lnRotated[r], [name, `L.${name}`]));
    if (checkAux('Lộc Tồn')) activeAuxiliary.push('Lộc Tồn');
    if (checkAux('Thiên Mã')) activeAuxiliary.push('Thiên Mã');
    if (checkAux('Thiên Khôi') || checkAux('Thiên Việt')) activeAuxiliary.push('Khôi Việt');
    if (checkAux('Tả Phụ') || checkAux('Hữu Bật')) activeAuxiliary.push('Tả Hữu');
    if (checkAux('Văn Xương') || checkAux('Văn Khúc')) activeAuxiliary.push('Xương Khúc');
    if (checkAux('Hồng Loan') || checkAux('Thiên Hỷ') || checkAux('Đào Hoa')) activeAuxiliary.push('Đào Hồng Hỷ');
    if (checkAux('Địa Không') || checkAux('Địa Kiếp')) activeAuxiliary.push('Không Kiếp');
    if (checkAux('Kình Dương') || checkAux('Đà La')) activeAuxiliary.push('Kình Đà');
    if (checkAux('Tang Môn') || checkAux('Bạch Hổ')) activeAuxiliary.push('Tang Hổ');
    if (checkAux('Đại Hao') || checkAux('Tiểu Hao')) activeAuxiliary.push('Song Hao');

    const headline =
      posture === 'expand'
        ? spec.expandHeadline
        : posture === 'defend'
          ? spec.defendHeadline
          : spec.steadyHeadline;

    const summaryParts = [
      `Trong năm ${yearNum} (${yearCanChi}), ${spec.palaceTitle} đóng tại ${primaryProf.chiName || '—'} với tổ hợp ${primaryProf.majorRawLabel}, đạt ${score100}/100 (${tier.tierLabel}).`,
    ];
    if (sihuaNotes.length > 0) {
      summaryParts.push(`Điểm nhấn Tứ Hóa năm: ${sihuaNotes.join('; ')}.`);
    } else if (activeDaXian?.natalChucNang && meta.id === 'overall') {
      summaryParts.push(`Nền Đại Hạn ${activeDaXian.startAge}–${activeDaXian.endAge} tuổi tại cung ${activeDaXian.natalChucNang}${tieuHanCung ? ` cùng Tiểu Hạn ${tieuHanCung}` : ''} định hình nhịp vận tổng thể cả năm.`);
    } else {
      summaryParts.push(`Nhịp thuận nhất rơi vào Tháng ${bestMonths.map((b) => b.month).join(' & Tháng ')}, trong khi Tháng ${watchMonths.map((w) => w.month).join(' & Tháng ')} nên đi chậm rà soát kỹ.`);
    }

    const shouldDoList = [];
    const seenTitle = new Set();
    const addDo = (title, detail) => {
      if (!title || seenTitle.has(title) || shouldDoList.length >= 4) return;
      seenTitle.add(title);
      shouldDoList.push({ title, detail });
    };

    if (starAdv?.doTitle) {
      addDo(starAdv.doTitle, starAdv.doDetail);
    }
    if ((spec.roles.includes(lnLocRole) || checkAux('Lộc Tồn')) && ['overall', 'wealth', 'career'].includes(meta.id)) {
      addDo(
        `Tận dụng cát khí tài lộc tại ${primaryProf.palaceName}`,
        'Năm có Hóa Lộc / Lộc Tồn trợ lực trực tiếp; nên mạnh dạn thương lượng quyền lợi, triển khai nguồn thu mới hoặc tích sản có chọn lọc.',
      );
    }
    if ((spec.roles.includes(lnQuyenRole) || spec.roles.includes(lnKhoaRole)) && ['overall', 'career', 'wealth'].includes(meta.id)) {
      addDo(
        'Khẳng định năng lực chuyên môn & chuẩn hóa giấy tờ, chứng chỉ',
        'Hóa Quyền / Hóa Khoa giúp phát ngôn có trọng lượng, thuận lợi thi cử, thăng cấp và giải quyết thủ tục quan trọng.',
      );
    }
    if ((meta.id === 'social' || checkAux('Thiên Mã') || checkAux('Khôi Việt')) && ['overall', 'career', 'social'].includes(meta.id)) {
      addDo(
        'Chủ động mở rộng hợp tác, kết nối mentor và đi công tác ngoài địa bàn',
        'Quý nhân & sao dịch chuyển kích hoạt: cơ hội tốt thường đến qua giới thiệu hoặc bối cảnh làm việc mới.',
      );
    }
    if (meta.id === 'love' && (spec.roles.includes(lnLocRole) || checkAux('Đào Hồng Hỷ'))) {
      addDo(
        'Chủ động mở lòng, hẹn hò hoặc tổ chức dịp sum họp ấm áp cùng người thương',
        'Cát tinh duyên khí hội tụ giúp dễ hóa giải hiểu lầm cũ và thu hút kết nối chân thành.',
      );
    }
    if (meta.id === 'health' && spec.roles.includes(lnKhoaRole)) {
      addDo(
        'Ưu tiên phương pháp chăm sóc sức khỏe khoa học & tham vấn bác sĩ uy tín',
        'Hóa Khoa trợ giải ách: tầm soát định kỳ và điều chỉnh lối sống sớm mang lại hiệu quả hồi phục rất tốt.',
      );
    }

    const domainDoTemplates = {
      overall: [
        {
          title: `Dồn trọng tâm cho mảng ${primaryProf.palaceName} trong Tháng ${bestMonths[0]?.month || 2} & Tháng ${bestMonths[1]?.month || 8}`,
          detail: 'Lập kế hoạch 2–3 cột mốc lớn cho cả năm theo nhịp tháng sáng để tập trung nguồn lực đúng điểm rơi.',
        },
        {
          title: 'Giữ kỷ luật đánh giá lại mục tiêu vào cuối mỗi quý Âm lịch',
          detail: 'Điều chỉnh kịp thời ở các tháng bình hòa giúp bạn đón sóng tăng trưởng cuối năm nhẹ nhàng.',
        },
        {
          title: 'Xây quỹ dự phòng thời gian & tài chính tối thiểu trước khi mở hướng mới',
          detail: 'Chủ động chuẩn bị hậu phương giúp tâm lý vững vàng trước mọi biến động ngắn hạn.',
        },
      ],
      career: [
        {
          title: `Đẩy mạnh đề xuất, ký kết hoặc nâng cấp vị thế vào Tháng ${bestMonths[0]?.month || 2} & Tháng ${bestMonths[1]?.month || 8}`,
          detail: 'Đây là 2 tháng điểm Sự nghiệp cao nhất trong năm; nên chuẩn bị hồ sơ/sản phẩm sớm để chốt đúng nhịp.',
        },
        {
          title: 'Chuẩn hóa quy trình làm việc & đo lường hiệu quả định lượng hằng tháng',
          detail: 'Có số liệu thành tích rõ ràng giúp việc đàm phán thu nhập hoặc thăng tiến thuyết phục hơn.',
        },
        {
          title: 'Đầu tư 1 kỹ năng lõi có tính chuyển đổi cao cho giai đoạn 2–3 năm tới',
          detail: 'Học có mục tiêu giúp bạn đi trước xu hướng ngành và tăng độ an toàn nghề nghiệp.',
        },
      ],
      wealth: [
        {
          title: 'Phân bổ tiền theo nguyên tắc: dự phòng an toàn – tích lũy dài hạn – mở rộng có hạn mức',
          detail: `Tập trung cơ hội tăng thu vào Tháng ${bestMonths[0]?.month || 2} & Tháng ${bestMonths[1]?.month || 8}, giữ chắc tiền mặt ở các tháng trầm.`,
        },
        {
          title: 'Rà soát công nợ, chi phí định kỳ & tối ưu hiệu suất tài sản đang nắm giữ',
          detail: 'Cắt các khoản chi rò rỉ nhỏ hằng tháng tạo ra khoản dư tích lũy đáng kể cuối năm.',
        },
        {
          title: 'Đa dạng hóa nguồn thu dựa trên chuyên môn hoặc tài sản thật',
          detail: 'Tránh phụ thuộc 100% vào một nguồn đơn lẻ khi thị trường biến động.',
        },
      ],
      love: [
        {
          title: 'Dành lịch hẹn định kỳ để trò chuyện sâu & đồng bộ kỳ vọng sống',
          detail: 'Với người đã có đôi: lắng nghe và chia sẻ việc nhà giúp giải tỏa hiểu lầm nhỏ trước khi tích tụ.',
        },
        {
          title: `Người độc thân nên mở rộng giao lưu lành mạnh nhất vào Tháng ${bestMonths[0]?.month || 2} & Tháng ${bestMonths[1]?.month || 8}`,
          detail: 'Tham gia cộng đồng chuyên môn, thể thao hoặc thiện nguyện dễ gặp người đồng điệu giá trị.',
        },
        {
          title: 'Xây dựng quy tắc tôn trọng gia đình hai bên & minh bạch tài chính chung',
          detail: 'Rõ ràng trách nhiệm giúp đời sống hôn nhân nhẹ nhàng và tin cậy dài lâu.',
        },
      ],
      health: [
        {
          title: 'Duy trì lịch ngủ cố định trước 23h & vận động 3–4 buổi/tuần',
          detail: 'Nhịp sinh hoạt ổn định giúp nội tiết, hệ thần kinh và khả năng tự phục hồi luôn ở mức cao.',
        },
        {
          title: `Khám sức khỏe tổng quát & giảm tải công việc trước Tháng ${watchMonths[0]?.month || 6}`,
          detail: 'Phòng ngừa sớm tại các tháng điểm sức khỏe thấp giúp tránh suy nhược dây chuyền.',
        },
        {
          title: 'Thực hành giải tỏa stress hằng ngày (đi bộ, thở sâu, viết xuống mối lo)',
          detail: 'Chăm sóc sức khỏe tinh thần giúp giấc ngủ sâu và hạn chế mệt mỏi kéo dài.',
        },
      ],
      social: [
        {
          title: 'Chủ động chăm sóc lại 5–10 mối quan hệ quý nhân & đồng nghiệp chất lượng nhất',
          detail: 'Một lời hỏi thăm chân thành hoặc chia sẻ thông tin hữu ích giúp mở lại nhiều cơ hội hợp tác.',
        },
        {
          title: 'Tìm kiếm mentor hoặc nhóm cố vấn có kinh nghiệm thực chiến trong ngành',
          detail: 'Học từ trải nghiệm người đi trước giúp rút ngắn thời gian thử sai trong năm.',
        },
        {
          title: 'Xây dựng uy tín qua việc giao hẹn đúng hạn và giữ lời cam kết',
          detail: 'Uy tín cá nhân chính là bộ lọc tự nhiên thu hút cộng sự tử tế.',
        },
      ],
    };

    for (const item of domainDoTemplates[meta.id] || []) {
      addDo(item.title, item.detail);
    }

    const avoidList = [];
    const seenAvoidTitle = new Set();
    const addAvoid = (title, detail) => {
      if (!title || seenAvoidTitle.has(title) || avoidList.length >= 3) return;
      seenAvoidTitle.add(title);
      avoidList.push({ title, detail });
    };

    if (starAdv?.avoidTitle) {
      addAvoid(
        starAdv.avoidTitle,
        starAdv.avoidDetail || `Sao ${primaryStar} lưu ý cần giữ cân bằng khi xử lý tình huống liên quan đến ${meta.shortLabel.toLowerCase()}.`,
      );
    }
    if (spec.roles.includes(lnKyRole)) {
      addAvoid(
        `Thận trọng với áp lực từ Hóa Kỵ năm (${liuNianSihua.transforms.Ky}) tại ${lnRoleHumanMap[lnKyRole]}`,
        `Tránh quyết định nóng vội hoặc ký cam kết thiếu kiểm tra kỹ, nhất là vào Tháng ${watchMonths.map((w) => w.month).join(' & Tháng ')}.`,
      );
    }
    if (checkAux('Không Kiếp') || checkAux('Song Hao')) {
      addAvoid(
        'Tránh dùng đòn bẩy nợ quá sức hoặc chi tiêu theo phong trào thiếu kiểm soát',
        'Không Kiếp / Song Hao dễ tạo biến động bất ngờ; luôn kiểm tra biên độ an toàn trước khi xuống tiền.',
      );
    }
    if (checkAux('Kình Đà') || checkAux('Tang Hổ')) {
      addAvoid(
        'Hạn chế tranh chấp trực diện, lái xe vội hoặc bỏ qua dấu hiệu quá tải thể lực',
        'Kình Đà / Tang Hổ nhắc ưu tiên an toàn, bình tĩnh và kiểm tra kỹ trước mọi thao tác rủi ro.',
      );
    }

    const domainAvoidTemplates = {
      overall: [
        {
          title: `Không triển khai thay đổi lớn vào Tháng ${watchMonths[0]?.month || 6} khi chưa có phương án B`,
          detail: 'Các tháng điểm thấp phù hợp rà soát nội bộ hơn là mạo hiểm mở rộng ồ ạt.',
        },
        {
          title: 'Tránh ôm đồm nhiều mục tiêu trái ngược nhau cùng lúc',
          detail: 'Phân tán nguồn lực khiến cả năm bận rộn nhưng kết quả cuối năm không rõ nét.',
        },
      ],
      career: [
        {
          title: 'Tránh nghỉ việc hoặc chuyển hướng đột ngột theo cảm xúc nhất thời',
          detail: 'Chuẩn bị kỹ nguồn tài chính đệm và cơ hội kế tiếp trước khi rời vị trí hiện tại.',
        },
        {
          title: 'Không ký kết hợp đồng, cam kết KPI hay biên bản miệng thiếu xác nhận rõ ràng',
          detail: 'Mọi thỏa thuận phạm vi công việc nên lưu vết bằng văn bản.',
        },
      ],
      wealth: [
        {
          title: 'Tuyệt đối tránh đầu tư theo tâm lý đám đông, vay nợ đòn bẩy cao hoặc bảo lãnh hộ',
          detail: `Đặc biệt thận trọng dòng tiền vào Tháng ${watchMonths.map((w) => w.month).join(' & Tháng ')}.`,
        },
        {
          title: 'Không chi tiêu vượt dòng tiền thực để chạy theo hình thức',
          detail: 'Giữ kỷ luật chi tiêu giúp bạn chủ động chớp cơ hội thật khi thị trường điều chỉnh.',
        },
      ],
      love: [
        {
          title: 'Tránh im lặng chiến tranh lạnh hoặc nói lời tổn thương lúc đang căng thẳng công việc',
          detail: 'Tách bạch áp lực ngoài xã hội khỏi không gian gia đình.',
        },
        {
          title: 'Hạn chế đưa người thứ ba vào can thiệp quá sâu chuyện riêng tư đôi lứa',
          detail: 'Hai người đối thoại thẳng thắn luôn hiệu quả hơn nghe đồn đoán bên ngoài.',
        },
      ],
      health: [
        {
          title: 'Không chủ quan bỏ qua triệu chứng lặp lại (mất ngủ, đau dạ dày, huyết áp, đau mỏi)',
          detail: 'Điều chỉnh sớm ngay khi mới chớm giúp hồi phục rất nhanh.',
        },
        {
          title: 'Hạn chế chất kích thích, thức khuya và lạm dụng cà phê thay cho nghỉ ngơi',
          detail: 'Giữ nhịp phục hồi tự nhiên quan trọng hơn chạy nước rút ngắn hạn.',
        },
        {
          title: `Tránh vắt kiệt sức lực hoặc mạo hiểm thể chất vào Tháng ${watchMonths[0]?.month || 6} & Tháng ${watchMonths[1]?.month || 12}`,
          detail: 'Hai tháng sức khỏe trầm nhất trong năm nên giảm nhịp di chuyển dày đặc và ưu tiên ngủ đủ.',
        },
      ],
      social: [
        {
          title: 'Tránh chia sẻ bí mật công việc, thu nhập hoặc kế hoạch chưa xong với người xã giao',
          detail: 'Giảm tối đa thị phi và sự cạnh tranh ngầm không đáng có.',
        },
        {
          title: 'Không hùn hạp kinh doanh khi chưa thống nhất văn bản phân chia trách nhiệm & rủi ro',
          detail: 'Rõ ràng từ đầu giúp giữ được cả công việc lẫn tình bạn lâu dài.',
        },
        {
          title: `Thận trọng khi mở rộng quan hệ mới hoặc ký hợp đồng miệng vào Tháng ${watchMonths[0]?.month || 6}`,
          detail: 'Kiểm chứng uy tín đối tác qua nhiều kênh trước khi trao niềm tin lớn.',
        },
      ],
    };

    for (const item of domainAvoidTemplates[meta.id] || []) {
      addAvoid(item.title, item.detail);
    }

    const basisParts = [
      `${spec.palaceTitle} tại ${primaryProf.chiName || '—'} (${primaryProf.majorRawLabel})`,
    ];
    if (sihuaNotes.length > 0) basisParts.push(...sihuaNotes);
    if (activeAuxiliary.length > 0) basisParts.push(`Phụ tinh hội: ${activeAuxiliary.join(', ')}`);

    const palaceContext = spec.roles
      .map((roleKey) => {
        const rolePalace = lnRotated[roleKey];
        if (!rolePalace) return null;
        const prof = resolvePalaceStarProfile(chart, rolePalace);
        const auxNames = (rolePalace.phuTinh || [])
          .map(stripStarName)
          .filter(Boolean)
          .slice(0, 8);
        return {
          role: roleKey,
          roleLabel: lnRoleHumanMap[roleKey] || roleKey,
          chiName: prof.chiName || '—',
          natalPalace: prof.palaceName || '—',
          majorStars: prof.majorRawLabel || 'Vô Chính Diệu',
          auxStars: auxNames,
        };
      })
      .filter(Boolean);

    return {
      id: meta.id,
      icon: meta.icon,
      label: meta.label,
      shortLabel: meta.shortLabel,
      score100,
      stars,
      tierLabel: tier.tierLabel,
      posture,
      postureLabel,
      headline,
      summary: summaryParts.join(' '),
      shouldDo: shouldDoList,
      avoid: avoidList,
      bestMonths,
      watchMonths,
      classicalBasis: basisParts.join(' · '),
      palaceContext,
    };
  });
}

function postureFromScore100(score100) {
  if (score100 >= 76) return 'expand';
  if (score100 < 66) return 'defend';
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
    let directMonthScore100 = Math.max(
      60,
      Math.min(96, Number(monthEval.overall?.score100 ?? 66)),
    );
    if (kyTrungKy && directMonthScore100 >= 74) {
      directMonthScore100 = 66;
    }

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
      return Math.max(60, Math.min(96, Math.round(base100 + bonus)));
    };

    const careerScore = axisScoreFromEval(aspectMap.career);
    const wealthScore = axisScoreFromEval(
      aspectMap.wealth,
      (overlaps.songLoc ? 3 : 0) - (overlaps.kyTrungKy ? 4 : 0),
    );
    const loveScore = axisScoreFromEval(aspectMap.love);
    const healthScore = axisScoreFromEval(
      aspectMap.health,
      -(overlaps.thaiTueTangHoClash ? 3 : 0) - (overlaps.kyTrungKy ? 3 : 0),
    );
    const socialScore = axisScoreFromEval(aspectMap.social);

    let postureLabel = '⚖️ Bình hòa · Giữ nhịp';
    if (posture === 'expand') {
      postureLabel = '🚀 Cát · Thuận lợi mở rộng';
    } else if (posture === 'defend') {
      postureLabel = '🌿 Chậm nhịp · Cẩn trọng giữ sức';
    }

    const guidance = buildMonthlyActionGuidance({
      chart: annualChart,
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
    const monthScores100 = {
      overall: overallScore100,
      career: careerScore,
      wealth: wealthScore,
      love: loveScore,
      health: healthScore,
      social: socialScore,
    };
    const domainTips = buildMonthlyDomainTips({
      chart: annualChart,
      rotatedPalaces,
      liuYueSiHua,
      extraStars,
      overlaps,
      scores100: monthScores100,
      starToPalace,
    });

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
      scores100: monthScores100,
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
      domainTips,
      shouldDo: guidance.shouldDo,
      avoid: guidance.avoid,
    });
  }

  let annualPostureLabel = '⚖️ Năm Bình Hòa & Tích Lũy';
  if (annualPosture === 'expand') {
    annualPostureLabel = `🚀 Năm Cát (${annualTier.tierLabel}) · Thuận Lợi Mở Rộng`;
  } else if (annualPosture === 'defend') {
    annualPostureLabel = `🌿 Năm Tích Lũy (${annualTier.tierLabel}) · Chậm Nhịp Giữ Sức`;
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

  const annualDomainGuidance = buildAnnualDomainGuidance({
    chart: annualChart,
    yearNum,
    yearCanChi,
    annualEval,
    activeDaXian,
    tieuHanCung: annualChart.tieuHanCung || '',
    liuNianSihua: liuNianSiHua,
    months,
    norm,
  });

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
    natalInfo: {
      canChiNam: annualChart.canChiNam || '',
      amDuongNamNu: annualChart.amDuongNamNu || '',
      banMenhNapAm: annualChart.banMenhNapAm || '',
      cucName: annualChart.cucName || '',
      menhCung: annualChart.menhCung || '',
      thanCung: annualChart.thanCung || '',
      menhChu: annualChart.menhChu || '',
      thanChu: annualChart.thanChu || '',
    },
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
    annualDomainGuidance,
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

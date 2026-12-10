/**
 * Tết Calendar Engine — HuyenHocApp "Xuân Đinh Mùi 2027"
 *
 * Mọi mốc ngày, Can Chi ngày/giờ, hướng Hỷ Thần – Tài Thần, giờ Hoàng Đạo
 * và sao Cửu Tinh nhập trung cung đều được đọc trực tiếp từ thư viện lịch
 * `lunar-javascript` (không tự bịa bảng tra). Phần chấm điểm tuổi xông đất dùng
 * bộ quy tắc Can Chi – Ngũ Hành dân gian phổ biến và được trả về kèm lý do để
 * người dùng tự đối chiếu.
 */
import { Lunar, Solar } from 'lunar-javascript';

export const THIEN_CAN = ['Giáp', 'Ất', 'Bính', 'Đinh', 'Mậu', 'Kỷ', 'Canh', 'Tân', 'Nhâm', 'Quý'];
export const DIA_CHI = ['Tý', 'Sửu', 'Dần', 'Mão', 'Thìn', 'Tỵ', 'Ngọ', 'Mùi', 'Thân', 'Dậu', 'Tuất', 'Hợi'];
export const CON_GIAP = ['Chuột', 'Trâu', 'Hổ', 'Mèo', 'Rồng', 'Rắn', 'Ngựa', 'Dê', 'Khỉ', 'Gà', 'Chó', 'Lợn'];

const ZH_STEM = { 甲: 0, 乙: 1, 丙: 2, 丁: 3, 戊: 4, 己: 5, 庚: 6, 辛: 7, 壬: 8, 癸: 9 };
const ZH_BRANCH = { 子: 0, 丑: 1, 寅: 2, 卯: 3, 辰: 4, 巳: 5, 午: 6, 未: 7, 申: 8, 酉: 9, 戌: 10, 亥: 11 };

const ZH_DIRECTION = {
  正北: 'Chính Bắc',
  东北: 'Đông Bắc',
  正东: 'Chính Đông',
  东南: 'Đông Nam',
  正南: 'Chính Nam',
  西南: 'Tây Nam',
  正西: 'Chính Tây',
  西北: 'Tây Bắc',
  北: 'Bắc',
  东: 'Đông',
  南: 'Nam',
  西: 'Tây',
  中: 'Trung cung',
};

const ZH_TIAN_SHEN = {
  青龙: 'Thanh Long',
  明堂: 'Minh Đường',
  天刑: 'Thiên Hình',
  朱雀: 'Chu Tước',
  金匮: 'Kim Quỹ',
  天德: 'Thiên Đức',
  白虎: 'Bạch Hổ',
  玉堂: 'Ngọc Đường',
  天牢: 'Thiên Lao',
  玄武: 'Huyền Vũ',
  司命: 'Tư Mệnh',
  勾陈: 'Câu Trận',
};

const ZH_ZHI_XING = {
  建: 'Kiến',
  除: 'Trừ',
  满: 'Mãn',
  平: 'Bình',
  定: 'Định',
  执: 'Chấp',
  破: 'Phá',
  危: 'Nguy',
  成: 'Thành',
  收: 'Thu',
  开: 'Khai',
  闭: 'Bế',
};

const WEEKDAYS = ['Chủ Nhật', 'Thứ Hai', 'Thứ Ba', 'Thứ Tư', 'Thứ Năm', 'Thứ Sáu', 'Thứ Bảy'];

/** 30 Nạp Âm theo thứ tự Lục Thập Hoa Giáp (mỗi tên ứng với 2 năm liên tiếp). */
export const NAP_AM_NAMES = [
  ['Hải Trung Kim', 'Kim'], ['Lư Trung Hỏa', 'Hỏa'], ['Đại Lâm Mộc', 'Mộc'], ['Lộ Bàng Thổ', 'Thổ'],
  ['Kiếm Phong Kim', 'Kim'], ['Sơn Đầu Hỏa', 'Hỏa'], ['Giản Hạ Thủy', 'Thủy'], ['Thành Đầu Thổ', 'Thổ'],
  ['Bạch Lạp Kim', 'Kim'], ['Dương Liễu Mộc', 'Mộc'], ['Tuyền Trung Thủy', 'Thủy'], ['Ốc Thượng Thổ', 'Thổ'],
  ['Tích Lịch Hỏa', 'Hỏa'], ['Tùng Bách Mộc', 'Mộc'], ['Trường Lưu Thủy', 'Thủy'], ['Sa Trung Kim', 'Kim'],
  ['Sơn Hạ Hỏa', 'Hỏa'], ['Bình Địa Mộc', 'Mộc'], ['Bích Thượng Thổ', 'Thổ'], ['Kim Bạch Kim', 'Kim'],
  ['Phú Đăng Hỏa', 'Hỏa'], ['Thiên Hà Thủy', 'Thủy'], ['Đại Trạch Thổ', 'Thổ'], ['Thoa Xuyến Kim', 'Kim'],
  ['Tang Đố Mộc', 'Mộc'], ['Đại Khê Thủy', 'Thủy'], ['Sa Trung Thổ', 'Thổ'], ['Thiên Thượng Hỏa', 'Hỏa'],
  ['Thạch Lựu Mộc', 'Mộc'], ['Đại Hải Thủy', 'Thủy'],
];

const ELEMENT_GENERATES = { Kim: 'Thủy', Thủy: 'Mộc', Mộc: 'Hỏa', Hỏa: 'Thổ', Thổ: 'Kim' };
const ELEMENT_OVERCOMES = { Kim: 'Mộc', Mộc: 'Thổ', Thổ: 'Thủy', Thủy: 'Hỏa', Hỏa: 'Kim' };

/** Tứ Hóa theo Thiên Can năm (bảng thống nhất giữa các phái với can Đinh). */
const TU_HOA_BY_STEM = {
  0: ['Liêm Trinh', 'Phá Quân', 'Vũ Khúc', 'Thái Dương'],
  1: ['Thiên Cơ', 'Thiên Lương', 'Tử Vi', 'Thái Âm'],
  2: ['Thiên Đồng', 'Thiên Cơ', 'Văn Xương', 'Liêm Trinh'],
  3: ['Thái Âm', 'Thiên Đồng', 'Thiên Cơ', 'Cự Môn'],
  4: ['Tham Lang', 'Thái Âm', 'Hữu Bật', 'Thiên Cơ'],
  5: ['Vũ Khúc', 'Tham Lang', 'Thiên Lương', 'Văn Khúc'],
  6: ['Thái Dương', 'Vũ Khúc', 'Thái Âm', 'Thiên Đồng'],
  7: ['Cự Môn', 'Thái Dương', 'Văn Khúc', 'Văn Xương'],
  8: ['Thiên Lương', 'Tử Vi', 'Tả Phù', 'Vũ Khúc'],
  9: ['Phá Quân', 'Cự Môn', 'Thái Âm', 'Tham Lang'],
};

/** Ý nghĩa 9 sao Huyền Không trong Hạ Nguyên Vận 9 (2024–2043). */
export const FLYING_STAR_INFO = {
  1: { name: 'Nhất Bạch', element: 'Thủy', tone: 'cat', meaning: 'Sinh khí Vận 9 · quý nhân, nhân duyên, cơ hội mới', advice: 'Giữ thông thoáng, sạch sẽ; hợp đặt bàn làm việc, cây xanh thủy sinh.' },
  2: { name: 'Nhị Hắc', element: 'Thổ', tone: 'hung', meaning: 'Bệnh phù · dễ mệt mỏi, ốm vặt', advice: 'Hạn chế động thổ, giữ khô ráo; đặt vật kim loại tĩnh (chuông đồng, tượng đồng).' },
  3: { name: 'Tam Bích', element: 'Mộc', tone: 'hung', meaning: 'Thị phi · tranh cãi, hiểu lầm', advice: 'Dùng tông đỏ ấm, ánh sáng dịu để hóa giải; tránh đặt nơi tiếp khách.' },
  4: { name: 'Tứ Lục', element: 'Mộc', tone: 'cat', meaning: 'Văn Xương · học hành, thi cử, sáng tạo', advice: 'Hợp góc học tập, đặt sách vở, bút, cây trúc phú quý.' },
  5: { name: 'Ngũ Hoàng', element: 'Thổ', tone: 'hung', meaning: 'Đại sát · trở ngại, hao tổn lớn', advice: 'Tuyệt đối tránh khoan đục, sửa chữa; giữ yên tĩnh, đặt kim loại nặng.' },
  6: { name: 'Lục Bạch', element: 'Kim', tone: 'cat', meaning: 'Vũ Khúc · quyền lực, thăng tiến, chính tài', advice: 'Hợp phòng làm việc của người đứng đầu, két sắt, giấy tờ quan trọng.' },
  7: { name: 'Thất Xích', element: 'Kim', tone: 'hung', meaning: 'Phá Quân · hao tài, khẩu thiệt, trộm cắp', advice: 'Giữ cửa nẻo chắc chắn, hạn chế để tài sản giá trị; dùng nước tĩnh để tiết khí.' },
  8: { name: 'Bát Bạch', element: 'Thổ', tone: 'binh', meaning: 'Thoái khí Vận 9 · vẫn chủ tích lũy, bất động sản', advice: 'Giữ gọn gàng, phù hợp kho lưu trữ, tủ đồ dự trữ.' },
  9: { name: 'Cửu Tử', element: 'Hỏa', tone: 'cat', meaning: 'Vượng khí Vận 9 · hỷ sự, danh tiếng, niềm vui', advice: 'Thắp đèn ấm, trang trí hoa đỏ, câu đối Tết để kích hoạt hỷ khí.' },
};

/** Thứ tự phi tinh (Lạc Thư): Trung cung → Tây Bắc → Tây → Đông Bắc → Nam → Bắc → Tây Nam → Đông → Đông Nam. */
const FLYING_ORDER = ['C', 'NW', 'W', 'NE', 'S', 'N', 'SW', 'E', 'SE'];
const PALACE_LABEL = {
  C: 'Trung cung', NW: 'Tây Bắc', W: 'Chính Tây', NE: 'Đông Bắc', S: 'Chính Nam', N: 'Chính Bắc', SW: 'Tây Nam', E: 'Chính Đông', SE: 'Đông Nam',
};
/** Lưới 3x3 hiển thị theo quy ước la bàn Á Đông (Nam ở trên). */
export const FLYING_GRID_LAYOUT = [
  ['SE', 'S', 'SW'],
  ['E', 'C', 'W'],
  ['NE', 'N', 'NW'],
];

/** Phương Tam Sát theo tam hợp của Địa Chi năm. */
const TAM_SAT_BY_GROUP = { 0: 'Chính Nam', 1: 'Chính Đông', 2: 'Chính Bắc', 3: 'Chính Tây' };
const BRANCH_DIRECTION = ['Chính Bắc', 'Đông Bắc', 'Đông Bắc', 'Chính Đông', 'Đông Nam', 'Đông Nam', 'Chính Nam', 'Tây Nam', 'Tây Nam', 'Chính Tây', 'Tây Bắc', 'Tây Bắc'];

const pad2 = (n) => String(n).padStart(2, '0');

function formatSolar(solar) {
  return `${pad2(solar.getDay())}/${pad2(solar.getMonth())}/${solar.getYear()}`;
}

function toIsoDate(solar) {
  return `${solar.getYear()}-${pad2(solar.getMonth())}-${pad2(solar.getDay())}`;
}

function weekdayOf(solar) {
  return WEEKDAYS[solar.getWeek()];
}

export function translateGanZhi(zh = '') {
  const stem = ZH_STEM[zh[0]];
  const branch = ZH_BRANCH[zh[1]];
  if (stem === undefined || branch === undefined) return zh;
  return `${THIEN_CAN[stem]} ${DIA_CHI[branch]}`;
}

export function translateDirection(zh = '') {
  return ZH_DIRECTION[zh] || zh;
}

/** Can Chi & Nạp Âm của một năm Âm lịch (dùng cho tuổi). */
export function getYearProfile(lunarYear) {
  const year = Math.trunc(Number(lunarYear));
  if (!Number.isInteger(year) || year < 1900 || year > 2150) {
    throw new Error('Năm sinh âm lịch phải nằm trong khoảng 1900–2150.');
  }
  const stem = ((year - 4) % 10 + 10) % 10;
  const branch = ((year - 4) % 12 + 12) % 12;
  const jiazi = ((year - 4) % 60 + 60) % 60;
  const [napAm, element] = NAP_AM_NAMES[Math.floor(jiazi / 2)];
  return {
    year,
    stem,
    branch,
    canChi: `${THIEN_CAN[stem]} ${DIA_CHI[branch]}`,
    conGiap: CON_GIAP[branch],
    napAm,
    element,
  };
}

/** Bảng sao Cửu Tinh phi theo năm (đọc sao nhập trung cung từ lunar-javascript). */
export function getAnnualFlyingStars(lunarYear) {
  // Cửu Tinh năm đổi tại tiết Lập Xuân → đọc sao tại ngày sau Lập Xuân của năm đó.
  const lapXuan = Lunar.fromYmd(lunarYear, 1, 1).getJieQiTable()['立春'];
  const nineStar = lapXuan.next(1).getLunar().getYearNineStar();
  const centerStar = Number(nineStar.getIndex()) + 1;
  if (!Number.isInteger(centerStar) || centerStar < 1 || centerStar > 9) {
    throw new Error('Không đọc được sao Cửu Tinh nhập trung cung.');
  }
  const stars = {};
  FLYING_ORDER.forEach((palace, index) => {
    const number = ((centerStar - 1 + index) % 9) + 1;
    stars[palace] = { palace, label: PALACE_LABEL[palace], number, ...FLYING_STAR_INFO[number] };
  });
  return { centerStar, stars, grid: FLYING_GRID_LAYOUT.map((row) => row.map((key) => stars[key])) };
}

function computeHourList(lunar) {
  return lunar.getTimes().slice(0, 12).map((time) => {
    const branchIndex = ZH_BRANCH[time.getZhi()];
    const isTy = branchIndex === 0;
    return {
      branch: DIA_CHI[branchIndex],
      canChi: translateGanZhi(time.getGanZhi()),
      range: isTy ? '23:00 – 00:59' : `${time.getMinHm()} – ${time.getMaxHm()}`,
      tianShen: ZH_TIAN_SHEN[time.getTianShen()] || time.getTianShen(),
      isHoangDao: time.getTianShenLuck() === '吉',
    };
  });
}

/** Hướng & giờ xuất hành cho các ngày Tết (mặc định Mùng 1 – Mùng 4). */
export function getXuatHanhDays(lunarYear, days = [1, 2, 3, 4]) {
  return days.map((day) => {
    const lunar = Lunar.fromYmd(lunarYear, 1, day);
    const solar = lunar.getSolar();
    const chongZh = lunar.getDayChongGan() + lunar.getDayChong();
    const hours = computeHourList(lunar);
    return {
      lunarDay: day,
      label: `Mùng ${day} Tết`,
      solarDate: formatSolar(solar),
      isoDate: toIsoDate(solar),
      weekday: weekdayOf(solar),
      dayCanChi: translateGanZhi(lunar.getDayInGanZhi()),
      dayTianShen: ZH_TIAN_SHEN[lunar.getDayTianShen()] || lunar.getDayTianShen(),
      isHoangDaoDay: lunar.getDayTianShenLuck() === '吉',
      hyThan: translateDirection(lunar.getDayPositionXiDesc()),
      taiThan: translateDirection(lunar.getDayPositionCaiDesc()),
      phucThan: translateDirection(lunar.getDayPositionFuDesc()),
      xungTuoi: translateGanZhi(chongZh),
      hoangDaoHours: hours.filter((h) => h.isHoangDao),
      hours,
    };
  });
}

/** Tổng quan năm mới: ngày Tết, Giao thừa, Lập Xuân, Nạp Âm, Tứ Hóa, Thái Tuế, Tam Sát, Phi Tinh. */
export function getTetOverview(lunarYear = 2027) {
  const mung1 = Lunar.fromYmd(lunarYear, 1, 1);
  const mung1Solar = mung1.getSolar();
  const giaoThuaSolar = mung1Solar.next(-1);
  const giaoThuaLunar = giaoThuaSolar.getLunar();
  const lapXuan = mung1.getJieQiTable()['立春'];
  const profile = getYearProfile(lunarYear);
  const tuHoa = TU_HOA_BY_STEM[profile.stem];
  const flying = getAnnualFlyingStars(lunarYear);
  const thaiTueBranch = profile.branch;
  const tuePhaBranch = (profile.branch + 6) % 12;
  const ongTao = Lunar.fromYmd(lunarYear - 1, 12, 23).getSolar();
  const ramThangGieng = Lunar.fromYmd(lunarYear, 1, 15).getSolar();

  return {
    lunarYear,
    canChi: profile.canChi,
    conGiap: profile.conGiap,
    napAm: profile.napAm,
    element: profile.element,
    tetDate: formatSolar(mung1Solar),
    tetIsoDate: toIsoDate(mung1Solar),
    tetWeekday: weekdayOf(mung1Solar),
    giaoThuaDate: formatSolar(giaoThuaSolar),
    giaoThuaIsoDate: toIsoDate(giaoThuaSolar),
    lastLunarDayOfYear: giaoThuaLunar.getDay(),
    hasThirtiethDay: giaoThuaLunar.getDay() === 30,
    lapXuanDate: formatSolar(lapXuan),
    lapXuanIsoDate: toIsoDate(lapXuan),
    tuHoa: { loc: tuHoa[0], quyen: tuHoa[1], khoa: tuHoa[2], ky: tuHoa[3] },
    thaiTue: { branch: DIA_CHI[thaiTueBranch], direction: BRANCH_DIRECTION[thaiTueBranch] },
    tuePha: { branch: DIA_CHI[tuePhaBranch], direction: BRANCH_DIRECTION[tuePhaBranch] },
    tamSat: TAM_SAT_BY_GROUP[profile.branch % 4],
    flyingStars: flying,
    keyDates: [
      { id: 'ong-tao', label: 'Tiễn Ông Công Ông Táo (23 tháng Chạp)', date: formatSolar(ongTao), isoDate: toIsoDate(ongTao) },
      { id: 'lap-xuan', label: 'Tiết Lập Xuân (mốc đổi năm của Tứ Trụ & Cửu Tinh)', date: formatSolar(lapXuan), isoDate: toIsoDate(lapXuan) },
      { id: 'giao-thua', label: `Giao thừa (${giaoThuaLunar.getDay()} tháng Chạp)`, date: formatSolar(giaoThuaSolar), isoDate: toIsoDate(giaoThuaSolar) },
      { id: 'mung-1', label: 'Mùng 1 Tết Nguyên Đán', date: formatSolar(mung1Solar), isoDate: toIsoDate(mung1Solar) },
      { id: 'ram-thang-gieng', label: 'Rằm tháng Giêng (Tết Nguyên Tiêu)', date: formatSolar(ramThangGieng), isoDate: toIsoDate(ramThangGieng) },
    ],
  };
}

// ─── Quan hệ Can Chi ─────────────────────────────────────────────────────────
export function branchRelation(a, b) {
  if (a === b) return 'dong';
  if ((a - b + 12) % 12 === 6) return 'xung';
  if ((a + b) % 12 === 1) return 'lucHop';
  if (a % 4 === b % 4) return 'tamHop';
  if ((a + b) % 12 === 7) return 'hai';
  const hinhGroups = [[2, 5, 8], [1, 10, 7], [0, 3]];
  if (hinhGroups.some((g) => g.includes(a) && g.includes(b))) return 'hinh';
  return 'binh';
}

const STEM_CLASH_PAIRS = [[0, 6], [1, 7], [2, 8], [3, 9]];
export function stemRelation(a, b) {
  if ((a - b + 10) % 10 === 5) return 'hop';
  if (STEM_CLASH_PAIRS.some(([x, y]) => (a === x && b === y) || (a === y && b === x))) return 'xung';
  return 'binh';
}

export function elementRelation(guest, host) {
  if (guest === host) return 'hoa';
  if (ELEMENT_GENERATES[guest] === host) return 'khachSinhChu';
  if (ELEMENT_GENERATES[host] === guest) return 'chuSinhKhach';
  if (ELEMENT_OVERCOMES[guest] === host) return 'khachKhacChu';
  return 'chuKhacKhach';
}

const BRANCH_POINTS = { tamHop: 2, lucHop: 2, binh: 0, dong: 0, hinh: -1, hai: -2, xung: -3 };
const BRANCH_LABEL = { tamHop: 'Tam Hợp', lucHop: 'Lục Hợp', hinh: 'Tương Hình', hai: 'Lục Hại', xung: 'Lục Xung' };
const STEM_POINTS = { hop: 1, xung: -1, binh: 0 };
const ELEMENT_POINTS = { khachSinhChu: 2, hoa: 1, chuSinhKhach: 0, chuKhacKhach: -1, khachKhacChu: -2 };
const ELEMENT_LABEL = {
  khachSinhChu: 'sinh cho gia chủ (tốt nhất)',
  hoa: 'tương hòa với gia chủ',
  chuSinhKhach: 'được gia chủ sinh (bình hòa)',
  chuKhacKhach: 'bị gia chủ khắc (hơi kém)',
  khachKhacChu: 'khắc gia chủ (nên tránh)',
};

export const XONG_DAT_RULES = [
  'Địa Chi khách so với năm & gia chủ: Tam Hợp / Lục Hợp +2 · Tương Hình −1 · Lục Hại −2 · Lục Xung −3.',
  'Khách trùng tuổi năm (năm tuổi / trực Thái Tuế): −2.',
  'Thiên Can khách so với năm & gia chủ: Thiên Can hợp +1 · Thiên Can xung −1.',
  'Nạp Âm khách so với gia chủ: khách sinh chủ +2 · tương hòa +1 · chủ sinh khách 0 · chủ khắc khách −1 · khách khắc chủ −2.',
  'Nạp Âm khách so với Nạp Âm năm: tương sinh +1 · tương khắc −1.',
];

/**
 * Chấm điểm các tuổi xông đất cho gia chủ trong năm Tết `tetLunarYear`.
 * @returns {{ host, year, best: Array, avoid: Array, rules: string[] }}
 */
export function scoreXongDatCandidates(hostLunarYear, tetLunarYear = 2027, options = {}) {
  const host = getYearProfile(hostLunarYear);
  const year = getYearProfile(tetLunarYear);
  const minAge = options.minAge ?? 18;
  const maxAge = options.maxAge ?? 65;
  const candidates = [];

  for (let age = minAge; age <= maxAge; age += 1) {
    const guest = getYearProfile(tetLunarYear - age + 1);
    let score = 0;
    const reasons = [];

    const yearBranch = branchRelation(guest.branch, year.branch);
    if (yearBranch === 'dong') {
      score -= 2;
      reasons.push({ tone: 'hung', text: `Tuổi ${guest.conGiap} trùng năm ${year.canChi} (năm tuổi)` });
    } else if (BRANCH_POINTS[yearBranch]) {
      score += BRANCH_POINTS[yearBranch];
      reasons.push({ tone: BRANCH_POINTS[yearBranch] > 0 ? 'cat' : 'hung', text: `${BRANCH_LABEL[yearBranch]} với năm ${year.canChi}` });
    }

    const hostBranch = branchRelation(guest.branch, host.branch);
    if (BRANCH_POINTS[hostBranch]) {
      score += BRANCH_POINTS[hostBranch];
      reasons.push({ tone: BRANCH_POINTS[hostBranch] > 0 ? 'cat' : 'hung', text: `${BRANCH_LABEL[hostBranch]} với tuổi gia chủ (${host.conGiap})` });
    }

    const yearStem = stemRelation(guest.stem, year.stem);
    if (STEM_POINTS[yearStem]) {
      score += STEM_POINTS[yearStem];
      reasons.push({ tone: yearStem === 'hop' ? 'cat' : 'hung', text: `Can ${THIEN_CAN[guest.stem]} ${yearStem === 'hop' ? 'hợp' : 'xung'} can năm ${THIEN_CAN[year.stem]}` });
    }

    const hostStem = stemRelation(guest.stem, host.stem);
    if (STEM_POINTS[hostStem]) {
      score += STEM_POINTS[hostStem];
      reasons.push({ tone: hostStem === 'hop' ? 'cat' : 'hung', text: `Can ${THIEN_CAN[guest.stem]} ${hostStem === 'hop' ? 'hợp' : 'xung'} can gia chủ ${THIEN_CAN[host.stem]}` });
    }

    const hostElement = elementRelation(guest.element, host.element);
    score += ELEMENT_POINTS[hostElement];
    reasons.push({
      tone: ELEMENT_POINTS[hostElement] > 0 ? 'cat' : ELEMENT_POINTS[hostElement] < 0 ? 'hung' : 'binh',
      text: `Nạp Âm ${guest.napAm} (${guest.element}) ${ELEMENT_LABEL[hostElement]}`,
    });

    const yearElement = elementRelation(guest.element, year.element);
    if (yearElement === 'khachSinhChu' || yearElement === 'chuSinhKhach') {
      score += 1;
      reasons.push({ tone: 'cat', text: `Mệnh ${guest.element} tương sinh với năm ${year.napAm}` });
    } else if (yearElement === 'khachKhacChu' || yearElement === 'chuKhacKhach') {
      score -= 1;
      reasons.push({ tone: 'hung', text: `Mệnh ${guest.element} tương khắc với năm ${year.napAm}` });
    }

    candidates.push({ ...guest, age, score, reasons });
  }

  const sorted = [...candidates].sort((a, b) => b.score - a.score || a.age - b.age);
  const limit = options.limit ?? 6;
  return {
    host,
    year,
    best: sorted.filter((c) => c.score > 0).slice(0, limit),
    avoid: [...candidates].sort((a, b) => a.score - b.score || a.age - b.age).filter((c) => c.score < 0).slice(0, limit),
    rules: XONG_DAT_RULES,
  };
}

export const KHAI_TRUONG_RULES = [
  'Ngày Hoàng Đạo +2 · Hắc Đạo −1 (theo 12 vị thần trực trong lịch âm).',
  'Trực ngày (12 Kiến Trừ): Khai trương đầu xuân ưu tiên Thành, Khai, Mãn, Định (+2); cuối năm dọn nhà ưu tiên Trừ, Thành, Mãn, Định, Khai (+2); Bình/Thu 0; Phá, Nguy, Bế −2.',
  'Lọc theo tuổi gia chủ (nếu nhập): Tam Hợp / Lục Hợp Địa Chi +2 · Hình / Hại −1 · Lục Xung −4 và tự động loại khỏi nhóm Khuyên dùng.',
];

const OPENING_GOOD_ZHI_XING = new Set(['Thành', 'Khai', 'Mãn', 'Định']);
const LATE_YEAR_GOOD_ZHI_XING = new Set(['Trừ', 'Thành', 'Mãn', 'Định', 'Khai']);
const BAD_ZHI_XING = new Set(['Phá', 'Nguy', 'Bế']);

function evaluateAuspicousWindow(startSolar, endSolar, kind, host) {
  const days = [];
  const goodZhiXingSet = kind === 'lateYear' ? LATE_YEAR_GOOD_ZHI_XING : OPENING_GOOD_ZHI_XING;
  const endIso = toIsoDate(endSolar);

  for (let offset = 0; offset <= 32; offset += 1) {
    const solar = startSolar.next(offset);
    const isoDate = toIsoDate(solar);
    if (isoDate > endIso) break;

    const lunar = solar.getLunar();
    const lunarMonth = Math.abs(lunar.getMonth());
    const lunarDay = lunar.getDay();
    const isHoangDaoDay = lunar.getDayTianShenLuck() === '吉';
    const dayTianShen = ZH_TIAN_SHEN[lunar.getDayTianShen()] || lunar.getDayTianShen();
    const zhiXing = ZH_ZHI_XING[lunar.getZhiXing()] || lunar.getZhiXing();
    const dayBranch = ZH_BRANCH[lunar.getDayZhi()];
    const xungBranch = ZH_BRANCH[lunar.getDayChong()];
    const chongZh = lunar.getDayChongGan() + lunar.getDayChong();
    const hours = computeHourList(lunar);

    let score = isHoangDaoDay ? 2 : -1;
    const reasons = [
      {
        tone: isHoangDaoDay ? 'cat' : 'hung',
        text: isHoangDaoDay ? `Ngày Hoàng Đạo (${dayTianShen})` : `Ngày Hắc Đạo (${dayTianShen})`,
      },
    ];

    if (goodZhiXingSet.has(zhiXing)) {
      score += 2;
      reasons.push({ tone: 'cat', text: `Trực ${zhiXing} (cát nhật)` });
    } else if (BAD_ZHI_XING.has(zhiXing)) {
      score -= 2;
      reasons.push({ tone: 'hung', text: `Trực ${zhiXing} (nên tránh việc lớn)` });
    } else {
      reasons.push({ tone: 'binh', text: `Trực ${zhiXing} (trung bình)` });
    }

    let clashesWithHost = false;
    if (host && dayBranch !== undefined) {
      const rel = branchRelation(dayBranch, host.branch);
      if (rel === 'xung') {
        clashesWithHost = true;
        score -= 4;
        reasons.push({ tone: 'hung', text: 'Xung tuổi gia chủ (nên tránh)' });
      } else if (rel === 'tamHop' || rel === 'lucHop') {
        score += 2;
        reasons.push({ tone: 'cat', text: 'Hợp tuổi gia chủ' });
      } else if (rel === 'hai' || rel === 'hinh') {
        score -= 1;
        reasons.push({ tone: 'hung', text: 'Hình/Hại tuổi gia chủ' });
      }
    }

    const label = kind === 'lateYear'
      ? `${lunarDay} tháng Chạp`
      : lunarDay === 1
        ? 'Mùng 1 Tết'
        : lunarDay <= 10
          ? `Mùng ${lunarDay} Tết`
          : `Ngày ${lunarDay} tháng Giêng`;

    days.push({
      lunarMonth,
      lunarDay,
      label,
      solarDate: formatSolar(solar),
      isoDate,
      weekday: weekdayOf(solar),
      dayCanChi: translateGanZhi(lunar.getDayInGanZhi()),
      dayBranch,
      dayBranchName: DIA_CHI[dayBranch] || '',
      dayTianShen,
      isHoangDaoDay,
      zhiXing,
      hyThan: translateDirection(lunar.getDayPositionXiDesc()),
      taiThan: translateDirection(lunar.getDayPositionCaiDesc()),
      xungBranch,
      xungTuoi: translateGanZhi(chongZh),
      clashesWithHost,
      score,
      reasons,
      hoangDaoHours: hours.filter((h) => h.isHoangDao),
    });
  }

  const recommended = [...days]
    .filter((d) => !d.clashesWithHost && d.score >= 2)
    .sort((a, b) => b.score - a.score || (a.isoDate < b.isoDate ? -1 : a.isoDate > b.isoDate ? 1 : 0))
    .slice(0, 6);

  return { recommended, all: days };
}

/**
 * Lịch chọn ngày cát nhật cuối năm (từ 15 tháng Chạp đến Giao thừa)
 * và khai trương đầu xuân (Mùng 1 – 15 tháng Giêng), lọc theo tuổi gia chủ.
 */
export function getKhaiTruongDays(lunarYear = 2027, hostLunarYear = null) {
  let host = null;
  if (hostLunarYear !== null && hostLunarYear !== undefined && hostLunarYear !== '') {
    const parsed = Math.trunc(Number(hostLunarYear));
    if (Number.isInteger(parsed) && parsed >= 1900 && parsed <= lunarYear) {
      host = getYearProfile(parsed);
    }
  }

  const mung1Solar = Lunar.fromYmd(lunarYear, 1, 1).getSolar();
  const lateStart = Lunar.fromYmd(lunarYear - 1, 12, 15).getSolar();
  const lateEnd = mung1Solar.next(-1);
  const openingStart = mung1Solar;
  const openingEnd = Lunar.fromYmd(lunarYear, 1, 15).getSolar();

  return {
    host,
    lateYear: evaluateAuspicousWindow(lateStart, lateEnd, 'lateYear', host),
    opening: evaluateAuspicousWindow(openingStart, openingEnd, 'opening', host),
    rules: KHAI_TRUONG_RULES,
  };
}

/** Thời gian còn lại tới Giao thừa (00:00 Mùng 1 giờ Việt Nam). */
export function getCountdownToTet(tetIsoDate, nowMs = Date.now()) {
  const [y, m, d] = tetIsoDate.split('-').map(Number);
  const targetMs = Date.UTC(y, m - 1, d, 0, 0, 0) - 7 * 3600_000;
  const diff = Math.max(0, targetMs - nowMs);
  return {
    done: diff === 0,
    days: Math.floor(diff / 86_400_000),
    hours: Math.floor((diff % 86_400_000) / 3_600_000),
    minutes: Math.floor((diff % 3_600_000) / 60_000),
    seconds: Math.floor((diff % 60_000) / 1000),
  };
}

export { Solar };

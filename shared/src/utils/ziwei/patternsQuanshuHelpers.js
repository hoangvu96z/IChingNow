/**
 * Hàm trợ giúp chung cho 4 bảng Cách Cục 《Tử Vi Đẩu Số Toàn Thư · Quyển 1》
 * (`patternsDinggui.js`, `patternsDingfu.js`, `patternsDingpin.js`, `patternsDingza.js`).
 * Hoạt động trực tiếp trên kết quả `anLaSoTuVi` (`chart.palates` hoặc `chart.palaces`).
 */
import { DIA_CHI, THIEN_CAN } from './solarTime.js';
import { getSchoolStarBrightness } from './schoolConfig.js';
import { getSiHuaByStem } from './sihua.js';

export const KONG_STAR_NAMES = [
  'Tuần Không',
  'Triệt Không',
  'Không Vong',
  'Tuần Trung Không Vong',
  'Triệt Lộ Không Vong',
];

export const JI_STAR_NAMES = [
  'Tả Phụ',
  'Hữu Bật',
  'Văn Xương',
  'Văn Khúc',
  'Thiên Khôi',
  'Thiên Việt',
  'Lộc Tồn',
  'Thiên Mã',
];

export const SHA_6_NAMES = [
  'Kình Dương',
  'Đà La',
  'Hỏa Tinh',
  'Linh Tinh',
  'Địa Không',
  'Địa Kiếp',
];

export const SHA_4_NAMES = ['Kình Dương', 'Đà La', 'Hỏa Tinh', 'Linh Tinh'];
export const KONG_JIE_NAMES = ['Địa Không', 'Địa Kiếp'];

export function cleanPalaceName(chucNang) {
  return String(chucNang || '').replace(/\s*<THÂN>/g, '').trim();
}

export function getPalates(chart) {
  return chart?.palates || chart?.palaces || [];
}

export function normBranch(branch) {
  return ((Math.trunc(branch) % 12) + 12) % 12;
}

export function palaceAt(chart, branch) {
  const b = normBranch(branch);
  return getPalates(chart).find(p => p.chiIndex === b || p.branch === b) || null;
}

export function getPalaceBranch(palace) {
  if (!palace) return -1;
  if (Number.isInteger(palace.chiIndex)) return palace.chiIndex;
  if (Number.isInteger(palace.branch)) return palace.branch;
  return -1;
}

export function getMenhBranch(chart) {
  const palates = getPalates(chart);
  const menh = palates.find(p => p.isMenh || cleanPalaceName(p.chucNang || p.name) === 'Mệnh');
  if (menh) return getPalaceBranch(menh);
  if (Number.isInteger(chart?.mingGongBranch)) return chart.mingGongBranch;
  const idx = DIA_CHI.indexOf(chart?.menhCung);
  return idx >= 0 ? idx : 0;
}

export function getThanBranch(chart) {
  const palates = getPalates(chart);
  const than = palates.find(p => p.isThan || String(p.chucNang || '').includes('<THÂN>'));
  if (than) return getPalaceBranch(than);
  if (Number.isInteger(chart?.shenGongBranch)) return chart.shenGongBranch;
  const idx = DIA_CHI.indexOf(chart?.thanCung);
  return idx >= 0 ? idx : 0;
}

export function palaceBranchByRole(chart, roleName) {
  const found = getPalates(chart).find(
    p => cleanPalaceName(p.chucNang || p.name) === roleName,
  );
  return found ? getPalaceBranch(found) : -1;
}

export function getMajorStarNames(palace) {
  if (!palace) return [];
  return (palace.chinhTinh || []).map(s => String(s).split('(')[0].trim());
}

export function getMinorStarNames(palace) {
  if (!palace) return [];
  return (palace.phuTinh || [])
    .filter(s => !String(s).startsWith('L.'))
    .map(s => String(s).split('(')[0].trim());
}

export function getAllStarNames(palace) {
  return [...getMajorStarNames(palace), ...getMinorStarNames(palace)];
}

export function hasStar(chart, branch, starName) {
  const p = palaceAt(chart, branch);
  return p ? getAllStarNames(p).includes(starName) : false;
}

export function hasAnyStar(chart, branch, starNames) {
  return starNames.some(name => hasStar(chart, branch, name));
}

export function starBranch(chart, starName) {
  const palates = getPalates(chart);
  const found = palates.find(p => getAllStarNames(p).includes(starName));
  return found ? getPalaceBranch(found) : -1;
}

export function sanFang(b) {
  const base = normBranch(b);
  return [base, (base + 4) % 12, (base + 8) % 12, (base + 6) % 12];
}

export function prevBranch(b) {
  return (normBranch(b) + 11) % 12;
}

export function nextBranch(b) {
  return (normBranch(b) + 1) % 12;
}

export function oppositeBranch(b) {
  return (normBranch(b) + 6) % 12;
}

export function isKong(chart, branch) {
  const p = palaceAt(chart, branch);
  if (!p) return false;
  if (p.isTuan || p.isTriet) return true;
  return KONG_STAR_NAMES.some(name => getAllStarNames(p).includes(name));
}

export function getChartBirthSiHuaMap(chart) {
  const stemName = chart?.canChiNam ? String(chart.canChiNam).trim().split(/\s+/)[0] : 'Giáp';
  const schoolCfg = chart?.ziweiMeta?.schoolConfig;
  const t = getSiHuaByStem(stemName, schoolCfg);
  return {
    [t.Loc]: 'Lộc',
    [t.Quyen]: 'Quyền',
    [t.Khoa]: 'Khoa',
    [t.Ky]: 'Kỵ',
  };
}

export function hasHua(chart, branch, huaShort) {
  const p = palaceAt(chart, branch);
  if (!p) return false;
  const normalized = huaShort.replace(/^Hóa\s+/, '');
  const fullHua = `Hóa ${normalized}`;
  if (getMinorStarNames(p).includes(fullHua)) return true;
  const birthMap = getChartBirthSiHuaMap(chart);
  return getAllStarNames(p).some(star => !star.startsWith('Hóa ') && birthMap[star] === normalized);
}

export function getStarsWithHua(chart, branch, huaShort) {
  const p = palaceAt(chart, branch);
  if (!p) return [];
  const normalized = huaShort.replace(/^Hóa\s+/, '');
  const birthMap = getChartBirthSiHuaMap(chart);
  return getAllStarNames(p).filter(star => !star.startsWith('Hóa ') && birthMap[star] === normalized);
}

export function getStarBrightnessCode(chart, branch, starName) {
  const p = palaceAt(chart, branch);
  if (!p) return null;
  for (const raw of [...(p.chinhTinh || []), ...(p.phuTinh || [])]) {
    const clean = String(raw).split('(')[0].trim();
    if (clean === starName) {
      const m = String(raw).match(/\(([^)]+)\)/);
      if (m) return m[1].trim();
    }
  }
  const school = chart?.ziweiMeta?.schoolConfig?.brightnessSchool || 'v11';
  const info = getSchoolStarBrightness(starName, normBranch(branch), school);
  return info?.code || null;
}

/**
 * Miếu / Vượng (hai bậc sáng nhất trong Tử Vi).
 */
export function isMiaoWang(chart, branch, starName) {
  const code = getStarBrightnessCode(chart, branch, starName);
  return code === 'M' || code === 'V';
}

/**
 * Lạc Hãm (`H`).
 */
export function isXian(chart, branch, starName) {
  return getStarBrightnessCode(chart, branch, starName) === 'H';
}

export function jiCount(chart, branch) {
  const p = palaceAt(chart, branch);
  if (!p) return 0;
  const stars = getAllStarNames(p);
  let count = stars.filter(s => JI_STAR_NAMES.includes(s)).length;
  for (const h of ['Lộc', 'Quyền', 'Khoa']) {
    if (hasHua(chart, branch, h)) count += 1;
  }
  return count;
}

export function majorCount(chart, branch) {
  const p = palaceAt(chart, branch);
  return p ? getMajorStarNames(p).length : 0;
}

export function resolveBirthYearBranchIndex(chart) {
  const branchStr = chart?.canChiNam ? String(chart.canChiNam).trim().split(/\s+/)[1] : '';
  const idx = DIA_CHI.indexOf(branchStr);
  if (idx >= 0) return idx;
  if (Number.isInteger(chart?.namSinh)) return ((chart.namSinh - 4) % 12 + 12) % 12;
  if (Number.isInteger(chart?.lunarYear)) return ((chart.lunarYear - 4) % 12 + 12) % 12;
  return 0;
}

export function resolveBirthYearStemIndex(chart) {
  const stemStr = chart?.canChiNam ? String(chart.canChiNam).trim().split(/\s+/)[0] : '';
  const idx = THIEN_CAN.indexOf(stemStr);
  return idx >= 0 ? idx : 0;
}

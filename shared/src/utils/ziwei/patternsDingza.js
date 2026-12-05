/**
 * 《Tử Vi Đẩu Số Toàn Thư · Quyển 1 · Định Tạp Cục》 (8 Cách Cục Vận Hạn Đại Hạn / Lưu Niên)
 * Ported & localized in Vietnamese from lib/ziwei/patterns-dingza.ts.
 *
 * Lưu ý kiến trúc: 8 cách cục này gắn với từng Đại Hạn hoặc chuỗi Lưu Niên,
 * tách biệt khỏi danh sách Cách Cục Bản Mệnh (`detectPatterns`).
 */
import {
  JI_STAR_NAMES,
  SHA_6_NAMES,
  cleanPalaceName,
  getPalates,
  getPalaceBranch,
  palaceAt,
  getMenhBranch,
  getThanBranch,
  getMajorStarNames,
  getAllStarNames,
  hasStar,
  starBranch,
  sanFang,
  isKong,
  hasHua,
  isMiaoWang,
  isXian,
  resolveBirthYearBranchIndex,
} from './patternsQuanshuHelpers.js';

const MU_BRANCHES = [1, 4, 7, 10]; // Tứ Mộ Khố: Sửu, Thìn, Mùi, Tuất

function resolveDaXianList(chart) {
  return [...getPalates(chart)]
    .filter(p => Number.isInteger(p.daiHan))
    .map(p => ({
      palaceBranch: getPalaceBranch(p),
      palaceName: cleanPalaceName(p.chucNang || p.name),
      startAge: p.daiHan,
      endAge: p.daiHan + 9,
    }))
    .sort((a, b) => a.startAge - b.startAge);
}

/** Cung yếu: Vô Chính Diệu hoặc toàn bộ Chính Tinh Lạc Hãm */
function isWeakPalace(chart, branch) {
  const p = palaceAt(chart, branch);
  if (!p) return true;
  const majors = getMajorStarNames(p);
  return majors.length === 0 || majors.every(star => isXian(chart, branch, star));
}

/** Cung mạnh (hành Cát Địa): có Chính Tinh và ít nhất 1 Chính Tinh Miếu hoặc Vượng */
function isStrongPalace(chart, branch) {
  const p = palaceAt(chart, branch);
  if (!p) return false;
  const majors = getMajorStarNames(p);
  return majors.some(star => isMiaoWang(chart, branch, star));
}

/** Tổng cát tinh hội chiếu (Lục Cát, Lộc Mã và Tam Hóa Lộc/Quyền/Khoa) */
function jiCountIn(chart, branches) {
  let count = 0;
  for (const b of branches) {
    const p = palaceAt(chart, b);
    if (!p) continue;
    const allStars = getAllStarNames(p);
    count += allStars.filter(s => JI_STAR_NAMES.includes(s)).length;
    for (const h of ['Lộc', 'Quyền', 'Khoa']) {
      if (hasHua(chart, b, h)) count += 1;
    }
  }
  return count;
}

/** Tổng số Lục Sát trong nhóm cung */
function shaCountIn(chart, branches) {
  let count = 0;
  for (const b of branches) {
    const p = palaceAt(chart, b);
    if (!p) continue;
    const allStars = getAllStarNames(p);
    count += allStars.filter(s => SHA_6_NAMES.includes(s)).length;
  }
  return count;
}

/** Hạn Tốt: cung Đại Hạn mạnh + Tam Phương hội >= 2 Cát tinh + Lục Sát <= 1 */
function isXianHao(chart, dx) {
  const b = dx.palaceBranch;
  if (!isStrongPalace(chart, b)) return false;
  const sf = sanFang(b);
  return jiCountIn(chart, sf) >= 2 && shaCountIn(chart, sf) <= 1;
}

function starSitsKong(chart, starName) {
  const b = starBranch(chart, starName);
  return b >= 0 ? isKong(chart, b) : false;
}

function yearBranchOf(chart, age) {
  const birthBranch = resolveBirthYearBranchIndex(chart);
  return (((birthBranch + age - 1) % 12) + 12) % 12;
}

function liuNianGrade(chart, age) {
  const b = yearBranchOf(chart, age);
  const p = palaceAt(chart, b);
  const shaInMing = p ? getAllStarNames(p).filter(s => SHA_6_NAMES.includes(s)).length : 0;
  if (hasHua(chart, b, 'Kỵ') || shaInMing >= 2) return 'xiong';
  const sf = sanFang(b);
  const hasLu = sf.some(x => hasStar(chart, x, 'Lộc Tồn') || hasHua(chart, x, 'Lộc'));
  if (hasLu || jiCountIn(chart, sf) >= 2) return 'ji';
  return 'ping';
}

export const DING_ZA_GE = [
  {
    no: 1,
    name: 'Phong Vân Tế Hội',
    nameZh: '风云际会',
    note: 'Thân Mệnh tuy nhược, nhị hạn phùng Lộc Mã thị dã (Mệnh Thân đều yếu nhưng Đại Hạn hội đủ Lộc và Thiên Mã).',
    noteZh: '身命虽弱二限逢禄马是也',
    status: 'derivable',
    unit: 'Đại Hạn',
    why: 'Khi Mệnh và Thân yếu nhưng bước vào Đại Hạn hội đủ Lộc Tồn/Hóa Lộc và Thiên Mã tại Tam Phương Tứ Chính, chủ về gặp thời chuyển vận bứt phá.',
    judge: (c, dxs) => {
      if (!isWeakPalace(c, getMenhBranch(c))) return [];
      if (!isWeakPalace(c, getThanBranch(c))) return [];
      return dxs
        .filter(dx => {
          const sf = sanFang(dx.palaceBranch);
          const hasLu = sf.some(b => hasStar(c, b, 'Lộc Tồn') || hasHua(c, b, 'Lộc'));
          const hasMa = sf.some(b => hasStar(c, b, 'Thiên Mã'));
          return hasLu && hasMa;
        })
        .map(dx => ({ dx }));
    },
  },
  {
    no: 2,
    name: 'Cẩm Thượng Thiêm Hoa',
    nameZh: '锦上添花',
    note: 'Vị hạn phá ác tinh nhi hành cát địa thị dã (Đại Hạn gặp sát tinh đồng cung nhưng thân cung Miếu Vượng, Tam Phương nhiều cát ít sát).',
    noteZh: '谓限破恶星而行吉地是也',
    status: 'derivable',
    unit: 'Đại Hạn',
    judge: (c, dxs) =>
      dxs
        .filter(dx => {
          const p = palaceAt(c, dx.palaceBranch);
          const hasSha = p ? getAllStarNames(p).some(s => SHA_6_NAMES.includes(s)) : false;
          return hasSha && isXianHao(c, dx);
        })
        .map(dx => ({ dx })),
  },
  {
    no: 3,
    name: 'Lộc Suy Mã Khốn',
    nameZh: '禄衰马困',
    note: 'Hạn phùng Thất Sát, Lộc Mã Không Vong thị dã (Đại Hạn hội Thất Sát trong khi cả Lộc Tồn lẫn Thiên Mã đều đóng Tuần/Triệt Không Vong).',
    noteZh: '限逢七杀禄马空亡是也',
    status: 'derivable',
    unit: 'Đại Hạn',
    judge: (c, dxs) =>
      dxs
        .filter(dx => {
          const sf = sanFang(dx.palaceBranch);
          const sha7 = sf.some(b => hasStar(c, b, 'Thất Sát'));
          return sha7 && starSitsKong(c, 'Lộc Tồn') && starSitsKong(c, 'Thiên Mã');
        })
        .map(dx => ({ dx })),
  },
  {
    no: 4,
    name: 'Y Cẩm Hoàn Hương',
    nameZh: '衣锦还乡',
    note: 'Thiếu niên bất toại, tứ thập hậu hành Mộ vận thị dã (từ 40 tuổi trở lên đi vào Đại Hạn Tứ Mộ Sửu/Thìn/Mùi/Tuất).',
    noteZh: '少年不遂四十后行墓运是也',
    status: 'disputed',
    unit: 'Đại Hạn',
    why: 'Tiêu chí định lượng trên lá số xét phần hậu bán: Đại Hạn khởi từ 40 tuổi trở lên và cung Đại Hạn an tại Tứ Mộ Khố (Sửu, Thìn, Mùi, Tuất).',
    judge: (_c, dxs) =>
      dxs
        .filter(dx => dx.startAge >= 40 && MU_BRANCHES.includes(dx.palaceBranch))
        .map(dx => ({ dx })),
  },
  {
    no: 5,
    name: 'Bộ Số Vô Y',
    nameZh: '步数无依',
    note: 'Tiền hạn tiếp hậu hạn liên miên bất phân thị dã (hai Đại Hạn liên tiếp cung Hạn đều Vô Chính Diệu hoặc toàn Chính Tinh Hãm).',
    noteZh: '前限接后限连绵不分是也',
    status: 'disputed',
    unit: 'Đại Hạn',
    why: 'Lấy cách hiểu hai Đại Hạn kề nhau đều ở trạng thái cung yếu (thiếu điểm tựa Chính Tinh sáng sủa).',
    judge: (c, dxs) => {
      const out = [];
      for (let i = 1; i < dxs.length; i++) {
        const prev = dxs[i - 1];
        const cur = dxs[i];
        if (isWeakPalace(c, prev.palaceBranch) && isWeakPalace(c, cur.palaceBranch)) {
          const prevPal = palaceAt(c, prev.palaceBranch);
          out.push({
            dx: cur,
            detail: `Hạn trước ${prev.startAge}–${prev.endAge} tuổi (${cleanPalaceName(prevPal?.chucNang || prevPal?.name)}) và hạn này đều ở thế cung yếu`,
          });
        }
      }
      return out;
    },
  },
  {
    no: 6,
    name: 'Thủy Thượng Giá Tinh',
    nameZh: '水上驾星',
    note: 'Nhất niên hảo nhất niên bất hảo thị dã (hai năm Lưu Niên liền kề Cát – Hung luân phiên).',
    noteZh: '一年好一年不好是也',
    status: 'disputed',
    unit: 'Lưu Niên',
    why: 'Xét hai tuổi âm liền kề có Lưu Niên đối cực trực tiếp giữa Cát và Hung mà không có năm Bình Hòa đệm.',
    judge: (c, dxs) => {
      const lastAge = dxs.length ? dxs[dxs.length - 1].endAge : 100;
      const out = [];
      for (let a = 1; a < lastAge; a++) {
        const g1 = liuNianGrade(c, a);
        const g2 = liuNianGrade(c, a + 1);
        const alt = (g1 === 'ji' && g2 === 'xiong') || (g1 === 'xiong' && g2 === 'ji');
        if (alt) {
          const b2 = yearBranchOf(c, a + 1);
          const pal2 = palaceAt(c, b2);
          out.push({
            startAge: a,
            endAge: a + 1,
            detail: `Giai đoạn ${a}–${a + 1} tuổi âm cát hung đảo chiều liên tiếp (năm sau LN.Mệnh tại ${cleanPalaceName(pal2?.chucNang || pal2?.name)})`,
          });
        }
      }
      return out;
    },
  },
  {
    no: 7,
    name: 'Cát Hung Tương Bạn',
    nameZh: '吉凶相伴',
    note: 'Mệnh hữu chủ tinh, hạn tiền tắc phát, hạn suy bất phát thị dã (Mệnh có Chính Tinh, vào Đại Hạn vượng cát thì phát đạt).',
    noteZh: '命有主星限前则发限衰不发是也',
    status: 'disputed',
    unit: 'Đại Hạn',
    why: 'Cách ngắt câu cổ thư có nhiều bản đọc; chuẩn hóa theo: Mệnh có Chính Tinh tọa thủ và Đại Hạn này đạt chuẩn Hạn Tốt.',
    judge: (c, dxs) => {
      const ming = palaceAt(c, getMenhBranch(c));
      if (!ming || getMajorStarNames(ming).length === 0) return [];
      return dxs.filter(dx => isXianHao(c, dx)).map(dx => ({ dx }));
    },
  },
  {
    no: 8,
    name: 'Khô Mộc Phùng Xuân',
    nameZh: '枯木逢春',
    note: 'Vị Mệnh suy hạn hảo thị dã (cung Mệnh gốc suy yếu nhưng bước vào Đại Hạn tốt đẹp).',
    noteZh: '谓命衰限好是也',
    status: 'derivable',
    unit: 'Đại Hạn',
    judge: (c, dxs) => {
      if (!isWeakPalace(c, getMenhBranch(c))) return [];
      return dxs.filter(dx => isXianHao(c, dx)).map(dx => ({ dx }));
    },
  },
];

/**
 * Nhận diện các Cách Cục Vận Hạn trong 《Toàn Thư · Định Tạp Cục》.
 * Nếu truyền `opts.age`, chỉ lọc các cách cục bao phủ tuổi âm đó.
 */
export function detectDingZa(chart, opts = {}) {
  const dxs = resolveDaXianList(chart);
  const out = [];
  const filterAge = opts?.age !== undefined && opts?.age !== null ? Number(opts.age) : undefined;
  const filterBranch = opts?.daXianBranch !== undefined && opts?.daXianBranch !== null
    ? Number(opts.daXianBranch)
    : undefined;

  for (const g of DING_ZA_GE) {
    if (!g.judge) continue;
    for (const u of g.judge(chart, dxs)) {
      const dx = u.dx;
      const startAge = dx?.startAge ?? u.startAge;
      const endAge = dx?.endAge ?? u.endAge;
      const b = dx?.palaceBranch ?? (u.startAge !== undefined ? yearBranchOf(chart, u.endAge ?? u.startAge) : undefined);

      if (filterAge !== undefined && Number.isFinite(filterAge)) {
        if (startAge === undefined || endAge === undefined) continue;
        if (g.unit === 'Đại Hạn') {
          if (filterAge < startAge || filterAge > endAge) continue;
        } else if (filterAge !== startAge && filterAge !== endAge) {
          continue;
        }
      } else if (filterBranch !== undefined && Number.isFinite(filterBranch)) {
        if (g.unit === 'Đại Hạn' && b !== filterBranch) continue;
        if (g.unit === 'Lưu Niên') continue;
      }

      const pal = b === undefined ? null : palaceAt(chart, b);
      out.push({
        id: `dingza-${g.no}-${startAge ?? 'x'}-${endAge ?? 'x'}`,
        no: g.no,
        name: g.name,
        nameZh: g.nameZh,
        note: g.note,
        status: g.status,
        unit: g.unit,
        startAge,
        endAge,
        palaceBranch: b,
        palaceName: pal ? cleanPalaceName(pal.chucNang || pal.name) : undefined,
        palaceChiName: pal?.chiName,
        detail: u.detail,
        why: g.why,
        source: `《Tử Vi Đẩu Số Toàn Thư · Quyển 1 · Định Tạp Cục》 Điều ${g.no}`,
      });
    }
  }
  out.sort((a, b) => a.no - b.no || (a.startAge ?? 0) - (b.startAge ?? 0));
  return out;
}

export const DING_ZA_JUDGEABLE = DING_ZA_GE.filter(g => !!g.judge).length;

export function getCurrentDingZa(chart, ageOverride = null) {
  const age = ageOverride ?? chart?.tuoiAm ?? chart?.currentAge;
  if (!Number.isFinite(Number(age))) return [];
  return detectDingZa(chart, { age: Number(age) });
}

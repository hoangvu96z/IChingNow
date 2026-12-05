/**
 * 《Tử Vi Đẩu Số Toàn Thư · Quyển 1 · Định Bần Tiện Cục》 (8 Cách Cục Nghiêm Ngặt)
 * Ported & localized in Vietnamese from lib/ziwei/patterns-dingpin.ts.
 */
import {
  SHA_4_NAMES,
  KONG_JIE_NAMES,
  getMenhBranch,
  getThanBranch,
  hasStar,
  hasAnyStar,
  hasHua,
  starBranch,
  sanFang,
  isKong,
  isXian,
} from './patternsQuanshuHelpers.js';

export const DING_PIN_GE = [
  {
    no: 1,
    name: 'Sinh Bất Phùng Thời',
    nameZh: '生不逢时',
    note: 'Mệnh tọa Không Vong phùng Liêm Trinh thị dã.',
    noteZh: '命坐空亡逢廉贞是也',
    status: 'derivable',
    inProject: 'none',
    fn: c => {
      const b = getMenhBranch(c);
      return isKong(c, b) && hasStar(c, b, 'Liêm Trinh');
    },
  },
  {
    no: 2,
    name: 'Lộc Phùng Lưỡng Sát',
    nameZh: '禄逢两杀',
    note: 'Lộc tọa Không Vong hựu phùng Không Kiếp sát tinh thị dã (Lộc Tồn/Hóa Lộc tại Mệnh đóng Không Vong và đồng gặp Địa Không + Địa Kiếp).',
    noteZh: '禄坐空亡又逢空劫杀星是也',
    status: 'derivable',
    inProject: 'none',
    fn: c => {
      const b = getMenhBranch(c);
      const lu = hasStar(c, b, 'Lộc Tồn') || hasHua(c, b, 'Lộc');
      return lu && isKong(c, b) && KONG_JIE_NAMES.every(x => hasStar(c, b, x));
    },
    why: 'Phép đọc nghiêm ngặt đòi hỏi Địa Không và Địa Kiếp đồng thời tụ hội (chỉ xảy ra với giờ Tý/Ngọ).',
  },
  {
    no: 3,
    name: 'Mã Lạc Không Vong',
    nameZh: '马落空亡',
    note: 'Mã ký lạc vong, tuy Lộc xung hội vô dụng, chủ bôn ba (Thiên Mã thủ Mệnh đóng Tuần/Triệt Không Vong).',
    noteZh: '马既落亡，虽禄冲会无用，主奔波',
    status: 'disputed',
    inProject: 'none',
    fn: c => {
      const b = getMenhBranch(c);
      return hasStar(c, b, 'Thiên Mã') && isKong(c, b);
    },
    why: 'Thu hẹp về hệ thống cung Mệnh để giữ tính phân biệt của cách cục thay vì kích hoạt tràn lan ở cung phụ.',
  },
  {
    no: 4,
    name: 'Nhật Nguyệt Tàng Huy',
    nameZh: '日月藏辉',
    note: 'Nhật Nguyệt phản bối hựu phùng Cự Ám thị dã (Thái Dương hoặc Thái Âm Lạc Hãm, Tam Phương Mệnh gặp Cự Môn Lạc Hãm).',
    noteZh: '日月反背又逢巨暗是也',
    status: 'disputed',
    inProject: 'none',
    fn: c => {
      const b = getMenhBranch(c);
      const riB = starBranch(c, 'Thái Dương');
      const yueB = starBranch(c, 'Thái Âm');
      if (riB < 0 || yueB < 0) return false;
      const fanBei = isXian(c, riB, 'Thái Dương') || isXian(c, yueB, 'Thái Âm');
      if (!fanBei) return false;
      return sanFang(b).some(x => hasStar(c, x, 'Cự Môn') && isXian(c, x, 'Cự Môn'));
    },
    why: 'Thái Dương và Cự Môn thuộc cùng hệ Tử Vi nên không thể đồng thời Lạc Hãm cùng lúc với Thái Âm; dùng phép đọc phổ biến (Nhật hoặc Nguyệt phản bối + Cự Môn Hãm tại Tam Phương).',
  },
  {
    no: 5,
    name: 'Tài Dữ Tù Cừu',
    nameZh: '财与囚仇',
    note: 'Vũ Trinh đồng thủ Thân Mệnh thị dã (Vũ Khúc và Liêm Trinh phân thủ Mệnh – Thân).',
    noteZh: '武贞同守身命是也',
    status: 'derivable',
    inProject: 'none',
    fn: c => {
      const b = getMenhBranch(c);
      const s = getThanBranch(c);
      return (
        (hasStar(c, b, 'Vũ Khúc') && hasStar(c, s, 'Liêm Trinh'))
        || (hasStar(c, b, 'Liêm Trinh') && hasStar(c, s, 'Vũ Khúc'))
      );
    },
    why: 'Vũ Khúc và Liêm Trinh luôn cách nhau cố định 4 cung (không đồng cung), nên "đồng thủ Thân Mệnh" nghĩa là một sao thủ Mệnh, một sao thủ Thân.',
  },
  {
    no: 6,
    name: 'Nhất Sinh Cô Bần',
    nameZh: '一生孤贫',
    note: 'Vị Phá thủ Mệnh tinh Hãm địa thị dã (Phá Quân thủ Mệnh Lạc Hãm).',
    noteZh: '谓破守命星陷地是也',
    status: 'derivable',
    inProject: 'none',
    fn: c => {
      const b = getMenhBranch(c);
      return hasStar(c, b, 'Phá Quân') && isXian(c, b, 'Phá Quân');
    },
  },
  {
    no: 7,
    name: 'Quân Tử Tại Dã',
    nameZh: '君子在野',
    note: 'Vị Tứ Sát thủ Thân Mệnh nhi ngôn lâm Hãm địa thị dã (cung Mệnh có từ 2 Tứ Sát trở lên và có ít nhất 1 sao Lạc Hãm).',
    noteZh: '谓四杀守身命而言临陷地是也',
    status: 'disputed',
    inProject: 'none',
    fn: c => {
      const b = getMenhBranch(c);
      const sha = SHA_4_NAMES.filter(n => hasStar(c, b, n));
      if (sha.length < 2) return false;
      return sha.some(n => isXian(c, b, n));
    },
    why: 'Nếu đòi đủ cả Kình Đà Hỏa Linh tụ tại Thân Mệnh thì tỷ lệ gặp gần bằng 0; dùng phép đọc thực tiễn (Mệnh có >= 2 Tứ Sát và có sao Hãm địa).',
  },
  {
    no: 8,
    name: 'Lưỡng Trùng Hoa Cái',
    nameZh: '两重华盖',
    note: 'Vị Lộc Tồn Hóa Lộc tọa Mệnh ngộ Không Kiếp thị dã.',
    noteZh: '谓禄存化禄坐命遇空劫是也',
    status: 'derivable',
    inProject: 'none',
    fn: c => {
      const b = getMenhBranch(c);
      return hasStar(c, b, 'Lộc Tồn') && hasHua(c, b, 'Lộc') && hasAnyStar(c, b, KONG_JIE_NAMES);
    },
    why: 'Hiểu theo "Lưỡng Trùng" nghiêm ngặt: Lộc Tồn và Hóa Lộc song Lộc đồng tọa cung Mệnh, lại gặp Địa Không hoặc Địa Kiếp.',
  },
];

export function detectDingPin(chart) {
  const out = [];
  for (const g of DING_PIN_GE) {
    if (!g.fn) continue;
    if (g.fn(chart)) {
      out.push({
        no: g.no,
        name: g.name,
        nameZh: g.nameZh,
        note: g.note,
        status: g.status,
      });
    }
  }
  return out;
}

export const DING_PIN_JUDGEABLE = DING_PIN_GE.filter(g => !!g.fn).length;
export const DING_PIN_UNREACHABLE = DING_PIN_GE.filter(g => g.status === 'unreachable');

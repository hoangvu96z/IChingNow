/**
 * 《Tử Vi Đẩu Số Toàn Thư · Quyển 1 · Định Phú Cục》 (6 Cách Cục Nghiêm Ngặt)
 * Ported & localized in Vietnamese from lib/ziwei/patterns-dingfu.ts.
 */
import {
  getMenhBranch,
  palaceBranchByRole,
  hasStar,
  starBranch,
  prevBranch,
  nextBranch,
  majorCount,
} from './patternsQuanshuHelpers.js';

export const DING_FU_GE = [
  {
    no: 1,
    name: 'Tài Ấm Giáp Ấn',
    nameZh: '财荫夹印',
    note: 'Tướng thủ Mệnh, Vũ Lương lai giáp thị dã, Điền Trạch cung diệc nhiên.',
    noteZh: '相守命，武梁来夹是也，田宅宫亦然',
    status: 'unreachable',
    inProject: 'none',
    why: 'Thiên Lương luôn đứng liền sau Thiên Tướng 1 cung và khoảng cách Vũ Khúc–Thiên Tướng luôn chẵn (0/2/4/6/8/10), nên Vũ Khúc không bao giờ đứng kề Thiên Tướng để giáp cung.',
  },
  {
    no: 2,
    name: 'Nhật Nguyệt Giáp Tài',
    nameZh: '日月夹财',
    note: 'Vũ thủ Mệnh, Nhật Nguyệt lai giáp thị dã, Tài Bạch cung diệc nhiên.',
    noteZh: '武守命，日月来夹是也，财帛宫亦然',
    status: 'derivable',
    inProject: 'none',
    fn: c => {
      const wu = starBranch(c, 'Vũ Khúc');
      if (wu < 0) return false;
      const jia = palace =>
        hasStar(c, prevBranch(palace), 'Thái Âm') && hasStar(c, nextBranch(palace), 'Thái Dương');
      const mingFu = getMenhBranch(c) === wu && jia(wu);
      const caiFu = palaceBranchByRole(c, 'Tài Bạch') === wu && jia(wu);
      return mingFu || caiFu;
    },
    why: 'Thái Dương luôn đứng liền sau Vũ Khúc 1 cung nên hình thái khả dĩ duy nhất là Thái Âm trước 1 cung, Thái Dương sau 1 cung.',
  },
  {
    no: 3,
    name: 'Tài Lộc Giáp Mã',
    nameZh: '财禄夹马',
    note: 'Mã thủ Mệnh, Vũ Lộc lai giáp thị dã, phùng Sinh Vượng vưu diệu.',
    noteZh: '马守命，武禄来夹是也，逢生旺尤妙',
    status: 'derivable',
    inProject: 'none',
    fn: c => {
      const b = getMenhBranch(c);
      if (!hasStar(c, b, 'Thiên Mã')) return false;
      return hasStar(c, prevBranch(b), 'Vũ Khúc') && hasStar(c, nextBranch(b), 'Lộc Tồn');
    },
    why: 'Do quy luật Thiên Mã (chỉ tại Dần/Thân/Tỵ/Hợi) và Lộc Tồn (không bao giờ ở cung trước Thiên Mã), hình thái duy nhất là Vũ Khúc kề trước và Lộc Tồn kề sau.',
  },
  {
    no: 4,
    name: 'Ấm Ấn Củng Thân',
    nameZh: '荫印拱身',
    note: 'Thân lâm Điền Trạch, Lương Tướng củng xung thị dã, vật tọa Không Vong.',
    noteZh: '身临田宅，梁相拱冲是也，勿坐空亡',
    status: 'unreachable',
    inProject: 'none',
    why: 'Thiên Lương luôn đứng liền sau Thiên Tướng 1 cung, còn các cung tam hợp/xung chiếu (+4, +6, +8) cách nhau tối thiểu 2 cung nên hai sao liền kề không bao giờ cùng củng/xung một cung.',
  },
  {
    no: 5,
    name: 'Nhật Nguyệt Chiếu Bích',
    nameZh: '日月照壁',
    note: 'Nhật Nguyệt lâm Điền Trạch cung thị dã, hỷ cư Mộ Khố (Sửu/Mùi).',
    noteZh: '日月临田宅宫是也，喜居墓库',
    status: 'derivable',
    inProject: 'none',
    fn: c => {
      const tz = palaceBranchByRole(c, 'Điền Trạch');
      if (tz < 0) return false;
      return hasStar(c, tz, 'Thái Dương') && hasStar(c, tz, 'Thái Âm');
    },
    why: 'Thái Dương và Thái Âm chỉ đồng cung tại Sửu hoặc Mùi (đất Tứ Mộ Khố), tự nhiên đáp ứng điều kiện "hỷ cư Mộ Khố".',
  },
  {
    no: 6,
    name: 'Kim Xán Quang Huy',
    nameZh: '金灿光辉',
    note: 'Thái Dương đơn thủ, Mệnh tại Ngọ cung thị dã.',
    noteZh: '太阳单守，命在午宫是也',
    status: 'derivable',
    inProject: 'none',
    fn: c => getMenhBranch(c) === 6 && hasStar(c, 6, 'Thái Dương') && majorCount(c, 6) === 1,
  },
];

export function detectDingFu(chart) {
  const out = [];
  for (const g of DING_FU_GE) {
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

export const DING_FU_JUDGEABLE = DING_FU_GE.filter(g => !!g.fn).length;
export const DING_FU_UNREACHABLE = DING_FU_GE.filter(g => g.status === 'unreachable');

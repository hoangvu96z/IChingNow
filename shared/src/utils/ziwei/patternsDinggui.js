/**
 * 《Tử Vi Đẩu Số Toàn Thư · Quyển 1 · Định Quý Cục》 (27 Cách Cục Nghiêm Ngặt)
 * Ported & localized in Vietnamese from lib/ziwei/patterns-dinggui.ts.
 *
 * Nguyên tắc:
 * - Bám sát nguyên văn cổ thư, không tự ý nới lỏng điều kiện.
 * - Các cách bất khả thi về mặt hình học an sao được đánh dấu `status: 'unreachable'`
 *   cùng chứng minh toán học rõ ràng, không tham gia phán đoán.
 */
import {
  getMenhBranch,
  getThanBranch,
  palaceBranchByRole,
  hasStar,
  starBranch,
  sanFang,
  prevBranch,
  nextBranch,
  oppositeBranch,
  isKong,
  hasHua,
  getStarsWithHua,
  isMiaoWang,
  isXian,
  jiCount,
  majorCount,
} from './patternsQuanshuHelpers.js';

export const YUE_LANG_TIAN_MEN = 'Nguyệt Lãng Thiên Môn';

export const DING_GUI_GE = [
  {
    no: 1,
    name: 'Nhật Nguyệt Giáp Mệnh',
    nameZh: '日月夹命',
    note: 'Bất tọa Không Vong, ngộ phùng bản cung hữu cát tinh thị dã (không đóng Tuần/Triệt Không Vong và bản cung có cát tinh).',
    noteZh: '不坐空亡，遇逢本宫有吉星是也',
    status: 'derivable',
    inProject: 'loose',
    fn: c => {
      const b = getMenhBranch(c);
      if (isKong(c, b)) return false;
      if (jiCount(c, b) === 0) return false;
      return (
        (hasStar(c, prevBranch(b), 'Thái Dương') && hasStar(c, nextBranch(b), 'Thái Âm'))
        || (hasStar(c, prevBranch(b), 'Thái Âm') && hasStar(c, nextBranch(b), 'Thái Dương'))
      );
    },
  },
  {
    no: 2,
    name: 'Nhật Xuất Phù Tang',
    nameZh: '日出扶桑',
    note: 'Nhật tại Mão thủ Mệnh thị dã, thủ Quan Lộc cung diệc nhiên.',
    noteZh: '日在卯守命是也，守官禄宫亦然',
    status: 'derivable',
    inProject: 'none',
    fn: c =>
      starBranch(c, 'Thái Dương') === 3
      && (getMenhBranch(c) === 3 || palaceBranchByRole(c, 'Quan Lộc') === 3),
  },
  {
    no: 3,
    name: 'Nguyệt Lạc Hợi Cung (Nguyệt Lãng Thiên Môn)',
    nameZh: '月落亥宫',
    note: 'Nguyệt tại Hợi thủ Mệnh thị dã, hựu danh Nguyệt Lãng Thiên Môn.',
    noteZh: '月在亥守命是也，又名月朗天门',
    status: 'derivable',
    inProject: 'none',
    fn: c => starBranch(c, 'Thái Âm') === 11 && getMenhBranch(c) === 11,
  },
  {
    no: 4,
    name: 'Nguyệt Sinh Thương Hải',
    nameZh: '月生沧海',
    note: 'Nguyệt tại Tý cung thủ Điền Trạch thị dã.',
    noteZh: '月在子宫守田宅是也',
    status: 'derivable',
    inProject: 'none',
    fn: c => starBranch(c, 'Thái Âm') === 0 && palaceBranchByRole(c, 'Điền Trạch') === 0,
  },
  {
    no: 5,
    name: 'Phụ Bật Củng Chủ',
    nameZh: '辅弼拱主',
    note: 'Tử Vi thủ Mệnh, nhị tinh lai củng thị dã, giáp chi diệc nhiên.',
    noteZh: '紫微守命，二星来拱是也，夹之亦然',
    status: 'derivable',
    inProject: 'loose',
    fn: c => {
      const b = getMenhBranch(c);
      if (!hasStar(c, b, 'Tử Vi')) return false;
      const gong = sanFang(b).some(x => hasStar(c, x, 'Tả Phụ'))
        && sanFang(b).some(x => hasStar(c, x, 'Hữu Bật'));
      const jia = (hasStar(c, prevBranch(b), 'Tả Phụ') && hasStar(c, nextBranch(b), 'Hữu Bật'))
        || (hasStar(c, prevBranch(b), 'Hữu Bật') && hasStar(c, nextBranch(b), 'Tả Phụ'));
      const tong = hasStar(c, b, 'Tả Phụ') && hasStar(c, b, 'Hữu Bật');
      return gong || jia || tong;
    },
  },
  {
    no: 6,
    name: 'Quân Thần Khánh Hội',
    nameZh: '君臣庆会',
    note: 'Tử Vi Tả Hữu đồng thủ Mệnh thị dã, cánh hội Tướng Vũ Âm diệu thượng.',
    noteZh: '紫微左右同守命是也，更会相武阴妙上',
    status: 'derivable',
    inProject: 'loose',
    fn: c => {
      const b = getMenhBranch(c);
      return hasStar(c, b, 'Tử Vi') && hasStar(c, b, 'Tả Phụ') && hasStar(c, b, 'Hữu Bật');
    },
  },
  {
    no: 7,
    name: 'Tài Ấn Giáp Lộc',
    nameZh: '财印夹禄',
    note: 'Lộc thủ Mệnh, Lương Tướng lai giáp thị dã, nhập Tài diệc nhiên.',
    noteZh: '禄守命，梁相来夹是也，入财亦然',
    status: 'unreachable',
    why: 'Thiên Lương luôn đứng liền sau Thiên Tướng 1 cung theo chiều thuận (khoảng cách cố định = 1). Hai sao liền kề không bao giờ phân cư hai bên giáp một cung được.',
    inProject: 'none',
  },
  {
    no: 8,
    name: 'Lộc Mã Bội Ấn',
    nameZh: '禄马佩印',
    note: 'Mã tiền hữu Lộc, Ấn tinh đồng cung thị dã (Thiên Mã + Thiên Tướng thủ Mệnh, Lộc Tồn hoặc Hóa Lộc đồng cung hoặc liền kề).',
    noteZh: '马前有禄，印星同宫是也',
    status: 'derivable',
    inProject: 'none',
    fn: c => {
      const b = getMenhBranch(c);
      if (!hasStar(c, b, 'Thiên Mã')) return false;
      const luAt = x => hasStar(c, x, 'Lộc Tồn') || hasHua(c, x, 'Lộc');
      return (luAt(b) || luAt(nextBranch(b))) && hasStar(c, b, 'Thiên Tướng');
    },
  },
  {
    no: 9,
    name: 'Tọa Quý Hướng Quý',
    nameZh: '坐贵向贵',
    note: 'Vị Khôi Việt tại Mệnh điệt tương tọa củng thị dã (một tọa Mệnh, một tại Thiên Di xung chiếu).',
    noteZh: '谓魁钺在命迭相坐拱是也',
    status: 'derivable',
    inProject: 'loose',
    fn: c => {
      const b = getMenhBranch(c);
      const dui = oppositeBranch(b);
      return (
        (hasStar(c, b, 'Thiên Khôi') && hasStar(c, dui, 'Thiên Việt'))
        || (hasStar(c, b, 'Thiên Việt') && hasStar(c, dui, 'Thiên Khôi'))
      );
    },
  },
  {
    no: 10,
    name: 'Mã Đầu Đái Kiếm',
    nameZh: '马头带剑',
    note: 'Vị Mã hữu Nhẫn thị dã, bất thị cư Ngọ cách.',
    noteZh: '谓马有刃是也，不是居午格',
    status: 'unreachable',
    why: 'Thiên Mã chỉ đóng tại Dần/Thân/Tỵ/Hợi và không bao giờ đồng cung với Kình Dương (luôn đứng sau Lộc Tồn 1 cung). Nguyên văn cũng phủ định phép đọc Mệnh cư Ngọ.',
    inProject: 'wrong',
  },
  {
    no: 11,
    name: 'Thất Sát Triều Đẩu',
    nameZh: '七杀朝斗',
    note: 'Cốt Tủy Phú: "Thất Sát triều đẩu, tước lộc vinh xương" (Thất Sát thủ Mệnh tại Tý, Dần, Ngọ, Thân).',
    noteZh: '见前批注。〈骨髓赋〉：「七杀朝斗，爵禄荣昌」',
    status: 'derivable',
    inProject: 'none',
    fn: c => {
      const b = getMenhBranch(c);
      return hasStar(c, b, 'Thất Sát') && [0, 2, 6, 8].includes(b);
    },
  },
  {
    no: 12,
    name: 'Nhật Nguyệt Tịnh Minh',
    nameZh: '日月并明',
    note: 'Cách đọc phổ thông: Thái Dương tại Tỵ, Thái Âm tại Dậu, Mệnh lập tại Tỵ hoặc Dậu.',
    noteZh: '见前批注。通行解：太阳在巳、太阴在酉，命坐巳或酉',
    status: 'disputed',
    why: 'Chú văn chỉ ghi "kiến tiền phê chú", các phái có vài cách an cung khác nhau; dùng định nghĩa phổ biến nhất (Nhật tại Tỵ, Nguyệt tại Dậu, Mệnh ở Tỵ hoặc Dậu).',
    inProject: 'none',
    fn: c => {
      const b = getMenhBranch(c);
      return starBranch(c, 'Thái Dương') === 5
        && starBranch(c, 'Thái Âm') === 9
        && (b === 5 || b === 9);
    },
  },
  {
    no: 13,
    name: 'Minh Châu Xuất Hải',
    nameZh: '明珠出海',
    note: 'Mệnh lập tại Mùi Vô Chính Diệu, đối cung Sửu có Thái Dương Thái Âm đồng độ xung chiếu.',
    noteZh: '见前批注。命未空宫，对宫丑日月同度拱照',
    status: 'derivable',
    inProject: 'ok',
    fn: c => {
      const b = getMenhBranch(c);
      if (b !== 7) return false;
      if (majorCount(c, b) > 0) return false;
      const dui = oppositeBranch(b);
      return hasStar(c, dui, 'Thái Dương') && hasStar(c, dui, 'Thái Âm');
    },
  },
  {
    no: 14,
    name: 'Nhật Nguyệt Đồng Lâm (Đồng Cung)',
    nameZh: '日月同临',
    note: 'Thái Dương và Thái Âm đồng cung thủ Mệnh.',
    noteZh: '见前批注。日月同宫守命',
    status: 'derivable',
    inProject: 'ok',
    fn: c => {
      const b = getMenhBranch(c);
      return hasStar(c, b, 'Thái Dương') && hasStar(c, b, 'Thái Âm');
    },
  },
  {
    no: 15,
    name: 'Hình Tù Giáp Ấn',
    nameZh: '刑囚夹印',
    note: 'Thiên Hình Liêm Trinh đồng lâm Thân Mệnh, chủ võ dũng chi nhân.',
    noteZh: '天刑廉贞同临身命，主武勇之人',
    status: 'derivable',
    inProject: 'none',
    fn: c => {
      const shen = getThanBranch(c);
      const ming = getMenhBranch(c);
      const hit = b => hasStar(c, b, 'Thiên Hình') && hasStar(c, b, 'Liêm Trinh');
      return hit(ming) || hit(shen);
    },
  },
  {
    no: 16,
    name: 'Khoa Quyền Lộc Củng',
    nameZh: '科权禄拱',
    note: 'Hóa Khoa, Hóa Quyền, Hóa Lộc tam hóa hội Mệnh Tam Phương Tứ Chính.',
    noteZh: '见前批注。科权禄三化会命三方',
    status: 'derivable',
    inProject: 'partial',
    fn: c => {
      const s = sanFang(getMenhBranch(c));
      return ['Lộc', 'Quyền', 'Khoa'].every(h => s.some(x => hasHua(c, x, h)));
    },
  },
  {
    no: 17,
    name: 'Tham Hỏa Tương Phùng',
    nameZh: '贪火相逢',
    note: 'Vị nhị tinh thủ Mệnh đồng cư Miếu Vượng thị dã (Tham Lang + Hỏa Tinh đồng thủ Mệnh và cùng Miếu/Vượng).',
    noteZh: '谓二星守命同居庙旺是也',
    status: 'derivable',
    inProject: 'none',
    fn: c => {
      const b = getMenhBranch(c);
      return hasStar(c, b, 'Tham Lang')
        && hasStar(c, b, 'Hỏa Tinh')
        && isMiaoWang(c, b, 'Tham Lang')
        && isMiaoWang(c, b, 'Hỏa Tinh');
    },
  },
  {
    no: 18,
    name: 'Vũ Khúc Thủ Viên',
    nameZh: '武曲守垣',
    note: 'Vũ thủ Mệnh Mão cung thị dã, dư bất thị.',
    noteZh: '武守命卯宫是也，余不是',
    status: 'derivable',
    inProject: 'none',
    fn: c => getMenhBranch(c) === 3 && hasStar(c, 3, 'Vũ Khúc'),
  },
  {
    no: 19,
    name: 'Phủ Tướng Triều Viên',
    nameZh: '府相朝垣',
    note: 'Mệnh lập Dần/Thân, Thiên Phủ và Thiên Tướng phân cư Tài Bạch - Quan Lộc triều Mệnh.',
    noteZh: '见前批注。命寅申，府相分居财帛、官禄朝命',
    status: 'derivable',
    inProject: 'loose',
    fn: c => {
      const b = getMenhBranch(c);
      if (b !== 2 && b !== 8) return false;
      const cai = palaceBranchByRole(c, 'Tài Bạch');
      const guan = palaceBranchByRole(c, 'Quan Lộc');
      const tf = starBranch(c, 'Thiên Phủ');
      const tx = starBranch(c, 'Thiên Tướng');
      return (tf === cai && tx === guan) || (tf === guan && tx === cai);
    },
  },
  {
    no: 20,
    name: 'Tử Phủ Triều Viên',
    nameZh: '紫府朝垣',
    note: 'Mệnh tọa Dần/Thân, Tử Vi Thiên Phủ đồng cung.',
    noteZh: '见前批注。命坐寅申，紫府同宫',
    status: 'derivable',
    inProject: 'none',
    fn: c => {
      const b = getMenhBranch(c);
      return (b === 2 || b === 8) && hasStar(c, b, 'Tử Vi') && hasStar(c, b, 'Thiên Phủ');
    },
  },
  {
    no: 21,
    name: 'Văn Tinh Ám Củng',
    nameZh: '文星暗拱',
    note: 'Xương Khúc giáp Mệnh (Ám Củng).',
    noteZh: '见前批注。昌曲夹命（暗拱）',
    status: 'unreachable',
    why: 'Khoảng cách địa chi giữa Văn Xương và Văn Khúc luôn chẵn (0/2/4/6/8/10), không bao giờ phân cư hai cung liền kề để giáp Mệnh (±1).',
    inProject: 'ok',
  },
  {
    no: 22,
    name: 'Quyền Lộc Sinh Phùng',
    nameZh: '权禄生逢',
    note: 'Nhị tinh thủ Mệnh Miếu Vượng thị dã, Hãm bất thị (Hóa Quyền + Hóa Lộc đồng thủ Mệnh và không Lạc Hãm).',
    noteZh: '二星守命庙旺是也，陷不是',
    status: 'derivable',
    inProject: 'none',
    fn: c => {
      const b = getMenhBranch(c);
      if (!hasHua(c, b, 'Quyền') || !hasHua(c, b, 'Lộc')) return false;
      const huaStars = [...getStarsWithHua(c, b, 'Quyền'), ...getStarsWithHua(c, b, 'Lộc')];
      if (huaStars.length === 0) return false;
      return huaStars.every(starName => !isXian(c, b, starName));
    },
  },
  {
    no: 23,
    name: 'Dương Nhẫn Nhập Miếu',
    nameZh: '羊刃入庙',
    note: 'Thìn Tuất Sửu Mùi thủ Mệnh ngộ cát thị dã (Kình Dương thủ Mệnh tại Tứ Mộ và có cát tinh).',
    noteZh: '辰戌丑未守命遇吉是也',
    status: 'derivable',
    inProject: 'none',
    fn: c => {
      const b = getMenhBranch(c);
      if (![1, 4, 7, 10].includes(b)) return false;
      if (!hasStar(c, b, 'Kình Dương')) return false;
      return jiCount(c, b) > 0;
    },
  },
  {
    no: 24,
    name: 'Cự Cơ Cư Mão',
    nameZh: '巨机居卯',
    note: 'Cự Môn Thiên Cơ đồng cung Mão thủ Mệnh.',
    noteZh: '见前批注。巨门天机同宫卯守命',
    status: 'derivable',
    inProject: 'none',
    fn: c => getMenhBranch(c) === 3 && hasStar(c, 3, 'Cự Môn') && hasStar(c, 3, 'Thiên Cơ'),
  },
  {
    no: 25,
    name: 'Minh Lộc Ám Lộc',
    nameZh: '明禄暗禄',
    note: 'Lộc Tồn thủ Mệnh (Minh), đối cung có Hóa Lộc (Ám).',
    noteZh: '见前批注。禄存守命（明），对宫化禄（暗）',
    status: 'derivable',
    inProject: 'none',
    fn: c => {
      const b = getMenhBranch(c);
      return hasStar(c, b, 'Lộc Tồn') && hasHua(c, oppositeBranch(b), 'Lộc');
    },
  },
  {
    no: 26,
    name: 'Khoa Minh Ám Lộc',
    nameZh: '科明暗禄',
    note: 'Mệnh cung tọa Hóa Khoa (Minh), đối cung có Lộc Tồn (Ám).',
    noteZh: '见前批注（所指赋句不明，通行注家有二解）',
    status: 'disputed',
    why: 'Cổ thư có hai cách giải (Hóa Khoa thủ Mệnh + Lộc Tồn đối cung vs Hóa Khoa thủ Mệnh + Tam Phương hội Lộc); dùng phép đối chiếu tương xứng với Minh Lộc Ám Lộc.',
    inProject: 'none',
    fn: c => {
      const b = getMenhBranch(c);
      return hasHua(c, b, 'Khoa') && hasStar(c, oppositeBranch(b), 'Lộc Tồn');
    },
  },
  {
    no: 27,
    name: 'Kim Dư Phù Giá',
    nameZh: '金舆扶驾',
    note: 'Tử Vi thủ Mệnh, tiền hậu hữu Nhật Nguyệt lai giáp thị dã.',
    noteZh: '紫微守命，前后有日月来夹是也',
    status: 'unreachable',
    why: 'Thái Dương luôn cách Tử Vi cố định 9 cung thuận chiều (tức sau Tử Vi 3 cung), nên Nhật Nguyệt không bao giờ kẹp hai bên cung có Tử Vi.',
    inProject: 'none',
  },
];

export function detectDingGui(chart) {
  const out = [];
  for (const g of DING_GUI_GE) {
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

export const DING_GUI_JUDGEABLE = DING_GUI_GE.filter(g => !!g.fn).length;
export const DING_GUI_UNREACHABLE = DING_GUI_GE.filter(g => g.status === 'unreachable');

import test from 'node:test';
import assert from 'node:assert/strict';
import { Lunar } from 'lunar-javascript';
import {
  NAP_AM_NAMES,
  branchRelation,
  getAnnualFlyingStars,
  getCountdownToTet,
  getKhaiTruongDays,
  getTetOverview,
  getXuatHanhDays,
  getYearProfile,
  scoreXongDatCandidates,
  stemRelation,
} from '../src/utils/tetCalendar.mjs';

const ZH_ELEMENT = { 金: 'Kim', 木: 'Mộc', 水: 'Thủy', 火: 'Hỏa', 土: 'Thổ' };

test('Tết Đinh Mùi 2027 overview matches lunar-javascript calendar facts', () => {
  const o = getTetOverview(2027);
  assert.equal(o.canChi, 'Đinh Mùi');
  assert.equal(o.napAm, 'Thiên Hà Thủy');
  assert.equal(o.tetIsoDate, '2027-02-06');
  assert.equal(o.tetWeekday, 'Thứ Bảy');
  assert.equal(o.giaoThuaIsoDate, '2027-02-05');
  assert.equal(o.lastLunarDayOfYear, 29);
  assert.equal(o.hasThirtiethDay, false);
  assert.equal(o.lapXuanIsoDate, '2027-02-04');
  assert.deepEqual(o.tuHoa, { loc: 'Thái Âm', quyen: 'Thiên Đồng', khoa: 'Thiên Cơ', ky: 'Cự Môn' });
  assert.equal(o.thaiTue.direction, 'Tây Nam');
  assert.equal(o.tuePha.branch, 'Sửu');
  assert.equal(o.tamSat, 'Chính Tây');
  assert.equal(o.keyDates.find((d) => d.id === 'ong-tao').isoDate, '2027-01-30');
});

test('annual flying stars follow Lạc Thư order and switch at Lập Xuân', () => {
  assert.equal(getAnnualFlyingStars(2025).centerStar, 2);
  assert.equal(getAnnualFlyingStars(2026).centerStar, 1);
  const y2027 = getAnnualFlyingStars(2027);
  assert.equal(y2027.centerStar, 9);
  assert.equal(y2027.stars.N.number, 5);
  assert.equal(y2027.stars.W.number, 2);
  assert.equal(y2027.stars.NW.number, 1);
  assert.equal(y2027.stars.S.number, 4);
  const numbers = y2027.grid.flat().map((s) => s.number).sort();
  assert.deepEqual(numbers, [1, 2, 3, 4, 5, 6, 7, 8, 9]);
});

test('nạp âm table agrees with lunar-javascript for all 60 Can Chi years', () => {
  assert.equal(NAP_AM_NAMES.length, 30);
  for (let year = 1984; year < 2044; year += 1) {
    const profile = getYearProfile(year);
    const zh = Lunar.fromYmd(year, 6, 1).getYearNaYin();
    assert.equal(profile.element, ZH_ELEMENT[zh.slice(-1)], `${year} ${profile.canChi} ${zh}`);
  }
});

test('xuất hành days read Hỷ Thần, Tài Thần and hoàng đạo hours from the calendar', () => {
  const days = getXuatHanhDays(2027);
  assert.equal(days.length, 4);
  assert.equal(days[0].isoDate, '2027-02-06');
  assert.equal(days[0].dayCanChi, 'Bính Thìn');
  assert.equal(days[0].hyThan, 'Tây Nam');
  assert.equal(days[0].taiThan, 'Tây Nam');
  assert.equal(days[0].xungTuoi, 'Canh Tuất');
  assert.equal(days[0].hours.length, 12);
  assert.equal(days[0].hoangDaoHours.length, 6);
  assert.equal(days[1].hyThan, 'Chính Nam');
});

test('Can Chi relations and xông đất scoring are deterministic and explained', () => {
  assert.equal(branchRelation(1, 7), 'xung');
  assert.equal(branchRelation(6, 7), 'lucHop');
  assert.equal(branchRelation(11, 7), 'tamHop');
  assert.equal(branchRelation(0, 7), 'hai');
  assert.equal(stemRelation(3, 8), 'hop');
  assert.equal(stemRelation(3, 9), 'xung');
  assert.equal(stemRelation(4, 0), 'binh');

  const result = scoreXongDatCandidates(1996, 2027);
  assert.equal(result.host.canChi, 'Bính Tý');
  assert.ok(result.best.length > 0 && result.avoid.length > 0);
  assert.ok(result.best.every((c) => c.score > 0 && c.reasons.length > 0));
  assert.ok(result.avoid.every((c) => c.score < 0));
  assert.ok(result.avoid.some((c) => c.branch === 7), 'tuổi Mùi (năm tuổi) bị trừ điểm');
  assert.ok(result.best.every((c) => c.age >= 18 && c.age <= 65));
  assert.throws(() => getYearProfile(1700));
});

test('countdown to Giao thừa uses Vietnam midnight', () => {
  const target = Date.UTC(2027, 1, 5, 17, 0, 0);
  assert.equal(getCountdownToTet('2027-02-06', target).done, true);
  const oneDayBefore = getCountdownToTet('2027-02-06', target - 86_400_000);
  assert.equal(oneDayBefore.days, 1);
  assert.equal(oneDayBefore.hours, 0);
});

test('getKhaiTruongDays covers late tháng Chạp (no 30 Tết) and early tháng Giêng, filtering host clash', () => {
  const base = getKhaiTruongDays(2027);
  assert.equal(base.host, null);
  assert.equal(base.lateYear.all[base.lateYear.all.length - 1].isoDate, '2027-02-05');
  assert.equal(base.lateYear.all[base.lateYear.all.length - 1].lunarDay, 29);
  assert.equal(base.opening.all[0].isoDate, '2027-02-06');
  assert.equal(base.opening.all.length, 15);
  assert.ok(base.opening.recommended.length > 0);
  assert.ok(base.lateYear.recommended.length > 0);
  assert.ok(base.opening.all.every((d) => typeof d.zhiXing === 'string' && d.zhiXing.length > 0 && d.hoangDaoHours.length > 0));

  const filtered = getKhaiTruongDays(2027, 1996);
  assert.equal(filtered.host.canChi, 'Bính Tý');
  // Branch 6 = Ngọ xung Tý (branch 0)
  assert.ok(filtered.opening.all.some((d) => d.dayBranch === 6 && d.clashesWithHost));
  assert.ok(filtered.opening.recommended.every((d) => !d.clashesWithHost && d.dayBranch !== 6));
  assert.ok(filtered.lateYear.recommended.every((d) => !d.clashesWithHost && d.dayBranch !== 6));
});

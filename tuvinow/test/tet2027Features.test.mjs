import test from 'node:test';
import assert from 'node:assert/strict';
import { buildAnnual12MonthForecast } from '../src/utils/tuviAnnualEngine.js';
import { getAnnualFlyingStars, getAnnualAfflictions } from '../src/utils/huyenKhongEngine.js';
import { buildAnnualShareSummary, readValidYearParam } from '../src/utils/annualShareSummary.mjs';

test('readValidYearParam parses ?year= query safely with fallback', () => {
  assert.equal(readValidYearParam('?year=2027', 2026), 2027);
  assert.equal(readValidYearParam('?year=1800', 2026), 2026);
  assert.equal(readValidYearParam('?year=abc', 2026), 2026);
  assert.equal(readValidYearParam('', 2026), 2026);
});

test('buildAnnualShareSummary builds 9:16 Tet 2027 story card payload from forecast', () => {
  const forecast = buildAnnual12MonthForecast(
    {
      name: 'Nguyễn Phi Hoàng Vũ',
      gender: 1,
      calendarType: 'solar',
      solarInput: { day: 6, month: 4, year: 1996 },
      lunarHourIndex: 3,
    },
    2027,
  );

  const summary = buildAnnualShareSummary(forecast);
  assert.ok(summary);
  assert.equal(summary.isTetYear, true);
  assert.equal(summary.targetYear, 2027);
  assert.equal(summary.yearCanChi, 'Đinh Mùi');
  assert.equal(summary.months.length, 12);
  assert.equal(summary.sihuaItems.length, 4);
  assert.ok(summary.topMonths.length > 0 && summary.topMonths.length <= 3);
  assert.ok(summary.cautionMonths.length > 0 && summary.cautionMonths.length <= 2);
  assert.equal(summary.downloadName, 'van-trinh-2027-nguyen-phi-hoang-vu.png');
});

test('Huyen Khong 2027 annual flying stars put #9 in center, #5 in North (1), #2 in West (7)', () => {
  const annual = getAnnualFlyingStars(2027);
  assert.equal(annual.centerStar, 9);
  assert.equal(annual.ban[5], 9);
  assert.equal(annual.ban[1], 5);
  assert.equal(annual.ban[7], 2);
  assert.equal(annual.ban[6], 1);

  const afflictions = getAnnualAfflictions(2027, annual.ban);
  assert.equal(afflictions.nguHoangCung, 1);
  assert.equal(afflictions.nhiHacCung, 7);
  assert.equal(afflictions.thaiTue.mountain, 'Mùi');
  assert.equal(afflictions.tamSatDirection, 'Tây');
});

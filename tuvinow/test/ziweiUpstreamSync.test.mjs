import test from 'node:test';
import assert from 'node:assert/strict';

import {
  anLaSoTuVi,
  DING_GUI_GE,
  DING_GUI_JUDGEABLE,
  DING_GUI_UNREACHABLE,
  detectDingGui,
  DING_FU_GE,
  DING_FU_JUDGEABLE,
  DING_FU_UNREACHABLE,
  detectDingFu,
  DING_PIN_GE,
  DING_PIN_JUDGEABLE,
  DING_PIN_UNREACHABLE,
  detectDingPin,
  DING_ZA_GE,
  DING_ZA_JUDGEABLE,
  detectDingZa,
  getCurrentDingZa,
  detectPatterns,
  extractClock,
  resolveTrueSolarBirthInfo,
  generateTrueSolarChart,
  buildShierShenForChart,
  computeZiweiMeta,
} from '../src/utils/tuViEngine.js';

test('Quanshu 4 classical tables match upstream counts and unreachable proofs', () => {
  assert.equal(DING_GUI_GE.length, 27);
  assert.equal(DING_GUI_JUDGEABLE, 23);
  assert.equal(DING_GUI_UNREACHABLE.length, 4);

  assert.equal(DING_FU_GE.length, 6);
  assert.equal(DING_FU_JUDGEABLE, 4);
  assert.equal(DING_FU_UNREACHABLE.length, 2);

  assert.equal(DING_PIN_GE.length, 8);
  assert.equal(DING_PIN_JUDGEABLE, 8);
  assert.equal(DING_PIN_UNREACHABLE.length, 0);

  assert.equal(DING_ZA_GE.length, 8);
  assert.equal(DING_ZA_JUDGEABLE, 8);
});

test('Strict pattern detectors work on anLaSoTuVi charts and stay integrated in detectPatterns/computeZiweiMeta', () => {
  const chart = anLaSoTuVi({
    yearCanIndex: 2, // Bính
    yearChiIndex: 0, // Tý (1996)
    lunarMonth: 2,
    lunarDay: 19,
    lunarHourIndex: 3, // Mão
    gender: 1,
    namSinh: 1996,
    namXem: 2027,
    viewYearCanIndex: 3,
    viewYearChiIndex: 7,
  });

  const guiHits = detectDingGui(chart);
  const fuHits = detectDingFu(chart);
  const pinHits = detectDingPin(chart);
  const zaAll = detectDingZa(chart);
  const zaCurrent = getCurrentDingZa(chart);
  assert.ok(Array.isArray(guiHits));
  assert.ok(Array.isArray(fuHits));
  assert.ok(Array.isArray(pinHits));
  assert.ok(Array.isArray(zaAll));
  assert.ok(Array.isArray(zaCurrent));

  const patterns = detectPatterns(chart);
  assert.ok(Array.isArray(patterns));
  // Ensure strict hits do not create duplicate Quân Thần Khánh Hội / Minh Châu Xuất Hải / Phủ Tướng Triều Viên
  const seenNames = patterns.map((p) => p.nameZh).filter(Boolean);
  assert.equal(new Set(seenNames).size, seenNames.length);

  const meta = computeZiweiMeta(chart, { gender: 1, viewYear: 2027, viewYearChiIndex: 7 });
  assert.ok(Array.isArray(meta.dingZaPatterns));
  assert.equal(meta.shierShen.length, 12);
  assert.ok(meta.shierShen[0].boshi);
  assert.ok(meta.shierShen[0].activeSuiQian);
  assert.ok(meta.shierShen[0].activeJiangQian);
});

test('True Solar Time chart-entry handles 0-degree longitude (Greenwich UTC+0) without falsy bug', () => {
  const londonBirth = {
    name: 'London Test',
    year: 1996,
    month: 2,
    day: 19,
    clockHour: 0,
    clockMinute: 20,
    longitude: 0,
    utcOffsetMinutes: 0,
    gender: 1,
  };

  const extracted = extractClock(londonBirth);
  assert.deepEqual(extracted, {
    year: 1996,
    month: 2,
    day: 19,
    clockHour: 0,
    clockMinute: 20,
    utcOffsetMinutes: 0,
  });

  const resolved = resolveTrueSolarBirthInfo(londonBirth);
  assert.equal(resolved.trueSolarTimeInfo.corrected, true);
  assert.equal(resolved.trueSolarTimeInfo.utcOffsetMinutes, 0);
  assert.equal(resolved.trueSolarTimeInfo.longitudeCorrectionMinutes, 0);
  assert.equal(resolved.utcOffsetMinutes, 0);

  const chart = generateTrueSolarChart(londonBirth);
  assert.equal(chart.palates.length, 12);
  assert.equal(chart.resolvedBirthInfo.trueSolarTimeInfo.corrected, true);

  const shier = buildShierShenForChart(chart, { activeBranchIndex: 7 });
  assert.equal(shier.length, 12);
});

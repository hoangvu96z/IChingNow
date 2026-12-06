import test from 'node:test';
import assert from 'node:assert/strict';

import {
  getLuuNienDauQuanChi,
  getLiuYueSiHua,
  getLiuYueExtraStars,
} from '../../shared/src/utils/ziwei/sihua.js';
import {
  ANNUAL_FORMULA_VERSION,
  buildChartKey,
  getCurrentLunarContext,
  getLunarMonthSolarRange,
  buildAnnual12MonthForecast,
  buildSpotlightPair,
} from '../src/utils/tuviAnnualEngine.js';
import {
  buildAnnualAiPrompt,
  parseAnnualAiResponse,
} from '../src/utils/buildAnnualAiPrompt.js';
import { anLaSoTuVi } from '../src/utils/tuViEngine.js';
import { buildChartStarEvaluation, evaluatePalaceRating } from '../src/utils/tuViStarRating.js';
import { buildTenYearTimelineModel } from '../src/utils/tuviTimelineModel.js';

test('buildChartKey normalizes solar/lunar inputs and differentiates gender, hour, and leap month', () => {
  const solarInput = {
    name: 'Test User',
    calendarType: 'solar',
    year: 1996,
    month: 9,
    day: 27, // 15/08/1996 Lunar (Bính Tý)
    hourIndex: 6, // Ngọ
    gender: 1,
  };
  const lunarInput = {
    name: 'Test User 2',
    calendarType: 'lunar',
    year: 1996,
    month: 8,
    day: 15,
    isLeapMonth: false,
    hourIndex: 6,
    gender: 1,
  };

  const kSolar = buildChartKey(solarInput);
  const kLunar = buildChartKey(lunarInput);
  assert.equal(kSolar, 'tv1:1996-08-15:h06:g1:v11');
  assert.equal(kLunar, kSolar);

  const kFemale = buildChartKey({ ...lunarInput, gender: 0 });
  assert.equal(kFemale, 'tv1:1996-08-15:h06:g0:v11');
  assert.notEqual(kFemale, kSolar);

  const kDiffHour = buildChartKey({ ...lunarInput, hourIndex: 7 });
  assert.equal(kDiffHour, 'tv1:1996-08-15:h07:g1:v11');

  const kLeap = buildChartKey({
    calendarType: 'lunar',
    year: 2023,
    month: 2,
    day: 10,
    isLeapMonth: true,
    hourIndex: 2,
    gender: 0,
  });
  assert.equal(kLeap, 'tv1:2023-02-10L:h02:g0:v11');
});

test('getLuuNienDauQuanChi & getLiuYueSiHua preserve backwards compatibility and compute Đẩu Quân', () => {
  // Legacy call without birth coords preserves Nguyệt Kiến (Month 1 = Dần = 2)
  const legacyM1 = getLiuYueSiHua(2, 1); // Bính year, Month 1
  assert.equal(legacyM1.branchMode, 'nguyet-kien');
  assert.equal(legacyM1.branchIndex, 2); // Dần
  assert.equal(legacyM1.stemName, 'Canh'); // Ngũ Hổ Độn Bính khởi Canh Dần

  // Personalized Đẩu Quân call:
  // Year 2026 = Bính Ngọ (yearBranchIndex = 6). Birth Lunar Month 8, Birth Hour Ngọ (6):
  // douJun = (6 - (8 - 1) + 6 + 120) % 12 = 5 (Tỵ)
  const dq = getLuuNienDauQuanChi({
    yearBranchIndex: 6,
    birthLunarMonth: 8,
    birthHourIndex: 6,
  });
  assert.equal(dq, 5);

  const personalM1 = getLiuYueSiHua(2, 1, {
    yearBranchIndex: 6,
    birthLunarMonth: 8,
    birthHourIndex: 6,
  });
  assert.equal(personalM1.branchMode, 'dau-quan');
  assert.equal(personalM1.douJunChi, 5);
  assert.equal(personalM1.branchIndex, 5); // Month 1 at Tỵ

  const personalM10 = getLiuYueSiHua(2, 10, {
    yearBranchIndex: 6,
    birthLunarMonth: 8,
    birthHourIndex: 6,
  });
  assert.equal(personalM10.branchIndex, (5 + 9) % 12); // Dần (2)
  assert.equal(personalM10.nguyetKienBranchIndex, 11); // Hợi

  const extras = getLiuYueExtraStars(personalM10.stemIndex, personalM10.nguyetKienBranchIndex);
  assert.ok(Number.isInteger(extras.locTonChi) && extras.locTonChi >= 0 && extras.locTonChi < 12);
  assert.equal(extras.kinhDuongChi, (extras.locTonChi + 1) % 12);
  assert.equal(extras.daLaChi, (extras.locTonChi + 11) % 12);
});

test('buildAnnual12MonthForecast computes 12 differentiated months with solar ranges & evidence-backed guidance', () => {
  const input = {
    name: 'Nguyễn Văn A',
    calendarType: 'solar',
    year: 1995,
    month: 5,
    day: 20,
    hourIndex: 4, // Thìn
    gender: 1,
  };

  const forecast = buildAnnual12MonthForecast(input, 2026);
  assert.equal(forecast.formulaVersion, ANNUAL_FORMULA_VERSION);
  assert.equal(forecast.targetYear, 2026);
  assert.equal(forecast.yearCanChi, 'Bính Ngọ');
  assert.equal(forecast.months.length, 12);
  assert.equal(forecast.topMonths.length, 3);
  assert.equal(forecast.cautionMonths.length, 3);

  const overallScores = [];
  for (let i = 0; i < 12; i++) {
    const m = forecast.months[i];
    assert.equal(m.month, i + 1);
    assert.ok(m.scores100.overall >= 60 && m.scores100.overall <= 96);
    assert.ok(m.solarRangeLabel.includes('–'));
    assert.ok(m.shouldDo.length >= 2, `Month ${m.month} should have >=2 shouldDo items`);
    assert.ok(m.avoid.length >= 2, `Month ${m.month} should have >=2 avoid items`);
    for (const item of [...m.shouldDo, ...m.avoid]) {
      assert.ok(item.title && item.evidence, 'Each guidance item must carry evidence');
    }
    if (m.overlaps.kyTrungKy) {
      assert.ok(m.avoid.length >= 2);
    }
    overallScores.push(m.scores100.overall);
  }
  const spread = Math.max(...overallScores) - Math.min(...overallScores);
  assert.ok(spread >= 8, `Expected meaningful Cát/Hung spread >= 8đ across 12 months, got ${spread}`);

  // Verify 2025 leap 6th month metadata
  const leapRange = getLunarMonthSolarRange(2025, 6);
  assert.equal(leapRange.hasLeapVariant, true);
  assert.ok(leapRange.leapSolarRangeLabel);
});

test('buildSpotlightPair handles normal month and Month 12 -> Month 1 next year rollover', () => {
  const input = {
    name: 'Test User',
    calendarType: 'solar',
    year: 1992,
    month: 3,
    day: 10,
    hourIndex: 2,
    gender: 0,
  };

  // 2026-12-05 is Lunar 2026-10-27 (Month 10 -> Month 11 same year)
  const ctxDec5 = getCurrentLunarContext(new Date(2026, 11, 5));
  assert.equal(ctxDec5.lunarYear, 2026);
  assert.equal(ctxDec5.lunarMonth, 10);
  const spotNormal = buildSpotlightPair(input, new Date(2026, 11, 5));
  assert.equal(spotNormal.currentMonthData.month, 10);
  assert.equal(spotNormal.nextMonthData.month, 11);
  assert.equal(spotNormal.nextMonthCrossesYear, false);

  // 2027-01-20 is Lunar Month 12 of 2026 -> next month rolls to Month 1 of 2027
  const spotRollover = buildSpotlightPair(input, new Date(2027, 0, 20));
  assert.equal(spotRollover.currentMonthData.month, 12);
  assert.equal(spotRollover.nextMonthData.month, 1);
  assert.equal(spotRollover.nextMonthCrossesYear, true);
  assert.equal(spotRollover.nextYearForecast.targetYear, spotRollover.currentYearForecast.targetYear + 1);
});

test('buildAnnualAiPrompt and parseAnnualAiResponse handle rich 6-topic JSON, markdown prompt & legacy fallback safely', () => {
  const forecast = buildAnnual12MonthForecast(
    {
      name: 'Minh',
      calendarType: 'lunar',
      year: 1998,
      month: 7,
      day: 12,
      hourIndex: 8,
      gender: 1,
    },
    2026,
  );
  const jsonPrompt = buildAnnualAiPrompt(forecast);
  assert.ok(jsonPrompt.includes('T1 ('));
  assert.ok(jsonPrompt.includes('T12 ('));
  assert.ok(jsonPrompt.includes('domainInsights'));
  assert.ok(jsonPrompt.includes('[career]'));
  assert.ok(jsonPrompt.includes('[wealth]'));
  assert.ok(jsonPrompt.includes('[love]'));
  assert.ok(jsonPrompt.includes('HỒ SƠ BẢN MỆNH:'));
  assert.ok(jsonPrompt.length < 18000, `Unexpected huge prompt length: ${jsonPrompt.length}`);

  const markdownPrompt = buildAnnualAiPrompt(forecast, { outputMode: 'markdown' });
  assert.ok(markdownPrompt.includes('### I. Bức Tranh Tổng Cục Cả Năm'));
  assert.ok(markdownPrompt.includes('### II. Luận Giải Chuyên Sâu Theo 6 Chủ Đề'));
  assert.ok(markdownPrompt.includes('### III. Lộ Trình Hành Động 12 Tháng Âm Lịch'));
  assert.ok(!markdownPrompt.includes('"domainInsights":{'));
  assert.ok(markdownPrompt.length < 18000);

  const fencedRichJson = [
    'Đây là kết quả:',
    '```json',
    JSON.stringify({
      yearHeadline: 'Năm 2026 tăng tốc ổn định',
      yearOverview: 'Tổng quan cả năm khá thuận lợi.',
      keyOpportunities: ['Mở rộng khách hàng', 'Tích lũy tài sản'],
      keyWarnings: ['Tránh vay quá sức'],
      domainInsights: {
        career: {
          headline: 'Sự nghiệp rộng mở nhờ Quan Lộc sáng.',
          analysis: 'Cung Quan Lộc hội Hóa Quyền nên có cơ hội nắm dự án mới.',
          shouldDo: ['Đề xuất lộ trình mới', 'Nâng chuẩn quy trình', 'Chốt KPI rõ ràng'],
          avoid: ['Ôm việc một mình', 'Quyết định cảm tính'],
          timing: 'Thuận nhất Tháng 5 & Tháng 8; cẩn trọng Tháng 6.',
        },
        wealth: 'Ưu tiên giữ tiền mặt và tránh đòn bẩy cao.',
      },
      months: {
        '10': {
          theme: 'Giữ nhịp',
          shouldDo: ['Rà soát kế hoạch'],
          avoid: ['Đầu tư mạo hiểm'],
          advice: 'Bình tĩnh xử lý từng việc.',
        },
      },
    }),
    '```',
  ].join('\n');

  const okParsed = parseAnnualAiResponse(fencedRichJson);
  assert.equal(okParsed.ok, true);
  assert.equal(okParsed.data.yearHeadline, 'Năm 2026 tăng tốc ổn định');
  assert.equal(okParsed.data.domainInsights.career.headline, 'Sự nghiệp rộng mở nhờ Quan Lộc sáng.');
  assert.equal(okParsed.data.domainInsights.career.shouldDo.length, 3);
  assert.ok(okParsed.data.domainAdvice.career.includes('Quan Lộc sáng'));
  assert.equal(okParsed.data.domainAdvice.wealth, 'Ưu tiên giữ tiền mặt và tránh đòn bẩy cao.');
  assert.equal(okParsed.data.months['10'].advice, 'Bình tĩnh xử lý từng việc.');

  const badParsed = parseAnnualAiResponse('không phải json');
  assert.equal(badParsed.ok, false);
});

test('Lưu Niên, Vận Hạn 10 Năm, and Tử Vi Năm produce 100% identical annual & monthly scores and Cát/Bình Hòa/Hung tiers', () => {
  const sampleCharts = [
    {
      name: 'Nguyễn Phi Hoàng Vũ',
      calendarType: 'lunar',
      isLunar: true,
      lunarYear: 1996,
      lunarMonth: 2,
      lunarDay: 19,
      lunarHourIndex: 3,
      yearCanIndex: 2,
      yearChiIndex: 0,
      gender: 1,
    },
    {
      name: 'Nguyễn Văn A',
      calendarType: 'solar',
      year: 1995,
      month: 5,
      day: 20,
      hourIndex: 4,
      gender: 1,
    },
    {
      name: 'Đặng Minh Quân',
      calendarType: 'solar',
      year: 1992,
      month: 8,
      day: 14,
      hourIndex: 4,
      gender: 1,
    },
  ];

  const yearsToCheck = [2025, 2026, 2027, 2028, 2031];

  for (const rawInput of sampleCharts) {
    for (const yr of yearsToCheck) {
      const forecast = buildAnnual12MonthForecast(rawInput, yr);
      const bp = forecast.birthProfile;
      const chartInput = {
        ...bp,
        yearCanIndex: ((bp.lunarYear - 4) % 10 + 10) % 10,
        yearChiIndex: ((bp.lunarYear - 4) % 12 + 12) % 12,
        viewYear: yr,
        viewYearCanIndex: ((yr - 4) % 10 + 10) % 10,
        viewYearChiIndex: ((yr - 4) % 12 + 12) % 12,
      };
      const chart = anLaSoTuVi(chartInput);

      const liuNianEval = buildChartStarEvaluation(chart, chartInput, {
        mode: 'liunian',
        viewYear: yr,
      });

      assert.equal(forecast.annualOverallScore100, liuNianEval.overall.score100);
      assert.equal(forecast.annualOverallScore100, Math.round(liuNianEval.overall.score * 20));
      assert.equal(forecast.annualOverallStars, liuNianEval.overall.score);
      assert.equal(forecast.annualTier.tierKey, liuNianEval.overall.tierKey);
      assert.equal(forecast.annualTier.tierLabel, liuNianEval.overall.tierLabel);
      assert.ok(Array.isArray(forecast.scoreBreakdown) && forecast.scoreBreakdown.length >= 2);
      assert.ok(forecast.yearHumanSummary?.overviewText);

      const timeline = buildTenYearTimelineModel(chart, chartInput, {
        windowMode: 'rolling',
        referenceYear: yr,
      });
      const timelineYear = timeline.years.find((y) => y.year === yr);
      assert.ok(timelineYear, `Timeline should include ${yr}`);
      assert.equal(forecast.annualOverallScore100, timelineYear.scores100.overall);
      assert.equal(forecast.annualTier.tierLabel, timelineYear.tierLabel);
      assert.equal(forecast.annualPosture, timelineYear.posture);

      for (const monthForecast of forecast.months) {
        const expectedPosture =
          monthForecast.scores100.overall >= 76
            ? 'expand'
            : monthForecast.scores100.overall < 66
              ? 'defend'
              : 'steady';
        assert.equal(monthForecast.posture, expectedPosture);
        assert.ok(monthForecast.focusDomainLabel);
      }
    }
  }
});

test('Scholarly rating enforces Tam Phương Tứ Chính weights, Kỵ Xung, single/dual normalization, and Tham Hỏa breakout', () => {
  const makeTestPalaces = (overrides = {}) =>
    Array.from({ length: 12 }, (_, idx) => ({
      chiIndex: idx,
      chiName: ['Tý', 'Sửu', 'Dần', 'Mão', 'Thìn', 'Tỵ', 'Ngọ', 'Mùi', 'Thân', 'Dậu', 'Tuất', 'Hợi'][idx],
      chucNang: idx === 0 ? 'Mệnh' : `Cung ${idx}`,
      chinhTinh: overrides[idx]?.chinhTinh || ['Thiên Đồng(B)'],
      phuTinh: overrides[idx]?.phuTinh || [],
      isMenh: idx === 0,
      isThan: false,
      isTuan: false,
      isTriet: false,
    }));

  // 1. Kỵ Xung: Hóa Kỵ in opposite palace (chiIndex 6) must lower palace 0
  const basePalaces = makeTestPalaces({ 0: { chinhTinh: ['Tử Vi(M)'] } });
  const kyXungPalaces = makeTestPalaces({
    0: { chinhTinh: ['Tử Vi(M)'] },
    6: { chinhTinh: ['Thiên Đồng(B)'], phuTinh: ['Hóa Kỵ'] },
  });
  const rBase = evaluatePalaceRating(basePalaces[0], basePalaces);
  const rKyXung = evaluatePalaceRating(kyXungPalaces[0], kyXungPalaces);
  assert.ok(rKyXung.rawScore < rBase.rawScore, 'Opposite palace Hóa Kỵ (Kỵ Xung) must reduce target palace score');

  // 2. Dual Miếu stars normalized rather than doubled (diff < 0.25 vs raw +0.75)
  const singleMieu = makeTestPalaces({ 0: { chinhTinh: ['Tử Vi(M)'] } });
  const dualMieu = makeTestPalaces({ 0: { chinhTinh: ['Tử Vi(M)', 'Thiên Phủ(M)'] } });
  const rSingle = evaluatePalaceRating(singleMieu[0], singleMieu);
  const rDual = evaluatePalaceRating(dualMieu[0], dualMieu);
  assert.ok(
    rDual.rawScore - rSingle.rawScore < 0.2,
    `Dual Miếu stars should normalize via mean+synergy, got delta=${rDual.rawScore - rSingle.rawScore}`,
  );

  // 3. Tham Lang (M) + Hỏa Tinh breakout beats Tham Lang (M) alone (Hỏa Tham cách)
  const thamOnly = makeTestPalaces({ 0: { chinhTinh: ['Tham Lang(M)'] } });
  const thamHoa = makeTestPalaces({ 0: { chinhTinh: ['Tham Lang(M)'], phuTinh: ['Hỏa Tinh'] } });
  const rThamOnly = evaluatePalaceRating(thamOnly[0], thamOnly);
  const rThamHoa = evaluatePalaceRating(thamHoa[0], thamHoa);
  assert.ok(rThamHoa.rawScore > rThamOnly.rawScore, 'Tham Lang(M) + Hỏa Tinh must boost via Hỏa Tham breakout');
});

test('annual-v7 human-centric distribution across 432+ months enforces zero <60 scores, natal >=66 floor, realistic Cát/Bình Hòa/Cần Lưu Ý rhythm, Điệp Kỵ guard, 6-domain guidance, and 4-way parity', () => {
  assert.equal(ANNUAL_FORMULA_VERSION, 'annual-v7');

  const allScores = [];
  const allNatalScores = [];
  const allAnnualScores = [];
  let below60Count = 0;
  let catCount = 0;
  let steadyCount = 0;
  let defendCount = 0;
  let ktkViolations = 0;

  for (let by = 1972; by <= 2004; by += 4) {
    for (let h = 0; h < 12; h += 3) {
      const input = {
        lunarYear: by,
        lunarMonth: 5,
        lunarDay: 15,
        lunarHourIndex: h,
        gender: (by + h) % 2 === 0 ? 'nam' : 'nu',
      };
      const fc = buildAnnual12MonthForecast(input, 2027);
      const bp = fc.birthProfile;
      const chartInput = {
        ...bp,
        yearCanIndex: ((bp.lunarYear - 4) % 10 + 10) % 10,
        yearChiIndex: ((bp.lunarYear - 4) % 12 + 12) % 12,
        viewYear: 2027,
        viewYearCanIndex: 3,
        viewYearChiIndex: 7,
      };
      const c = anLaSoTuVi(chartInput);
      const natalEval = buildChartStarEvaluation(c, chartInput, { mode: 'mingpan' });
      allNatalScores.push(natalEval.overall.score100);
      allAnnualScores.push(fc.annualOverallScore100);
      if (natalEval.overall.score100 < 66) below60Count += 1;
      if (fc.annualOverallScore100 < 60) below60Count += 1;

      for (const mo of fc.months) {
        allScores.push(mo.scores100.overall);
        if (mo.scores100.overall < 60) below60Count += 1;
        if (mo.posture === 'expand') catCount += 1;
        else if (mo.posture === 'defend') defendCount += 1;
        else steadyCount += 1;

        if (mo.overlaps.kyTrungKy && mo.posture === 'expand') {
          ktkViolations += 1;
        }
      }
    }
  }

  const total = allScores.length;
  const mean = allScores.reduce((s, x) => s + x, 0) / total;
  const catPct = (catCount / total) * 100;
  const steadyPct = (steadyCount / total) * 100;
  const defendPct = (defendCount / total) * 100;

  assert.equal(below60Count, 0, 'No Natal (<66), Annual (<60), or Monthly (<60) score may ever fall below average');
  assert.ok(Math.min(...allNatalScores) >= 66, `Natal minimum must be >= 66, got ${Math.min(...allNatalScores)}`);
  assert.ok(Math.min(...allAnnualScores) >= 61, `Annual minimum must be >= 61, got ${Math.min(...allAnnualScores)}`);
  assert.ok(Math.min(...allScores) >= 60 && Math.max(...allScores) <= 96, `Month range must stay in 60..96`);
  assert.ok(mean >= 67 && mean <= 73, `Expected centered human-centric mean 67..73, got ${mean.toFixed(1)}`);
  assert.ok(catPct >= 15 && catPct <= 38, `Expected Cát% in 15%..38%, got ${catPct.toFixed(1)}%`);
  assert.ok(steadyPct >= 40 && steadyPct <= 65, `Expected Bình Hòa% in 40%..65%, got ${steadyPct.toFixed(1)}%`);
  assert.ok(defendPct >= 12, `Expected Cần Lưu Ý% >= 12%, got ${defendPct.toFixed(1)}%`);
  assert.equal(ktkViolations, 0, 'Kỵ Trùng Kỵ months must never be classified as Cát');

  // Verify 1:1 monthly Lưu Nguyệt parity between Tử Vi Năm and Lá số cá nhân on Vũ 2027
  const vuFc = buildAnnual12MonthForecast(
    { lunarYear: 1996, lunarMonth: 2, lunarDay: 19, lunarHourIndex: 3, gender: 'nam' },
    2027,
  );
  // Verify 6-domain annual guidance & per-month 5-topic domainTips with zero internal jargon leaks
  assert.ok(Array.isArray(vuFc.annualDomainGuidance));
  assert.deepEqual(
    vuFc.annualDomainGuidance.map((d) => d.id),
    ['overall', 'career', 'wealth', 'love', 'health', 'social'],
  );
  const jargonRe = /\b(LN\.|LNg\.|ĐH\.|tv1:)/;
  for (const dom of vuFc.annualDomainGuidance) {
    assert.ok(dom.headline && dom.summary, `Domain ${dom.id} must have headline and summary`);
    assert.ok(dom.shouldDo.length >= 4, `Domain ${dom.id} must have >= 4 shouldDo items`);
    assert.ok(dom.avoid.length >= 3, `Domain ${dom.id} must have >= 3 avoid items`);
    assert.ok(dom.bestMonths.length >= 2, `Domain ${dom.id} must have >= 2 bestMonths`);
    assert.ok(dom.watchMonths.length >= 2, `Domain ${dom.id} must have >= 2 watchMonths`);
    const blob = [
      dom.headline,
      dom.summary,
      dom.classicalBasis,
      ...dom.shouldDo.map((x) => `${x.title} ${x.detail}`),
      ...dom.avoid.map((x) => `${x.title} ${x.detail}`),
    ].join(' ');
    assert.ok(!jargonRe.test(blob), `Domain ${dom.id} leaked raw internal jargon: ${blob}`);
  }

  for (let i = 0; i < vuFc.months.length; i++) {
    const mo = vuFc.months[i];
    assert.equal(mo.domainTips?.length, 5, `Month ${mo.month} must have 5 domainTips`);
    for (const tip of mo.domainTips) {
      assert.ok(tip.doText && tip.avoidText && tip.basis);
      assert.ok(!jargonRe.test(`${tip.doText} ${tip.avoidText} ${tip.basis}`), `Month ${mo.month} tip ${tip.id} leaked jargon`);
    }
    if (i > 0) {
      const prevTitles = vuFc.months[i - 1].shouldDo.map((s) => s.title).join('|');
      const curTitles = mo.shouldDo.map((s) => s.title).join('|');
      assert.notEqual(curTitles, prevTitles, `Month ${mo.month - 1} and ${mo.month} must not repeat identical guidance`);
    }
  }

  const bp = vuFc.birthProfile;
  const chartInput = {
    ...bp,
    yearCanIndex: ((bp.lunarYear - 4) % 10 + 10) % 10,
    yearChiIndex: ((bp.lunarYear - 4) % 12 + 12) % 12,
    viewYear: 2027,
    viewYearCanIndex: ((2027 - 4) % 10 + 10) % 10,
    viewYearChiIndex: ((2027 - 4) % 12 + 12) % 12,
  };
  const chart = anLaSoTuVi(chartInput);
  for (const mo of vuFc.months) {
    const liuYueEval = buildChartStarEvaluation(chart, chartInput, {
      mode: 'liuyue',
      viewYear: 2027,
      lunarMonth: mo.month,
    });
    assert.equal(
      mo.scores100.overall,
      liuYueEval.overall.score100,
      `Month ${mo.month} Tử Vi Năm score must equal Lá số cá nhân Lưu Nguyệt score`,
    );
  }

  // Verify year-stepping and partial/stale namXem input parity (2026 -> 2027 and 2028 -> 2027)
  const chart2028 = anLaSoTuVi({
    ...chartInput,
    viewYear: 2028,
    namXem: 2028,
    viewYearCanIndex: 4,
    viewYearChiIndex: 8,
  });
  const stalePartialInput = {
    lunarYear: 1996,
    lunarMonth: 2,
    lunarDay: 19,
    lunarHourIndex: 3,
    gender: 1,
    namXem: 2028,
    viewYear: 2028,
  };
  const eval2027FromStale2028 = buildChartStarEvaluation(chart2028, stalePartialInput, {
    mode: 'liunian',
    viewYear: 2027,
  });
  assert.equal(eval2027FromStale2028.overall.score100, vuFc.annualOverallScore100);
  assert.equal(eval2027FromStale2028.overall.score, vuFc.annualOverallStars);

  const tl2027FromStale2028 = buildTenYearTimelineModel(chart2028, stalePartialInput, {
    windowMode: 'rolling',
    referenceYear: 2027,
  });
  const tl2027Entry = tl2027FromStale2028.years.find((y) => y.year === 2027);
  assert.equal(tl2027Entry?.scores100?.overall, vuFc.annualOverallScore100);

  // App.jsx year-stepping must override namXem so L.Thái Tuế moves to Mùi (chiIndex 7) in 2027
  const stepped2027 = anLaSoTuVi({
    ...stalePartialInput,
    yearCanIndex: 2,
    yearChiIndex: 0,
    viewYear: 2027,
    namXem: 2027,
    viewYearCanIndex: 3,
    viewYearChiIndex: 7,
  });
  assert.ok(stepped2027.palates[7].phuTinh.includes('L.Thái Tuế'));
  const evalStepped2027 = buildChartStarEvaluation(stepped2027, stalePartialInput, {
    mode: 'liunian',
    viewYear: 2027,
  });
  assert.equal(evalStepped2027.overall.score100, vuFc.annualOverallScore100);
});

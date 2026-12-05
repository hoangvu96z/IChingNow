/**
 * Chân Thái Dương Thời — Điểm Nhập Lá Số Thống Nhất (`shared/src/utils/ziwei/chartEntry.js`)
 * Ported from lib/ziwei/chart-entry.ts (PR #69, #83, #89, #96).
 *
 * Bảo đảm mọi nguồn gọi theo giờ đồng hồ + kinh độ + múi giờ (bao gồm kinh độ 0° / UTC+0)
 * đều đi qua đúng một quy trình hiệu chỉnh Chân Thái Dương Thời, Phương trình Thời gian NOAA,
 * tách Giờ Tý Sớm/Muộn (`resolveZiweiDayOffset`) và Tháng Nhuận trước khi gọi `anLaSoTuVi`.
 */
import { anLaSoTuVi as calculateV11, THIEN_CAN, DIA_CHI } from '../tuViEngineV11.js';
import {
  calculateTrueSolarTime,
  resolveZiweiDayOffset,
  shiftGregorianDate,
  resolveEffectiveLunarDate,
} from './solarTime.js';
import { DEFAULT_SCHOOL_CONFIG } from './schoolConfig.js';

function isValidClock(hour, minute) {
  return (
    Number.isInteger(hour)
    && Number.isInteger(minute)
    && hour >= 0
    && hour <= 23
    && minute >= 0
    && minute <= 59
  );
}

/**
 * Trích xuất giờ đồng hồ gốc từ `birthInfo.origInput` hoặc trường đỉnh của `birthInfo`.
 */
export function extractClock(birthInfo) {
  if (!birthInfo || typeof birthInfo !== 'object') return null;
  const oi = birthInfo.origInput && typeof birthInfo.origInput === 'object' ? birthInfo.origInput : null;
  if (oi && isValidClock(Number(oi.clockHour), Number(oi.clockMinute))) {
    return {
      year: Number(oi.year),
      month: Number(oi.month),
      day: Number(oi.day),
      clockHour: Number(oi.clockHour),
      clockMinute: Number(oi.clockMinute),
      ...(oi.utcOffsetMinutes !== undefined && oi.utcOffsetMinutes !== null && oi.utcOffsetMinutes !== ''
        ? { utcOffsetMinutes: Number(oi.utcOffsetMinutes) }
        : {}),
    };
  }
  if (
    birthInfo.year !== undefined
    && birthInfo.month !== undefined
    && birthInfo.day !== undefined
    && birthInfo.clockHour !== undefined
    && birthInfo.clockMinute !== undefined
    && birthInfo.clockHour !== ''
    && birthInfo.clockMinute !== ''
  ) {
    const clockHour = Number(birthInfo.clockHour);
    const clockMinute = Number(birthInfo.clockMinute);
    if (isValidClock(clockHour, clockMinute)) {
      return {
        year: Number(birthInfo.year),
        month: Number(birthInfo.month),
        day: Number(birthInfo.day),
        clockHour,
        clockMinute,
        ...(birthInfo.utcOffsetMinutes !== undefined && birthInfo.utcOffsetMinutes !== null && birthInfo.utcOffsetMinutes !== ''
          ? { utcOffsetMinutes: Number(birthInfo.utcOffsetMinutes) }
          : {}),
      };
    }
  }
  return null;
}

/**
 * Chuyển đổi `(birthInfo + clock)` thành thông tin sinh đã hiệu chỉnh Chân Thái Dương Thời
 * và dịch ngày Giờ Tý Muộn. Xử lý an toàn kinh độ `0°` và `utcOffsetMinutes = 0` (UTC+0).
 */
export function resolveTrueSolarBirthInfo(birthInfo, clock = null, opts = {}) {
  const src = clock ?? extractClock(birthInfo);
  if (!src) {
    return { ...birthInfo };
  }
  if (!isValidClock(src.clockHour, src.clockMinute)) {
    throw new RangeError(
      `Giờ đồng hồ không hợp lệ: ${src.clockHour}:${src.clockMinute}`,
    );
  }

  const rawLon = birthInfo?.longitude;
  const hasLongitude =
    rawLon !== undefined
    && rawLon !== null
    && rawLon !== ''
    && Number.isFinite(Number(rawLon));

  const rawUtcOffset =
    src.utcOffsetMinutes !== undefined && src.utcOffsetMinutes !== null && src.utcOffsetMinutes !== ''
      ? src.utcOffsetMinutes
      : (opts.utcOffsetMinutes !== undefined && opts.utcOffsetMinutes !== null && opts.utcOffsetMinutes !== ''
        ? opts.utcOffsetMinutes
        : (birthInfo?.utcOffsetMinutes !== undefined && birthInfo?.utcOffsetMinutes !== null && birthInfo?.utcOffsetMinutes !== ''
          ? birthInfo.utcOffsetMinutes
          : 420));

  const utcOffsetMinutes = Number.isFinite(Number(rawUtcOffset)) ? Number(rawUtcOffset) : 420;

  const solar = calculateTrueSolarTime({
    year: src.year,
    month: src.month,
    day: src.day,
    clockHour: src.clockHour,
    clockMinute: src.clockMinute,
    longitude: hasLongitude ? Number(rawLon) : undefined,
    utcOffsetMinutes,
  });

  const lateZishi = opts.lateZishi ?? birthInfo?.schoolConfig?.lateZishi ?? DEFAULT_SCHOOL_CONFIG.lateZishi;
  const dayOffset = resolveZiweiDayOffset(solar, lateZishi);
  const chartDate = dayOffset !== 0 && solar.dateValid
    ? shiftGregorianDate({ year: src.year, month: src.month, day: src.day }, dayOffset)
    : { year: src.year, month: src.month, day: src.day };

  return {
    ...birthInfo,
    year: chartDate.year,
    month: chartDate.month,
    day: chartDate.day,
    hour: solar.branch,
    lunarHourIndex: solar.branch,
    trueSolarTimeInfo: solar,
    dayOffset,
    utcOffsetMinutes,
  };
}

/**
 * Điểm nhập lập lá số chuẩn Chân Thái Dương Thời cho `birthInfo` (Dương lịch hoặc đã có Âm lịch).
 */
export function generateTrueSolarChart(birthInfo, clock = null, opts = {}) {
  const resolved = resolveTrueSolarBirthInfo(birthInfo, clock, opts);
  const leapMonthPolicy = opts.leapMonth ?? resolved?.schoolConfig?.leapMonth ?? DEFAULT_SCHOOL_CONFIG.leapMonth;

  let lunarYear = resolved.lunarYear;
  let lunarMonth = resolved.lunarMonth;
  let lunarDay = resolved.lunarDay;
  let yearCanIndex = resolved.yearCanIndex;
  let yearChiIndex = resolved.yearChiIndex;

  if (!lunarYear || !lunarMonth || !lunarDay) {
    const eff = resolveEffectiveLunarDate(
      resolved.year,
      resolved.month,
      resolved.day,
      leapMonthPolicy,
    );
    lunarYear = eff.lunarYear;
    lunarMonth = eff.lunarMonth;
    lunarDay = eff.lunarDay;
  }

  if (yearCanIndex === undefined) yearCanIndex = ((lunarYear - 4) % 10 + 10) % 10;
  if (yearChiIndex === undefined) yearChiIndex = ((lunarYear - 4) % 12 + 12) % 12;

  const lunarHourIndex = resolved.lunarHourIndex ?? resolved.hour ?? 0;
  const gender = resolved.gender === 0 ? 0 : 1;

  const viewYear = opts.viewYear ?? resolved.viewYear ?? resolved.namXem;
  const hasViewYear = Number.isInteger(viewYear);
  const viewYearCanIndex = hasViewYear ? ((viewYear - 4) % 10 + 10) % 10 : resolved.viewYearCanIndex;
  const viewYearChiIndex = hasViewYear ? ((viewYear - 4) % 12 + 12) % 12 : resolved.viewYearChiIndex;

  const rawChart = calculateV11({
    yearCanIndex,
    yearChiIndex,
    lunarMonth,
    lunarDay,
    lunarHourIndex,
    gender,
    namSinh: lunarYear,
    namXem: viewYear,
    viewYearCanIndex,
    viewYearChiIndex,
  });

  const menhIndex = DIA_CHI.indexOf(rawChart.menhCung);
  const thanIndex = DIA_CHI.indexOf(rawChart.thanCung);

  return {
    ...rawChart,
    engineVersion: 'user-v11',
    isThuan: (yearCanIndex % 2 === 0) === (gender === 1),
    tuanCung: rawChart.palates.filter(p => p.isTuan).map(p => p.chiName),
    trietCung: rawChart.palates.filter(p => p.isTriet).map(p => p.chiName),
    resolvedBirthInfo: resolved,
    ...(hasViewYear ? {
      viewYear,
      viewYearCanChi: `${THIEN_CAN[viewYearCanIndex]} ${DIA_CHI[viewYearChiIndex]}`,
    } : {}),
    palates: rawChart.palates.map(p => ({
      ...p,
      isMenh: p.chiIndex === menhIndex,
      isThan: p.chiIndex === thanIndex,
    })),
  };
}

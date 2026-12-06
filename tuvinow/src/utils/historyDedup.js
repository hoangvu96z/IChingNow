/**
 * historyDedup.js — Chuẩn hóa danh tính lá số Tử Vi để tránh lưu trùng trong lịch sử.
 * Cùng họ tên (không phân biệt hoa/thường/khoảng trắng), ngày sinh, giờ sinh và giới tính
 * sẽ ánh xạ về cùng một bản ghi thay vì tạo bản sao mới.
 */

export function normalizeHistoryName(name) {
  if (typeof name !== 'string') return '';
  return name.trim().replace(/\s+/g, ' ').toLowerCase();
}

export function normalizeHistoryGender(gender) {
  if (gender === 0 || gender === '0') return '0';
  if (gender === 1 || gender === '1') return '1';
  if (typeof gender === 'string') {
    const clean = gender.trim().toLowerCase();
    if (clean === 'nữ' || clean === 'nu' || clean === 'female' || clean === 'f') return '0';
    if (clean === 'nam' || clean === 'male' || clean === 'm') return '1';
  }
  return '';
}

function resolveBirthDateKey(inputData) {
  const ly = Number(inputData.lunarYear);
  const lm = Number(inputData.lunarMonth);
  const ld = Number(inputData.lunarDay);
  if (Number.isInteger(ly) && ly > 0 && Number.isInteger(lm) && lm >= 1 && lm <= 12 && Number.isInteger(ld) && ld >= 1 && ld <= 31) {
    const leap = (inputData.isLeap || inputData.isLeapMonth) ? 1 : 0;
    return `L:${ly}-${lm}-${ld}-${leap}`;
  }

  const isExplicitLunar = inputData.calendarType === 'lunar' || Boolean(inputData.isLunar);
  if (isExplicitLunar) {
    const y = Number(inputData.year);
    const m = Number(inputData.month);
    const d = Number(inputData.day);
    if (Number.isInteger(y) && y > 0 && Number.isInteger(m) && m >= 1 && m <= 12 && Number.isInteger(d) && d >= 1 && d <= 31) {
      const leap = (inputData.isLeap || inputData.isLeapMonth) ? 1 : 0;
      return `L:${y}-${m}-${d}-${leap}`;
    }
  }

  const sy = Number(inputData.solarInput?.year ?? inputData.birthYear ?? (!isExplicitLunar ? inputData.year : NaN));
  const sm = Number(inputData.solarInput?.month ?? inputData.birthMonth ?? (!isExplicitLunar ? inputData.month : NaN));
  const sd = Number(inputData.solarInput?.day ?? inputData.birthDay ?? (!isExplicitLunar ? inputData.day : NaN));
  if (Number.isInteger(sy) && sy > 0 && Number.isInteger(sm) && sm >= 1 && sm <= 12 && Number.isInteger(sd) && sd >= 1 && sd <= 31) {
    return `S:${sy}-${sm}-${sd}`;
  }

  return null;
}

function resolveBirthHourKey(inputData) {
  const rawHourIdx = inputData.lunarHourIndex ?? inputData.hourIndex ?? inputData.hourValue;
  if (rawHourIdx !== undefined && rawHourIdx !== null && rawHourIdx !== '') {
    const idx = Number(rawHourIdx);
    if (Number.isInteger(idx) && idx >= 0 && idx <= 11) {
      return `H:${idx}`;
    }
  }
  if (typeof inputData.birthHour === 'string' && inputData.birthHour.trim()) {
    return `HB:${inputData.birthHour.trim().replace(/\s+/g, ' ').toLowerCase()}`;
  }
  return null;
}

export function getTuviReadingIdentityKey(inputData) {
  if (!inputData || typeof inputData !== 'object') return null;
  const dateKey = resolveBirthDateKey(inputData);
  const hourKey = resolveBirthHourKey(inputData);
  if (!dateKey || !hourKey) return null;

  const nameKey = normalizeHistoryName(inputData.name);
  const genderKey = normalizeHistoryGender(inputData.gender);
  return `${nameKey}|${dateKey}|${hourKey}|${genderKey}`;
}

export function getReadingTimestampMs(item) {
  if (!item || typeof item !== 'object') return 0;
  const raw = item.data?.updatedAt || item.updatedAt || item.createdAt;
  if (!raw) return 0;
  const ms = Date.parse(raw);
  return Number.isFinite(ms) ? ms : 0;
}

function compareReadingsNewestFirst(a, b) {
  const tsDiff = getReadingTimestampMs(b) - getReadingTimestampMs(a);
  if (tsDiff !== 0) return tsDiff;
  const aiDiff = (b?.data?.aiConversation ? 1 : 0) - (a?.data?.aiConversation ? 1 : 0);
  if (aiDiff !== 0) return aiDiff;
  return (b?.data?.favorite ? 1 : 0) - (a?.data?.favorite ? 1 : 0);
}

export function findMatchingHistoryReading(history, inputData) {
  if (!Array.isArray(history) || history.length === 0) return null;
  const targetKey = getTuviReadingIdentityKey(inputData);
  if (!targetKey) return null;

  const matches = history.filter((row) => {
    if (!row || row._decryptionError) return false;
    if (row.type && row.type !== 'tuvi-laso') return false;
    return getTuviReadingIdentityKey(row.data?.inputData) === targetKey;
  });

  if (matches.length === 0) return null;
  return [...matches].sort(compareReadingsNewestFirst)[0];
}

export function mergeReadingUpdatePayload(
  existingData,
  nextData,
  nowIso = new Date().toISOString(),
) {
  const safeNext = nextData && typeof nextData === 'object' ? { ...nextData } : {};
  const existingEvents = existingData?.inputData?.lifeEvents;

  if (
    safeNext.inputData &&
    typeof safeNext.inputData === 'object' &&
    Array.isArray(existingEvents) &&
    existingEvents.length > 0 &&
    (!Array.isArray(safeNext.inputData.lifeEvents) || safeNext.inputData.lifeEvents.length === 0)
  ) {
    safeNext.inputData = {
      ...safeNext.inputData,
      lifeEvents: existingEvents,
    };
  }

  return {
    ...safeNext,
    updatedAt: nowIso,
  };
}

export function dedupeTuviHistoryRows(history) {
  if (!Array.isArray(history) || history.length === 0) return [];
  const sorted = [...history].sort(compareReadingsNewestFirst);
  const groupedIndex = new Map();
  const output = [];

  for (const row of sorted) {
    if (!row || row._decryptionError || (row.type && row.type !== 'tuvi-laso')) {
      output.push(row);
      continue;
    }

    const identityKey = getTuviReadingIdentityKey(row.data?.inputData);
    if (!identityKey) {
      output.push(row);
      continue;
    }

    if (!groupedIndex.has(identityKey)) {
      groupedIndex.set(identityKey, output.length);
      output.push({
        ...row,
        _duplicateIds: row.id ? [row.id] : [],
      });
    } else {
      const idx = groupedIndex.get(identityKey);
      const rep = output[idx];
      const nextDupIds = rep._duplicateIds ? [...rep._duplicateIds] : [];
      if (row.id && !nextDupIds.includes(row.id)) {
        nextDupIds.push(row.id);
      }
      const needsFavorite = row.data?.favorite === true && rep.data?.favorite !== true;
      output[idx] = {
        ...rep,
        ...(needsFavorite ? { data: { ...rep.data, favorite: true } } : {}),
        _duplicateIds: nextDupIds,
      };
    }
  }

  return output;
}

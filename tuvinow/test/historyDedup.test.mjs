import assert from 'node:assert/strict';
import test from 'node:test';
import {
  dedupeTuviHistoryRows,
  findMatchingHistoryReading,
  getReadingTimestampMs,
  getTuviReadingIdentityKey,
  mergeReadingUpdatePayload,
  normalizeHistoryGender,
  normalizeHistoryName,
} from '../src/utils/historyDedup.js';

test('normalizes Vietnamese names, gender, and computes consistent identity keys', () => {
  assert.equal(normalizeHistoryName('  Nguyễn   Phi   Hoàng Vũ  '), 'nguyễn phi hoàng vũ');
  assert.equal(normalizeHistoryGender(1), '1');
  assert.equal(normalizeHistoryGender('Nam'), '1');
  assert.equal(normalizeHistoryGender(0), '0');
  assert.equal(normalizeHistoryGender('Nữ'), '0');

  const keyA = getTuviReadingIdentityKey({
    name: 'Nguyễn Phi Hoàng Vũ',
    lunarYear: 1996,
    lunarMonth: 2,
    lunarDay: 19,
    lunarHourIndex: 3,
    gender: 1,
    solarInput: { year: 1996, month: 4, day: 6 },
  });

  const keyB = getTuviReadingIdentityKey({
    name: '  nguyễn   phi hoàng vũ ',
    calendarType: 'lunar',
    year: 1996,
    month: 2,
    day: 19,
    hourIndex: 3,
    gender: 'nam',
  });

  assert.ok(keyA);
  assert.equal(keyA, keyB);
});

test('produces distinct keys when name, hour, birth date, or gender differ, and rejects incomplete inputs', () => {
  const base = {
    name: 'Nguyễn Phi Hoàng Vũ',
    lunarYear: 1996,
    lunarMonth: 2,
    lunarDay: 19,
    lunarHourIndex: 3,
    gender: 1,
  };

  const baseKey = getTuviReadingIdentityKey(base);
  assert.notEqual(baseKey, getTuviReadingIdentityKey({ ...base, name: 'Nguyễn Văn A' }));
  assert.notEqual(baseKey, getTuviReadingIdentityKey({ ...base, lunarHourIndex: 4 }));
  assert.notEqual(baseKey, getTuviReadingIdentityKey({ ...base, lunarDay: 20 }));
  assert.notEqual(baseKey, getTuviReadingIdentityKey({ ...base, gender: 0 }));

  assert.equal(getTuviReadingIdentityKey({ name: 'Incomplete', lunarYear: 1996 }), null);
  assert.equal(getTuviReadingIdentityKey(null), null);
});

test('findMatchingHistoryReading skips unreadable rows and picks newest match', () => {
  const targetInput = {
    name: 'Nguyễn Phi Hoàng Vũ',
    lunarYear: 1996,
    lunarMonth: 2,
    lunarDay: 19,
    lunarHourIndex: 3,
    gender: 1,
  };

  const history = [
    {
      id: 'corrupt-id',
      _decryptionError: true,
      createdAt: '2026-12-06T08:00:00Z',
      data: { inputData: targetInput },
    },
    {
      id: 'old-id',
      createdAt: '2026-11-15T02:36:00Z',
      data: { inputData: targetInput },
    },
    {
      id: 'latest-id',
      createdAt: '2026-12-06T06:17:00Z',
      data: { inputData: { ...targetInput, name: '  nguyễn phi hoàng vũ ' } },
    },
    {
      id: 'other-person',
      createdAt: '2026-12-06T09:00:00Z',
      data: { inputData: { ...targetInput, name: 'Dương Nguyễn Mai Tường', gender: 0 } },
    },
  ];

  const match = findMatchingHistoryReading(history, targetInput);
  assert.equal(match?.id, 'latest-id');
});

test('mergeReadingUpdatePayload sets updatedAt and preserves existing lifeEvents if omitted', () => {
  const existingData = {
    inputData: {
      name: 'Nguyễn Phi Hoàng Vũ',
      lunarYear: 1996,
      lifeEvents: [{ id: 'ev1', year: 2024, title: 'Đổi việc' }],
    },
    favorite: true,
  };

  const merged = mergeReadingUpdatePayload(
    existingData,
    {
      result: { cucName: 'Thổ Ngũ Cục' },
      inputData: { name: 'Nguyễn Phi Hoàng Vũ', lunarYear: 1996 },
    },
    '2026-12-06T12:00:00.000Z',
  );

  assert.equal(merged.updatedAt, '2026-12-06T12:00:00.000Z');
  assert.equal(merged.inputData.lifeEvents.length, 1);
  assert.equal(merged.inputData.lifeEvents[0].title, 'Đổi việc');
});

test('dedupeTuviHistoryRows collapses legacy duplicate rows and aggregates _duplicateIds & favorite', () => {
  const inputSame = {
    name: 'Nguyễn Phi Hoàng Vũ',
    lunarYear: 1996,
    lunarMonth: 2,
    lunarDay: 19,
    lunarHourIndex: 3,
    gender: 1,
  };

  const history = [
    {
      id: 'dup-old',
      createdAt: '2026-11-15T02:36:00Z',
      data: { inputData: inputSame, favorite: true },
    },
    {
      id: 'dup-new',
      createdAt: '2026-12-06T06:17:00Z',
      data: { inputData: inputSame, updatedAt: '2026-12-06T07:00:00Z' },
    },
    {
      id: 'person-2',
      createdAt: '2026-11-04T15:37:00Z',
      data: { inputData: { ...inputSame, name: 'Dương Nguyễn Mai Tường', gender: 0 } },
    },
    {
      id: 'broken-row',
      _decryptionError: true,
      createdAt: '2026-11-01T10:00:00Z',
      data: {},
    },
  ];

  const deduped = dedupeTuviHistoryRows(history);
  assert.equal(deduped.length, 3);
  assert.equal(deduped[0].id, 'dup-new');
  assert.deepEqual(deduped[0]._duplicateIds, ['dup-new', 'dup-old']);
  assert.equal(deduped[0].data.favorite, true);
  assert.equal(getReadingTimestampMs(deduped[0]), Date.parse('2026-12-06T07:00:00Z'));
  assert.equal(deduped[1].id, 'person-2');
  assert.equal(deduped[2].id, 'broken-row');
});

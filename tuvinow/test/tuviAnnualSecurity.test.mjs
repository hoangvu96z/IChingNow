import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const tuviRoot = path.resolve(__dirname, '..');

test('TuViAnnual local privacy guards & transport encryption wiring', async () => {
  const apiSource = await fs.readFile(path.join(tuviRoot, 'src/services/tuviAnnualApi.js'), 'utf8');
  const readingsHookSource = await fs.readFile(path.join(tuviRoot, 'src/hooks/useReadingsApi.js'), 'utf8');
  const pageSource = await fs.readFile(path.join(tuviRoot, 'src/components/TuViAnnualPage.jsx'), 'utf8');

  // 1. lookupAnnualForecast must NOT put chartKey/DOB in GET query string
  assert.match(apiSource, /encryptedSsoRequest\(['"]\/tuvi-annual\/lookup['"]/);
  assert.doesNotMatch(apiSource, /\/tuvi-annual\/lookup\?\$\{/);

  // 2. Mutations use encryptedSsoRequest
  assert.match(apiSource, /upsertAnnualForecast[\s\S]*encryptedSsoRequest\(['"]\/tuvi-annual['"]/);
  assert.match(apiSource, /saveAnnualAiResult[\s\S]*encryptedSsoRequest\(`/);
  assert.match(apiSource, /saveDefaultTuviProfile[\s\S]*encryptedSsoRequest\(['"]\/tuvi-annual\/default-profile['"]/);
  assert.match(readingsHookSource, /encryptedSsoRequest/);

  assert.match(apiSource, /from '\.\/tuviAnnualLocalCache\.js'/);
  assert.match(pageSource, /clearLocalAnnualPiiStorage\(\)/);
  assert.doesNotMatch(pageSource, /Mã hóa AES-256/);
});

test('authenticated storage helpers keep PII out of localStorage while cleaning legacy keys', async () => {
  const store = new Map([
    ['tuvinow_annual_cache_v7:user-1:tv1:1996-08-15:h06:g1:v11:2026', '{"secret":1}'],
    ['tuvinow_annual_default_profile_v1:user-1', '{"lunarYear":1996}'],
    ['unrelated_setting', 'keep-me'],
  ]);

  globalThis.localStorage = {
    get length() {
      return store.size;
    },
    key(index) {
      return [...store.keys()][index] ?? null;
    },
    getItem(k) {
      return store.has(k) ? store.get(k) : null;
    },
    setItem(k, v) {
      store.set(k, String(v));
    },
    removeItem(k) {
      store.delete(k);
    },
  };

  const {
    clearLocalAnnualPiiStorage,
    clearMemoryAnnualCache,
    readLocalAnnualCache,
    writeLocalAnnualCache,
    readLocalDefaultProfile,
    writeLocalDefaultProfile,
  } = await import('../src/services/tuviAnnualLocalCache.js');

  clearMemoryAnnualCache();
  clearLocalAnnualPiiStorage();

  assert.equal(store.has('tuvinow_annual_cache_v7:user-1:tv1:1996-08-15:h06:g1:v11:2026'), false);
  assert.equal(store.has('tuvinow_annual_default_profile_v1:user-1'), false);
  assert.equal(store.get('unrelated_setting'), 'keep-me');

  // Authenticated writes stay in memory only, never entering localStorage
  const sizeBefore = store.size;
  writeLocalAnnualCache('user-1', 'tv1:1996-08-15:h06:g1:v11', 2026, { ok: true });
  writeLocalDefaultProfile('user-1', { name: 'Private', lunarYear: 1996 });
  assert.equal(store.size, sizeBefore);
  assert.deepEqual(readLocalAnnualCache('user-1', 'tv1:1996-08-15:h06:g1:v11', 2026), { ok: true });
  assert.deepEqual(readLocalDefaultProfile('user-1'), { name: 'Private', lunarYear: 1996 });

  // Guest writes obfuscate DOB/chartKey out of the key name
  writeLocalAnnualCache('', 'tv1:1996-08-15:h06:g1:v11', 2026, { guest: true });
  const guestKeys = [...store.keys()].filter((k) => k !== 'unrelated_setting');
  assert.equal(guestKeys.length, 1);
  assert.equal(guestKeys[0].includes('1996'), false);
  assert.deepEqual(readLocalAnnualCache('', 'tv1:1996-08-15:h06:g1:v11', 2026), { guest: true });

  delete globalThis.localStorage;
});

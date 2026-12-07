import test from 'node:test';
import assert from 'node:assert/strict';
import {
  ECOSYSTEM_THEME_KEY,
  applyEcosystemTheme,
  readEcosystemTheme,
  subscribeEcosystemTheme,
} from '../src/utils/themeSync.mjs';

function makeMemoryStorage(initial = {}) {
  const map = new Map(Object.entries(initial));
  return {
    getItem: (k) => (map.has(k) ? map.get(k) : null),
    setItem: (k, v) => map.set(k, String(v)),
    dump: () => Object.fromEntries(map.entries()),
  };
}

test('readEcosystemTheme prefers canonical key, falls back to legacy keys, then default', () => {
  const s1 = makeMemoryStorage({ [ECOSYSTEM_THEME_KEY]: 'dark', legacy_k: 'light' });
  assert.equal(readEcosystemTheme('legacy_k', 'light', s1), 'dark');

  const s2 = makeMemoryStorage({ legacy_k: 'dark' });
  assert.equal(readEcosystemTheme('legacy_k', 'light', s2), 'dark');

  const s3 = makeMemoryStorage({ [ECOSYSTEM_THEME_KEY]: 'invalid' });
  assert.equal(readEcosystemTheme('legacy_k', 'light', s3), 'light');
});

test('applyEcosystemTheme sets data-theme and syncs canonical + legacy storage keys', () => {
  let attr = null;
  const doc = { documentElement: { setAttribute: (k, v) => { if (k === 'data-theme') attr = v; } } };
  const storage = makeMemoryStorage();

  const res = applyEcosystemTheme('dark', 'tuvinow_theme', { doc, storage });
  assert.equal(res, 'dark');
  assert.equal(attr, 'dark');
  assert.deepEqual(storage.dump(), {
    [ECOSYSTEM_THEME_KEY]: 'dark',
    tuvinow_theme: 'dark',
  });
});

test('subscribeEcosystemTheme reacts only to valid canonical storage events', () => {
  const listeners = new Map();
  const win = {
    addEventListener: (ev, fn) => listeners.set(ev, fn),
    removeEventListener: (ev) => listeners.delete(ev),
  };
  const seen = [];
  const unsubscribe = subscribeEcosystemTheme((val) => seen.push(val), win);

  const handler = listeners.get('storage');
  assert.equal(typeof handler, 'function');
  handler({ key: 'other_key', newValue: 'dark' });
  handler({ key: ECOSYSTEM_THEME_KEY, newValue: 'invalid' });
  handler({ key: ECOSYSTEM_THEME_KEY, newValue: 'dark' });
  handler({ key: ECOSYSTEM_THEME_KEY, newValue: 'light' });

  assert.deepEqual(seen, ['dark', 'light']);
  unsubscribe();
  assert.equal(listeners.has('storage'), false);
});

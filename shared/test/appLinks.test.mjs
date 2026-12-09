import test from 'node:test';
import assert from 'node:assert/strict';
import { getAppLink } from '../src/utils/appLinks.mjs';

test('SpiritNow & Home resolve to huyenhocapp.com subdomains in production and dev ports locally', () => {
  const location = new URL('http://localhost:5173/');

  assert.equal(getAppLink('/spiritnow/', { DEV: false }, location), '/spiritnow/');
  assert.equal(
    getAppLink('/spiritnow/', { DEV: true }, location),
    'http://localhost:5178/',
  );
  assert.equal(
    getAppLink('/', { DEV: true }, location),
    'http://localhost:5179/',
  );
  assert.equal(getAppLink('/home/', { DEV: false }, location), '/home/');
  assert.equal(
    getAppLink('/home/', { DEV: true }, location),
    'http://localhost:5179/',
  );
});

test('ecosystem hosts (huyenhocapp.com, *.huyenhocapp.com, vunph.id.vn, vunph.click) map to app subdomains', () => {
  for (const origin of [
    'https://huyenhocapp.com/',
    'https://kinhdich.huyenhocapp.com/',
    'https://vunph.id.vn/kinhdich/',
    'https://vunph.click/kinhdich/',
  ]) {
    const location = new URL(origin);
    assert.equal(getAppLink('/note/', { DEV: false }, location), 'https://note.huyenhocapp.com/');
    assert.equal(getAppLink('/tarot/', { DEV: false }, location), 'https://tarot.huyenhocapp.com/');
    assert.equal(getAppLink('/tuvi/', { DEV: false }, location), 'https://tuvi.huyenhocapp.com/');
    assert.equal(getAppLink('/talk/', { DEV: false }, location), 'https://talk.huyenhocapp.com/');
    assert.equal(getAppLink('/spiritnow/', { DEV: false }, location), 'https://spiritnow.huyenhocapp.com/');
    assert.equal(getAppLink('/admin/', { DEV: false }, location), '/admin/');
    assert.equal(getAppLink('/sso/login', { DEV: false }, location), '/sso/login');
  }
});

test('same-subdomain host returns root relative /', () => {
  assert.equal(getAppLink('/', { DEV: false }, new URL('https://huyenhocapp.com/')), '/');
  assert.equal(getAppLink('/home/', { DEV: false }, new URL('https://www.huyenhocapp.com/')), '/');
  assert.equal(getAppLink('/kinhdich/', { DEV: false }, new URL('https://kinhdich.huyenhocapp.com/')), '/');
  assert.equal(getAppLink('/tuvi/', { DEV: false }, new URL('https://tuvi.huyenhocapp.com/')), '/');
  assert.equal(getAppLink('/note/', { DEV: false }, new URL('https://note.huyenhocapp.com/s/abc')), '/');
});

test('localhost DEV: switches per-app ports and keeps current app relative /', () => {
  const location = new URL('http://localhost:5173/');

  assert.equal(getAppLink('/note/', { DEV: true }, location), 'http://localhost:5177/');
  assert.equal(getAppLink('/tarot/', { DEV: true }, location), 'http://localhost:5174/');
  assert.equal(getAppLink('/tuvi/', { DEV: true }, location), 'http://localhost:5175/');
  assert.equal(getAppLink('/talk/', { DEV: true }, location), 'http://localhost:5176/');

  // Same app port keeps root /
  assert.equal(getAppLink('/kinhdich/', { DEV: true }, location), '/');

  // Legacy subpath on localhost also stays relative /
  const legacyLocation = new URL('http://localhost:9999/kinhdich/history');
  assert.equal(getAppLink('/kinhdich/', { DEV: true }, legacyLocation), '/');

  // Unknown route returns unmodified path
  assert.equal(getAppLink('/admin/', { DEV: true }, location), '/admin/');
});

test('unknown host: preserves relative URLs in production and does not map to huyenhocapp.com', () => {
  const previewLocation = new URL('https://preview-123.example.com/kinhdich/');
  assert.equal(getAppLink('/note/', { DEV: false }, previewLocation), '/note/');
  assert.equal(getAppLink('/spiritnow/', { DEV: false }, previewLocation), '/spiritnow/');

  const ssoLocation = new URL('https://sso.vunph.click/login');
  assert.equal(getAppLink('/note/', { DEV: false }, ssoLocation), '/note/');
});

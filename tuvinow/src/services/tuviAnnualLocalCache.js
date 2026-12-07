const LEGACY_LOCAL_CACHE_PREFIX = 'tuvinow_annual_cache_';
const LEGACY_DEFAULT_PROFILE_PREFIX = 'tuvinow_annual_default_profile_';
const GUEST_CACHE_PREFIX = 'tuvinow_annual_guest_c1:';
const GUEST_PROFILE_PREFIX = 'tuvinow_annual_guest_p1:';

const authMemoryCache = new Map();
const authDefaultProfileMemory = new Map();

/** Obfuscate guest localStorage key so raw DOB / chartKey never appears in storage key names. */
function hashGuestKeyComponent(input) {
  const str = String(input || '');
  let h1 = 0x811c9dc5;
  let h2 = 0x9e3779b1;
  for (let i = 0; i < str.length; i += 1) {
    const code = str.charCodeAt(i);
    h1 ^= code;
    h1 = Math.imul(h1, 0x01000193);
    h2 ^= code;
    h2 = Math.imul(h2, 0x85ebca6b);
  }
  return `${(h1 >>> 0).toString(16).padStart(8, '0')}${(h2 >>> 0).toString(16).padStart(8, '0')}`;
}

function buildGuestCacheKey(chartKey, targetYear) {
  return `${GUEST_CACHE_PREFIX}${hashGuestKeyComponent(`${chartKey}:${targetYear}`)}`;
}

function buildGuestDefaultProfileKey() {
  return `${GUEST_PROFILE_PREFIX}${hashGuestKeyComponent('guest-default')}`;
}

function isAuthenticatedScope(scopeKey) {
  return typeof scopeKey === 'string' ? scopeKey.trim().length > 0 : Boolean(scopeKey);
}

/** Purge any historical plaintext annual forecast / default-profile PII entries from localStorage. */
export function clearLocalAnnualPiiStorage(
  storage = typeof localStorage !== 'undefined' ? localStorage : undefined,
) {
  if (!storage || typeof storage.length !== 'number') return;
  try {
    const keysToRemove = [];
    for (let i = 0; i < storage.length; i += 1) {
      const k = storage.key(i);
      if (
        k &&
        (k.startsWith(LEGACY_LOCAL_CACHE_PREFIX) ||
          k.startsWith(LEGACY_DEFAULT_PROFILE_PREFIX))
      ) {
        keysToRemove.push(k);
      }
    }
    for (const k of keysToRemove) {
      storage.removeItem(k);
    }
  } catch {
    // Ignore storage access errors in restricted environments
  }
}

export function clearMemoryAnnualCache() {
  authMemoryCache.clear();
  authDefaultProfileMemory.clear();
}

export function readLocalAnnualCache(scopeKey, chartKey, targetYear) {
  if (!chartKey || !targetYear) return null;
  const trimmedScope = scopeKey ? String(scopeKey).trim() : '';
  if (isAuthenticatedScope(trimmedScope)) {
    return authMemoryCache.get(`${trimmedScope}:${chartKey}:${targetYear}`) || null;
  }
  if (typeof localStorage === 'undefined') return null;
  try {
    const raw = localStorage.getItem(buildGuestCacheKey(chartKey, targetYear));
    return raw ? JSON.parse(raw) : null;
  } catch {
    return null;
  }
}

export function writeLocalAnnualCache(scopeKey, chartKey, targetYear, payload) {
  if (!chartKey || !targetYear || !payload) return;
  const trimmedScope = scopeKey ? String(scopeKey).trim() : '';
  if (isAuthenticatedScope(trimmedScope)) {
    authMemoryCache.set(`${trimmedScope}:${chartKey}:${targetYear}`, payload);
    return;
  }
  if (typeof localStorage === 'undefined') return;
  try {
    localStorage.setItem(buildGuestCacheKey(chartKey, targetYear), JSON.stringify(payload));
  } catch {
    // Ignore storage quota errors
  }
}

export function readLocalDefaultProfile(scopeKey) {
  const trimmedScope = scopeKey ? String(scopeKey).trim() : '';
  if (isAuthenticatedScope(trimmedScope)) {
    return authDefaultProfileMemory.get(trimmedScope) || null;
  }
  if (typeof localStorage === 'undefined') return null;
  try {
    const raw = localStorage.getItem(buildGuestDefaultProfileKey());
    return raw ? JSON.parse(raw) : null;
  } catch {
    return null;
  }
}

export function writeLocalDefaultProfile(scopeKey, profile) {
  if (!profile) return;
  const trimmedScope = scopeKey ? String(scopeKey).trim() : '';
  if (isAuthenticatedScope(trimmedScope)) {
    authDefaultProfileMemory.set(trimmedScope, profile);
    return;
  }
  if (typeof localStorage === 'undefined') return;
  try {
    localStorage.setItem(buildGuestDefaultProfileKey(), JSON.stringify(profile));
  } catch {
    // Ignore storage errors
  }
}

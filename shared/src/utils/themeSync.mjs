export const ECOSYSTEM_THEME_KEY = 'huyenhoc_theme';

function normalizeThemeValue(value) {
  return value === 'dark' || value === 'light' ? value : null;
}

function toKeyList(legacyKeys) {
  if (!legacyKeys) return [];
  return Array.isArray(legacyKeys) ? legacyKeys.filter(Boolean) : [legacyKeys];
}

export function readEcosystemTheme(
  legacyKeys = [],
  fallback = 'light',
  storage = typeof localStorage !== 'undefined' ? localStorage : null,
) {
  const safeFallback = normalizeThemeValue(fallback) || 'light';
  if (!storage || typeof storage.getItem !== 'function') {
    return safeFallback;
  }
  try {
    const canonical = normalizeThemeValue(storage.getItem(ECOSYSTEM_THEME_KEY));
    if (canonical) return canonical;

    for (const key of toKeyList(legacyKeys)) {
      const legacy = normalizeThemeValue(storage.getItem(key));
      if (legacy) return legacy;
    }
  } catch {
    // Ignore storage read errors in restricted contexts.
  }
  return safeFallback;
}

export function applyEcosystemTheme(
  theme,
  legacyKeys = [],
  {
    doc = typeof document !== 'undefined' ? document : null,
    storage = typeof localStorage !== 'undefined' ? localStorage : null,
  } = {},
) {
  const next = normalizeThemeValue(theme) || 'light';
  if (doc?.documentElement && typeof doc.documentElement.setAttribute === 'function') {
    doc.documentElement.setAttribute('data-theme', next);
  }
  if (storage && typeof storage.setItem === 'function') {
    try {
      storage.setItem(ECOSYSTEM_THEME_KEY, next);
      for (const key of toKeyList(legacyKeys)) {
        storage.setItem(key, next);
      }
    } catch {
      // Ignore storage quota or sandbox errors.
    }
  }
  return next;
}

export function subscribeEcosystemTheme(
  callback,
  win = typeof window !== 'undefined' ? window : null,
) {
  if (!win || typeof win.addEventListener !== 'function' || typeof callback !== 'function') {
    return () => {};
  }
  const onStorage = (event) => {
    if (event?.key !== ECOSYSTEM_THEME_KEY) return;
    const next = normalizeThemeValue(event.newValue);
    if (next) callback(next);
  };
  win.addEventListener('storage', onStorage);
  return () => win.removeEventListener('storage', onStorage);
}

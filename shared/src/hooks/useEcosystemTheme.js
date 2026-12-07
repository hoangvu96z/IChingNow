import { useCallback, useEffect, useState } from 'react';
import {
  applyEcosystemTheme,
  readEcosystemTheme,
  subscribeEcosystemTheme,
} from '../utils/themeSync.mjs';

/**
 * Shared React hook synchronizing light/dark mode across all HuyenHocApp modules
 * via the canonical `huyenhoc_theme` storage key while preserving optional legacy keys.
 */
export function useEcosystemTheme(legacyKeys = [], fallback = 'light') {
  const [theme, setThemeState] = useState(() => readEcosystemTheme(legacyKeys, fallback));

  useEffect(() => {
    applyEcosystemTheme(theme, legacyKeys);
  }, [theme]); // legacyKeys are static module constants

  useEffect(() => {
    return subscribeEcosystemTheme((nextTheme) => {
      setThemeState(nextTheme);
    });
  }, []);

  const setTheme = useCallback((nextValue) => {
    setThemeState((prev) => {
      const resolved = typeof nextValue === 'function' ? nextValue(prev) : nextValue;
      const normalized = resolved === 'dark' ? 'dark' : 'light';
      applyEcosystemTheme(normalized, legacyKeys);
      return normalized;
    });
  }, []);

  const toggleTheme = useCallback(() => {
    setTheme((prev) => (prev === 'dark' ? 'light' : 'dark'));
  }, [setTheme]);

  return {
    theme,
    isDark: theme === 'dark',
    isLight: theme !== 'dark',
    setTheme,
    toggleTheme,
  };
}

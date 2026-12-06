import { ssoRequest } from './ssoApi';
import { requestAiChat, DEFAULT_AI_MODEL } from '../../../shared/src/utils/aiProxy.mjs';
import { readOpenAiChatStream } from '../../../shared/src/utils/openAiSse.mjs';

const LOCAL_CACHE_PREFIX = 'tuvinow_annual_cache_v7';
const LOCAL_DEFAULT_PROFILE_PREFIX = 'tuvinow_annual_default_profile_v1';

function buildLocalCacheKey(scopeKey, chartKey, targetYear) {
  const scope = scopeKey ? String(scopeKey).trim() : 'guest';
  return `${LOCAL_CACHE_PREFIX}:${scope}:${chartKey}:${targetYear}`;
}

export function readLocalAnnualCache(scopeKey, chartKey, targetYear) {
  if (typeof localStorage === 'undefined' || !chartKey || !targetYear) return null;
  try {
    const raw = localStorage.getItem(buildLocalCacheKey(scopeKey, chartKey, targetYear));
    return raw ? JSON.parse(raw) : null;
  } catch {
    return null;
  }
}

export function writeLocalAnnualCache(scopeKey, chartKey, targetYear, payload) {
  if (typeof localStorage === 'undefined' || !chartKey || !targetYear || !payload) return;
  try {
    localStorage.setItem(buildLocalCacheKey(scopeKey, chartKey, targetYear), JSON.stringify(payload));
  } catch {
    // Ignore storage quota errors
  }
}

export function readLocalDefaultProfile(scopeKey) {
  if (typeof localStorage === 'undefined') return null;
  try {
    const scope = scopeKey ? String(scopeKey).trim() : 'guest';
    const raw = localStorage.getItem(`${LOCAL_DEFAULT_PROFILE_PREFIX}:${scope}`);
    return raw ? JSON.parse(raw) : null;
  } catch {
    return null;
  }
}

export function writeLocalDefaultProfile(scopeKey, profile) {
  if (typeof localStorage === 'undefined' || !profile) return;
  try {
    const scope = scopeKey ? String(scopeKey).trim() : 'guest';
    localStorage.setItem(`${LOCAL_DEFAULT_PROFILE_PREFIX}:${scope}`, JSON.stringify(profile));
  } catch {
    // Ignore storage errors
  }
}

export async function lookupAnnualForecast(chartKey, year) {
  const qs = new URLSearchParams({ chartKey, year: String(year) });
  return ssoRequest(`/tuvi-annual/lookup?${qs.toString()}`);
}

export async function listAnnualForecasts(year) {
  const suffix = year ? `?year=${encodeURIComponent(String(year))}` : '';
  return ssoRequest(`/tuvi-annual${suffix}`);
}

export async function upsertAnnualForecast(payload) {
  return ssoRequest('/tuvi-annual', {
    method: 'PUT',
    body: payload,
  });
}

export async function saveAnnualAiResult(id, { aiResult, aiModel }) {
  return ssoRequest(`/tuvi-annual/${encodeURIComponent(id)}/ai`, {
    method: 'PATCH',
    body: { aiResult, aiModel },
  });
}

export async function deleteAnnualForecast(id) {
  return ssoRequest(`/tuvi-annual/${encodeURIComponent(id)}`, {
    method: 'DELETE',
  });
}

export async function getDefaultTuviProfile() {
  return ssoRequest('/tuvi-annual/default-profile');
}

export async function saveDefaultTuviProfile(birthProfile) {
  return ssoRequest('/tuvi-annual/default-profile', {
    method: 'PUT',
    body: { birthProfile },
  });
}

export async function fetchTuviAiConfig() {
  try {
    const data = await ssoRequest('/plans/tuvi-ai/config');
    return {
      models: Array.isArray(data?.models) && data.models.length ? data.models : [DEFAULT_AI_MODEL],
      configured: data?.configured ?? true,
    };
  } catch {
    return { models: [DEFAULT_AI_MODEL], configured: null };
  }
}

/**
 * Gọi AI qua SSO Proxy (`/plans/ai` stream hoặc fallback `/plans/tuvi-ai` non-stream nếu backend cũ).
 */
export async function requestAnnualAiInterpretation({
  prompt,
  model = DEFAULT_AI_MODEL,
  maxTokens,
  temperature,
  signal,
}) {
  const messages = [{ role: 'user', content: prompt }];
  try {
    const response = await requestAiChat({
      app: 'tuvi',
      model,
      messages,
      ...(maxTokens !== undefined ? { max_tokens: maxTokens } : {}),
      ...(temperature !== undefined ? { temperature } : {}),
      stream: true,
      signal,
    });
    return await readOpenAiChatStream(response);
  } catch (err) {
    if (err?.status === 404) {
      const data = await ssoRequest('/plans/tuvi-ai', {
        method: 'POST',
        body: { model, messages },
        signal,
      });
      if (typeof data?.content === 'string' && data.content.trim()) {
        return data.content;
      }
    }
    throw err;
  }
}

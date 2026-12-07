import { ssoRequest } from './ssoApi';
import { requestAiChat, DEFAULT_AI_MODEL } from '../../../shared/src/utils/aiProxy.mjs';
import { readOpenAiChatStream } from '../../../shared/src/utils/openAiSse.mjs';
import { createTransportCryptoClient } from '../../../shared/src/utils/transportCrypto.mjs';
export {
  clearLocalAnnualPiiStorage,
  clearMemoryAnnualCache,
  readLocalAnnualCache,
  writeLocalAnnualCache,
  readLocalDefaultProfile,
  writeLocalDefaultProfile,
} from './tuviAnnualLocalCache.js';

const transportCryptoClient = createTransportCryptoClient({
  fetchKey: ({ signal } = {}) => ssoRequest('/tuvi-annual/transport-key', { signal }),
});

/** Sends mutating requests wrapped in ECDH-P256 + AES-256-GCM transport encryption. */
export async function encryptedSsoRequest(path, options = {}) {
  return transportCryptoClient.requestWithEncryption(ssoRequest, path, options);
}

export async function lookupAnnualForecast(chartKey, year) {
  return encryptedSsoRequest('/tuvi-annual/lookup', {
    method: 'POST',
    body: {
      chartKey: String(chartKey || '').trim(),
      targetYear: Number(year),
    },
  });
}

export async function listAnnualForecasts(year) {
  const suffix = year ? `?year=${encodeURIComponent(String(year))}` : '';
  return ssoRequest(`/tuvi-annual${suffix}`);
}

export async function upsertAnnualForecast(payload) {
  return encryptedSsoRequest('/tuvi-annual', {
    method: 'PUT',
    body: payload,
  });
}

export async function saveAnnualAiResult(id, { aiResult, aiModel }) {
  return encryptedSsoRequest(`/tuvi-annual/${encodeURIComponent(id)}/ai`, {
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
  return encryptedSsoRequest('/tuvi-annual/default-profile', {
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

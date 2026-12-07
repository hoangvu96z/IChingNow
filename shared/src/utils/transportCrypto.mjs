export const TRANSPORT_ENVELOPE_VERSION = 'ecdh-v1';

const TRANSPORT_SALT_STR = 'vinfi-transport-ecdh-v1-salt';
const NONCE_BYTES = 16;
const GCM_IV_BYTES = 12;
const KEY_EXPIRY_BUFFER_MS = 30_000;
const MUTATING_METHODS = new Set(['POST', 'PUT', 'PATCH']);

const textEncoder = new TextEncoder();

function bytesToBase64Url(bytes) {
  let binary = '';
  for (let i = 0; i < bytes.length; i += 1) {
    binary += String.fromCharCode(bytes[i]);
  }
  const b64 = typeof btoa === 'function'
    ? btoa(binary)
    : Buffer.from(bytes).toString('base64');
  return b64.replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/g, '');
}

export function normalizeTransportPath(path = '/') {
  const raw = String(path || '/');
  const pathOnly = raw.split('?')[0].split('#')[0];
  const pathname = /^https?:\/\//i.test(pathOnly)
    ? new URL(pathOnly).pathname
    : pathOnly;
  const trimmed = pathname.replace(/\/+$/, '');
  return trimmed || '/';
}

export function isTransportCryptoSupported(cryptoImpl = globalThis.crypto) {
  return Boolean(
    cryptoImpl?.subtle &&
    typeof cryptoImpl.getRandomValues === 'function',
  );
}

/**
 * Encrypts a JSON body using ephemeral ECDH P-256 + HKDF-SHA256 + AES-256-GCM,
 * binding the cipher to (version, keyId, HTTP method, normalized path).
 */
export async function encryptTransportPayload({
  serverPublicKey,
  method = 'POST',
  path = '/',
  body,
  nowMs,
  cryptoImpl = globalThis.crypto,
}) {
  if (!isTransportCryptoSupported(cryptoImpl)) {
    throw new Error('WebCrypto SubtleCrypto is unavailable in this environment');
  }
  const jwk = serverPublicKey?.publicKeyJwk;
  if (
    !serverPublicKey?.keyId ||
    !jwk ||
    jwk.kty !== 'EC' ||
    jwk.crv !== 'P-256' ||
    typeof jwk.x !== 'string' ||
    typeof jwk.y !== 'string'
  ) {
    throw new Error('Invalid server transport public key');
  }
  if (!body || typeof body !== 'object' || Array.isArray(body)) {
    throw new TypeError('Transport payload body must be a plain JSON object');
  }

  const subtle = cryptoImpl.subtle;
  const ephemPair = await subtle.generateKey(
    { name: 'ECDH', namedCurve: 'P-256' },
    true,
    ['deriveBits'],
  );
  const fullEpk = await subtle.exportKey('jwk', ephemPair.publicKey);
  const epk = {
    kty: 'EC',
    crv: 'P-256',
    x: fullEpk.x,
    y: fullEpk.y,
  };

  const importedServerPub = await subtle.importKey(
    'jwk',
    { kty: 'EC', crv: 'P-256', x: jwk.x, y: jwk.y, ext: true },
    { name: 'ECDH', namedCurve: 'P-256' },
    false,
    [],
  );

  const sharedBits = await subtle.deriveBits(
    { name: 'ECDH', public: importedServerPub },
    ephemPair.privateKey,
    256,
  );

  const normalizedMethod = String(method || 'POST').toUpperCase();
  const normalizedPath = normalizeTransportPath(path);
  const contextString = JSON.stringify([
    TRANSPORT_ENVELOPE_VERSION,
    serverPublicKey.keyId,
    normalizedMethod,
    normalizedPath,
  ]);
  const contextBytes = textEncoder.encode(contextString);

  const hkdfBase = await subtle.importKey('raw', sharedBits, 'HKDF', false, ['deriveKey']);
  const aesKey = await subtle.deriveKey(
    {
      name: 'HKDF',
      hash: 'SHA-256',
      salt: textEncoder.encode(TRANSPORT_SALT_STR),
      info: contextBytes,
    },
    hkdfBase,
    { name: 'AES-GCM', length: 256 },
    false,
    ['encrypt'],
  );

  const nonceBytes = cryptoImpl.getRandomValues(new Uint8Array(NONCE_BYTES));
  const iv = cryptoImpl.getRandomValues(new Uint8Array(GCM_IV_BYTES));
  const plaintextBytes = textEncoder.encode(
    JSON.stringify({
      ts: typeof nowMs === 'number' ? nowMs : Date.now(),
      nonce: bytesToBase64Url(nonceBytes),
      body,
    }),
  );

  const ciphertextBuf = await subtle.encrypt(
    {
      name: 'AES-GCM',
      iv,
      additionalData: contextBytes,
      tagLength: 128,
    },
    aesKey,
    plaintextBytes,
  );

  return {
    _transportEnc: {
      v: TRANSPORT_ENVELOPE_VERSION,
      keyId: serverPublicKey.keyId,
      epk,
      iv: bytesToBase64Url(iv),
      ct: bytesToBase64Url(new Uint8Array(ciphertextBuf)),
    },
  };
}

export function createTransportCryptoClient({
  fetchKey,
  cryptoImpl = globalThis.crypto,
  nowFn = Date.now,
} = {}) {
  if (typeof fetchKey !== 'function') {
    throw new TypeError('A fetchKey function is required');
  }

  let cachedKey = null;
  let expiresAt = 0;
  let inFlightKeyPromise = null;

  function clearCache() {
    cachedKey = null;
    expiresAt = 0;
    inFlightKeyPromise = null;
  }

  async function getPublicKey({ forceRefresh = false, signal } = {}) {
    const now = nowFn();
    if (!forceRefresh && cachedKey && now < expiresAt) {
      return cachedKey;
    }
    if (!inFlightKeyPromise || forceRefresh) {
      inFlightKeyPromise = Promise.resolve()
        .then(() => fetchKey({ signal }))
        .then((keyData) => {
          if (!keyData?.keyId || !keyData?.publicKeyJwk) {
            throw new Error('Malformed server transport key response');
          }
          const ttlMs = Math.max(
            30_000,
            (Number(keyData.ttlSeconds) || 300) * 1000 - KEY_EXPIRY_BUFFER_MS,
          );
          cachedKey = keyData;
          expiresAt = nowFn() + ttlMs;
          return keyData;
        })
        .finally(() => {
          inFlightKeyPromise = null;
        });
    }
    return inFlightKeyPromise;
  }

  async function wrapRequest(path, { method = 'GET', body, signal } = {}, { forceRefreshKey = false } = {}) {
    const upperMethod = String(method || 'GET').toUpperCase();
    if (
      !MUTATING_METHODS.has(upperMethod) ||
      !body ||
      typeof body !== 'object' ||
      Array.isArray(body) ||
      !isTransportCryptoSupported(cryptoImpl)
    ) {
      return body;
    }

    const serverPublicKey = await getPublicKey({ forceRefresh: forceRefreshKey, signal });
    return encryptTransportPayload({
      serverPublicKey,
      method: upperMethod,
      path,
      body,
      nowMs: nowFn(),
      cryptoImpl,
    });
  }

  async function requestWithEncryption(baseRequestFn, path, options = {}) {
    const upperMethod = String(options.method || 'GET').toUpperCase();
    const shouldEncrypt =
      MUTATING_METHODS.has(upperMethod) &&
      options.body &&
      typeof options.body === 'object' &&
      !Array.isArray(options.body) &&
      isTransportCryptoSupported(cryptoImpl);

    if (!shouldEncrypt) {
      return baseRequestFn(path, options);
    }

    const wrappedBody = await wrapRequest(path, options, { forceRefreshKey: false });
    try {
      return await baseRequestFn(path, { ...options, body: wrappedBody });
    } catch (err) {
      if (err?.code === 'INVALID_TRANSPORT_ENVELOPE') {
        clearCache();
        const refreshedBody = await wrapRequest(path, options, { forceRefreshKey: true });
        return await baseRequestFn(path, { ...options, body: refreshedBody });
      }
      throw err;
    }
  }

  return {
    clearCache,
    getPublicKey,
    wrapRequest,
    requestWithEncryption,
  };
}

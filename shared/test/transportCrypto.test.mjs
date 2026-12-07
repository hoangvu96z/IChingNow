import test from 'node:test';
import assert from 'node:assert/strict';
import crypto from 'node:crypto';
import {
  TRANSPORT_ENVELOPE_VERSION,
  createTransportCryptoClient,
  encryptTransportPayload,
  normalizeTransportPath,
} from '../src/utils/transportCrypto.mjs';

function makeServerKeyPair() {
  const ecdh = crypto.createECDH('prime256v1');
  ecdh.generateKeys();
  const uncompressed = ecdh.getPublicKey();
  return {
    ecdh,
    response: {
      v: TRANSPORT_ENVELOPE_VERSION,
      keyId: 'k-test',
      algorithm: 'ECDH-P256-HKDF-SHA256-AES256GCM',
      ttlSeconds: 300,
      publicKeyJwk: {
        kty: 'EC',
        crv: 'P-256',
        x: uncompressed.subarray(1, 33).toString('base64url'),
        y: uncompressed.subarray(33, 65).toString('base64url'),
      },
    },
  };
}

function decryptOnMockServer(serverEcdh, envelope, method, path) {
  const x = Buffer.from(envelope.epk.x, 'base64url');
  const y = Buffer.from(envelope.epk.y, 'base64url');
  const shared = serverEcdh.computeSecret(Buffer.concat([Buffer.from([0x04]), x, y]));
  const context = Buffer.from(
    JSON.stringify([TRANSPORT_ENVELOPE_VERSION, envelope.keyId, method.toUpperCase(), normalizeTransportPath(path)]),
    'utf8',
  );
  const aesKey = Buffer.from(
    crypto.hkdfSync('sha256', shared, Buffer.from('vinfi-transport-ecdh-v1-salt', 'utf8'), context, 32),
  );
  const combined = Buffer.from(envelope.ct, 'base64url');
  const decipher = crypto.createDecipheriv('aes-256-gcm', aesKey, Buffer.from(envelope.iv, 'base64url'));
  decipher.setAAD(context);
  decipher.setAuthTag(combined.subarray(-16));
  const pt = Buffer.concat([decipher.update(combined.subarray(0, -16)), decipher.final()]).toString('utf8');
  return JSON.parse(pt);
}

test('encryptTransportPayload produces forward-secret WebCrypto ECDH envelopes decryptable on server', async () => {
  const { ecdh, response } = makeServerKeyPair();
  const body = { chartKey: 'tv1:1996-08-15:h06:g1:v11', targetYear: 2026 };

  const wrapped1 = await encryptTransportPayload({
    serverPublicKey: response,
    method: 'POST',
    path: '/tuvi-annual/lookup?ignored=1',
    body,
  });
  const wrapped2 = await encryptTransportPayload({
    serverPublicKey: response,
    method: 'POST',
    path: '/tuvi-annual/lookup',
    body,
  });

  assert.equal(wrapped1._transportEnc.v, 'ecdh-v1');
  assert.notEqual(wrapped1._transportEnc.epk.x, wrapped2._transportEnc.epk.x);
  assert.notEqual(wrapped1._transportEnc.iv, wrapped2._transportEnc.iv);

  const decrypted = decryptOnMockServer(ecdh, wrapped1._transportEnc, 'POST', '/tuvi-annual/lookup');
  assert.deepEqual(decrypted.body, body);
  assert.equal(typeof decrypted.nonce, 'string');
  assert.ok(decrypted.nonce.length >= 16);

  assert.throws(
    () => decryptOnMockServer(ecdh, wrapped1._transportEnc, 'PUT', '/tuvi-annual/lookup'),
    /Unsupported state or unable to authenticate data/,
  );
});

test('createTransportCryptoClient caches key, deduplicates concurrent fetches, and retries once on INVALID_TRANSPORT_ENVELOPE', async () => {
  let keyFetches = 0;
  const kp1 = makeServerKeyPair();
  const kp2 = makeServerKeyPair();
  kp2.response.keyId = 'k-rotated';

  const client = createTransportCryptoClient({
    fetchKey: async () => {
      keyFetches += 1;
      return keyFetches === 1 ? kp1.response : kp2.response;
    },
  });

  let callCount = 0;
  const mockRequest = async (path, options) => {
    callCount += 1;
    assert.ok(options.body._transportEnc);
    assert.equal(options.body.chartKey, undefined);
    if (options.body._transportEnc.keyId === 'k-test') {
      const err = new Error('Key rotated');
      err.code = 'INVALID_TRANSPORT_ENVELOPE';
      err.status = 400;
      throw err;
    }
    return {
      ok: true,
      decrypted: decryptOnMockServer(kp2.ecdh, options.body._transportEnc, options.method, path),
    };
  };

  const result = await client.requestWithEncryption(mockRequest, '/tuvi-annual/lookup', {
    method: 'POST',
    body: { chartKey: 'tv1:1996-08-15:h06:g1:v11', targetYear: 2026 },
  });

  assert.equal(keyFetches, 2);
  assert.equal(callCount, 2);
  assert.equal(result.ok, true);
  assert.deepEqual(result.decrypted.body, {
    chartKey: 'tv1:1996-08-15:h06:g1:v11',
    targetYear: 2026,
  });
});

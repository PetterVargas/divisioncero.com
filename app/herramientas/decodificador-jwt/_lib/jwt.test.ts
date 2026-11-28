import assert from 'node:assert/strict';
import { describe, it } from 'node:test';

import { analyzeJwt, bytesToBase64Url, decodeJwt, relativeTime, SAMPLE_SECRET, SAMPLE_TOKEN, verifySignature } from './jwt';

const enc = (o: unknown) => bytesToBase64Url(new TextEncoder().encode(JSON.stringify(o)));

async function signAsymmetric(alg: 'RS256' | 'ES256') {
  const params =
    alg === 'RS256'
      ? { name: 'RSASSA-PKCS1-v1_5', modulusLength: 2048, publicExponent: new Uint8Array([1, 0, 1]), hash: 'SHA-256' }
      : { name: 'ECDSA', namedCurve: 'P-256' };
  const pair = (await crypto.subtle.generateKey(params, true, ['sign', 'verify'])) as CryptoKeyPair;
  const input = `${enc({ alg, typ: 'JWT' })}.${enc({ sub: 'x' })}`;
  const sig = await crypto.subtle.sign(
    alg === 'RS256' ? { name: 'RSASSA-PKCS1-v1_5' } : { name: 'ECDSA', hash: 'SHA-256' },
    pair.privateKey,
    new TextEncoder().encode(input),
  );
  const spki = new Uint8Array(await crypto.subtle.exportKey('spki', pair.publicKey));
  const pem = `-----BEGIN PUBLIC KEY-----\n${btoa(String.fromCharCode(...spki))}\n-----END PUBLIC KEY-----`;
  const jwk = JSON.stringify(await crypto.subtle.exportKey('jwk', pair.publicKey));
  return { token: `${input}.${bytesToBase64Url(new Uint8Array(sig))}`, pem, jwk };
}

describe('decodeJwt', () => {
  it('decodifica encabezado y payload con UTF-8', () => {
    const decoded = decodeJwt(`Bearer ${SAMPLE_TOKEN}`);
    assert.equal(decoded.header.alg, 'HS256');
    assert.equal(decoded.payload?.name, 'Ana Pérez');
  });
  it('rechaza tokens mal formados y JWE', () => {
    assert.throws(() => decodeJwt('abc.def'), /3 partes/);
    assert.throws(() => decodeJwt('a.b.c.d.e'), /JWE/);
  });
});

describe('analyzeJwt', () => {
  it('alerta de alg none, falta de exp y datos sensibles', () => {
    const token = `${enc({ alg: 'none' })}.${enc({ sub: '1', password: 'x' })}.`;
    const titles = analyzeJwt(decodeJwt(token)).map((f) => f.title);
    assert.ok(titles.includes('Token sin firma (alg: none)'));
    assert.ok(titles.includes('Sin fecha de expiración (exp)'));
    assert.ok(titles.includes('Datos sensibles en el contenido'));
  });
  it('detecta expiración y vida útil larga', () => {
    const decoded = decodeJwt(SAMPLE_TOKEN);
    const exp = decoded.payload!.exp as number;
    const titles = analyzeJwt(decoded, exp + 10).map((f) => f.title);
    assert.ok(titles.includes('Token expirado'));
    assert.ok(titles.includes('Vida útil muy larga'));
  });
});

describe('verifySignature', () => {
  it('HS256 con el secreto correcto e incorrecto', async () => {
    const decoded = decodeJwt(SAMPLE_TOKEN);
    assert.equal(await verifySignature(decoded, SAMPLE_SECRET), true);
    assert.equal(await verifySignature(decoded, 'otro'), false);
  });
  it('RS256 con PEM y ES256 con JWK', async () => {
    const rs = await signAsymmetric('RS256');
    assert.equal(await verifySignature(decodeJwt(rs.token), rs.pem), true);
    const es = await signAsymmetric('ES256');
    assert.equal(await verifySignature(decodeJwt(es.token), es.jwk), true);
    assert.equal(await verifySignature(decodeJwt(es.token), rs.pem).catch(() => false), false);
  });
});

describe('relativeTime', () => {
  it('formatea pasado y futuro', () => {
    assert.equal(relativeTime(100 + 7200, 100), 'en 2 h');
    assert.equal(relativeTime(100, 100 + 3 * 86400), 'hace 3 días');
  });
});

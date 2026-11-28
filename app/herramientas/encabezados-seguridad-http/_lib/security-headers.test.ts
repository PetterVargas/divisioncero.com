import assert from 'node:assert/strict';
import { describe, it } from 'node:test';

import { analyzeHeaders, validateTargetUrl, type HeadersResponse } from './security-headers';

const response = (headers: [string, string][], extra: Partial<HeadersResponse> = {}): HeadersResponse => ({
  requestedUrl: 'https://ejemplo.com/',
  finalUrl: 'https://ejemplo.com/',
  status: 200,
  redirects: [],
  headers,
  setCookies: [],
  fetchedAt: '2026-11-24T00:00:00.000Z',
  ...extra,
});

describe('validateTargetUrl', () => {
  it('acepta dominios públicos y agrega https', () => {
    const r = validateTargetUrl('ejemplo.com/ruta');
    assert.ok('url' in r && r.url.href === 'https://ejemplo.com/ruta');
  });
  it('rechaza destinos internos o no web', () => {
    for (const bad of ['http://127.0.0.1', 'http://10.0.0.5/admin', 'http://localhost:3000', 'ftp://ejemplo.com', 'https://ejemplo.com:8443', 'http://intranet', 'http://servidor.local', 'http://[::1]/', 'http://2130706433/', 'https://user:pw@ejemplo.com']) {
      assert.ok('error' in validateTargetUrl(bad), bad);
    }
  });
});

describe('analyzeHeaders', () => {
  it('un sitio sin encabezados saca F', () => {
    const r = analyzeHeaders(response([['content-type', 'text/html']]));
    assert.equal(r.grade, 'F');
    assert.equal(r.checks.find((c) => c.id === 'hsts')?.status, 'danger');
  });

  it('un sitio bien configurado saca A+', () => {
    const r = analyzeHeaders(
      response(
        [
          ['strict-transport-security', 'max-age=63072000; includeSubDomains; preload'],
          ['content-security-policy', "default-src 'self'; script-src 'self' 'nonce-abc'; object-src 'none'; base-uri 'self'; frame-ancestors 'none'"],
          ['x-content-type-options', 'nosniff'],
          ['referrer-policy', 'strict-origin-when-cross-origin'],
          ['permissions-policy', 'camera=(), microphone=()'],
          ['cross-origin-opener-policy', 'same-origin'],
        ],
        { setCookies: ['sid=abc; Path=/; Secure; HttpOnly; SameSite=Lax'] },
      ),
    );
    assert.equal(r.score, 100);
    assert.equal(r.grade, 'A+');
  });

  it("penaliza CSP con 'unsafe-inline' y cookies inseguras", () => {
    const r = analyzeHeaders(
      response([['content-security-policy', "script-src 'self' 'unsafe-inline'"]], { setCookies: ['sid=abc; Path=/'] }),
    );
    const csp = r.checks.find((c) => c.id === 'csp')!;
    assert.ok(csp.points < 25);
    assert.ok(csp.notes.some((n) => n.includes('unsafe-inline')));
    assert.match(r.checks.find((c) => c.id === 'cookies')!.notes[0], /sin Secure, sin HttpOnly, sin SameSite/);
  });

  it('detecta fugas de versión y HTTP sin cifrar', () => {
    const r = analyzeHeaders(
      response([['server', 'Apache/2.4.41 (Ubuntu)'], ['x-powered-by', 'PHP/7.4.3']], {
        requestedUrl: 'http://ejemplo.com/',
        finalUrl: 'http://ejemplo.com/',
      }),
    );
    assert.deepEqual(r.leaks.map((l) => l.header), ['server', 'x-powered-by']);
    assert.equal(r.checks.find((c) => c.id === 'https')?.status, 'danger');
  });
});

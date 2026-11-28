import assert from 'node:assert/strict';
import { describe, it } from 'node:test';

import { aggregate, issuerOrganization, toCsv, type CrtShEntry } from './ct';

const entry = (id: number, names: string, notBefore: string, notAfter: string, issuer = "C=US, O=Let's Encrypt, CN=R3"): CrtShEntry => ({
  id,
  issuer_name: issuer,
  common_name: names.split('\n')[0],
  name_value: names,
  not_before: notBefore,
  not_after: notAfter,
});

const entries = [
  entry(1, 'ejemplo.com\nwww.ejemplo.com', '2025-01-01T00:00:00', '2025-04-01T00:00:00'),
  entry(2, 'ejemplo.com\n*.ejemplo.com', '2026-10-01T00:00:00', '2027-01-01T00:00:00', 'C=US, O=Google Trust Services, CN=WE1'),
  entry(3, 'VPN.Ejemplo.com.\notro-dominio.com', '2024-05-01T00:00:00', '2024-08-01T00:00:00'),
  entry(4, 'api.dev.ejemplo.com', '2026-09-01T00:00:00', '2026-12-30T00:00:00'),
];

describe('aggregate', () => {
  const r = aggregate('ejemplo.com', entries, new Date('2026-11-24T00:00:00Z'));

  it('une nombres repetidos, separa comodines y descarta otros dominios', () => {
    assert.deepEqual(
      r.subdomains.map((s) => `${s.wildcard ? '*.' : ''}${s.name}`),
      ['ejemplo.com', '*.ejemplo.com', 'api.dev.ejemplo.com', 'vpn.ejemplo.com', 'www.ejemplo.com'],
    );
    assert.equal(r.totalCertificates, 4);
  });

  it('calcula vigencia, fechas y emisores', () => {
    const root = r.subdomains.find((s) => s.name === 'ejemplo.com' && !s.wildcard)!;
    assert.equal(root.certificates, 2);
    assert.equal(root.firstSeen, '2025-01-01T00:00:00');
    assert.equal(root.active, true);
    assert.deepEqual(root.issuers.sort(), ["Google Trust Services", "Let's Encrypt"]);
    assert.equal(r.subdomains.find((s) => s.name === 'www.ejemplo.com')!.active, false);
    assert.equal(r.issuers[0].name, "Let's Encrypt");
  });

  it('exporta CSV', () => {
    assert.match(toCsv(r).split('\n')[1], /^ejemplo\.com,2,2025-01-01,2027-01-01,si,/);
  });
});

describe('issuerOrganization', () => {
  it('extrae la organización del DN', () => {
    assert.equal(issuerOrganization('C=US, O="DigiCert, Inc.", CN=DigiCert TLS'), 'DigiCert, Inc.');
    assert.equal(issuerOrganization('CN=Solo CN'), 'Solo CN');
  });
});

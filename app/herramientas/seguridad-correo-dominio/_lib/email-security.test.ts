import assert from 'node:assert/strict';
import { describe, it } from 'node:test';

import { txtValue } from '../../../../lib/herramientas/doh';
import { organizationalDomain } from '../../../../lib/herramientas/email-domain';
import { analyzeDmarc, analyzeSpf, parseDkimRecord } from './email-security';

describe('txtValue', () => {
  it('une las cadenas de un TXT partido', () => {
    assert.equal(txtValue('"v=spf1 include:_spf.google.com" " -all"'), 'v=spf1 include:_spf.google.com -all');
    assert.equal(txtValue('v=DMARC1; p=none'), 'v=DMARC1; p=none');
  });
});

describe('organizationalDomain', () => {
  it('respeta sufijos de segundo nivel', () => {
    assert.equal(organizationalDomain('mail.ventas.ejemplo.com.co'), 'ejemplo.com.co');
    assert.equal(organizationalDomain('correo.ejemplo.com'), 'ejemplo.com');
  });
});

describe('analyzeSpf', () => {
  it('sin registro es peligro', () => {
    assert.equal(analyzeSpf(['google-site-verification=x']).status, 'danger');
  });
  it('dos registros son permerror', () => {
    assert.equal(analyzeSpf(['v=spf1 -all', 'v=spf1 ~all']).status, 'danger');
  });
  it('+all es peligro y -all es correcto', () => {
    assert.equal(analyzeSpf(['v=spf1 +all']).status, 'danger');
    const ok = analyzeSpf(['v=spf1 ip4:203.0.113.0/24 include:_spf.google.com -all']);
    assert.equal(ok.status, 'ok');
    assert.equal(ok.lookups, 1);
    assert.equal(ok.allQualifier, '-');
  });
  it('más de 10 consultas es peligro', () => {
    const many = Array.from({ length: 11 }, (_, i) => `include:s${i}.ejemplo.com`).join(' ');
    assert.equal(analyzeSpf([`v=spf1 ${many} -all`]).status, 'danger');
  });
});

describe('analyzeDmarc', () => {
  it('lee la política y avisa de rua y pct', () => {
    const none = analyzeDmarc(['v=DMARC1; p=none']);
    assert.equal(none.policy, 'none');
    assert.equal(none.status, 'warning');
    assert.ok(none.notes.some((n) => n.includes('rua')));

    const partial = analyzeDmarc(['v=DMARC1; p=reject; pct=50; rua=mailto:d@ejemplo.com']);
    assert.equal(partial.status, 'warning');

    const full = analyzeDmarc(['v=DMARC1; p=reject; rua=mailto:d@ejemplo.com']);
    assert.equal(full.status, 'ok');
  });
  it('sin registro es peligro', () => {
    assert.equal(analyzeDmarc([]).status, 'danger');
  });
});

describe('parseDkimRecord', () => {
  it('estima el tamaño de la clave y detecta revocadas', () => {
    const key2048 = 'A'.repeat(392);
    assert.equal(parseDkimRecord('s1', `v=DKIM1; k=rsa; p=${key2048}`)?.bits, 2048);
    assert.equal(parseDkimRecord('s1', `v=DKIM1; k=rsa; p=${'A'.repeat(216)}`)?.bits, 1024);
    assert.equal(parseDkimRecord('old', 'v=DKIM1; p=')?.revoked, true);
    assert.equal(parseDkimRecord('x', 'otro texto'), null);
  });
});

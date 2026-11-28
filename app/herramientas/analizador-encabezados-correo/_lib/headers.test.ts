import assert from 'node:assert/strict';
import { describe, it } from 'node:test';

import {
  analyzeHeaders,
  decodeMimeWords,
  formatDelay,
  parseAuthenticationResults,
  parseHeaderFields,
  parseReceived,
  SAMPLE_HEADERS,
} from './headers';

describe('parseHeaderFields', () => {
  it('despliega líneas continuadas y se detiene en el cuerpo', () => {
    const fields = parseHeaderFields('Subject: Hola\r\n mundo\r\nFrom: a@b.com\r\n\r\nCuerpo: no es encabezado');
    assert.deepEqual(
      fields.map((f) => [f.name, f.value]),
      [
        ['Subject', 'Hola mundo'],
        ['From', 'a@b.com'],
      ],
    );
  });
});

describe('decodeMimeWords', () => {
  it('decodifica Base64 y Quoted-Printable, y une palabras seguidas', () => {
    assert.equal(decodeMimeWords('=?UTF-8?B?QWN0dWFsaXphY2nDs24=?='), 'Actualización');
    assert.equal(decodeMimeWords('=?ISO-8859-1?Q?Informaci=F3n_urgente?='), 'Información urgente');
    assert.equal(decodeMimeWords('=?UTF-8?Q?Hola_?= =?UTF-8?Q?mundo?='), 'Hola mundo');
  });
});

describe('parseReceived', () => {
  it('extrae from, by, with, IP y fecha', () => {
    const hop = parseReceived(
      'from mail-sor-f41.google.com (mail-sor-f41.google.com. [209.85.220.41]) by mx.google.com with SMTPS id x; Tue, 24 Nov 2026 07:42:17 -0800 (PST)',
    );
    assert.equal(hop.from, 'mail-sor-f41.google.com');
    assert.equal(hop.by, 'mx.google.com');
    assert.equal(hop.with, 'SMTPS');
    assert.deepEqual(hop.ips, ['209.85.220.41']);
    assert.equal(hop.date?.toISOString(), '2026-11-24T15:42:17.000Z');
  });
});

describe('parseAuthenticationResults', () => {
  it('lee el servidor y los resultados ignorando comentarios', () => {
    const parsed = parseAuthenticationResults(
      'mx.google.com; dkim=pass header.i=@ejemplo.com header.s=s1; spf=softfail (google.com: x; y) smtp.mailfrom=bounce@envios.ejemplo.com; dmarc=pass (p=NONE) header.from=ejemplo.com',
    );
    assert.equal(parsed.server, 'mx.google.com');
    assert.deepEqual(
      parsed.checks.map((c) => [c.method, c.result, c.domain]),
      [
        ['dkim', 'pass', 'ejemplo.com'],
        ['spf', 'softfail', 'envios.ejemplo.com'],
        ['dmarc', 'pass', 'ejemplo.com'],
      ],
    );
  });
});

describe('analyzeHeaders', () => {
  const analysis = analyzeHeaders(SAMPLE_HEADERS);

  it('ordena los saltos cronológicamente y calcula demoras', () => {
    assert.equal(analysis.hops.length, 3);
    assert.equal(analysis.hops[0].by, 'mail.facturas-pago.xyz');
    assert.equal(analysis.hops[1].delaySeconds, 7);
    assert.equal(analysis.totalDelaySeconds, 9);
    assert.equal(analysis.originIp, '198.51.100.23');
  });

  it('detecta DMARC fallido, nombre visible engañoso y Reply-To externo', () => {
    assert.equal(analysis.auth.find((a) => a.method === 'dmarc')?.result, 'fail');
    const titles = analysis.findings.map((f) => f.title);
    assert.ok(titles.includes('El nombre visible contiene otra dirección'));
    assert.ok(titles.includes('Las respuestas van a otro dominio'));
    assert.equal(analysis.verdict, 'danger');
    assert.equal(analysis.summary.subject, 'Actualiza tu información hoy');
  });

  it('un correo legítimo alineado no tiene alertas graves', () => {
    const ok = analyzeHeaders(`Received: from mail.ejemplo.com (mail.ejemplo.com [203.0.113.10]) by mx.destino.com with ESMTPS; Tue, 24 Nov 2026 10:00:05 +0000
Authentication-Results: mx.destino.com; spf=pass smtp.mailfrom=ejemplo.com; dkim=pass header.d=ejemplo.com; dmarc=pass header.from=ejemplo.com
From: Ana <ana@ejemplo.com>
Return-Path: <ana@ejemplo.com>
Date: Tue, 24 Nov 2026 10:00:00 +0000
Message-ID: <abc@mail.ejemplo.com>`);
    assert.equal(ok.verdict, 'ok');
  });
});

describe('formatDelay', () => {
  it('formatea segundos, minutos y horas', () => {
    assert.equal(formatDelay(5), '5 s');
    assert.equal(formatDelay(125), '2 min 5 s');
    assert.equal(formatDelay(3840), '1 h 4 min');
    assert.equal(formatDelay(null), '—');
  });
});

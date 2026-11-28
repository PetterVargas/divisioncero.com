import assert from 'node:assert/strict';
import { describe, it } from 'node:test';

import { toUnicodeDomain } from '../../../../lib/herramientas/punycode';
import { analyzeUrl, deepDecode, SAMPLE_URLS } from './url-analysis';

const titles = (url: string) => analyzeUrl(url).findings.map((f) => f.title);

describe('toUnicodeDomain', () => {
  it('decodifica Punycode', () => {
    assert.equal(toUnicodeDomain('xn--mnchen-3ya.de'), 'münchen.de');
    assert.equal(toUnicodeDomain('www.xn--espaa-rta.com'), 'www.españa.com');
  });
});

describe('analyzeUrl', () => {
  it('detecta una marca en un dominio ajeno y la extensión riesgosa', () => {
    const a = analyzeUrl(SAMPLE_URLS[0]);
    assert.equal(a.organizationalDomain, 'seguridad-verificacion.xyz');
    assert.ok(titles(SAMPLE_URLS[0]).includes('Menciona "bancolombia" pero no es su dominio'));
    assert.ok(titles(SAMPLE_URLS[0]).includes('Extensión .xyz'));
    assert.equal(a.verdict, 'danger');
    assert.ok(!a.cleanUrl.includes('utm_source'));
  });

  it('detecta el truco de "@" y la IP', () => {
    const a = analyzeUrl(SAMPLE_URLS[1]);
    assert.equal(a.hostname, '203.0.113.50');
    assert.ok(titles(SAMPLE_URLS[1]).includes('Texto antes de "@" en la dirección'));
    assert.ok(titles(SAMPLE_URLS[1]).includes('Sin cifrado (HTTP)'));
  });

  it('detecta IPs ofuscadas', () => {
    assert.ok(titles('http://3232235777/login').includes('IP escrita de forma ofuscada'));
  });

  it('detecta homógrafos', () => {
    const a = analyzeUrl(SAMPLE_URLS[2]);
    assert.equal(a.unicodeHostname, 'www.аpple.com');
    assert.ok(titles(SAMPLE_URLS[2]).includes('Mezcla de alfabetos (homógrafo)'));
  });

  it('destapa redirecciones en parámetros', () => {
    const a = analyzeUrl(SAMPLE_URLS[3]);
    assert.equal(a.params.find((p) => p.key === 'q')?.embeddedUrl, 'https://premios-ejemplo.top/reclamar');
  });

  it('reconoce acortadores y acepta URLs sin esquema o desactivadas', () => {
    assert.ok(titles(SAMPLE_URLS[4]).includes('Enlace acortado'));
    assert.equal(analyzeUrl('hxxps://ejemplo[.]com/a').hostname, 'ejemplo.com');
    assert.equal(analyzeUrl('ejemplo.com').protocol, 'https:');
  });

  it('no confunde marcas cortas dentro de otras palabras', () => {
    assert.ok(!titles('https://www.pineapple.com').some((t) => t.includes('apple')));
    assert.ok(!titles('https://satelite.com.co').some((t) => t.includes('"sat"')));
  });

  it('una URL legítima no tiene alertas', () => {
    assert.equal(analyzeUrl('https://www.bancolombia.com/personas').verdict, 'ok');
  });

  it('bloquea esquemas javascript: y data:', () => {
    assert.equal(analyzeUrl('javascript:alert(1)').verdict, 'danger');
  });
});

describe('deepDecode', () => {
  it('decodifica codificación doble', () => {
    assert.equal(deepDecode('https%253A%252F%252Fa.com'), 'https://a.com');
  });
});

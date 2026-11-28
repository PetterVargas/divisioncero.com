import assert from 'node:assert/strict';
import { describe, it } from 'node:test';

import { defang, extractIocs, lookupUrl, refang, SAMPLE_REPORT, toCsv } from './iocs';

describe('refang', () => {
  it('reactiva las formas habituales', () => {
    assert.equal(refang('hxxps://mal[.]com/x'), 'https://mal.com/x');
    assert.equal(refang('user[@]mal(.)com'), 'user@mal.com');
    assert.equal(refang('mal[dot]com y 10[.]0[.]0[.]1'), 'mal.com y 10.0.0.1');
  });
});

describe('defang', () => {
  it('desactiva URLs, dominios y correos', () => {
    assert.equal(defang('https://mal.com/a', 'url'), 'hxxps://mal[.]com/a');
    assert.equal(defang('a@mal.com', 'correo'), 'a[@]mal[.]com');
  });
});

describe('extractIocs', () => {
  const iocs = extractIocs(SAMPLE_REPORT);
  const of = (type: string) => iocs.filter((i) => i.type === type).map((i) => i.value);

  it('encuentra cada tipo de indicador', () => {
    assert.deepEqual(of('url'), ['https://cdn-update.xyz/payload/loader.ps1']);
    assert.deepEqual(of('correo'), ['facturacion@proveedor-pagos.top']);
    assert.deepEqual(of('md5'), ['44d88612fea8a8f36de82e1278abb02f']);
    assert.equal(of('sha256').length, 1);
    assert.deepEqual(of('cve'), ['CVE-2026-21345']);
    assert.deepEqual(of('mitre'), ['T1059.001', 'T1566.001', 'TA0011']);
    assert.deepEqual(of('ipv6'), ['2001:db8:85a3::8a2e:370:7334']);
  });

  it('marca IPs privadas y no confunde horas con IPv6', () => {
    assert.equal(iocs.find((i) => i.value === '10.20.30.40')?.private, true);
    assert.ok(!of('ipv6').includes('10:30:00'));
  });

  it('separa nombres de archivo de dominios', () => {
    assert.ok(of('archivo').includes('stage2.exe'));
    assert.ok(!of('dominio').includes('stage2.exe'));
    assert.ok(of('dominio').includes('c2.malicioso-ejemplo.com'));
  });

  it('cuenta repeticiones', () => {
    const repeated = extractIocs('8.8.8.8 y otra vez 8.8.8.8');
    assert.equal(repeated[0].count, 2);
  });
});

describe('exportación y enlaces', () => {
  it('genera CSV con encabezado', () => {
    const csv = toCsv([{ type: 'dominio', value: 'mal.com', count: 1 }], true);
    assert.equal(csv, 'tipo,valor,apariciones,privada\ndominio,mal[.]com,1,no');
  });
  it('enlaza técnicas MITRE con subtécnica', () => {
    assert.equal(lookupUrl({ type: 'mitre', value: 'T1059.001', count: 1 }), 'https://attack.mitre.org/techniques/T1059/001/');
    assert.equal(lookupUrl({ type: 'ipv4', value: '10.0.0.1', count: 1, private: true }), null);
  });
});

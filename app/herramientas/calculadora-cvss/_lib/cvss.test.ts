import assert from 'node:assert/strict';
import { describe, it } from 'node:test';

import { calculate, parseVector, roundUp, severityOf, toVectorString } from './cvss';

const score = (vector: string) => {
  const parsed = parseVector(vector);
  return calculate(parsed.vector, parsed.version === '4.0' ? '3.1' : parsed.version);
};

describe('roundUp', () => {
  it('redondea hacia arriba evitando errores de coma flotante', () => {
    assert.equal(roundUp(4.02), 4.1);
    assert.equal(roundUp(4.0), 4.0);
    assert.equal(roundUp(4.00001), 4.1);
    assert.equal(roundUp(4.000001), 4.0); // la especificación redondea a 5 decimales antes
  });
});

describe('puntaje base CVSS 3.1 (vectores de referencia de NVD)', () => {
  const cases: [string, number][] = [
    ['CVSS:3.1/AV:N/AC:L/PR:N/UI:N/S:U/C:H/I:H/A:H', 9.8],
    ['CVSS:3.1/AV:N/AC:L/PR:N/UI:N/S:C/C:H/I:H/A:H', 10.0],
    ['CVSS:3.1/AV:N/AC:L/PR:N/UI:R/S:C/C:L/I:L/A:N', 6.1],
    ['CVSS:3.1/AV:L/AC:L/PR:L/UI:N/S:U/C:H/I:H/A:H', 7.8],
    ['CVSS:3.1/AV:N/AC:H/PR:N/UI:N/S:U/C:H/I:N/A:N', 5.9],
    ['CVSS:3.1/AV:N/AC:L/PR:L/UI:N/S:U/C:H/I:H/A:H', 8.8],
    ['CVSS:3.1/AV:N/AC:L/PR:N/UI:N/S:U/C:N/I:N/A:H', 7.5],
    ['CVSS:3.1/AV:N/AC:L/PR:L/UI:N/S:C/C:L/I:L/A:N', 6.4],
    ['CVSS:3.1/AV:P/AC:H/PR:H/UI:R/S:U/C:L/I:N/A:N', 1.6],
    ['CVSS:3.1/AV:N/AC:L/PR:N/UI:N/S:U/C:N/I:N/A:N', 0],
  ];
  for (const [vector, expected] of cases) {
    it(`${vector} = ${expected}`, () => assert.equal(score(vector).base, expected));
  }
});

describe('puntajes temporal y ambiental', () => {
  it('temporal con exploit de prueba y parche oficial', () => {
    assert.equal(score('CVSS:3.1/AV:N/AC:L/PR:N/UI:N/S:U/C:H/I:H/A:H/E:P/RL:O/RC:C').temporal, 8.8);
  });
  it('ambiental: un servidor sin exposición a Internet baja el puntaje', () => {
    const s = score('CVSS:3.1/AV:N/AC:L/PR:N/UI:N/S:U/C:H/I:H/A:H/MAV:L');
    assert.equal(s.environmental, 8.4);
    assert.equal(s.hasEnvironmental, true);
  });
  it('ambiental con requisito alto de confidencialidad', () => {
    assert.equal(score('CVSS:3.1/AV:N/AC:L/PR:N/UI:R/S:C/C:L/I:L/A:N/CR:H').environmental, 6.8);
  });
});

describe('parseVector / toVectorString', () => {
  it('ida y vuelta', () => {
    const v = 'CVSS:3.1/AV:N/AC:L/PR:N/UI:R/S:C/C:L/I:L/A:N/E:F';
    assert.equal(toVectorString(parseVector(v).vector), v);
  });
  it('rechaza vectores incompletos y v2', () => {
    assert.throws(() => parseVector('CVSS:3.1/AV:N/AC:L'), /Faltan/);
    assert.throws(() => parseVector('AV:N/AC:L/Au:N/C:P/I:P/A:P'), /v2/);
  });
  it('acepta 4.0 sin calcular', () => {
    assert.equal(parseVector('CVSS:4.0/AV:N/AC:L/AT:N/PR:N/UI:N/VC:H/VI:H/VA:H/SC:N/SI:N/SA:N').version, '4.0');
  });
});

describe('severityOf', () => {
  it('usa los rangos oficiales', () => {
    assert.deepEqual([0, 0.1, 3.9, 4, 6.9, 7, 8.9, 9, 10].map(severityOf), [
      'Ninguna', 'Baja', 'Baja', 'Media', 'Media', 'Alta', 'Alta', 'Crítica', 'Crítica',
    ]);
  });
});

describe('CVSS 4.0', async () => {
  const { calculateV4, validateV4, toVectorStringV4 } = await import('./cvss4');
  const v4 = (vector: string) => calculateV4(validateV4(parseVector(vector).vector));

  it('puntajes base de referencia', () => {
    assert.equal(v4('CVSS:4.0/AV:N/AC:L/AT:N/PR:N/UI:N/VC:H/VI:H/VA:H/SC:N/SI:N/SA:N').score, 9.3);
    assert.equal(v4('CVSS:4.0/AV:N/AC:L/AT:N/PR:N/UI:N/VC:H/VI:H/VA:H/SC:H/SI:H/SA:H').score, 10);
    assert.equal(v4('CVSS:4.0/AV:L/AC:L/AT:N/PR:L/UI:N/VC:H/VI:H/VA:H/SC:N/SI:N/SA:N').score, 8.5);
  });

  it('la madurez del exploit baja el puntaje y cambia la nomenclatura', () => {
    const r = v4('CVSS:4.0/AV:N/AC:L/AT:N/PR:N/UI:N/VC:H/VI:H/VA:H/SC:N/SI:N/SA:N/E:U');
    assert.equal(r.base, 9.3);
    assert.ok(r.score < 9.3);
    assert.equal(r.nomenclature, 'CVSS-BT');
  });

  it('ida y vuelta del vector, con métricas suplementarias', () => {
    const text = 'CVSS:4.0/AV:N/AC:L/AT:N/PR:N/UI:N/VC:H/VI:H/VA:H/SC:N/SI:N/SA:N/CR:H/AU:Y/U:Red';
    assert.equal(toVectorStringV4(validateV4(parseVector(text).vector)), text);
    assert.equal(v4(text).nomenclature, 'CVSS-BE');
  });

  it('rechaza métricas inválidas o faltantes', () => {
    assert.throws(() => validateV4(parseVector('CVSS:4.0/AV:N/AC:L').vector), /Faltan/);
    assert.throws(() => validateV4(parseVector('CVSS:4.0/AV:N/AC:L/AT:N/PR:N/UI:R/VC:H/VI:H/VA:H/SC:N/SI:N/SA:N').vector), /UI/);
  });
});

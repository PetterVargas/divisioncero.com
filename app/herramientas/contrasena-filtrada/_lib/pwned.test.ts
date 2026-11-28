import assert from 'node:assert/strict';
import { describe, it } from 'node:test';

import { findSuffixCount, sha1Hex } from './pwned';

describe('sha1Hex', () => {
  it('calcula el SHA-1 en mayúsculas', async () => {
    assert.equal(await sha1Hex('password'), '5BAA61E4C9B93F3F0682250B6CF8331B7EE68FD8');
  });
});

describe('findSuffixCount', () => {
  const body = '003D68EB55068C33ACE09247EE4C639306B:3\r\n1E4C9B93F3F0682250B6CF8331B7EE68FD8:9545824\r\n0018A45C4D1DEF81644B54AB7F969B88D65:0';

  it('devuelve las apariciones del sufijo', () => {
    assert.equal(findSuffixCount(body, '1e4c9b93f3f0682250b6cf8331b7ee68fd8'), 9545824);
  });
  it('devuelve 0 si no está o es relleno', () => {
    assert.equal(findSuffixCount(body, 'FFFFFFFFFFFFFFFFFFFFFFFFFFFFFFFFFFF'), 0);
    assert.equal(findSuffixCount(body, '0018A45C4D1DEF81644B54AB7F969B88D65'), 0);
  });
});

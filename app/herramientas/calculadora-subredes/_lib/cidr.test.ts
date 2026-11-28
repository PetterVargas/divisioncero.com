import assert from 'node:assert/strict';
import { describe, it } from 'node:test';

import {
  contains,
  formatCount,
  formatIp,
  formatNetwork,
  networkInfo,
  parseIp,
  parseNetwork,
  rangeToCidrs,
  splitNetwork,
} from './cidr';

const info = (text: string) => {
  const { ip, net } = parseNetwork(text);
  return networkInfo(ip, net);
};

describe('parseIp / formatIp', () => {
  it('IPv4', () => {
    assert.equal(formatIp(4, parseIp('192.168.1.10')!.value), '192.168.1.10');
    assert.equal(parseIp('256.1.1.1'), null);
    assert.equal(parseIp('01.2.3.4'), null);
  });
  it('IPv6 con compresión RFC 5952', () => {
    assert.equal(formatIp(6, parseIp('2001:0db8:0000:0000:0000:ff00:0042:8329')!.value), '2001:db8::ff00:42:8329');
    assert.equal(formatIp(6, parseIp('::1')!.value), '::1');
    assert.equal(formatIp(6, parseIp('2001:db8:0:1:0:0:0:1')!.value), '2001:db8:0:1::1');
    assert.equal(formatIp(6, parseIp('::ffff:192.0.2.1')!.value), '::ffff:c000:201');
    assert.equal(parseIp('1::2::3'), null);
  });
});

describe('networkInfo', () => {
  it('/24 clásica', () => {
    const r = info('192.168.1.130/24');
    assert.equal(r.network, '192.168.1.0');
    assert.equal(r.broadcast, '192.168.1.255');
    assert.equal(r.firstHost, '192.168.1.1');
    assert.equal(r.lastHost, '192.168.1.254');
    assert.equal(r.netmask, '255.255.255.0');
    assert.equal(r.wildcard, '0.0.0.255');
    assert.equal(r.usableHosts, 254n);
    assert.equal(r.type, 'Privada (RFC 1918)');
  });
  it('acepta máscara decimal y /31', () => {
    assert.equal(info('10.0.0.7 255.255.255.248').cidr, '10.0.0.0/29');
    const p2p = info('203.0.113.4/31');
    assert.equal(p2p.usableHosts, 2n);
    assert.equal(p2p.broadcast, null);
  });
  it('rechaza máscaras no contiguas', () => {
    assert.throws(() => parseNetwork('10.0.0.0 255.0.255.0'), /máscara/);
  });
  it('IPv6 /48', () => {
    const r = info('2001:db8:abcd:12::1/48');
    assert.equal(r.cidr, '2001:db8:abcd::/48');
    assert.equal(r.lastAddress, '2001:db8:abcd:ffff:ffff:ffff:ffff:ffff');
    assert.equal(formatCount(r.totalAddresses), '2^80');
    assert.equal(r.type, 'Documentación (2001:db8::/32)');
  });
});

describe('splitNetwork', () => {
  it('divide una /24 en /26', () => {
    const { subnets, total } = splitNetwork(parseNetwork('192.168.0.0/24').net, 26);
    assert.equal(total, 4n);
    assert.deepEqual(subnets.map(formatNetwork), ['192.168.0.0/26', '192.168.0.64/26', '192.168.0.128/26', '192.168.0.192/26']);
  });
  it('limita la lista en divisiones enormes', () => {
    const { subnets, total } = splitNetwork(parseNetwork('2001:db8::/32').net, 64, 100);
    assert.equal(subnets.length, 100);
    assert.equal(total, 1n << 32n);
  });
});

describe('rangeToCidrs', () => {
  it('cubre un rango irregular con el mínimo de bloques', () => {
    const blocks = rangeToCidrs(parseIp('192.168.1.10')!, parseIp('192.168.1.20')!).map(formatNetwork);
    assert.deepEqual(blocks, ['192.168.1.10/31', '192.168.1.12/30', '192.168.1.16/30', '192.168.1.20/32']);
  });
  it('un rango alineado es un solo bloque', () => {
    assert.deepEqual(rangeToCidrs(parseIp('10.0.0.0')!, parseIp('10.255.255.255')!).map(formatNetwork), ['10.0.0.0/8']);
  });
});

describe('contains', () => {
  it('comprueba pertenencia', () => {
    const net = parseNetwork('172.16.0.0/12').net;
    assert.equal(contains(net, parseIp('172.31.255.1')!), true);
    assert.equal(contains(net, parseIp('172.32.0.1')!), false);
    assert.equal(contains(net, parseIp('::1')!), false);
  });
});

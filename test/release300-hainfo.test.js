// 3.0.0: Settings → About ends with a Home Assistant card: versions, address and a way into HA's Settings for kiosks.
import test from 'node:test';
import assert from 'node:assert/strict';
import {haInfoRows, haAddresses} from '../src/core/hainfo.js';
import {haCard} from '../src/ui/settings.js';
import {haPageSheet} from '../src/ui/alerts.js';

const info = {supervisor: '2026.12.4', homeassistant: '2026.12.3', operating_system: 'Home Assistant OS 18.4', hostname: 'homeassistant', channel: 'stable'};
const net = {interfaces: [
  {interface: 'wlan0', connected: true, primary: false, ipv4: {address: ['10.0.0.9/24']}},
  {interface: 'eth0', connected: true, primary: true, ipv4: {address: ['192.168.1.251/24']}},
  {interface: 'eth1', connected: false, ipv4: {address: ['172.16.0.2/16']}},
]};

test('addresses: connected interfaces, primary first, prefix dropped', () => {
  assert.deepEqual(haAddresses(net), ['192.168.1.251', '10.0.0.9']);
  assert.deepEqual(haAddresses(null), []);
});

test('rows from the Supervisor', () => {
  const r = Object.fromEntries(haInfoRows('2026.12.3', {info, net, url: {internal: 'http://192.168.1.251:8123'}}));
  assert.equal(r.Core, '2026.12.3');
  assert.equal(r.Supervisor, '2026.12.4');
  assert.equal(r['Operating system'], 'Home Assistant OS 18.4');
  assert.equal(r['IP addresses'], '192.168.1.251, 10.0.0.9');
  assert.equal(r['Update channel'], 'Stable');
});

test('no Supervisor: Core and the address from the internal URL', () => {
  assert.deepEqual(haInfoRows('2026.12.3', {info: null, net: null, url: {internal: 'http://ha.lan:8123'}}), [['Core', '2026.12.3'], ['Address', 'ha.lan']]);
  assert.deepEqual(haInfoRows('2026.12.3'), [['Core', '2026.12.3']]);
});

test('card: admins get Open, which opens HA Settings in the pop-up', () => {
  const h = haCard({haInfo: haInfoRows('2026.12.3', {info}), admin: true});
  assert.match(h, /data-key="ha-card"/);
  assert.match(h, /Supervisor<\/span><b>2026\.12\.4/);
  assert.match(h, /data-act="ha-page" data-path="\/config"/);
  assert.match(haPageSheet({path: '/config'}), /Home Assistant Settings[\s\S]*<iframe src="\/config"/);
});

test('card: others see Core only, no Open', () => {
  const h = haCard({haInfo: haInfoRows('2026.12.3'), admin: false});
  assert.doesNotMatch(h, /data-path="\/config"/);
  assert.match(h, /An administrator/);
});

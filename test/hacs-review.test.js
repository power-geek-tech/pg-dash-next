// 4.0.4, the HACS review (hacs/default#16361): no reload unasked, and entity attributes escaped in HTML.
import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {airText} from '../src/ui/climate.js';

const src = f => readFileSync(new URL(`../src/${f}`, import.meta.url), 'utf8');

test('only the display that pressed Install reloads by itself; the others offer a Reload button', () => {
  const body = src('index.js').slice(src('index.js').indexOf('async _versionCheck('), src('index.js').indexOf('async _refreshPage('));
  const offer = body.indexOf('if (!mine) {');
  assert.ok(offer > 0 && offer < body.indexOf('location.reload()'), 'other displays return before any reload');
  assert.match(body.slice(offer, body.indexOf('return;', offer)), /this\._toast\(.*\(\) => this\._refreshPage\(\).*'Reload'\)/);
  assert.doesNotMatch(body, /this\._clock|untouched/, 'Clock Mode and idle no longer trigger a reload');
});

test('a unit of measurement with markup is escaped in the Climate room rows', () => {
  const m = {sensors: {'sensor.a': {available: true, air: 'co2', value: 600, unit: '<img src=x onerror=alert(1)>'}}};
  const t = airText(m, {air: ['sensor.a']});
  assert.match(t, /<img/, 'airText stays plain text');
  const c = src('ui/climate.js');
  assert.match(c, /<small>\$\{hum \? esc\(hum\) : '&nbsp;'\}<\/small>/);
});

test('history readings, the sensor kind and car HVAC modes are escaped', () => {
  const h = src('ui/history.js');
  assert.match(h, /esc\(reading\(x\.value, x\.kind\)\)/);
  assert.match(h, /<b class="num">\$\{esc\(v\)\}<\/b>/);
  assert.match(h, /class="hchart \$\{esc\(kind\)\}"/);
  assert.match(h, /data-kind="\$\{esc\(kind\)\}"/);
  assert.doesNotMatch(h, /\$\{kind\}/);
  const v = src('ui/vehicles.js');
  assert.match(v, /data-v="\$\{esc\(m\)\}" aria-pressed="\$\{c\.state === m\}">\$\{esc\(HVAC_WORDS\[m\] \|\| m\)\}/);
});

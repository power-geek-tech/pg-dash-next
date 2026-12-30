// 3.0.6: a phone's PG button in Home's header, and Around the house's Lights on popup with lights left out of the count.
import {test} from 'node:test';
import assert from 'node:assert/strict';
import {normalizeProfile, defaultProfile} from '../src/core/profiles.js';
import {buildModel} from '../src/core/model.js';
import {renderPhoneHome} from '../src/ui/phone.js';
import {houseRows, lightsOn, lightsOnSheet, lightsOnMenu} from '../src/ui/house.js';
import {pickerSheet} from '../src/ui/sheets.js';
import {exportSettings, readSettings} from '../src/core/transfer.js';
import {ha as house} from './fixture.js';

const m = buildModel(house);
const prof = (o = {}) => normalizeProfile({...defaultProfile('d'), room: 'den', layout: 'phone', services: ['rooms', 'media', 'security'], ...o});
const ctx = (o = {}, extra = {}) => ({m, p: prof(o), now: new Date(2026, 11, 11, 9, 0), use24: false, arrange: null, events: [], states: house.states, issues: [], alerts: {count: 0}, mic: {status: 'none'},
  hassUrl: u => u, layout: {name: 'phone'}, weather: null, kioskName: null, tabs: [['home', 'Home', 'home'], ['rooms', 'Rooms', 'grid']], ...extra});
const on = lightsOn(m, prof());

test('a phone’s Home header has the PG button, with its hold menu, where the screen saver button was', () => {
  const h = renderPhoneHome(ctx());
  assert.match(h, /<button class="logo ph-pg" data-act="clock" data-hold="pg\.button" data-key="ph-pg"[^>]*><b>PG<\/b><\/button>/);
  assert.doesNotMatch(h, /data-key="ph-clock-mode"|data-key="ph-timer"/);   // 3.1.0: ph-clock is the clock, which opens Timer, Alarm and Stopwatch
  assert.match(renderPhoneHome(ctx({pgButton: {kind: 'page', target: 'rooms'}})), /class="logo ph-pg" data-act="nav" data-v="rooms" data-hold="pg\.button"/);
});

test('the lights line opens the Lights on popup, and a light left out isn’t counted', () => {
  assert.ok(on.length >= 1, 'the fixture has a light on');
  assert.match(houseRows(ctx()), new RegExp(`data-act="lights-on" data-key="ph-row-lights"[^]*${on.length} lights? on`));
  const rows = houseRows(ctx({lightsIgnored: on.map(e => e.id)}));
  assert.match(rows, /All lights off/);
  assert.equal(lightsOn(m, prof({lightsIgnored: [on[0].id]})).length, on.length - 1);
});

test('the popup: room headings, a tile per light, a tap only turns it off, a hold for its menu; a tile turned off stays', () => {
  const p = prof(), id = on[0].id, html = lightsOnSheet({m, p}, {ids: [id]});
  assert.match(html, /<h2>Lights on<\/h2>/);
  assert.match(html, new RegExp(`<h4 class="lon-h">${m.rooms[on[0].room].name}</h4>`));
  assert.match(html, new RegExp(`class="lon-t on" data-act="lon-off" data-id="${id}" data-hold="${id}" data-sec="lights-on"`));
  assert.doesNotMatch(html, /data-act="(toggle|level|bump)"/);
  const off = {...m, entities: {...m.entities, [id]: {...m.entities[id], on: false}}};
  assert.match(lightsOnSheet({m: off, p}, {ids: [id]}), new RegExp(`class="lon-t" aria-disabled="true" data-hold="${id}"`), 'it stays in place, dimmed');
  assert.doesNotMatch(lightsOnSheet({m, p: prof({lightsIgnored: [id]})}, {ids: [id]}), new RegExp(`data-id="${id}"`));
  assert.match(lightsOnSheet({m, p: prof({lightsIgnored: [id]})}, {ids: []}), /1 more on, not counted on Home[^]*data-v="rooms"/);
  assert.match(lightsOnMenu({m, p}, id), /data-act="lon-exclude"[^]*Exclude from Home page monitor/);
  assert.match(lightsOnMenu({m, p: prof({lightsIgnored: [id]})}, id), /Include in Home page monitor/);
});

test('lightsIgnored: lights only, kept on update, exported, and listed in Settings → Rooms → Lights', async () => {
  assert.deepEqual(prof().lightsIgnored, []);
  assert.deepEqual(prof({lightsIgnored: ['light.a', 'light.a', 'switch.b', 7]}).lightsIgnored, ['light.a']);
  const id = on[0].id, file = exportSettings(prof({lightsIgnored: [id]}));
  assert.deepEqual(readSettings(typeof file === 'string' ? file : JSON.stringify(file)).file.settings.lightsIgnored, [id]);
  const {renderDeep: renderSettings} = await import('./settings-pages.js');   // 4.1.0: a section and its pages
  const {resolveLayout} = await import('../src/core/layout.js');
  const s = renderSettings({m, p: prof({lightsIgnored: [id]}), section: 'home', layout: resolveLayout({width: 412, height: 915}), household: {hidden: []}, states: house.states, synced: true, version: '9.9.9'});
  assert.match(s, /<h3>Lights<\/h3>[^]*Not counted on Home[^]*data-act="lon-add"[^]*data-act="lon-include" data-id="/);
  assert.match(pickerSheet(m, [id], 'Lights', '', {title: 'Not counted on Home', note: '', source: 'lightmon'}), /data-act="pick" data-id="light\./);
});

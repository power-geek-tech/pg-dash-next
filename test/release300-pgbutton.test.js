// 3.0.0, item 63: the PG button runs a shortcut each display chooses: Clock Mode (the standard), a page, or a device.
import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {ha as house} from './fixture.js';
import {buildModel} from '../src/core/model.js';
import {defaultProfile, normalizeProfile, enabledPages, PAGES} from '../src/core/profiles.js';
import {resolveLayout} from '../src/core/layout.js';
import {cleanPgButton, pgAction, pgFromPick, pgPickId, PG_CLOCK} from '../src/core/pgbutton.js';
import {pgLabel, pgMenuSheet, pgPicker} from '../src/ui/pgbutton.js';
import {pickerSheet, pickerList} from '../src/ui/sheets.js';
import {renderSettings} from '../src/ui/settings.js';
import {exportSettings, readSettings} from '../src/core/transfer.js';
import {isLockedAct as isLocked, isLockedHold} from '../src/core/lock.js';

const m = buildModel(house), KEYS = PAGES.map(([k]) => k);
const prof = (patch = {}) => normalizeProfile({...defaultProfile('d', 'kitchen'), ...patch});

test('Clock Mode stays the standard: new displays, older ones and anything unknown', () => {
  assert.deepEqual(defaultProfile('d', 'kitchen').pgButton, PG_CLOCK);
  assert.deepEqual(prof().pgButton, PG_CLOCK);
  const {pgButton: _gone, ...older} = defaultProfile('d', 'kitchen');
  assert.deepEqual(normalizeProfile(older).pgButton, PG_CLOCK, 'a display saved before 3.0');
  for (const bad of [null, 'clock', 7, {kind: 'page', target: 'nowhere'}, {kind: 'device', target: 'sensor.temp'}, {kind: 'device', target: 'not an id'}, {kind: 'rocket'}])
    assert.deepEqual(cleanPgButton(bad, KEYS), PG_CLOCK, JSON.stringify(bad));
  assert.deepEqual(prof({pgButton: {kind: 'page', target: 'climate'}}).pgButton, {kind: 'page', target: 'climate'});
  assert.deepEqual(prof({pgButton: {kind: 'device', target: 'lock.front_door'}}).pgButton, {kind: 'device', target: 'lock.front_door'});
});

test('a tap does what was chosen, and falls back to Clock Mode while the page is off or the device is gone', () => {
  const tabs = enabledPages(prof());
  assert.deepEqual(pgAction(PG_CLOCK, m, tabs), {act: 'clock'});
  assert.deepEqual(pgAction({kind: 'page', target: 'climate'}, m, tabs), {act: 'nav', page: 'climate'});
  assert.deepEqual(pgAction({kind: 'page', target: 'climate'}, m, tabs.filter(([k]) => k !== 'climate')), {act: 'clock'});
  assert.deepEqual(pgAction({kind: 'device', target: 'scene.movie'}, m, tabs), {act: 'pg-run', id: 'scene.movie'});
  assert.deepEqual(pgAction({kind: 'device', target: 'light.gone'}, m, tabs), {act: 'clock'});
  assert.equal(pgLabel(m, prof({pgButton: {kind: 'page', target: 'climate'}}), tabs), 'Open Climate');
  assert.equal(pgLabel(m, prof(), tabs), 'Screen saver');
});

test('the picker: Clock Mode and the pages first, Home’s shortcut groups, and locks', () => {
  for (const c of [PG_CLOCK, {kind: 'page', target: 'media'}, {kind: 'device', target: 'lock.back_door'}]) assert.deepEqual(pgFromPick(pgPickId(c), KEYS), c);
  const p = prof({pgButton: {kind: 'page', target: 'media'}}), ctx = {m, p}, pk = pgPicker(ctx, enabledPages(p));
  const html = pickerSheet(m, pk.chosen, 'Clock & pages', '', pk);
  assert.doesNotMatch(pickerSheet(m, pk.chosen, 'Scripts', '', pk), /pg:clock/, 'only on its own tab');
  assert.match(html, /<h2>PG button<\/h2>/);
  assert.match(html, /data-id="pg:clock"/);
  assert.match(html, /class="pick sel" data-act="pick" data-id="page:media"/, 'the current choice is ticked');
  assert.match(html, /data-g="Locks"/);
  assert.match(pickerList(m, pk.chosen, 'Locks', '', false, 'pgbutton'), /lock\.front_door/);
  assert.doesNotMatch(pickerList(m, pk.chosen, 'Locks', '', false, 'pgbutton'), /scene\./);
  assert.match(pickerList(m, pk.chosen, null, 'front', false, 'pgbutton'), /lock\.front_door/, 'search finds locks too');
  assert.doesNotMatch(pickerSheet(m, [], 'Scripts', '', null), /data-g="Locks"/, 'Home’s own shortcut picker is unchanged');
});

test('the hold menu, and the Interface lock', () => {
  const p = prof({pgButton: {kind: 'device', target: 'scene.movie'}}), html = pgMenuSheet({m, p}, enabledPages(p));
  assert.match(html, /data-act="pg-change"/);
  assert.match(html, /data-act="clock"/, 'Open Clock Mode while the tap does something else');
  assert.match(pgMenuSheet({m, p: prof()}, enabledPages(prof())), /data-act="clock"[^>]*>[\s\S]*?Start screensaver/, '4.1.0: Start screensaver is always there, as approved');
  assert.ok(isLockedHold('pg.button'), 'locked: holding it does nothing');
  assert.ok(isLocked('pg-change'));
  assert.ok(!isLocked('pg-run') && !isLocked('clock'), 'the tap still works while locked');
});

test('Settings → Layout & Pages has the row, a phone too (its PG button is in Home’s header since 3.0.6)', () => {
  const set = (size, layout = 'auto') => renderSettings({m, p: prof({layout}), section: 'navigation', layout: resolveLayout(size), household: {hidden: []}, states: house.states, synced: true, version: '9.9.9'});
  assert.match(set({width: 1280, height: 800}), /data-key="pg-button"[^]*data-act="pg-change"/);
  assert.match(set({width: 412, height: 915}, 'phone'), /pg-change/);
});

test('it exports with the display, and the tap reuses the usual safety paths', () => {
  const file = exportSettings(prof({pgButton: {kind: 'page', target: 'climate'}}));
  assert.deepEqual(readSettings(typeof file === 'string' ? file : JSON.stringify(file)).file.settings.pgButton, {kind: 'page', target: 'climate'});
  const src = readFileSync(new URL('../src/index.js', import.meta.url), 'utf8'), run = src.slice(src.indexOf("case 'pg-run'"), src.indexOf("case 'run'"));
  assert.match(run, /this\._sensitive\(e, 'unlock'\)/, 'unlocking asks first');
  assert.match(run, /this\._toggle\(e\)/, 'the rest as Home’s shortcuts: a garage, gate or door opens its panel');
  assert.match(src, /pgButton\(ctx\.m, p, tabs, \{still: docking\}\)/);
  const ui = readFileSync(new URL('../src/ui/pgbutton.js', import.meta.url), 'utf8');
  assert.match(ui, /class="logo\$\{cls \? ` \$\{cls\}` : ''\}" \$\{still \? '' : `\$\{act\} data-hold="pg\.button"`\}/);
});

test('a picker with more tabs than fit: the tabs slide sideways on their own, the list only scrolls up and down', () => {
  const css = readFileSync(new URL('../src/ui/styles.js', import.meta.url), 'utf8'), pop = readFileSync(new URL('../src/ui/popup-styles.js', import.meta.url), 'utf8');
  assert.match(css, /\.seg:is\(\.picker-tabs,\.ltabs,\.bsrc\)\{display:inline-flex;flex-wrap:nowrap;max-width:100%;overflow-x:auto/, 'every popup with tabs over a list');
  assert.match(readFileSync(new URL('../src/ui/phone-styles.js', import.meta.url), 'utf8'), /\.seg:is\(\.picker-tabs,\.ltabs,\.bsrc\)\{flex-wrap:nowrap\}/);
  assert.match(css, /\.picker\{[^}]*overflow-x:hidden;overflow-y:auto/);
  assert.match(pop, /\.seg:is\(\.picker-tabs,\.ltabs,\.bsrc\)\{flex-wrap:nowrap\}/, 'popups wrap their other choice rows, not these');
});

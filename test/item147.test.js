// Item 147: Change icon. A device's hold menu chooses one of PG Dash's line icons, or inside Home Assistant one of its own (mdi:),
// for this display only. Every tile and row that draws the device's icon draws the choice; Default goes back. Home Assistant is
// never changed, the choice exports with the display's settings, and Interface lock keeps it.
import test from 'node:test';
import assert from 'node:assert/strict';
import {buildModel} from '../src/core/model.js';
import {defaultProfile, normalizeProfile} from '../src/core/profiles.js';
import {fromDisplayRegistry} from '../src/core/hass.js';
import {exportSettings} from '../src/core/transfer.js';
import {isLockedAct} from '../src/core/lock.js';
import {entityIcon} from '../src/ui/html.js';
import {icon} from '../src/ui/icons.js';
import {iconSheet, menuSheet, ICON_CHOICES} from '../src/ui/sheets.js';
import {lightTile, fanTile, switchTile} from '../src/ui/home.js';
import {demoHouse} from '../demo/house.js';
import {menuAll} from './am-pages.js';

const house = demoHouse(new Date(2026, 4, 12, 9, 41));
const ha = {states: house.states, areas: house.areas, floors: house.floors, devices: house.devices, entities: fromDisplayRegistry(house.display)};
const icons = {'light.living_room_floor_lamp': 'chandelier', 'fan.living_room_fan': 'wind', 'switch.coffee_maker': 'mdi:coffee-maker'};
const m = buildModel(ha, {icons});

test('the profile keeps good choices only, and they export', () => {
  const p = normalizeProfile({...defaultProfile('d'), icons: {...icons, 'light.x': 'not an icon!', bad: 'bulb', 'light.y': 7}});
  assert.deepEqual(p.icons, icons);
  assert.deepEqual(normalizeProfile(defaultProfile('d')).icons, {});
});

test('the model carries the choice, and tiles draw it whatever they usually prefer', () => {
  assert.equal(m.entities['light.living_room_floor_lamp'].pgIcon, 'chandelier');
  assert.ok(lightTile(m.entities['light.living_room_floor_lamp']).includes(icon('chandelier')));
  assert.ok(fanTile(m.entities['fan.living_room_fan']).includes(icon('wind')));
  assert.equal(buildModel(ha).entities['light.living_room_floor_lamp'].pgIcon, undefined);
});

test('a Home Assistant icon is Home Assistant’s own element, and PG Dash’s guess where there is none', () => {
  const e = m.entities['switch.coffee_maker'];
  assert.equal(entityIcon(e), '<ha-icon icon="mdi:coffee-maker"></ha-icon>');   // in tests customElements is missing: treated as inside Home Assistant
  const g = globalThis.customElements;
  globalThis.customElements = {get: () => undefined};
  try { assert.ok(switchTile(e).includes(icon('plug'))); } finally { if (g === undefined) delete globalThis.customElements; else globalThis.customElements = g; }
});

test('the hold menu has Change icon; the picker marks the choice and offers Default and Home Assistant’s', () => {
  const ctx = {m, p: normalizeProfile({...defaultProfile('d'), icons}), states: ha.states, layout: {name: 'wide'}, hassUrl: u => u};
  assert.match(menuAll(ctx, {type: 'item', id: 'light.living_room_floor_lamp', section: 'room:living_room'}), /data-act="icon-open"[^>]*>[\s\S]*?Change icon/);
  const html = iconSheet(ctx, {id: 'light.living_room_floor_lamp'}, true);
  assert.match(html, /data-v="chandelier" aria-label="chandelier" aria-pressed="true"/);
  assert.match(html, /data-v="" aria-label="Default" aria-pressed="false"/);
  assert.match(html, /data-icon-mdi/);
  assert.doesNotMatch(iconSheet(ctx, {id: 'light.living_room_floor_lamp'}, false), /data-icon-mdi/);
  assert.equal(ICON_CHOICES.filter(n => icon(n) === icon('nope-not-there') && n !== 'bulb').length, 0);   // every choice is a real icon
});

test('Interface lock keeps the icons as they are', () => {
  assert.ok(isLockedAct('icon-open')); assert.ok(isLockedAct('icon-set'));
});

test('icons travel with Export settings', () => {
  const p = normalizeProfile({...defaultProfile('d'), icons});
  assert.deepEqual(JSON.parse(exportSettings(p)).settings.icons, icons);
});

test('a new choice redraws at once: the model is rebuilt when icons change', async () => {
  const src = (await import('node:fs')).readFileSync(new URL('../src/index.js', import.meta.url), 'utf8');
  assert.match(src.match(/const MODEL_SETTINGS = \[[^\]]*\]/)[0], /'icons'/);
});

// 3.7.0, item 105: a sports tile shows a picture, not just a color: the logos large and faint behind it, a short-name disc when a
// logo is missing, off or broken, and the sport's icon when there are no logos at all.
import test from 'node:test';
import assert from 'node:assert/strict';
import {demoHouse} from '../demo/house.js';
import {mockHomeAssistant} from '../demo/mock-ha.js';
import {buildModel} from '../src/core/model.js';
import {loadRegistries} from '../src/core/hass.js';
import {defaultProfile, normalizeProfile} from '../src/core/profiles.js';
import {sportIcon} from '../src/core/sports.js';
import {ICON_PATHS} from '../src/ui/icons.js';
import {tileHtml, TILE_VIEWS} from '../src/ui/tiles.js';

const T0 = new Date(2026, 11, 21, 18, 0);
async function ctx(extra = {}, states = null) {
  const ha = mockHomeAssistant(demoHouse(T0), {clock: () => +T0, later: () => {}});
  // In Node the demo's logos are file: addresses, which PG Dash never draws, so give them web addresses.
  const fix = x => (typeof x === 'string' && x.startsWith('file:') ? `https://logos.example/${x.split('/').pop()}` : Array.isArray(x) ? x.map(fix)
    : x && typeof x === 'object' ? Object.fromEntries(Object.entries(x).map(([a, y]) => [a, fix(y)])) : x);
  const web = fix(ha.hass.states);
  const st = states ? states(web) : web;
  const reg = await loadRegistries(ha.hass.connection), m = buildModel({states: st, ...reg});
  return {m, p: normalizeProfile({...defaultProfile('d'), homeStyle: 'tiles', ...extra}), states: st, now: T0, use24: false, arrange: null, events: [], issues: [], timers: [],
    alerts: {count: 0}, mic: {status: 'none'}, hassUrl: u => u, layout: {name: 'wide', width: 1280, height: 800}, weather: null, kioskName: null, watchCleared: {}};
}
const crest = html => (html.match(/<span class="tt-crest[^"]*"[^>]*>(.*?)<\/span>/) || [])[1] ?? null;

test('sportIcon: the five sports, the trophy for anything else and for shows', () => {
  assert.equal(sportIcon({sport: 'football'}), 'football');
  assert.equal(sportIcon({sport: 'Ice Hockey'}), 'hockey');
  assert.equal(sportIcon({sport: 'softball'}), 'baseball');
  assert.equal(sportIcon({sport: 'cricket'}), 'trophy');
  assert.equal(sportIcon({kind: 'show', sport: 'football'}), 'trophy');
  assert.equal(sportIcon(null), 'trophy');
  for (const k of ['football', 'basketball', 'baseball', 'hockey', 'soccer']) assert.ok(ICON_PATHS[k], k);
});

test('a game tile: both logos faint behind it, the badges keep the short name for a broken logo, the sport in the heading', async () => {
  const c = await ctx(), html = tileHtml(c, {card: 'team:sensor.herons', size: 'm'}, '0:0');
  assert.equal((crest(html).match(/<img /g) || []).length, 2);
  assert.match(html, /tt-logo has-logo"><img [^>]*onerror="this\.parentNode\.classList\.remove\('has-logo'\);this\.remove\(\)"><b>HER<\/b>/);
  assert.match(html, /tt-spic/, 'the icon is there for when no logo loads (hidden by CSS while one does)');
  assert.match(html, new RegExp(`<div class="tt-hd"><svg[^>]*>${ICON_PATHS.football.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}`));
});

test('logos off: no pictures, short names on discs in the team colors, the sport icon behind', async () => {
  const c = await ctx({sportsLogos: false}), html = tileHtml(c, {card: 'team:sensor.lynx', size: 'l'}, '0:0');
  assert.equal(crest(html), '');
  assert.doesNotMatch(html, /<img /);
  assert.match(html, /<span class="tt-logo" style="--c:#2b8a3e"><b>LYN<\/b><\/span>/);
  assert.match(html, /tt-bgic tt-spic/);
});

test('a show tile: its logo faint and as a badge beside the name', async () => {
  const c = await ctx(), html = tileHtml(c, {card: 'team:sensor.wrestling_trw_next_show', size: 'm'}, '0:0');
  assert.match(html, /tt-crest one/);
  assert.equal((crest(html).match(/<img /g) || []).length, 1);
  assert.match(html, /tt-row tt-bot"><span class="tt-logo/);
});

test('no games: the trophy, large and faint', async () => {
  const c = await ctx({}, s => Object.fromEntries(Object.entries(s).filter(([k, v]) => !('team_abbr' in (v.attributes || {})) && !(v.attributes || {}).wrestling_events_schema)));
  const html = TILE_VIEWS.sports(c, 'sports', 'm').body;
  assert.match(html, /No games/);
  assert.match(html, new RegExp(`tt-spic" aria-hidden="true"><svg[^>]*>${ICON_PATHS.trophy.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}`));
});

// Item 106: a photo tile on the Rooms page can be shown without its room's name, per room, from its hold menu.
import {renderRooms, roomNameShown} from '../src/ui/rooms.js';
import {menuSheet} from '../src/ui/sheets.js';
import {isLockedAct} from '../src/core/lock.js';
import {SETTINGS_PAGES} from '../src/ui/settings.js';
import {exportSettings, readSettings, planImport} from '../src/core/transfer.js';

const tileOf = (html, id) => (html.match(new RegExp(`<button class="rc[^"]*"[^>]*data-key="rc-${id}"[^>]*>[\\s\\S]*?</button>`)) || [])[0] || '';

test('106: roomNameShown hides the name only on a photo tile, and never while moving tiles', () => {
  assert.equal(roomNameShown('photo', true, false), false);
  assert.equal(roomNameShown('photo', true, true), true);
  assert.equal(roomNameShown('short', true, false), true);
  assert.equal(roomNameShown('large', true, false), true);
  assert.equal(roomNameShown('photo', false, false), true);
});

test('106: a hidden name leaves the photo tile, which keeps it as its label; other rooms keep theirs', async () => {
  const c = await ctx({roomTiles: 'photos', roomsNoName: ['garage']}), html = renderRooms(c);
  const g = tileOf(html, 'garage'), y = tileOf(html, 'backyard');
  assert.match(g, /class="rc[^"]* photo/);
  assert.doesNotMatch(g, /<b>Garage<\/b>/);
  assert.match(g, /aria-label="Garage" title="Garage"/);
  assert.match(y, /<b>Backyard<\/b>/);
  // Without Photos, the same list changes nothing.
  assert.match(tileOf(renderRooms(await ctx({roomTiles: 'large', roomsNoName: ['garage']})), 'garage'), /<b>Garage<\/b>/);
});

test('106: a room whose photo is gone gets its short tile, with its name', async () => {
  const c = await ctx({roomTiles: 'photos', roomsNoName: ['garage']});
  c.m.rooms.garage = {...c.m.rooms.garage, picture: null};
  const g = tileOf(renderRooms(c), 'garage');
  assert.match(g, /class="rc[^"]* short/);
  assert.match(g, /<b>Garage<\/b>/);
});

test('106: the hold menu has the switch only on the Rooms page, with Photos, for a room with a photo; it is locked', async () => {
  const menu = (c, id, section = 'rooms:ground') => menuSheet(c, {type: 'menu', id, section, haName: 'x'});
  const on = await ctx({roomTiles: 'photos'});
  assert.match(menu(on, 'area.garage'), /data-act="room-name" data-room="garage" role="switch" aria-checked="true"/);
  assert.match(menu(await ctx({roomTiles: 'photos', roomsNoName: ['garage']}), 'area.garage'), /data-act="room-name"[^>]*aria-checked="false"/);
  assert.doesNotMatch(menu(on, 'area.garage', 'home'), /room-name/);
  assert.doesNotMatch(menu(await ctx({roomTiles: 'short'}), 'area.garage'), /room-name/);
  const plain = Object.keys(on.m.rooms).find(id => !on.m.rooms[id].picture);
  assert.doesNotMatch(menu(on, `area.${plain}`), /room-name/);
  assert.doesNotMatch(menu(await ctx({roomTiles: 'photos', locked: true}), 'area.garage'), /room-name/);
  assert.ok(isLockedAct('room-name') && isLockedAct('room-names-all'));
});

test('106: Settings → Rooms counts hidden names and can show them all; the list is kept, cleaned and exported', async () => {
  const page = c => SETTINGS_PAGES.rooms[2](c);
  assert.match(page(await ctx({roomTiles: 'photos', roomsNoName: ['garage', 'nowhere']})), /1 room’s name is hidden[\s\S]*data-act="room-names-all"/);
  assert.doesNotMatch(page(await ctx({roomTiles: 'photos'})), /room-names-all/);
  assert.doesNotMatch(page(await ctx({roomTiles: 'large', roomsNoName: ['garage']})), /rooms-noname/);
  assert.deepEqual(normalizeProfile({id: 'a'}).roomsNoName, []);
  assert.deepEqual(normalizeProfile({id: 'a', roomsNoName: ['den', 'den', 3, '']}).roomsNoName, ['den']);
  const p = normalizeProfile({...defaultProfile('d'), roomsNoName: ['den', 'gone']});
  const has = {area: id => id === 'den', entity: () => true, device: () => true};
  assert.deepEqual(planImport(readSettings(exportSettings(p)).file, normalizeProfile(defaultProfile('n')), has).profile.roomsNoName, ['den']);
});

// 3.7.0, item 108: the clock tile is the sky outside, from sun.sun.
import {daylight} from '../src/core/daylight.js';
const SUN = (state, attrs) => ({'sun.sun': {state, attributes: attrs}});
const H = 36e5, NOW = +new Date(2026, 11, 21, 12, 0);
const iso = ms => new Date(NOW + ms).toISOString();

test('daylight: the phase from the elevation, the arc from next_rising and next_setting', () => {
  const noon = daylight(SUN('above_horizon', {elevation: 30, rising: false, next_setting: iso(5 * H), next_rising: iso(19 * H)}), NOW);
  assert.equal(noon.phase, 'day'); assert.equal(noon.sun, true);
  assert.ok(Math.abs(noon.f - 0.5) < 1e-9, `halfway from the last sunrise (−5 h) to sunset (+5 h): ${noon.f}`);
  const night = daylight(SUN('below_horizon', {elevation: -40, rising: true, next_rising: iso(3 * H), next_setting: iso(13 * H)}), NOW);
  assert.equal(night.phase, 'night'); assert.equal(night.sun, false);
  assert.ok(Math.abs(night.f - 11 / 14) < 1e-9, 'the moon from the last sunset (−11 h) to sunrise (+3 h)');
  assert.equal(daylight(SUN('below_horizon', {elevation: -2, rising: true, next_rising: iso(.2 * H), next_setting: iso(10 * H)}), NOW).phase, 'dawn');
  assert.equal(daylight(SUN('above_horizon', {elevation: 3, rising: false, next_rising: iso(14 * H), next_setting: iso(.3 * H)}), NOW).phase, 'dusk');
  assert.equal(daylight(SUN('below_horizon', {elevation: -4, next_rising: iso(13 * H), next_setting: iso(23.5 * H)}), NOW).phase, 'dusk', 'no rising: nearer the sunset');
});

test('daylight: without an elevation, 40 minutes either side of sunrise and sunset; without sun.sun, the hour', () => {
  assert.equal(daylight(SUN('above_horizon', {next_rising: iso(23.8 * H), next_setting: iso(10 * H)}), NOW).phase, 'dawn');
  assert.equal(daylight(SUN('above_horizon', {next_rising: iso(20 * H), next_setting: iso(6 * H)}), NOW).phase, 'day');
  assert.equal(daylight({}, NOW).phase, 'day');
  assert.equal(daylight({}, +new Date(2026, 11, 21, 23, 0)).phase, 'night');
  assert.equal(daylight({}, +new Date(2026, 11, 21, 6, 40)).phase, 'dawn');
  assert.equal(daylight({}, +new Date(2026, 11, 21, 19, 10)).phase, 'dusk');
  const f = daylight({}, NOW).f; assert.ok(f > .4 && f < .5, `noon is a little before the middle of 6:30 to 19:30: ${f}`);
});

test('clock tile: the sky and the ink follow the phase; Tile effects Off keeps the plain tile', async () => {
  const at = (ph, el, up) => s => ({...s, 'sun.sun': {state: up ? 'above_horizon' : 'below_horizon', attributes: {elevation: el, next_rising: iso(up ? 18 * H : 4 * H), next_setting: iso(up ? 6 * H : 14 * H)}}});
  for (const [ph, el, up] of [['day', 30, true], ['night', -30, false]]) {
    const c = await ctx({}, at(ph, el, up)), v = TILE_VIEWS.clock(c, 'clock', 'l');
    assert.match(v.cls, new RegExp(`\\bsky-${ph}\\b`));
    assert.match(v.body, new RegExp(`class="tt-bg tt-sky ${ph}"`));
    assert.match(v.body, ph === 'day' ? /<b class="sun">/ : /<b class="moon">/);
    assert.equal(/class="tw"/.test(v.body), ph === 'night', 'stars twinkle only at night');
  }
  const off = TILE_VIEWS.clock({...(await ctx()), tileFx: 'off'}, 'clock', 's');
  assert.doesNotMatch(off.cls, /sky-/); assert.doesNotMatch(off.body, /tt-sky/);
});

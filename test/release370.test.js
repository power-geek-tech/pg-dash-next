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
import {tileHtml, TILE_VIEWS, tilesSettings} from '../src/ui/tiles.js';
import {roomPicUrl} from '../src/ui/roompic.js';
import {cleanTiles} from '../src/core/tileset.js';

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
  const page = c => SETTINGS_PAGES.rooms[2]({...c, sub: 'photos'});   // 4.1.0: Rooms → Photo exceptions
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

// 112 (GitHub #40): Tile Home's room tiles can show the room's picture from Home Assistant's area settings.
const withPic = (c, rid, pic) => { c.m.rooms[rid] = {...c.m.rooms[rid], picture: pic}; return c; };
const HA_PIC = '/api/image/serve/abc123/original';

test('112: roomPicUrl asks Home Assistant for 512 × 512, keeps an outside link, refuses anything else', () => {
  assert.equal(roomPicUrl(HA_PIC), '/api/image/serve/abc123/512x512');
  assert.equal(roomPicUrl('/api/image/serve/abc123/512x512'), '/api/image/serve/abc123/512x512');
  assert.equal(roomPicUrl('https://example.com/room.jpg'), 'https://example.com/room.jpg');
  for (const bad of [null, '', 'javascript:alert(1)', 'data:image/png;base64,AA', 'file:///x.jpg', '/local/x.jpg']) assert.equal(roomPicUrl(bad), null, String(bad));
});

test('112: Plain by default, so an update changes nothing; only Photo is kept', () => {
  assert.equal(cleanTiles({}).roomPhoto, 'plain');
  assert.equal(cleanTiles({roomPhoto: 'photo'}).roomPhoto, 'photo');
  assert.equal(cleanTiles({roomPhoto: 'large'}).roomPhoto, 'plain');
});

test('112: with Photo, a room with a picture shows it in place of the glow; one without, and Plain, stay plain', async () => {
  const plain = TILE_VIEWS.room(withPic(await ctx(), 'living_room', HA_PIC), 'area.living_room', 'l');
  assert.doesNotMatch(plain.cls, /tt-pic/); assert.doesNotMatch(plain.body, /tt-rph/);
  const c = withPic(await ctx({tiles: {roomPhoto: 'photo'}}), 'living_room', HA_PIC);
  for (const z of ['s', 'w', 'l']) {
    const v = TILE_VIEWS.room(c, 'area.living_room', z);
    assert.match(v.cls, /\btt-pic\b/, z);
    assert.match(v.body, /<i class="tt-rph" aria-hidden="true"><img src="\/api\/image\/serve\/abc123\/512x512" alt="" loading="lazy"/, z);
    assert.match(v.body, /onerror="/, 'a broken picture removes itself');
    assert.doesNotMatch(v.body, /tt-glow/, 'the picture takes the glow’s place');
  }
  const none = TILE_VIEWS.room(withPic(c, 'office', null), 'area.office', 'l');
  assert.doesNotMatch(none.cls, /tt-pic/); assert.doesNotMatch(none.body, /tt-rph/);
});

test('112: gray follows Gray when the lights are off, only while every light in the room is off', async () => {
  const lights = c => Object.values(c.m.entities).filter(e => e.room === 'living_room' && e.kind === 'light');
  const c = withPic(await ctx({tiles: {roomPhoto: 'photo'}, roomsGray: true}), 'living_room', HA_PIC);
  assert.ok(lights(c).some(e => e.on), 'the demo Living Room has a light on');
  assert.doesNotMatch(TILE_VIEWS.room(c, 'area.living_room', 'l').cls, /tt-gray/);
  for (const e of lights(c)) c.m.entities[e.id] = {...e, on: false};
  assert.match(TILE_VIEWS.room(c, 'area.living_room', 'l').cls, /\btt-gray\b/);
  c.p = {...c.p, roomsGray: false};
  assert.doesNotMatch(TILE_VIEWS.room(c, 'area.living_room', 'l').cls, /tt-gray/);
});

test('112: a picture that failed once is not asked for again', async () => {
  const c = withPic(await ctx({tiles: {roomPhoto: 'photo'}}), 'living_room', HA_PIC);
  globalThis.pgDashBadPics = new Set(['/api/image/serve/abc123/512x512']);
  try { assert.doesNotMatch(TILE_VIEWS.room(c, 'area.living_room', 'l').body, /tt-rph/); } finally { delete globalThis.pgDashBadPics; }
});

test('112: Settings has Room tiles: Plain / Photo, and Gray when the lights are off under Photo', async () => {
  const off = tilesSettings(await ctx());
  assert.match(off, /data-act="tiles-set" data-k="roomPhoto" data-v="plain" aria-pressed="true"/);
  assert.doesNotMatch(off, /data-k="roomsGray"/);
  const on = tilesSettings(await ctx({tiles: {roomPhoto: 'photo'}}));
  assert.match(on, /data-k="roomPhoto" data-v="photo" aria-pressed="true"/);
  assert.match(on, /data-act="set" data-k="roomsGray" data-v="true"/);
});

// 109: room photos on thermostat and reading tiles, and a Room climate tile.
import {tileCardSheet} from '../src/ui/tiles.js';
import {roomReadings, RR_TEMP, RR_HUM} from '../src/core/roomclimate.js';
import {cardOf, cardExists, addChoices} from '../src/core/cardreg.js';
import {hidePatch} from '../src/core/arrange.js';

test('109: a thermostat and a room reading show their room’s picture only with Room photos: Photo', async () => {
  const plain = withPic(await ctx(), 'living_room', HA_PIC);
  assert.doesNotMatch(TILE_VIEWS.climate(plain, 'climate.downstairs', 's').body, /tt-rph/);
  assert.doesNotMatch(TILE_VIEWS.reading(plain, 'sensor.living_room_temperature', 's').body, /tt-rph/);
  const c = withPic(await ctx({tiles: {roomPhoto: 'photo'}}), 'living_room', HA_PIC);
  for (const v of [TILE_VIEWS.climate(c, 'climate.downstairs', 'w'), TILE_VIEWS.reading(c, 'sensor.living_room_temperature', 's')]) {
    assert.match(v.cls, /\btt-pic\b/); assert.match(v.body, /^<i class="tt-rph"[^>]*><img src="\/api\/image\/serve\/abc123\/512x512"/);
  }
  const up = TILE_VIEWS.climate(c, 'climate.upstairs', 'w');   // the Primary Bedroom has no picture
  assert.doesNotMatch(up.cls, /tt-pic/); assert.doesNotMatch(up.body, /tt-rph/);
});

test('109: a heating thermostat keeps its tint class and breath over the picture', async () => {
  const c = withPic(await ctx({tiles: {roomPhoto: 'photo'}}), 'living_room', HA_PIC);
  const e = c.m.entities['climate.downstairs']; c.m.entities['climate.downstairs'] = {...e, available: true, mode: 'heat', activity: 'heat', hvacAction: 'heating'};
  const v = TILE_VIEWS.climate(c, 'climate.downstairs', 's');
  assert.match(v.cls, /^tt-heat tt-pic$/); assert.ok(v.body.indexOf('tt-rph') >= 0 && v.body.indexOf('tt-rph') < v.body.indexOf('tt-breath'), 'the breath sits over the picture');
});

test('109: roomReadings lists temperature, humidity, then air quality, and leaves out what this display hides', async () => {
  const c = await ctx();
  assert.deepEqual(roomReadings(c.m, 'office').map(x => x.key), [RR_TEMP, RR_HUM, 'sensor.office_air_quality']);
  assert.equal(roomReadings(c.m, 'office')[0].sensor, 'sensor.office_temperature');
  const p = {...c.p, ...hidePatch(c.p, 'rr:office', RR_HUM, true)};
  assert.deepEqual(roomReadings(c.m, 'office', p).map(x => x.key), [RR_TEMP, 'sensor.office_air_quality']);
  assert.deepEqual(roomReadings(c.m, 'nowhere'), []);
});

test('109: Room climate is a card per room with readings, in Small, Wide and Large', async () => {
  const c = await ctx();
  assert.equal(cardOf('rr~office', c.m).id, 'roomclimate');
  assert.equal(cardExists('rr~office', c), true);
  assert.equal(cardExists('rr~nowhere', c), false);
  const g = addChoices(c).find(x => x.kind === 'Weather & climate'), office = g.cards.find(x => x.id === 'rr~office');
  assert.equal(office.sizes, 'swl'); assert.match(office.sub, /^Room climate · Temperature, Humidity, /);
});

test('109: the Room climate tile always shows its picture, the first reading large and the rest beside it', async () => {
  const c = withPic(await ctx(), 'office', HA_PIC);   // Room photos is Plain: this tile shows it anyway
  const s = TILE_VIEWS.roomclimate(c, 'rr~office', 's'), w = TILE_VIEWS.roomclimate(c, 'rr~office', 'w');
  assert.match(s.cls, /\btt-pic\b/); assert.match(s.body, /tt-rph/);
  assert.match(s.body, /<div class="tt-v num">68°<\/div>/); assert.match(s.body, /40% humidity · /);
  assert.match(w.body, /class="tt-chips tt-rr"/); assert.match(w.body, /<span class="tt-pt">40%<\/span>/); assert.match(w.body, /612 ppm/);
  assert.doesNotMatch(TILE_VIEWS.roomclimate(withPic(c, 'office', null), 'rr~office', 'w').body, /tt-rph/, 'no picture: plain');
  assert.match(TILE_VIEWS.roomclimate(c, 'rr~office', 'l').body, /class="tt-rrl"><span>.*?<span class="tt-pt">Humidity<\/span><b class="num">40%<\/b>/, 'Large: a row per reading');
  c.p = {...c.p, ...hidePatch(c.p, 'rr:office', RR_TEMP, true)};
  assert.match(TILE_VIEWS.roomclimate(c, 'rr~office', 's').body, /<div class="tt-v num">40%<\/div><div class="tt-s">Humidity<\/div>/);
  for (const k of [RR_HUM, 'sensor.office_air_quality']) c.p = {...c.p, ...hidePatch(c.p, 'rr:office', k, true)};
  assert.match(TILE_VIEWS.roomclimate(c, 'rr~office', 'w').body, /Every reading is hidden/);
});

test('109: its hold menu has History, the room, and a switch per reading; locked, no switches', async () => {
  const c = await ctx();
  c.p = {...c.p, ...hidePatch(c.p, 'rr:office', RR_HUM, true)};
  const h = tileCardSheet(c, {type: 'tile-card', id: 'rr~office'});
  assert.match(h, /<h2>Office<\/h2><span>Room climate on Home<\/span>/); assert.match(h, /data-act="tiles-open" data-id="rr~office"/); assert.match(h, /data-act="open-room" data-room="office"/);
  assert.match(h, /data-act="rr-show" data-room="office" data-id="pg.temperature" role="switch" aria-checked="true"/);
  assert.match(h, /data-act="rr-show" data-room="office" data-id="pg.humidity" role="switch" aria-checked="false"/);
  assert.match(h, /data-id="sensor.office_air_quality"/);
  assert.doesNotMatch(tileCardSheet({...c, p: {...c.p, locked: true}}, {type: 'tile-card', id: 'rr~office'}), /rr-show/);
  assert.equal(isLockedAct('rr-show'), true);
});

test('109: hidden readings survive an export and import', async () => {
  const c = await ctx();
  const p = {...c.p, ...hidePatch(c.p, 'rr:office', RR_HUM, true)};
  const has = {entity: id => !!c.m.entities[id] || !!c.m.sensors[id], area: id => !!c.m.rooms[id], device: () => true};
  const plan = planImport(readSettings(exportSettings(p)).file, c.p, has);
  assert.deepEqual(plan.profile.hidden['rr:office'], [RR_HUM]);
});

// 3.7.0, item 110: a photo on a shortcut tile, uploaded to Home Assistant; this display's own, else the household's.
import {cleanTilePhotos, tilePhotoOf, withTilePhoto, photoable, TILE_PHOTO_MAX} from '../src/core/tilephotos.js';
import {normalizeHousehold} from '../src/core/profiles.js';
import {photoRows} from '../src/ui/photorows.js';

const PH = n => `/api/image/serve/img${n}/512x512`;
test('tile photos: only shortcuts and devices, only Home Assistant pictures at 512, at most 100', () => {
  assert.ok(photoable('scene.a') && photoable('script.b') && photoable('automation.c') && photoable('input_button.d'));
  assert.ok(!photoable('sensor.a') && !photoable('lock.a') && !photoable('scene.'));
  assert.deepEqual(cleanTilePhotos({'scene.a': PH(1), 'sensor.b': PH(2), 'script.c': '/api/image/serve/x/original', 'script.d': 'https://x/y.jpg', 'script.e': 5}), {'scene.a': PH(1)});
  const many = Object.fromEntries(Array.from({length: 120}, (_, i) => [`scene.s${i}`, PH(i)]));
  assert.equal(Object.keys(cleanTilePhotos(many)).length, TILE_PHOTO_MAX);
  assert.equal(withTilePhoto(cleanTilePhotos(many), 'scene.new', PH(99)), null, 'full: refused');
  assert.equal(withTilePhoto(cleanTilePhotos(many), 'scene.s0', PH(99))['scene.s0'], PH(99), 'a change still fits');
  assert.deepEqual(withTilePhoto({'scene.a': PH(1)}, 'scene.a', null), {});
  assert.deepEqual(normalizeProfile({...defaultProfile('d'), tilePhotos: {'scene.a': PH(1), 'x': 1}}).tilePhotos, {'scene.a': PH(1)});
  assert.deepEqual(normalizeHousehold({tilePhotos: {'script.a': PH(2)}}).tilePhotos, {'script.a': PH(2)});
  assert.deepEqual(normalizeHousehold(null).tilePhotos, {});
});

test('tile photos: this display first, then every display', () => {
  assert.deepEqual(tilePhotoOf({'scene.a': PH(1)}, {'scene.a': PH(2)}, 'scene.a'), {url: PH(1), every: false});
  assert.deepEqual(tilePhotoOf({}, {'scene.a': PH(2)}, 'scene.a'), {url: PH(2), every: true});
  assert.equal(tilePhotoOf({}, {}, 'scene.a'), null);
});

test('tile photos: a scene and an automation tile draw the photo under the scrim; without one, the icon as before', async () => {
  const c = await ctx({tilePhotos: {'scene.living_room_movie_night': PH(1)}});
  const plain = await ctx();
  const v = TILE_VIEWS.scene(c, 'scene.living_room_movie_night', 'm');
  assert.match(v.cls, /tt-pic tt-shot/);
  assert.ok(v.body.includes(`src="${PH(1)}"`));
  assert.ok(!TILE_VIEWS.scene(plain, 'scene.living_room_movie_night', 'm').cls.includes('tt-pic'));
  const auto = Object.keys(c.m.entities).find(x => x.startsWith('automation.'));
  if (auto) {
    const a = TILE_VIEWS.automation({...c, tilePhotos: {[auto]: PH(3)}}, auto, 'm');
    assert.match(a.cls, /tt-auto tt-pic tt-shot/);
    assert.ok(a.body.startsWith('<i class="tt-rph"'));
  }
});

test('tile photos: the menu offers upload to admins only, and the every-display switch once there is a photo', async () => {
  const id = 'scene.living_room_movie_night', c = await ctx();
  const a = photoRows({...c, admin: true}, id);
  assert.match(a, /data-tile-photo="scene\.living_room_movie_night"/);
  assert.ok(!a.includes('tile-photo-every'), 'no switch before a photo');
  const own = {...c, p: {...c.p, tilePhotos: {[id]: PH(1)}}};
  const b = photoRows({...own, admin: true}, id);
  assert.match(b, /data-act="tile-photo-every"[^>]*aria-checked="false"/);
  assert.match(b, /tile-photo-off/);
  assert.match(photoRows({...c, admin: true, tilePhotos: {[id]: PH(2)}}, id), /aria-checked="true"/);
  const n = photoRows({...own, admin: false}, id);
  assert.ok(!n.includes('data-tile-photo') && !n.includes('tile-photo-off'));
  assert.match(n, /only an administrator can change it/);
  assert.match(photoRows({...c, admin: false}, id), /Only an administrator can add photos/);
  assert.equal(photoRows({...c, admin: true}, 'lock.front'), '');
});

// 3.7.0, item 111: lights, switches, fans and shades take a photo, and Settings → Rooms → Device tiles sizes their tiles.
import {cleanDeviceTiles, deviceTileSize} from '../src/core/tilephotos.js';
import {roomTiles, deviceTiles} from '../src/ui/home.js';
import {roomSheet} from '../src/ui/sheets.js';
import {menuAll} from './am-pages.js';

test('device tiles: Round by default since 3.7.1, and once for displays saved before, unless on Photo', () => {
  assert.equal(normalizeProfile({id: 'a'}).deviceTiles, 'smallphoto');
  for (const v of ['auto', 'large', 'small', 'smallphoto']) assert.equal(normalizeProfile({id: 'a', deviceTiles: v}).deviceTiles, 'smallphoto', v);
  assert.equal(normalizeProfile({id: 'a', deviceTiles: 'photo'}).deviceTiles, 'photo');
  assert.equal(normalizeProfile({id: 'a', deviceTiles: 'large', roomsV: 1}).deviceTiles, 'large', 'chosen since: stays');
  assert.equal(normalizeProfile({id: 'a', deviceTiles: 'auto', roomsV: 1}).deviceTiles, 'auto');
  assert.equal(normalizeProfile({id: 'a', roomsV: 1}).deviceTiles, 'large', 'from before 3.7.0: as cleanDeviceTiles reads it');
  assert.equal(normalizeProfile({id: 'a', deviceTiles: 'giant', roomsV: 1}).deviceTiles, 'large');
  assert.equal(normalizeProfile({...defaultProfile('a')}).deviceTiles, 'smallphoto');
  assert.equal(cleanDeviceTiles(undefined, 'short'), 'small');
  for (const [l, z] of [['phone', 'small'], ['mini', 'small'], ['wide', 'large'], ['compact', 'large'], [undefined, 'large']]) assert.equal(deviceTileSize({deviceTiles: 'auto'}, l), z, String(l));
  assert.equal(deviceTileSize({deviceTiles: 'photo'}, 'phone'), 'photo', 'a choice wins over the screen');
});

test('device tiles: Photo puts the photo behind, Small with photos round in the icon, Large and Small none', async () => {
  const photos = {'light.living_room_ceiling': PH(1), 'fan.living_room_fan': PH(2), 'cover.living_room_shades': PH(3)};
  const html = async (deviceTiles, layout = 'wide') => { const c = await ctx({homeStyle: 'classic', deviceTiles, tilePhotos: photos}); return roomTiles({...c, layout: {name: layout}}, 'living_room').join(''); };
  const photo = await html('photo');
  assert.match(photo, /class="tile lt on [^"]* ph"[^>]*data-tile="light.living_room_ceiling"/);
  assert.match(photo, /<i class="tph" aria-hidden="true"><img src="\/api\/image\/serve\/img1\/512x512"/);
  assert.match(photo, /class="tile fan  [^"]*ph ph-off"/, 'a fan that is off: its photo in gray');
  assert.ok(!/light\.living_room_floor_lamp"[^>]*>[^]*?<i class="tph"/.test(photo.split('data-tile="light.living_room_floor_lamp"')[1]?.split('</button>')[0] || ''), 'no photo: the large tile as before');
  const round = await html('smallphoto');
  assert.match(round, /<span class="ic">[^]*?<i class="tph-r" aria-hidden="true"><img src="\/api\/image\/serve\/img1\/512x512"/);
  assert.ok(!round.includes('class="tph"'));
  for (const z of ['large', 'small']) assert.ok(!(await html(z)).includes('<img'), z);
  assert.ok(!(await html('auto', 'phone')).includes('<img'), 'Auto on a phone is Small, without photos');
  const c = await ctx({homeStyle: 'classic', deviceTiles: 'small'});
  assert.equal(deviceTiles({...c, layout: {name: 'wide'}}).cls, ' dt-s');
  assert.equal(deviceTiles({...c, p: {...c.p, deviceTiles: 'auto'}, layout: {name: 'mini'}}).cls, ' dt-s');
  assert.equal(deviceTiles({...c, p: {...c.p, deviceTiles: 'auto'}, layout: {name: 'wide'}}).cls, '');
  assert.match(roomSheet({...c, layout: {name: 'wide'}}, 'living_room'), /<div class="room-panel" data-tiles="short">[^]*<div class="tiles dt-s"/);
});

test('device tiles: a picture that failed once is not asked for again, and the tile is plain', async () => {
  const c = await ctx({homeStyle: 'classic', deviceTiles: 'photo', tilePhotos: {'light.living_room_ceiling': PH(1)}});
  globalThis.pgDashBadPics = new Set([PH(1)]);
  try { assert.ok(!roomTiles({...c, layout: {name: 'wide'}}, 'living_room').join('').includes('<img')); } finally { delete globalThis.pgDashBadPics; }
});

test('device tiles: the hold menu of a light, fan, switch or shade has the photo rows; not a lock, not while locked', async () => {
  const c = await ctx({homeStyle: 'classic'}), a = {...c, admin: true, layout: {name: 'wide'}};
  const menu = (x, id, sec = 'room:living_room') => menuAll(x, {id, section: sec, haName: id});   // 4.1.0: photos are on the Appearance page
  for (const id of ['light.living_room_ceiling', 'fan.living_room_fan', 'cover.living_room_shades']) assert.match(menu(a, id), new RegExp(`data-tile-photo="${id.replace('.', '\\.')}"`), id);
  const lock = Object.keys(c.m.entities).find(x => x.startsWith('lock.'));
  assert.ok(!menu(a, lock, 'security').includes('data-tile-photo'));
  assert.ok(!menu({...a, p: {...a.p, locked: true}}, 'light.living_room_ceiling').includes('data-tile-photo'));
  assert.match(menu({...a, admin: false}, 'light.living_room_ceiling'), /Only an administrator can add photos/);
});

test('device tiles: on Tile Home a light, fan and shade show their photo, gray while off or closed', async () => {
  const c = await ctx({tilePhotos: {'light.living_room_ceiling': PH(1), 'light.living_room_reading_lamp': PH(2), 'cover.living_room_shades': PH(3)}});
  const on = TILE_VIEWS.light(c, 'light.living_room_ceiling', 's'), off = TILE_VIEWS.light(c, 'light.living_room_reading_lamp', 's');
  assert.match(on.cls, /tt-pic tt-shot$/);
  assert.match(off.cls, /tt-pic tt-shot tt-gray$/);
  assert.ok(on.body.startsWith('<i class="tt-rph"'));
  assert.match(TILE_VIEWS.shade(c, 'cover.living_room_shades', 's').cls, /tt-pic tt-shot$/);
  assert.ok(!TILE_VIEWS.light(c, 'light.living_room_floor_lamp', 's').cls.includes('tt-pic'));
});

test('115: a new display is asked Auto, Dark or Light after its room; synced, upgraded and edited displays are not', async () => {
  const {startSetup, setupSteps, setupPick, setupPatch} = await import('../src/core/device.js');
  const {defaultProfile} = await import('../src/core/profiles.js');
  const {renderSetup} = await import('../src/ui/setup.js');
  const rooms = {den: {name: 'Den'}}, m = {rooms, floors: [], unassignedRooms: ['den']};
  let s = {...startSetup(defaultProfile('d'), {rooms}), deviceName: 'Den tablet', step: 'os'};
  s = ['android', 'tablet', 'medium', 'den'].reduce(setupPick, s);
  assert.equal(s.step, 'look');
  const html = renderSetup(s, {m});
  assert.match(html, /How should it look\?[\s\S]*Settings → Appearance[\s\S]*Auto[\s\S]*Light by day, dark at night[\s\S]*Dark[\s\S]*Light/);
  assert.match(html, /data-act="setup-next" disabled/, 'an answer is needed');
  s = setupPick(s, 'dark');
  assert.equal(s.step, 'photos', 'then room photos (3.7.5)');
  assert.equal(setupPatch(s).theme, 'dark');
  assert.equal(setupPatch({...s, look: 'purple'}).theme, undefined, 'only Auto, Dark or Light');
  const used = {...defaultProfile('d'), os: 'android', deviceType: 'tablet', deviceSize: 'medium', room: 'den', seen: 'x', preset: 'house'};
  assert.ok(!setupSteps(startSetup(used, {rooms})).includes('look'), 'upgrade');
  assert.ok(!setupSteps(startSetup(used, {rooms, edit: true})).includes('look'), 'from Settings');
  assert.ok(!setupSteps({...startSetup(defaultProfile('d'), {rooms, others: [{id: 'x'}]}), start: 'sync'}).includes('look'), 'synced: the other display\'s look');
  assert.equal(setupPatch({...s, edit: true}).theme, undefined);
  const idx = (await import('node:fs')).readFileSync(new URL('../src/index.js', import.meta.url), 'utf8');
  assert.match(idx, /modeNow\(this\._setup\?\.look \|\| p\.theme/, 'the answer shows while setup is open');
});

// 3.0: the Tiles Home. Every card PG Dash has can be a tile; edits keep what someone chose; watching and Got it; Classic unchanged.
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import {demoHouse} from '../demo/house.js';
import {mockHomeAssistant} from '../demo/mock-ha.js';
import {buildModel} from '../src/core/model.js';
import {loadRegistries} from '../src/core/hass.js';
import {defaultProfile, normalizeProfile, PAGES, normalizeHousehold} from '../src/core/profiles.js';
import {exportSettings, readSettings, planImport} from '../src/core/transfer.js';
import {isLockedAct} from '../src/core/lock.js';
import {HOME_CARD_INFO} from '../src/ui/cards.js';
import {CARD_REG, HOME_CARD_TILES, PAGE_TILES, PLAIN_CARD, cardOf, cardById, cardSizes, addChoices, startScreens} from '../src/core/cardreg.js';
import {cleanTiles, tilesOn, tileLayout, screensFor, tilesPatch, TILE_EDITS} from '../src/core/tileset.js';
import {packTiles, shownTiles} from '../src/core/tiles.js';
import {watchingNow, watchClearPatch} from '../src/core/watching.js';
import {TILE_VIEWS, tileHtml, renderTiles, tilesNow, tilesSettings, tileAddSheet, classicAddSheet, tilePopSheet, upcomingAlarms} from '../src/ui/tiles.js';
import {shownGames} from '../src/core/sports.js';
import {homeTimers} from '../src/ui/timers.js';
import {menuSheet} from '../src/ui/sheets.js';

const INDEX = fs.readFileSync(new URL('../src/index.js', import.meta.url), 'utf8');
const T0 = new Date(2026, 11, 21, 18, 0);
const prof = o => normalizeProfile({...defaultProfile('d'), room: 'living_room', ...o});
const LAYOUTS = {s: {name: 'wide', width: 1133, height: 744}, m: {name: 'wide', width: 1280, height: 800}, up: {name: 'portrait', width: 800, height: 1280}, xl: {name: 'wide', width: 1920, height: 1080}};

let house;
async function demo() {
  if (house) return house;
  const ha = mockHomeAssistant(demoHouse(T0), {clock: () => +T0, later: () => {}});
  const reg = await loadRegistries(ha.hass.connection);
  house = {states: ha.hass.states, m: buildModel({states: ha.hass.states, ...reg})};
  return house;
}
const ctxOf = (h, p, layout = LAYOUTS.m, more = {}) => ({m: h.m, p, states: h.states, now: T0, use24: false, arrange: null, events: [], issues: [], timers: [],
  alerts: {count: 0}, mic: {status: 'none'}, hassUrl: u => u, layout, weather: {entity: {id: 'weather.home', state: 'sunny', temperature: 61}, hi: 66, lo: 48}, kioskName: null, watchCleared: {}, ...more});

test('every page, every Home card and every kind of device has a tile', async () => {
  for (const [id] of PAGES) if (id !== 'settings') assert.ok(cardById(PAGE_TILES[id]), `the ${id} page has a card`);
  for (const id of Object.keys(HOME_CARD_INFO)) assert.ok(cardById(HOME_CARD_TILES[id]), `Home's ${id} card has a tile`);
  for (const c of [...CARD_REG, PLAIN_CARD]) assert.ok(TILE_VIEWS[c.id], `${c.id} is drawn`);
  const h = await demo();
  for (const id of Object.keys(h.m.entities)) assert.ok(cardOf(id, h.m), `${id} can be a tile`);
});

test('what a tile opens and its hold menu are ones PG Dash already has', () => {
  for (const c of [...CARD_REG, PLAIN_CARD]) {
    assert.ok(INDEX.includes(`case '${c.open}'`), `${c.id} opens ${c.open}`);
    assert.ok(INDEX.includes(`'${c.menu}'`), `${c.id}'s menu ${c.menu}`);
  }
});

test('every card the Add panel offers draws at each of its sizes, at every screen size, without a blank', async () => {
  const h = await demo();
  for (const layout of Object.values(LAYOUTS)) {
    const ctx = ctxOf(h, prof({homeStyle: 'tiles'}), layout);
    const groups = addChoices(ctx);
    assert.ok(groups.length >= 10, 'the demo house has most kinds');
    for (const g of groups) for (const x of g.cards) for (const size of x.sizes) {
      const html = tileHtml(ctx, {card: x.id, size}, '0:0');
      assert.match(html, /class="card tt /, `${x.id} at ${size}`);
      assert.doesNotMatch(html, /undefined|NaN|\[object/, `${x.id} at ${size}`);
    }
  }
});

test('a starting point fits each screen, and is built from what the house has', async () => {
  const h = await demo();
  for (const layout of Object.values(LAYOUTS)) for (const how of ['one', 'three']) {
    const ctx = ctxOf(h, prof({homeStyle: 'tiles'}), layout), {grid, cls} = tileLayout(layout, 'side');
    const sc = startScreens(ctx, how, cls, grid);
    assert.equal(sc.length, how === 'one' ? 1 : 3);
    for (const s of sc) {
      assert.ok(s.items.length, `${s.name} has tiles`);
      assert.ok(packTiles(s.items.map(x => [x.card, x.size]), grid), `${s.name} fits ${layout.width}×${layout.height}`);
      for (const x of s.items) assert.ok(cardOf(x.card, h.m), x.card);
    }
  }
  const bare = ctxOf({m: buildModel({areas: [], entities: [], states: {}}), states: {}}, prof({homeStyle: 'tiles'}));
  assert.deepEqual(startScreens(bare, 'one', 'm', tileLayout(LAYOUTS.m, 'side').grid)[0].items.map(x => x.card).slice(0, 1), ['clock'], 'an empty house still has its clock');
});

test('Tiles only where it fits; a display too small for it draws Classic and keeps its Tiles setup', () => {
  const p = prof({homeStyle: 'tiles', tiles: {sets: {m: [{id: 'a', name: 'Main', items: [{card: 'clock', size: 'l'}]}]}}});
  assert.equal(tilesOn(p, LAYOUTS.m), true);
  assert.equal(tilesOn(p, {name: 'compact', width: 960, height: 480}), false);
  assert.equal(tilesOn(p, {name: 'phone', width: 412, height: 892}), false);
  assert.equal(tilesOn(prof({}), LAYOUTS.m), false, 'Classic is the default');
  assert.equal(prof({}).homeStyle, 'classic');
  assert.equal(prof({homeStyle: 'grid'}).homeStyle, 'classic');
  const back = prof({...p, homeStyle: 'classic'});
  assert.deepEqual(prof({...back, homeStyle: 'tiles'}).tiles.sets.m, p.tiles.sets.m, 'Tiles → Classic → Tiles loses nothing');
});

test('each screen size keeps its own arrangement; the nearest one stands in until it has one', () => {
  const one = [{id: 'a', name: 'Main', items: [{card: 'clock', size: 'l'}]}];
  const t = cleanTiles({sets: {m: one}});
  assert.deepEqual(screensFor(t, 'm'), one);
  assert.deepEqual(screensFor(t, 's'), one, 'nearest larger, while s has none');
  assert.deepEqual(screensFor(t, 'xl'), one, 'nearest smaller');
  assert.equal(screensFor(cleanTiles(null), 'm'), null);
  const p = prof({tiles: {sets: {m: one}}}), next = tilesPatch(p, 'xl', [{id: 'b', name: 'Big', items: []}]);
  assert.deepEqual(next.tiles.sets.m, one, 'another size is left alone');
});

test('the saved tiles are cleaned: junk is dropped, limits hold, and old or broken values fall back', () => {
  const t = cleanTiles({sets: {m: [{name: 'A', items: [{card: 'clock', size: 'q'}, {card: 5}, null, {card: 'light.x', size: 'w', keep: 1}]}, ...Array(9).fill({name: 'X', items: []})], zz: []},
    space: 'huge', dim: 'diagonal', fx: 'loud', urgent: 'yes', start: 'nine', seen: 'clock'});
  assert.equal(t.sets.m.length, 5, 'five screens at most');
  assert.deepEqual(t.sets.m[0].items.map(x => x.card), ['clock', 'light.x']);
  assert.equal(t.sets.m[0].items[1].keep, true);
  assert.equal(t.sets.zz, undefined);
  assert.equal(t.space, 'standard'); assert.equal(cleanTiles({space: 'more'}).space, 'standard', 'the earlier names are Standard'); assert.equal(t.dim, 'side'); assert.equal(t.fx, 'full'); assert.equal(t.urgent, true); assert.equal(t.start, 'three');
  assert.deepEqual(cleanTiles('nonsense').sets, {});
});

test('editing tiles: add, size, keep, move within and across screens, remove; screens are added, named, moved and removed', () => {
  let sc = [{id: 'a', name: 'Main', items: [{card: 'clock', size: 'l'}, {card: 'weather', size: 's'}]}, {id: 'b', name: 'House', items: []}];
  sc = TILE_EDITS.add(sc, {screen: 0, card: 'light.desk', size: 's'});
  assert.deepEqual(sc[0].items.at(-1), {card: 'light.desk', size: 's', keep: true}, 'a card someone adds is always shown');
  sc = TILE_EDITS.add(sc, {screen: 0, card: 'light.desk', size: 'w'});
  assert.equal(sc[0].items.filter(x => x.card === 'light.desk').length, 1, 'never twice on a screen');
  sc = TILE_EDITS.add(sc, {screen: 0, card: 'lock.front', size: 's', swap: 1});
  assert.deepEqual(sc[0].items.map(x => x.card), ['clock', 'lock.front', 'light.desk'], 'Replace puts it where the other was');
  sc = TILE_EDITS.size(sc, {screen: 0, i: 2, size: 's'});
  sc = TILE_EDITS.keep(sc, {screen: 0, i: 2, keep: false});
  assert.deepEqual(sc[0].items[2], {card: 'light.desk', size: 's'});
  sc = TILE_EDITS.move(sc, {screen: 0, i: 2, by: -1});
  assert.deepEqual(sc[0].items.map(x => x.card), ['clock', 'light.desk', 'lock.front']);
  sc = TILE_EDITS.move(sc, {screen: 0, i: 1, to: 1});
  assert.deepEqual(sc[1].items.map(x => x.card), ['light.desk']);
  sc = TILE_EDITS.remove(sc, {screen: 0, i: 1});
  assert.deepEqual(sc[0].items.map(x => x.card), ['clock']);
  for (let k = 0; k < 6; k++) sc = TILE_EDITS.addScreen(sc);
  assert.equal(sc.length, 5, 'five screens at most');
  sc = TILE_EDITS.renameScreen(sc, {screen: 2, name: '  Upstairs  '});
  assert.equal(sc[2].name, 'Upstairs');
  sc = TILE_EDITS.moveScreen(sc, {screen: 2, by: -1});
  assert.equal(sc[1].name, 'Upstairs');
  while (sc.length > 1) sc = TILE_EDITS.removeScreen(sc, {screen: sc.length - 1});
  assert.equal(TILE_EDITS.removeScreen(sc, {screen: 0}).length, 1, 'the last screen stays');
});

test('an open door comes forward over a tile nobody chose, never over one someone added', () => {
  const grid = {cols: 4, rows: 2, most: 8}, full = [['clock', 'l'], ['a', 's'], ['b', 's'], ['c', 's'], ['d', 's']];
  assert.equal(shownTiles(full, ['door'], grid, () => null).tiles.at(-1).id, 'door');
  const kept = full.map(x => [...x, true]);
  const r = shownTiles(kept, ['door'], grid, () => null);
  assert.ok(!r.tiles.some(t => t.id === 'door'));
  assert.deepEqual(r.waiting, ['door'], 'it waits beside the screen names instead');
});

test('a starting point marks nothing Always show, so alerts have somewhere to go', async () => {
  const h = await demo(), ctx = ctxOf(h, prof({homeStyle: 'tiles'}));
  const {grid, cls} = tileLayout(LAYOUTS.m, 'side');
  assert.ok(startScreens(ctx, 'three', cls, grid).every(s => s.items.every(x => !x.keep)));
});

test('watching: a running washer is a countdown, a finished one is Done until Got it, on every display, and the next load shows again', () => {
  const m = {laundry: [{id: 'dev1', name: 'Washer', kind: 'washer', status: 'sensor.washer', phase: 'finished', since: +T0 - 600e3}], entities: {}};
  const ctx = (o = {}) => ({m, p: prof({}), now: T0, timers: [], watchCleared: {}, ...o});
  const [w] = watchingNow(ctx());
  assert.equal(w.state, 'done'); assert.equal(w.card, 'wash.dev1'); assert.equal(w.sub, '10 min ago');
  const household = normalizeHousehold({});
  const patch = watchClearPatch(household, w);
  const cleared = normalizeHousehold({...household, ...patch}).watchCleared;
  assert.deepEqual(watchingNow(ctx({watchCleared: cleared})), [], 'Got it clears it');
  m.laundry[0].since = +T0 - 60e3;
  assert.equal(watchingNow(ctx({watchCleared: cleared}))[0]?.state, 'done', 'a new cycle shows again');
  m.laundry[0] = {...m.laundry[0], phase: 'running', endsAt: +T0 + 20 * 60e3};
  const run = watchingNow(ctx())[0];
  assert.equal(run.state, 'running'); assert.equal(run.endsAt, +T0 + 20 * 60e3);
  assert.deepEqual(watchingNow(ctx({p: prof({watch: ['other']})})), [], 'a display can leave it out');
});

test('Classic’s clock card shows the same countdowns and Done chip, phones included', () => {
  const m = {laundry: [{id: 'd1', name: 'Washer', kind: 'washer', status: 'sensor.w', phase: 'running', endsAt: +T0 + 30 * 60e3}, {id: 'd2', name: 'Dryer', kind: 'dryer', status: 'sensor.d', phase: 'finished', since: +T0 - 60e3}], entities: {}};
  const ctx = layout => ({m, p: prof({}), now: T0, timers: [], watchCleared: {}, states: {}, layout: {name: layout}});
  for (const l of ['wide', 'phone', 'mini']) {
    const html = homeTimers(ctx(l), {button: l !== 'phone'});
    assert.match(html, /data-act="laundry-open" data-id="sensor\.w"[^>]*>[^]*?data-end="\d+"/, l);
    assert.match(html, /data-act="watch-got" data-id="wash\.d2"[^]*?Dryer done/, l);
  }
  assert.equal(homeTimers({...ctx('wide'), m: {laundry: [], entities: {}}}, {button: false}), '', 'nothing running: no room taken');
});

test('the Tiles Home draws its screens, names and waiting pills; Settings offers it only where it fits', async () => {
  const h = await demo(), p = prof({homeStyle: 'tiles'});
  const html = renderTiles(ctxOf(h, p));
  assert.match(html, /class="view tiles-home"/);
  assert.equal((html.match(/class="tt-page"/g) || []).length, 3, 'three screens to start');
  assert.match(html, /data-act="tiles-screen" data-v="1"/);
  assert.match(tilesSettings(ctxOf(h, p)), /data-k="homeStyle" data-v="tiles"/);
  assert.match(tilesSettings(ctxOf(h, prof({}), {name: 'compact', width: 960, height: 480})), /Tiles needs a larger screen/);
  assert.match(tileAddSheet(ctxOf(h, p), {screen: 0, q: ''}), /data-act="tile-add-kind"/);
  assert.match(classicAddSheet(ctxOf(h, prof({})), [['camera', 'Camera', 'camera']]), /data-act="unhide-item"/);
  assert.match(tilesNow(ctxOf(h, p)).cls, /^[sml]|xl$/);
});

test('Tiles travels in an export, and its edits are locked with the interface', () => {
  const p = prof({homeStyle: 'tiles', tiles: {sets: {m: [{id: 'a', name: 'Main', items: [{card: 'clock', size: 'l', keep: true}]}]}, fx: 'calm'}, watch: ['dev1']});
  const {file} = readSettings(exportSettings(p));
  const next = normalizeProfile(planImport(file, prof({}), {area: () => true, entity: () => true}).profile);
  assert.equal(next.homeStyle, 'tiles');
  assert.deepEqual(next.tiles.sets.m, p.tiles.sets.m);
  assert.equal(next.tiles.fx, 'calm');
  assert.deepEqual(next.watch, ['dev1']);
  for (const a of ['tile-size', 'tile-move', 'tile-keep', 'tile-remove', 'tile-arrange', 'tile-add', 'tile-add-do', 'classic-add', 'tiles-set', 'tiles-start', 'tiles-screen-add', 'tiles-screen-remove', 'tiles-screen-move', 'tiles-screen-name']) assert.ok(isLockedAct(a), a);
  for (const a of ['tiles-open', 'tiles-screen', 'watch-got']) assert.ok(!isLockedAct(a), `${a} is for everyone`);
});

test('every tile has a tap and a hold: a tap is the basic control, a hold has the rest', async () => {
  const h = await demo(), ctx = ctxOf(h, prof({homeStyle: 'tiles'}));
  for (const g of addChoices(ctx)) for (const x of g.cards) {
    const html = tileHtml(ctx, {card: x.id, size: x.sizes[0]}, '0:0'), tag = html.slice(0, html.indexOf('>'));
    assert.match(tag, /data-tile=|data-act="[a-z-]+"/, `${x.id} has a tap`);
    assert.match(tag, /data-tile=|data-hold=/, `${x.id} has a hold`);
    assert.doesNotMatch(tag, /data-act="[a-z-]+" data-id=""/, `${x.id}'s tap names what it opens`);
  }
});

test('taps: a lock locks or asks first, a garage opens its panel, Outside its forecast, a game the one shown, a car its card', async () => {
  const h = await demo(), ctx = ctxOf(h, prof({homeStyle: 'tiles'})), tag = id => { const s = tileHtml(ctx, {card: id, size: 's'}, '0:0'); return s.slice(0, s.indexOf('>')); };
  const locks = Object.values(h.m.entities).filter(e => e.kind === 'lock' && e.available);
  for (const e of locks) assert.match(tag(e.id), e.locked ? /data-act="ask-unlock"/ : /data-act="lock"/, e.id);
  const off = {...ctx, m: {...h.m, entities: {...h.m.entities, [locks[0].id]: {...locks[0], available: false}}}};
  assert.match(tileHtml(off, {card: locks[0].id, size: 's'}, '0:0'), /data-act="state-history"/, 'a lock that isn’t answering only shows its history');
  const garage = Object.values(h.m.entities).find(e => e.kind === 'cover' && e.deviceClass === 'garage');
  assert.match(tag(garage.id), /data-tile="cover\./, 'the device tile: a tap opens its panel, which asks before opening');
  assert.doesNotMatch(tag(garage.id), /data-act=/);
  assert.match(tag('weather'), /data-act="weather" data-id="weather\.home"/);
  const shown = shownGames(h.states, ctx.p, ctx.now)[0];
  assert.match(tag('sports'), new RegExp(`data-act="team-open" data-id="${shown.id.replace('.', '\\.')}"`));
  assert.match(tag(`car.${h.m.cars[0].id}`), /data-act="tiles-open"/);
  assert.match(tilePopSheet(ctx, {id: `car.${h.m.cars[0].id}`}), /car-photo/, 'the car’s card, as on Vehicles');
  assert.match(tileHtml(ctx, {card: `car.${h.m.cars[0].id}`, size: 's'}, '0:0'), /tt-carpic faint/, 'a small car tile keeps the car, faded');
});

test('a hold on a tile sinks once, smoothly, and a live camera can be held', async () => {
  const {TILE_CSS} = await import('../src/ui/tile-styles.js');
  assert.doesNotMatch(TILE_CSS, /\.tt:active|\.tt\{[^}]*transition:transform/, 'only _sink moves a held tile: a press style too made it pulse');
  assert.match(TILE_CSS, /\.tt-cam \.cam-stream::after\{[^}]*pointer-events:auto/, 'a clear layer over the live player takes the finger');
  assert.doesNotMatch(TILE_CSS, /\$\{T[HT]\}/, 'no unfilled selectors');
  assert.doesNotMatch(TILE_CSS, /\.tiles-home\[data-[a-z]+=[a-z]+\] :is\(\.tiles-home/, 'a Home option never looks for Home inside Home');
});

test('a tile’s hold has what Classic offers where the thing lives: Live view, Change, sensor history', async () => {
  const h = await demo(), ctx = ctxOf(h, prof({homeStyle: 'tiles'})), menu = (id, tile = '0:1') => menuSheet(ctx, {id, section: null, tile, haName: id});
  const cam = menu('camera.backyard');
  assert.match(cam, /data-act="cam-live"/, 'Live view or snapshot, as on Security');
  assert.match(cam, /data-act="tile-change" data-v="0:1"[^>]*>[\s\S]*?Change camera/);
  const sp = menu('media_player.kitchen_speaker');
  assert.match(sp, /Change speaker or TV/); assert.doesNotMatch(sp, /home-player-toggle/, 'Classic’s Show on Home means nothing on Tiles');
  assert.match(menu('area.living_room'), /data-act="sensor-history"/);
  assert.doesNotMatch(menuSheet(ctx, {id: 'camera.backyard', section: null, haName: 'x'}), /tile-change/, 'not held on a tile: as before');
  const sc = [{id: 'a', name: 'Main', items: [{card: 'clock', size: 'l'}, {card: 'camera.backyard', size: 'w', keep: true}, {card: 'camera.driveway', size: 's'}]}];
  assert.deepEqual(TILE_EDITS.change(sc, {screen: 0, i: 1, card: 'camera.front_porch'})[0].items[1], {card: 'camera.front_porch', size: 'w', keep: true}, 'same place, size and Always show');
  assert.deepEqual(TILE_EDITS.change(sc, {screen: 0, i: 1, card: 'camera.driveway'}), sc, 'never two of one');
  assert.ok(INDEX.includes("case 'tile-change'") && INDEX.includes("case 'tile-change-do'"));
});

test('a speaker’s tile: a slide turns the volume, its cover soft behind it; the clock shows the alarms coming', async () => {
  const h = await demo(), ctx = ctxOf(h, prof({homeStyle: 'tiles'})), id = 'media_player.kitchen_speaker';
  const v = TILE_VIEWS.player(ctx, id, 'w');
  assert.match(v.cls, /canvol/); assert.match(v.body, /<canvas class="tt-blur"[^>]*data-blur=/); assert.match(v.body, /class="tt-vol"/);
  assert.match(TILE_VIEWS.player({...ctx, volShow: {id}}, id, 'w').body, /class="tt-vol on"/, 'shown a moment after the slide');
  assert.ok(INDEX.includes('_volSlide(g, ev)') && /volumeStepCalls\(V\.e, up\)/.test(INDEX), 'a slider where it has one, else up and down');
  const later = new Date(+T0 + 3600e3).toISOString(), states = {...h.states, 'sensor.kids_tablet_next_alarm': {state: later, attributes: {friendly_name: 'Kids Tablet Next alarm', device_class: 'timestamp'}}};
  const al = upcomingAlarms({...ctx, states});
  assert.equal(al[0].name, 'Kids Tablet'); assert.ok(al.every((a, i) => !i || al[i - 1].at <= a.at), 'soonest first');
  assert.match(TILE_VIEWS.clock({...ctx, states}, 'clock', 'l').body, /tt-al[\s\S]*Kids Tablet/);
  assert.equal(upcomingAlarms({...ctx, p: {...ctx.p, alarm: 'off'}, states}), null, 'Alarm clock off: none');
  const {TILE_CSS} = await import('../src/ui/tile-styles.js'), {CSS} = await import('../src/ui/styles.js');
  assert.match(TILE_CSS, /\.tt\.wiggle\{[^}]*animation:wig-s/, 'tiles being arranged wiggle');
  assert.match(CSS, /\.wiggle\.by-grip\{animation-name:wig-s\}/, 'and so do rows moved by their grip');
});

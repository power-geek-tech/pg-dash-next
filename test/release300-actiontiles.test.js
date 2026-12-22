// 3.0: scenes, scripts and automations as Tiles Home cards. A scene or script runs at a tap and draws its own icon behind its name;
// an automation switches on or off at a tap.
import test from 'node:test';
import assert from 'node:assert/strict';
import {demoHouse} from '../demo/house.js';
import {mockHomeAssistant} from '../demo/mock-ha.js';
import {buildModel} from '../src/core/model.js';
import {loadRegistries} from '../src/core/hass.js';
import {defaultProfile, normalizeProfile} from '../src/core/profiles.js';
import {cardOf, addChoices, cardExists} from '../src/core/cardreg.js';
import {tapCalls, helperChange} from '../src/core/actions.js';
import {tileHtml, tilePopSheet} from '../src/ui/tiles.js';
import {menuSheet} from '../src/ui/sheets.js';

const T0 = new Date(2026, 11, 21, 18, 0);
async function demo() {
  const ha = mockHomeAssistant(demoHouse(T0), {clock: () => +T0, later: () => {}});
  const reg = await loadRegistries(ha.hass.connection);
  return {states: ha.hass.states, m: buildModel({states: ha.hass.states, ...reg})};
}
const ctxOf = h => ({m: h.m, p: normalizeProfile({...defaultProfile('d'), room: 'living_room', homeStyle: 'tiles'}), states: h.states, now: T0, use24: false, arrange: null,
  events: [], issues: [], timers: [], alerts: {count: 0}, mic: {status: 'none'}, hassUrl: u => u, layout: {name: 'wide', width: 1280, height: 800}, weather: null, kioskName: null, watchCleared: {}});

test('scenes, scripts and automations each have their own group in Add a card', async () => {
  const h = await demo(), groups = addChoices(ctxOf(h)), ids = kind => (groups.find(x => x.kind === kind)?.cards || []).map(c => c.id);
  assert.deepEqual(ids('Scenes').filter(x => !x.startsWith('scene.')), [], 'scenes alone');
  assert.ok(ids('Scenes').includes('scene.living_room_movie_night'));
  assert.deepEqual(ids('Scripts').filter(x => !x.startsWith('script.')), [], 'scripts alone');
  assert.ok(ids('Scripts').includes('script.good_night'));
  assert.deepEqual(ids('Automations').sort(), ['automation.porch_lights_at_sunset', 'automation.vacation_mode']);
  for (const k of ['Scenes', 'Scripts', 'Automations']) assert.ok(!ids(k).includes('input_boolean.guest_mode'), `toggles stay shortcuts, not ${k}`);
  assert.equal(cardOf('script.good_night', h.m).id, 'script');
  assert.equal(cardOf('scene.living_room_bright', h.m).id, 'scene');
  assert.equal(cardOf('automation.vacation_mode', h.m).id, 'automation');
  const g = {cards: groups.flatMap(x => x.cards)};
  assert.match(g.cards.find(c => c.id === 'script.good_night').sub, /^Script/);
  assert.match(g.cards.find(c => c.id === 'automation.vacation_mode').sub, /^Automation/, 'found by searching for automation');
});

test('a scene or script tile runs at a tap, holds for its menu, and has its icon behind it', async () => {
  const h = await demo(), ctx = ctxOf(h);
  for (const id of ['script.good_night', 'scene.living_room_movie_night']) {
    const html = tileHtml(ctx, {card: id, size: 's'}, '0:0');
    assert.match(html, new RegExp(`data-act="run" data-id="${id.replace('.', '\\.')}"`), id);
    assert.match(html, new RegExp(`data-hold="${id.replace('.', '\\.')}"`));
    assert.match(html, /class="tt-bgic"/);
    assert.doesNotMatch(html, /data-tile=/, 'never a slider');
  }
  assert.ok(cardExists('script.good_night', ctx));
  const running = {...ctx, m: {...h.m, entities: {...h.m.entities, 'script.good_night': {...h.m.entities['script.good_night'], state: 'on'}}}};
  assert.match(tileHtml(running, {card: 'script.good_night', size: 'w'}, '0:0'), /tt-act on[^]*Running/);
});

test('an automation tile switches it on or off', async () => {
  const h = await demo(), ctx = ctxOf(h), e = h.m.entities['automation.porch_lights_at_sunset'];
  assert.equal(e.kind, 'automation');
  assert.equal(e.on, true);
  assert.deepEqual(tapCalls(e).map(c => [c.domain, c.service]), [['automation', 'toggle']]);
  const html = tileHtml(ctx, {card: e.id, size: 's'}, '0:0');
  assert.match(html, /data-tile="automation\.porch_lights_at_sunset"/);
  assert.match(html, /tt-plain onoff on/);
  assert.match(tileHtml(ctx, {card: 'automation.vacation_mode', size: 's'}, '0:0'), /<div class="tt-s">Off<\/div>/);
  assert.ok(menuSheet(ctx, {id: e.id, section: null, tile: '0:0', haName: e.id}).length > 0, 'its hold menu opens');
  assert.equal(tapCalls({...e, available: false}).length, 0);
});

test('automations stay off every other page', async () => {
  const h = await demo();
  assert.ok(!h.m.shortcuts.includes('automation.vacation_mode'));
  for (const r of Object.values(h.m.rooms)) for (const k of ['lights', 'items', 'scenes']) assert.ok(!(r[k] || []).some(id => id.startsWith('automation.')), `${r.id} ${k}`);
});

test('helpers have their own group in Add a card', async () => {
  const h = await demo(), g = addChoices(ctxOf(h)).find(x => x.kind === 'Helpers');
  const ids = g.cards.map(c => c.id);
  for (const id of ['input_boolean.guest_mode', 'input_button.ring_dinner_bell', 'input_number.bedtime_volume', 'input_select.house_mode', 'counter.dog_walks', 'input_datetime.wake_up_time', 'input_text.welcome_message']) assert.ok(ids.includes(id), id);
  assert.ok(g.cards.every(c => /helper/.test(c.sub)), 'a search for helper finds each');
  assert.equal(cardOf('input_boolean.guest_mode', h.m).id, 'helper-toggle');
  assert.equal(cardOf('input_button.ring_dinner_bell', h.m).id, 'helper-button');
  assert.equal(cardOf('counter.dog_walks', h.m).id, 'helper');
  assert.ok(!ids.some(x => x.startsWith('timer.')), 'timers stay Home’s timers');
});

test('a helper tile: toggle switches, button presses, the rest open their popup', async () => {
  const h = await demo(), ctx = ctxOf(h), tag = (card, size = 's') => tileHtml(ctx, {card, size}, '0:0');
  assert.match(tag('input_boolean.guest_mode'), /data-tile="input_boolean\.guest_mode"/);
  assert.match(tag('input_button.ring_dinner_bell'), /data-act="run"[^]*tt-bgic/);
  assert.match(tag('input_number.bedtime_volume'), /data-act="tiles-open"[^]*>30<small>%/);
  assert.match(tag('input_number.bedtime_volume', 'w'), /data-act="helper-step"[^]*data-by="-1"[^]*data-by="1"/);
  assert.match(tag('input_select.house_mode'), /Home<\/div><div class="tt-s">Choice list/);
  assert.match(tag('input_datetime.wake_up_time'), /6:45 AM/);
  assert.match(tag('input_text.welcome_message'), /Welcome home!/);
  const pop = id => tilePopSheet(ctx, {id});
  assert.match(pop('input_select.house_mode'), /data-act="helper-pick"[^]*data-v="Away"/);
  assert.match(pop('counter.dog_walks'), /data-act="helper-reset"[^]*Reset to 0/);
  assert.match(pop('input_number.bedtime_volume'), /0 to 100 %/);
  assert.doesNotMatch(pop('input_text.welcome_message'), /helper-step|helper-pick/, 'text is read here, not typed');
});

test('changing a helper: steps stay within its limits, a pick is one of its options', async () => {
  const h = await demo(), n = h.m.entities['input_number.bedtime_volume'], c = h.m.entities['counter.dog_walks'], sel = h.m.entities['input_select.house_mode'];
  assert.deepEqual(helperChange(n, 'step', 1), {calls: [{domain: 'input_number', service: 'set_value', data: {entity_id: n.id, value: 35}}], patch: {num: 35, value: '35'}});
  assert.equal(helperChange({...n, num: 100}, 'step', 1).calls.length, 0, 'not past its max');
  assert.equal(helperChange({...n, num: 0}, 'step', -1).calls.length, 0, 'not below its min');
  assert.equal(helperChange({...n, num: .3, step: .1, min: 0, max: 1}, 'step', 1).patch.num, .4, 'no float drift');
  assert.equal(helperChange(c, 'step', 1).calls[0].service, 'increment');
  assert.equal(helperChange(c, 'step', -1).calls[0].service, 'decrement');
  assert.equal(helperChange(c, 'reset').calls[0].service, 'reset');
  assert.equal(helperChange(sel, 'pick', 'Away').calls[0].data.option, 'Away');
  assert.equal(helperChange(sel, 'pick', 'Party').calls.length, 0, 'only its own options');
  assert.equal(helperChange({...n, available: false}, 'step', 1).calls.length, 0);
});

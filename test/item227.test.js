// Item 227: Classic Home's Time card can carry the weather (Settings → Home Page → Cards on Home → Clock → Weather on the clock, or
// the card's hold menu), as Tile Home's clock does since 201. Off unless turned on; on, the Outside tile makes way for Inside.
import test from 'node:test';
import assert from 'node:assert/strict';
import {demoHouse} from '../demo/house.js';
import {mockHomeAssistant} from '../demo/mock-ha.js';
import {buildModel} from '../src/core/model.js';
import {loadRegistries} from '../src/core/hass.js';
import {defaultProfile, normalizeProfile} from '../src/core/profiles.js';
import {hidePatch, HOME_CARDS} from '../src/core/arrange.js';
import {exportSettings, readSettings, planImport} from '../src/core/transfer.js';
import {renderHome, heroWx, homeCardSheet} from '../src/ui/home.js';

const T0 = new Date(2026, 11, 21, 15, 0);
async function home(extra = {}, name = 'wide') {
  const ha = mockHomeAssistant(demoHouse(T0), {clock: () => +T0, later: () => {}});
  const reg = await loadRegistries(ha.hass.connection), m = buildModel({states: ha.hass.states, ...reg});
  return {m, p: normalizeProfile({...defaultProfile('d'), ...extra}), states: ha.hass.states, now: T0, use24: false, arrange: null, events: [], issues: [], timers: [],
    alerts: {count: 0}, mic: {status: 'none'}, hassUrl: u => u, layout: {name, width: 1280, height: 800}, weather: {entity: m.weather[0], hi: 66, lo: 48}, kioskName: null, watchCleared: {}, admin: true, tilePhotos: {}};
}
const clock = html => html.split('data-key="clock"')[1].split('</section>')[0];

test('227: off for new displays and for displays saved before; a choice is kept', () => {
  assert.equal(normalizeProfile(defaultProfile('d')).clockWeather, false);
  assert.equal(normalizeProfile({id: 'a'}).clockWeather, false, 'an update changes nothing');
  assert.equal(normalizeProfile({id: 'a', clockWeather: true}).clockWeather, true);
  assert.equal(normalizeProfile({id: 'a', clockWeather: 'yes'}).clockWeather, false);
});

test('227: off, Home is as before: the Outside tile, no sky on the Time card', async () => {
  const html = renderHome(await home());
  assert.match(html, /class="gt out"/);
  assert.doesNotMatch(clock(html), /wxsky|hero-wx|hero-sky/);
});

test('227: on, the Time card has the sky and the reading (a button to the forecast); Weather & climate keeps Inside', async () => {
  const ctx = await home({clockWeather: true}), html = renderHome(ctx), c = clock(html), w = ctx.weather.entity;
  assert.match(html, /class="card hero a-clock hero-sky"/);
  assert.match(c, /class="wxsky"[^>]*data-key="wxsky-clock"/);
  assert.match(c, new RegExp(`<button class="hero-wx" data-act="weather" data-id="${w.id}"`));
  assert.match(c, /H 66° · L 48°/);
  assert.match(c, /class="greet"/, 'greeting, date and the rest stay');
  assert.match(c, /class="date"/);
  assert.doesNotMatch(html, /class="gt out"/, 'no second Outside');
  assert.match(html, /class="gt in/);
});

test('227: not on the phone or Mini, nor with the Time card hidden or no weather service', async () => {
  for (const name of ['phone', 'mini']) assert.equal(heroWx(await home({clockWeather: true}, name)), false, name);
  for (const name of ['wide', 'portrait', 'compact']) assert.equal(heroWx(await home({clockWeather: true}, name)), true, name);
  const hidden = await home({clockWeather: true});
  hidden.p = normalizeProfile(hidePatch(hidden.p, HOME_CARDS, 'card.clock', true));
  assert.equal(heroWx(hidden), false);
  assert.match(renderHome(hidden), /class="gt out"/, 'the Outside tile comes back');
  assert.equal(heroWx({...(await home({clockWeather: true})), weather: null}), false);
});

test('227: the Time card’s hold menu switches it, and it travels in an export', async () => {
  const off = await home(), on = await home({clockWeather: true});
  assert.match(homeCardSheet(off, 'clock'), /data-act="set" data-k="clockWeather" data-v="true" role="switch" aria-checked="false"/);
  assert.match(homeCardSheet(on, 'clock'), /data-k="clockWeather" data-v="false" role="switch" aria-checked="true"/);
  assert.doesNotMatch(homeCardSheet({...off, weather: null}, 'clock'), /clockWeather/);
  const back = planImport(readSettings(exportSettings(on.p)).file, off.p, {entity: () => true, area: () => true, device: () => true}).profile;
  assert.equal(back.clockWeather, true);
});

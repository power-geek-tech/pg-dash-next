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

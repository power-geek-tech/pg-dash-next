// 2.42.0: three new Home cards: Speakers & TVs on its own, a camera, and Sports scores from TeamTracker.
import {renderDeep} from './settings-pages.js';
import test from 'node:test';
import assert from 'node:assert/strict';
import {buildModel} from '../src/core/model.js';
import {defaultProfile, normalizeProfile} from '../src/core/profiles.js';
import {hidePatch, HOME_CARDS} from '../src/core/arrange.js';
import {homeArrangement} from '../src/core/homelayout.js';
import {pauseAllCalls} from '../src/core/actions.js';
import {isTeamTracker, shownGames, gameStatus, allTeams} from '../src/core/sports.js';
import {exportSettings, readSettings, planImport} from '../src/core/transfer.js';
import {renderHome, hasCard, homeCardSheet, homeCamId, mediaCard, sportsCard, cameraCard} from '../src/ui/home.js';
import {renderPhoneHome} from '../src/ui/phone.js';
import {menuSheet} from '../src/ui/sheets.js';
import {renderSettings} from '../src/ui/settings.js';

const now = new Date(2026, 11, 20, 15, 0);
const s = (state, attributes = {}) => ({state, attributes});
const tt = (state, abbr, more = {}) => s(state, {friendly_name: abbr, sport: 'football', league: 'DFL', team_abbr: abbr, team_name: `${abbr} Team`, opponent_abbr: 'OPP', opponent_name: 'Opponents', team_homeaway: 'home', team_colors: ['#1f6feb', '#fff'], ...more});
const states = {
  'light.den_lamp': s('on', {friendly_name: 'Den Lamp'}),
  'media_player.den_tv': s('playing', {friendly_name: 'Den TV', device_class: 'tv', supported_features: 21437, media_title: 'A Show'}),
  'media_player.den_radio': s('playing', {friendly_name: 'Den Radio', supported_features: 21437, media_title: 'A Song'}),
  'camera.porch': s('idle', {friendly_name: 'Porch', entity_picture: '/api/camera_proxy/camera.porch?token=a'}),
  'camera.yard': s('idle', {friendly_name: 'Yard', entity_picture: '/api/camera_proxy/camera.yard?token=b'}),
  'sensor.herons': tt('IN', 'HER', {team_score: '21', opponent_score: '17', clock: 'Q3 · 8:42', date: new Date(+now - 90 * 6e4).toISOString()}),
  'sensor.comets': tt('PRE', 'COM', {team_homeaway: 'away', tv_network: 'DTV', date: new Date(+now + 864e5 * 3).toISOString()}),
  'sensor.otters': tt('POST', 'OTT', {team_score: '24', opponent_score: '27', team_winner: false, opponent_winner: true, date: new Date(+now - 864e5 * 2).toISOString()}),
  'sensor.tonight': tt('PRE', 'TON', {date: new Date(+now + 4 * 36e5).toISOString(), team_logo: 'https://example.invalid/ton.png'}),
  'sensor.nothing': tt('NOT_FOUND', 'NIL'),
  'sensor.not_a_team': s('3', {friendly_name: 'Not a team', team_abbr: 'X'}),
};
const m = buildModel({areas: [{area_id: 'den', name: 'Den'}], entities: Object.keys(states).filter(id => !id.startsWith('sensor.')).map(entity_id => ({entity_id, area_id: 'den'})), states});
const prof = (p = {}) => normalizeProfile({...defaultProfile('d'), room: 'den', roomPlayers: {den: ['media_player.den_tv', 'media_player.den_radio']}, ...p});
const ctx = (p = {}, name = 'wide', more = {}) => ({m, p: prof(p), layout: {name}, now, use24: false, arrange: null, events: [], states, issues: [], alerts: {count: 0}, mic: {status: 'none'}, hassUrl: u => u, timers: [], camTick: 7, household: {hidden: []}, ...more});
const part = (html, key) => html.split(`data-key="${key}"`)[1]?.split('</section>')[0] || '';

test('a display saved before 2.42.0 keeps its Home: all three cards start hidden, once; a new one hides only the camera', () => {
  const old = normalizeProfile({id: 'a', room: 'den', hidden: {'home-cards': ['card.sc']}});
  assert.deepEqual(old.hidden['home-cards'], ['card.sc', 'card.media', 'card.camera', 'card.sports', 'card.chores', 'card.todo']);
  assert.equal(old.homeV, 3);
  const shown = normalizeProfile({...old, ...hidePatch(old, HOME_CARDS, 'card.media', false)});
  assert.ok(!shown.hidden['home-cards'].includes('card.media'), 'after that, their choice stands');
  assert.deepEqual(prof().hidden, {'home-cards': ['card.camera', 'card.chores', 'card.todo']});
  const html = renderHome({...ctx(), p: normalizeProfile({...old, roomPlayers: {den: ['media_player.den_tv']}})});
  assert.match(part(html, 'room'), /media_player\.den_tv/, 'the players stay in the room card');
  assert.equal(part(html, 'media'), '');
});

test('Speakers & TVs: the room’s players on a card of their own, below the room; hidden, back in the room card', () => {
  const html = renderHome(ctx());
  assert.match(part(html, 'media'), /media_player\.den_tv[\s\S]*media_player\.den_radio/);
  assert.doesNotMatch(part(html, 'room'), /media_player\./);
  assert.match(part(html, 'room'), /light\.den_lamp/);
  assert.deepEqual(homeArrangement(prof(), 'wide')[1], ['room', 'media', 'chores', 'todo']);
  assert.match(part(html, 'media'), /2 playing[\s\S]*data-act="media-pause-all"/, 'two playing: Pause all');
  const hidden = renderHome(ctx(hidePatch(prof(), HOME_CARDS, 'card.media', true)));
  assert.match(part(hidden, 'room'), /media_player\.den_tv/);
  for (const name of ['mini', 'compact']) assert.equal(part(renderHome(ctx({}, name)), 'media'), '', `${name} keeps them in the room`);
  assert.equal(hasCard(ctx({roomPlayers: {}}, 'phone'), 'media'), false, 'a phone’s Home has no players of its own choosing (3.1.0: chosen ones show)');
  const shut = mediaCard(ctx({mediaOpen: false}));
  assert.match(shut, /a-media folded[\s\S]*2 playing/);
  assert.doesNotMatch(shut, /np-add|class="np /);
  assert.match(homeCardSheet(ctx(), 'media'), /home-add[\s\S]*Move Media Players[\s\S]*home-arrange[\s\S]*mediaOpen[\s\S]*They go back in the room card/);
  assert.deepEqual(pauseAllCalls([m.entities['media_player.den_tv'], m.entities['media_player.den_radio'], null]).map(c => c.service), ['media_pause', 'media_pause']);
});

test('Camera: off until chosen; then the main view on Security or the one picked, snapshot or live, tap for live video', () => {
  assert.equal(part(renderHome(ctx()), 'camera'), '');
  const on = {hidden: {}};
  assert.equal(homeCamId(ctx(on)), 'camera.porch');
  assert.equal(homeCamId(ctx({...on, homeCamera: 'camera.yard'})), 'camera.yard');
  assert.equal(homeCamId(ctx({...on, homeCamera: 'camera.gone'})), 'camera.porch', 'a camera that’s gone falls back');
  const html = cameraCard(ctx(on));
  assert.match(html, /<h3>Porch<\/h3>[\s\S]*Snapshot[\s\S]*data-act="cam-open" data-id="camera.porch"[\s\S]*t=7/);
  assert.doesNotMatch(html, /data-camera-stream/);
  assert.match(cameraCard(ctx({...on, liveCameras: ['camera.porch']})), /data-camera-stream="camera.porch"[\s\S]*LIVE/);
  assert.match(renderPhoneHome(ctx(on, 'phone')), /a-camera/);
  assert.match(homeCardSheet(ctx(on), 'camera'), /Watch live video[\s\S]*cam-live[\s\S]*home-cam-open/);
  const menu = c => menuSheet(c, {id: 'camera.yard', section: 'cameras', haName: 'Yard'});
  assert.match(menu(ctx()), /data-act="home-cam-toggle"[^>]*aria-checked="false"/);
  assert.match(menu(ctx({...on, homeCamera: 'camera.yard'})), /data-act="home-cam-toggle"[^>]*aria-checked="true"/);
  assert.match(renderDeep({...ctx(), section: 'home', version: '9.9.9'}), /Camera on Home[\s\S]*data-set="homeCamera"[\s\S]*<option value="off" selected>/);
});

test('Sports: TeamTracker’s sensors only; on now first, then the next game, then results; teams can be switched off', () => {
  assert.ok(isTeamTracker('sensor.herons', states['sensor.herons']));
  assert.ok(!isTeamTracker('sensor.not_a_team', states['sensor.not_a_team']));
  assert.equal(allTeams(states).length, 5);
  const p = prof();
  assert.deepEqual(shownGames(states, p, now).map(g => g.id), ['sensor.herons', 'sensor.tonight', 'sensor.comets', 'sensor.otters'], 'nothing scheduled is left out');
  assert.deepEqual(shownGames(states, {...p, sportsOff: ['sensor.herons']}, now).map(g => g.id)[0], 'sensor.tonight');
  assert.deepEqual(shownGames(states, {...p, sportsWhen: 'gameday'}, now).map(g => g.id), ['sensor.herons', 'sensor.tonight']);
  const [live, tonight, away, done] = shownGames(states, p, now);
  assert.equal(gameStatus(live, now), 'Q3 · 8:42');
  assert.equal(gameStatus(tonight, now), 'Today · 7:00 PM');
  assert.match(gameStatus(away, now), /^Wednesday · /);
  assert.equal(gameStatus(done, now), 'Final · Lost');
  const html = sportsCard(ctx());
  assert.match(html, /1 on now[\s\S]*sp-row sp-now" data-act="team-open" data-id="sensor.herons"[\s\S]*<span>21<\/span><i>–<\/i><span>17<\/span>[\s\S]*sp-dot/);
  assert.match(html, /sensor\.comets[\s\S]*sp-vs">at</);
  assert.match(html, /sensor\.otters[\s\S]*sp-side lost/);
  assert.match(html, /src="https:\/\/example\.invalid\/ton\.png"/);
  assert.doesNotMatch(sportsCard(ctx({sportsLogos: false})), /<img/, 'logos off: colors and short names');
  assert.match(sportsCard(ctx({sportsOpen: false})), /a-sports folded[\s\S]*HER 21–17 OPP/, 'collapsed, the score stays in view');
  assert.equal(hasCard({...ctx(), states: {}}, 'sports'), false, 'no TeamTracker, no card');
  assert.equal(hasCard(ctx({}, 'mini'), 'sports'), false);
});

test('Sports settings say PG Dash only reads TeamTracker, with or without it', () => {
  const page = renderDeep({...ctx(), section: 'sports', version: '9.9.9'});
  // 4.1.0: Sports cards, then Integrations, with the teams and Good to know on pages of their own; where the scores come from is said once, there.
  assert.match(page, /Sports cards[\s\S]*sportsLogos[\s\S]*ha-teamtracker[\s\S]*ha-wrestling-tracker[\s\S]*data-act="sports-team" data-v="sensor.herons"[\s\S]*sportsWhen[\s\S]*data-key="sports-about"[\s\S]*PG Dash only reads them/);
  assert.doesNotMatch(page.slice(0, page.indexOf('sports-about')), /only reads/);
  // Home's card is switched in Home Page (punch list 60); Sports links there.
  assert.match(page, /Sports card on Home[\s\S]*data-act="set-open" data-v="home"/);
  assert.doesNotMatch(page, /data-id="card.sports"/);
  assert.match(renderDeep({...ctx(), states: {}, section: 'sports', version: '9.9.9'}), /No TeamTracker or Wrestling Tracker sensors yet[\s\S]*PG Dash only reads them/);
});

test('the new settings travel in an export', () => {
  const p = prof({homeCamera: 'camera.yard', sportsOff: ['sensor.otters'], sportsWhen: 'gameday', sportsLogos: false, mediaOpen: false, cameraOpen: false, sportsOpen: false});
  const next = planImport(readSettings(exportSettings(p)).file, prof(), {entity: () => true, area: () => true, device: () => true}).profile;
  for (const k of ['homeCamera', 'sportsOff', 'sportsWhen', 'sportsLogos', 'mediaOpen', 'cameraOpen', 'sportsOpen']) assert.deepEqual(next[k], p[k], k);
});

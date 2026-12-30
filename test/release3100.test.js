// 3.10.0: items 136 to 145. Settings → About ends with PG Dash on GitHub (141); photo tiles keep the room line at the bottom without a name (139);
// playing something from Browse goes back one step, not out of every popup (137); the large player is centered, artwork on top (138);
// popups keep their size while Home Assistant changes things (140); a phone adds speakers from the Speakers & TVs hold menu (142); Home calls the Speakers & TVs card Media (143); the Rooms page line as text or icons, with no door badge on photos (145).
import test from 'node:test';
import {readFileSync} from 'node:fs';
import assert from 'node:assert/strict';
import {githubCard, REPO_URL} from '../src/ui/settings.js';
import {DEMO_CSS} from '../src/ui/demo-styles.js';
import {roomNameShown} from '../src/ui/rooms.js';

test('About links to the repository and to a new GitHub issue, each in a new tab', () => {
  const html = githubCard();
  assert.equal(REPO_URL, 'https://github.com/power-geek-tech/pg-dash-next');
  assert.match(html, /href="https:\/\/github\.com\/power-geek-tech\/pg-dash-next" target="_blank" rel="noopener"/);
  assert.match(html, /Open on <\/span>GitHub[\s\S]*href="https:\/\/github\.com\/power-geek-tech\/pg-dash-next\/issues\/new" target="_blank" rel="noopener"/);
  assert.ok(html.indexOf('/issues/new') > html.indexOf('Open on '), 'Report a bug comes after Open on GitHub');
});

test('139: a photo tile without its name keeps the room line at the bottom of the picture', () => {
  assert.equal(roomNameShown('photo', true, false), false, 'the name is left out, so the line follows the icon row');
  assert.match(DEMO_CSS, /\.rc\.photo>\.row\+\.rc-line\{margin-top:auto\}/);
  assert.match(DEMO_CSS, /\.rc b\{[^}]*margin-top:auto/, 'with a name, the name still pushes both down');
});

test('136: holding a light in Lights on, or a lock in Locks & garage, shows its entity ID with Show entity IDs on', async () => {
  const {lightsOnMenu, secureOnMenu} = await import('../src/ui/house.js');
  const m = {rooms: {den: {name: 'Den'}}, entities: {'light.den_lamp': {id: 'light.den_lamp', kind: 'light', name: 'Lamp', room: 'den'}, 'lock.side': {id: 'lock.side', kind: 'lock', name: 'Side door'}}};
  for (const [fn, id] of [[lightsOnMenu, 'light.den_lamp'], [secureOnMenu, 'lock.side']]) {
    assert.match(fn({m, p: {showIds: true}}, id), new RegExp(`class="menu-id" data-act="copy-id" data-v="${id.replace('.', '\\.')}"`), id);
    assert.doesNotMatch(fn({m, p: {showIds: false}}, id), /menu-id/, `${id} with the setting off`);
  }
});

test('137: Browse goes back to whatever it opened over; a hold menu is skipped', () => {
  const src = readFileSync(new URL('../src/index.js', import.meta.url), 'utf8');
  const expr = src.match(/_openBrowse\(id\) \{[\s\S]*?const back = ([^;]+);/)[1];
  const backOf = new Function('sheet', `return (${expr.replaceAll('this._sheet', 'sheet')});`);
  const room = {type: 'room', id: 'bedroom'}, player = {type: 'player', id: 'media_player.tv', back: room};
  assert.equal(backOf(player), player, 'from a player: back to it, and from there to its room');
  assert.equal(backOf(room), room, 'from a room popup\'s player row: back to the room');
  assert.equal(backOf({type: 'item', id: 'media_player.tv', back: player}), player, 'from a hold menu over a player: back to the player');
  assert.equal(backOf({type: 'item', id: 'media_player.tv'}), null, 'from a hold menu on a page: just closes');
  assert.equal(backOf(null), null, 'from the Media page: just closes');
  // Playing, and the close button, both take that one step.
  assert.match(src, /case 'bplay': \{[\s\S]*?this\._sheet = s\.back \|\| null;/);
  assert.match(src, /case 'close-sheet':[\s\S]*?this\._sheet = this\._sheet\?\.back \|\| null; return this\._render\(\);/);
});

test('138: the large player and its popup are centered, artwork on top; Mini keeps the artwork beside the title', async () => {
  const {CSS} = await import('../src/ui/styles.js');
  const {PHONE_CSS} = await import('../src/ui/phone-styles.js');
  assert.match(CSS, /\.pg:not\(\[data-layout=mini\]\) \.bp-top\{flex-direction:column;align-items:center;text-align:center/);
  assert.match(CSS, /\.pg:not\(\[data-layout=mini\]\) \.bigplayer \.groups\{justify-content:center\}/);
  assert.match(CSS, /\.pg\[data-layout=wide\] \.bigplayer \.art\{width:clamp\(160px,calc\(100vh - 560px\),300px\)/, 'wide artwork shrinks on shorter screens');
  assert.match(CSS, /\[data-layout=mini\] \.bigplayer \.art\{width:120px;height:120px/);
  assert.doesNotMatch(CSS, /\[data-layout=compact\]\) \.bigplayer \.art\{width:120px/, 'compact is no longer sized with Mini');
  assert.match(PHONE_CSS, /\.pg\[data-layout=phone\] \.bigplayer \.art\{width:min\(100%,300px\);height:auto;aspect-ratio:1\}/);
});

test('140: a room popup keeps All off\'s space while nothing is on, as an empty slot, and gives it to the button when something is', async () => {
  const {demoHouse} = await import('../demo/house.js'), {mockHomeAssistant} = await import('../demo/mock-ha.js');
  const {buildModel} = await import('../src/core/model.js'), {loadRegistries} = await import('../src/core/hass.js');
  const {defaultProfile, normalizeProfile} = await import('../src/core/profiles.js'), {roomSheet} = await import('../src/ui/sheets.js');
  const T0 = new Date(2026, 11, 27, 18, 0), ha = mockHomeAssistant(demoHouse(T0), {clock: () => +T0, later: () => {}});
  const m = buildModel({states: ha.hass.states, ...await loadRegistries(ha.hass.connection)});
  const ctx = {m, p: normalizeProfile(defaultProfile('d')), states: ha.hass.states, now: T0, use24: false, arrange: null, events: [], issues: [], timers: [], alerts: {count: 0}, mic: {status: 'none'}, hassUrl: u => u, layout: {name: 'phone', width: 390, height: 844}, weather: null, watchCleared: {}};
  const head = html => html.slice(0, html.indexOf('<div class="room-panel"'));
  const room = m.rooms.bathroom, ids = [...room.lights, ...room.fans, ...(room.switches || [])];
  for (const id of ids) m.entities[id].on = false;
  const off = head(roomSheet(ctx, 'bathroom'));
  assert.match(off, /<span class="chip rs-off rs-keep" aria-hidden="true">/, 'the space is kept');
  assert.doesNotMatch(off, /data-act="room-off"/, 'nothing to tap while nothing is on');
  m.entities[room.lights[0]].on = true;
  const on = head(roomSheet(ctx, 'bathroom'));
  assert.match(on, /<button class="chip rs-off" data-act="room-off"/);
  assert.doesNotMatch(on, /rs-keep/);
  const {CSS} = await import('../src/ui/styles.js');
  assert.match(CSS, /\.rs-off\.rs-keep\{visibility:hidden;pointer-events:none\}/, 'not a faded button: nothing drawn');
  assert.match(CSS, /\.pg \.tiles\.dt-s \.tile \.pct\{[^}]*line-height:17px/, 'a small tile\'s level is no taller than its status');
});

test('140: a light panel keeps the tab it opened on when the light turns off', async () => {
  const {lightPaneTab} = await import('../src/ui/sheets.js');
  const e = {id: 'light.x', kind: 'light', on: true, dimmable: true, colorMode: 'hs', hs: [200, 80], hue: true, kelvinRange: [2200, 6500], effects: []};
  const opened = lightPaneTab(e);
  assert.equal(opened, 'color', 'a light showing a color opens on Color');
  assert.equal(lightPaneTab({...e, on: false}), 'white', 'left to itself, an off light would show White: the jump this stops');
  assert.equal(lightPaneTab({...e, on: false}, opened), opened, 'the stored tab wins over what the light is doing');
  const src = readFileSync(new URL('../src/index.js', import.meta.url), 'utf8');
  assert.match(src, /if \(s\.type === 'light' && !s\.tab\) \{ const t = lightPaneTab\(e\); if \(t\) s\.tab = t; \}/);
});

test('140: an open popup never gets shorter from Home Assistant changes; changing the popup itself starts over', () => {
  const src = readFileSync(new URL('../src/index.js', import.meta.url), 'utf8');
  assert.match(src, /const keep = `\$\{ctx\.layout\?\.name\}\|\$\{ctx\.arrange \|\| ''\}\|\$\{keepKey\(s\)\}`;/);
  assert.match(src, /if \(fresh \|\| keep !== this\._keepKey\) \{ this\._keepKey = keep; this\._keepH = 0; sheet\.style\.minHeight = ''; \}/);
  assert.match(src, /sheet\.style\.minHeight = mx && mx !== 'none' \? `min\(\$\{h\}px, \$\{mx\}\)`/, 'never past the popup\'s own max-height');
});

test('142: a phone\'s Speakers & TVs has no + in its title; holding it offers Add a media player', async () => {
  const {mediaCard, homeCardSheet} = await import('../src/ui/home.js');
  const src = readFileSync(new URL('../src/ui/home.js', import.meta.url), 'utf8');
  const card = src.match(/export function mediaCard[\s\S]*?\n\}/)[0];
  assert.match(card, /es\.length < MAX_HOME_PLAYERS && ctx\.layout\?\.name !== 'phone' \? `<button class="iconbtn sm" data-act="home-add"/, 'the + is left out on a phone only');
  const menu = src.match(/export function homeCardSheet[\s\S]*?\n\}/)[0];
  assert.match(menu, /ctx\.layout\?\.name === 'phone' && homePlayers\(ctx\)\.ids\.length < MAX_HOME_PLAYERS \? row\('data-act="home-add"', 'plus', 'Add a Media Player'/);
  assert.match(menu, /'Choose Media Players'/, 'other layouts, and a full phone, keep Choose Media Players');
  assert.equal(typeof mediaCard, 'function'); assert.equal(typeof homeCardSheet, 'function');
});

test('143: Home calls its speakers and TVs Media, on every layout; the Media page keeps its Speakers & TVs list', async () => {
  const {HOME_CARD_INFO} = await import('../src/ui/cards.js');
  assert.equal(HOME_CARD_INFO.media[0], 'Media');
  const {homeMediaHeading} = await import('../src/ui/player.js');
  assert.match(homeMediaHeading(1), /<span>Media<\/span>/);
  const home = readFileSync(new URL('../src/ui/home.js', import.meta.url), 'utf8');
  assert.match(home, /foldHead\(p, 'mediaOpen', 'Media'/, 'the card’s title');
  assert.match(home, /<h2>Media<\/h2>/, 'a phone’s room card holding the players');
  assert.match(home, /'Move Media Players'/);
  assert.doesNotMatch(home.replace(/\/\/.*|\/\*[\s\S]*?\*\//g, ''), /Speakers (&amp;|&) TVs|speakers & TVs/, 'no old name left in Home’s text');
  const player = readFileSync(new URL('../src/ui/player.js', import.meta.url), 'utf8');
  assert.match(player, /'Media on Home'/);
  const media = readFileSync(new URL('../src/ui/media.js', import.meta.url), 'utf8');
  assert.match(media, /<h3>Media Players<\/h3>/, 'the Media page’s list (4.1.0: Media Players, was Speakers & TVs)');
});

test('144: Home’s Up next is called Calendar: the card, its tile and popup, the card picker and Settings', async () => {
  const {HOME_CARD_INFO} = await import('../src/ui/cards.js');
  assert.equal(HOME_CARD_INFO.agenda[0], 'Calendar');
  const strip = f => readFileSync(new URL(f, import.meta.url), 'utf8').replace(/\/\/.*|\/\*[\s\S]*?\*\//g, '');
  assert.match(strip('../src/ui/home.js'), /foldHead\(p, 'agendaOpen', 'Calendar'/, 'the card’s title');
  const tiles = strip('../src/ui/tiles.js');
  assert.match(tiles, /tlHd\('calendar', 'Calendar'\)/, 'the tile');
  assert.match(tiles, /head\('calendar', 'Calendar'/, 'the tile’s popup');
  assert.match(strip('../src/core/cardreg.js'), /\{id: 'agenda', name: 'Calendar'/, 'the card picker');
  const settings = strip('../src/ui/settings.js');
  assert.match(settings, /<b>Date on Home<\/b>/);
  assert.match(settings, /'Same as Home'/, 'the ticker');
  for (const f of ['../src/ui/home.js', '../src/ui/tiles.js', '../src/core/cardreg.js', '../src/ui/settings.js']) assert.doesNotMatch(strip(f), /Up next/, `${f}: no old name in its text`);
});

import {roomLine, roomLineHtml} from '../src/ui/rooms.js';
import {normalizeProfile} from '../src/core/profiles.js';

test('145: photo tiles have no door badge; the line still says the door is open', () => {
  const src = readFileSync(new URL('../src/ui/rooms.js', import.meta.url), 'utf8');
  assert.doesNotMatch(src, /photoDoor|rc-door/);
  assert.doesNotMatch(DEMO_CSS, /rc-door/);
  assert.match(roomLineHtml({doorsOpen: 1, doorOut: true, things: 1}), /rc-open bad.*Door open/);
});

test('145: Room line is Text unless Icons is chosen, for every display', () => {
  assert.equal(normalizeProfile({}).roomIcons, 'text');
  assert.equal(normalizeProfile({roomIcons: 'icons'}).roomIcons, 'icons');
  assert.equal(normalizeProfile({roomIcons: 'nonsense'}).roomIcons, 'text');
});

test('145: Icons shows every part with its icon and count, in the text’s colors, and nothing for All off', () => {
  const c = {doorsOpen: 2, doorOut: false, windowsOpen: 1, on: 3, fansOn: 1, switchesOn: 2, playing: true, offline: 1, things: 5, tip: {icon: 'windowopen', short: 'Stuffy: air it'}};
  assert.deepEqual(roomLine(c, true).map(x => [x.ic, x.n]), [['dooropen', 2], ['window', 1], ['windowopen', undefined], ['bulb', 3], ['fan', 1], ['plug', 2], ['speaker', undefined], ['alert', 1]]);
  assert.equal(roomLine(c).at(-1).text, '+6 more', 'Text still cuts at three');
  const html = roomLineHtml(c, true);
  assert.match(html, /class="rc-ic rc-open warn" role="img" aria-label="2 doors open" title="2 doors open">.*<i class="num">2<\/i>/);
  assert.match(html, /class="rc-ic rc-open bad" role="img" aria-label="Window open"/);
  assert.match(html, /aria-label="3 lights on"[^>]*>.*<i class="num">3<\/i>/);
  assert.match(html, /aria-label="Playing" title="Playing"><svg[^]*?<\/svg><\/span>/, 'Playing has no count');
  assert.doesNotMatch(html, / · /);
  assert.equal(roomLineHtml({things: 3}, true), '', 'All off says nothing');
  assert.equal(roomLineHtml({things: 3}), '<span>All off</span>');
});

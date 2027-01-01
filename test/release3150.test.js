// 3.15.0: items 184 to 194 from the owner's notes of 2026-12-28.
import test from 'node:test';
import assert from 'node:assert/strict';
import {guessIcon} from '../src/ui/icons.js';

test('187: a player called a clock is a speaker, not a lock; a TV is a TV', () => {
  assert.equal(guessIcon({kind: 'media', name: 'Bedroom Clock', id: 'media_player.bedroom_clock'}), 'speaker');
  assert.equal(guessIcon({kind: 'media', name: 'Family Room TV', id: 'media_player.family_tv'}), 'tv');
  assert.equal(guessIcon({kind: 'media', name: 'Good Night Speaker', id: 'media_player.x'}), 'speaker', 'never a moon');
});

test('187: every camera has the camera icon, whatever it is called', () => {
  for (const [name, id] of [['Front Door', 'camera.front_door'], ['Garage', 'camera.garage'], ['Backyard', 'camera.backyard']]) {
    assert.equal(guessIcon({kind: 'camera', name, id}), 'camera', name);
    assert.equal(guessIcon({id}), 'camera', `${name} by its id alone`);
  }
});

test('187: a lock still guesses as a lock, a clock does not', () => {
  assert.equal(guessIcon({kind: 'action', domain: 'script', name: 'Front Lock', id: 'script.front_lock'}), 'lock');
  assert.equal(guessIcon({kind: 'action', domain: 'script', name: 'Lock up', id: 'script.lock_up'}), 'lock');
  assert.notEqual(guessIcon({kind: 'action', domain: 'script', name: 'Alarm clock', id: 'script.alarm_clock'}), 'lock');
  assert.equal(guessIcon({kind: 'action', domain: 'script', name: 'Open door', id: 'script.open'}), 'lock');
});

test('188: a Cielo-style "Gym HVAC" in the Gym keeps its full name; zone placeholders still take the room', async () => {
  const {buildModel} = await import('../src/core/model.js');
  const t = name => ({state: 'cool', attributes: {friendly_name: name, current_temperature: 22, temperature: 21, hvac_modes: ['cool', 'off']}});
  const ha = {states: {'climate.gym_hvac': t('Gym HVAC'), 'climate.z': t('Den NativeZone'), 'climate.lr': t('Living Room Thermostat')},
    areas: [{area_id: 'gym', name: 'Gym'}, {area_id: 'den', name: 'Den'}, {area_id: 'living', name: 'Living Room'}],
    entities: [{entity_id: 'climate.gym_hvac', area_id: 'gym'}, {entity_id: 'climate.z', area_id: 'den'}, {entity_id: 'climate.lr', area_id: 'living'}], devices: []};
  const m = buildModel(ha, {names: {}});
  assert.equal(m.entities['climate.gym_hvac'].name, 'Gym HVAC');
  assert.equal(m.entities['climate.z'].name, 'Den Thermostat');
  assert.equal(m.entities['climate.lr'].name, 'Living Room Thermostat');
});

test('190: with the keyboard open, popups move above it (phone: on top of it; elsewhere: centered in what is left)', async () => {
  const src = (await import('node:fs')).readFileSync(new URL('../src/ui/phone-styles.js', import.meta.url), 'utf8');
  assert.match(src, /\[data-layout=phone\]\[data-kb\] #sheet-root \.sheet\{bottom:var\(--kb,0px\)/);
  const css = (await import('node:fs')).readFileSync(new URL('../src/ui/styles.js', import.meta.url), 'utf8');
  assert.match(css, /\[data-kb\]:not\(\[data-layout=phone\]\) #sheet-root \.sheet\{top:calc\(\(100% - var\(--kb,0px\)\) \/ 2\)/);
  const idx = (await import('node:fs')).readFileSync(new URL('../src/index.js', import.meta.url), 'utf8');
  assert.match(idx, /pg\.style\.setProperty\('--kb', `\$\{kbH\}px`\)/, 'set from the height the keyboard takes, only while it is open');
});

test('191: Find a Device rows are two lines, the ID beside the name, held for the full ID to copy; the section fills the pane', async () => {
  const {buildModel} = await import('../src/core/model.js');
  const {normalizeProfile} = await import('../src/core/profiles.js');
  const {fromDisplayRegistry} = await import('../src/core/hass.js');
  const {findList, findIdSheet} = await import('../src/ui/finder.js');
  const {demoHouse} = await import('../demo/house.js');
  const h = demoHouse(new Date(2026, 4, 12, 9, 41)), ents = fromDisplayRegistry(h.display);
  const ha = {states: h.states, areas: h.areas, floors: h.floors, devices: h.devices, entities: ents};
  const p = normalizeProfile({id: 'c', showIds: true}), m = buildModel(ha, {placed: p.placed});
  const ctx = {m, p, states: ha.states, registry: new Map(ents.map(e => [e.entity_id, e])), devices: ha.devices, areas: ha.areas, findSel: null, usage: null};
  ctx.find = ctx;
  const html = findList(ctx, 'light');
  const row = html.match(/<button class="pick find-row[^>]*>[\s\S]*?<\/button>/)?.[0] || '';
  assert.match(row, /data-hold="light\.[\w]+" data-sec="find"/);
  assert.match(row, /<span class="find-l1"><b>[^<]+<\/b><small class="row-id">light\./, 'the ID on the name line');
  assert.match(row, /<\/span><small>[^<]+ · /, 'kind and where on the second line');
  const sheet = findIdSheet(ctx, 'light.ceiling');
  assert.match(sheet, /class="menu-id find-fullid" data-act="copy-id" data-v="light\.ceiling"/);
  const fs = await import('node:fs');
  const set = fs.readFileSync(new URL('../src/ui/settings.js', import.meta.url), 'utf8');
  assert.match(set, /open === 'find' \? ' set-wide' : ''/);
  const css = fs.readFileSync(new URL('../src/ui/styles.js', import.meta.url), 'utf8');
  assert.match(css, /\.set-pane \.set-col\.set-wide\{max-width:none;columns:auto\}/);
});

test('192: scripts, buttons and toggle helpers with a room join that room’s chips; device buttons and roomless ones do not', async () => {
  const {buildModel} = await import('../src/core/model.js');
  const st = (name, state = 'off') => ({state, attributes: {friendly_name: name}});
  const ha = {states: {'script.bedtime': st('Bedtime'), 'scene.reading': st('Reading', 'unknown'), 'input_boolean.guest_mode': st('Guest Mode', 'on'),
      'input_button.doorbell_test': st('Doorbell Test', 'unknown'), 'button.restart': st('Restart', 'unknown'), 'script.away': st('Away')},
    areas: [{area_id: 'kid', name: 'Kid Room'}], devices: [{id: 'd1', name: 'Plug', area_id: 'kid'}],
    entities: [{entity_id: 'script.bedtime', area_id: 'kid'}, {entity_id: 'scene.reading', area_id: 'kid'}, {entity_id: 'input_boolean.guest_mode', area_id: 'kid'},
      {entity_id: 'input_button.doorbell_test', area_id: 'kid'}, {entity_id: 'button.restart', device_id: 'd1'}, {entity_id: 'script.away'}]};
  const m = buildModel(ha, {names: {}});
  const sc = m.rooms.kid.scenes;
  for (const id of ['script.bedtime', 'scene.reading', 'input_boolean.guest_mode', 'input_button.doorbell_test']) assert.ok(sc.includes(id), id);
  assert.ok(!sc.includes('button.restart'), 'a device’s own button is maintenance');
  assert.ok(!sc.includes('script.away'), 'no room, no chip');
  assert.ok(m.shortcuts.includes('script.bedtime'), 'still offered as a favorite');
  const {sceneChips} = await import('../src/ui/home.js');
  const {normalizeProfile} = await import('../src/core/profiles.js');
  const chips = sceneChips({m, p: normalizeProfile({id: 'x'})}, 'kid');
  assert.match(chips, /data-act="run" data-id="script\.bedtime"/);
  assert.match(chips, /class="chip on"[^>]*data-id="input_boolean\.guest_mode" aria-pressed="true"/);
});

test('193: Find a Device offers a room for a script without one; placed, it is one of that room’s chips, and its HA room needs nothing', async () => {
  const {buildModel} = await import('../src/core/model.js');
  const {normalizeProfile} = await import('../src/core/profiles.js');
  const {whereIs, PLACEABLE} = await import('../src/core/finder.js');
  const st = name => ({state: 'off', attributes: {friendly_name: name}});
  const ha = {states: {'script.story_time': st('Story Time'), 'script.bedtime': st('Bedtime')}, areas: [{area_id: 'kid', name: 'Kid Room'}], devices: [],
    entities: [{entity_id: 'script.story_time'}, {entity_id: 'script.bedtime', area_id: 'kid'}]};
  const ctxOf = o => { const p = normalizeProfile({id: 'c', ...o}), m = buildModel(ha, {placed: p.placed, names: {}}); const c = {m, p, states: ha.states, registry: new Map(ha.entities.map(e => [e.entity_id, e])), devices: [], areas: ha.areas}; c.find = c; return c; };
  assert.ok(PLACEABLE.has('script') && PLACEABLE.has('input_boolean'));
  const w = whereIs(ctxOf({}), 'script.story_time');
  assert.equal(w.state, 'add'); assert.equal(w.fix, 'place');
  assert.match(whereIs(ctxOf({}), 'script.bedtime').text, /Kid Room/, 'its Home Assistant room already shows it');
  const placed = ctxOf({placed: {'script.story_time': 'kid'}});
  assert.ok(placed.m.rooms.kid.scenes.includes('script.story_time'));
  assert.equal(whereIs(placed, 'script.story_time').state, 'on');
});

test('194: a popup over another has Back; X and a tap outside close all, Cancel inside still steps back; the browser’s own Back wins', async () => {
  const fs = await import('node:fs');
  const idx = fs.readFileSync(new URL('../src/index.js', import.meta.url), 'utf8');
  // 4.1.0: an Action Menu's own page (Rename, Appearance, Move, Hide) steps back to the menu first.
  assert.match(idx, /case 'sheet-back':\s*if \(\(this\._sheet\?\.type === 'item' \|\| this\._sheet\?\.type === 'source'\) && \(this\._sheet\.sub \|\| this\._sheet\.renaming\)\) \{ this\._sheet = \{\.\.\.this\._sheet, sub: null, renaming: false, seen: null\}; return this\._render\(\); \}[^\n]*\n\s*(if \(this\._sheet\?\.bell\) this\._bellRelease\(\); )?this\._sheet = this\._sheet\?\.back \|\| null;/);
  // 5.0.2 (#85): X and a tap outside close all, except back to a room's panel the popup was opened from
  assert.match(idx, /if \(el\?\.matches\?\.\('\.scrim'\) \|\| el\?\.closest\?\.\('\.sheet-h, \.sheet-fx'\)\) \{ let b = this\._sheet\?\.back; while \(b && b\.type !== 'room'\) b = b\.back; this\._sheet = b \|\| null; \}\s+else this\._sheet = this\._sheet\?\.back \|\| null;/);
  assert.match(idx, /if \(hasBack && !ownBack\)/, 'no second Back beside the media browser’s folder Back');
  assert.match(idx, /data-act="\$\{ownBack \? 'bback' : 'sheet-back'\}"/);
});

test('175: Tile Home’s Favorites tile puts each name beside its icon, so a short button still shows it', async () => {
  const fs = await import('node:fs');
  const css = fs.readFileSync(new URL('../src/ui/tile-styles.js', import.meta.url), 'utf8');
  assert.match(css, /\.tt-scg \.sc\{min-height:0;height:62px;flex-direction:row/);
  assert.match(css, /\.tt-scg \.sc>span:not\(\.ic\)\{flex:1 1 auto;min-width:0;min-height:1\.2em/);
});

test('176: a light or fan can Ask before switching: its hold menu and popup offer it; tap, slider, levels, color and speed all ask', async () => {
  const fs = await import('node:fs');
  const idx = fs.readFileSync(new URL('../src/index.js', import.meta.url), 'utf8');
  const sh = fs.readFileSync(new URL('../src/ui/sheets.js', import.meta.url), 'utf8');
  assert.match(sh, /if \(e\.kind === 'light' \|\| e\.kind === 'fan'\) out\.push\(\['ask-first'/);
  assert.match(sh, /data-act="ask-first"[^`]*Ask before switching/);
  const asks = idx.match(/this\._askChange\(/g).length;
  assert.ok(asks >= 10, `every change goes through _askChange (${asks})`);
  for (const a of ['level', 'kelvin', 'fan-preset', 'fan-osc', 'fan-dir']) assert.match(idx, new RegExp(`case '${a}': if \\(this\\._askChange\\(`), a);
  assert.match(idx, /if \(pop\?\.id === e\.id && pop\.asked\) return false;/, 'after a yes, its popup is free');
  assert.match(idx, /if \(s\?\.eid && this\._sheet\?\.id === s\.eid\) this\._sheet\.asked = true;/);
  const {menuSheet} = await import('../src/ui/sheets.js');
  const {buildModel} = await import('../src/core/model.js');
  const {normalizeProfile} = await import('../src/core/profiles.js');
  const ha = {states: {'light.desk': {state: 'on', attributes: {friendly_name: 'Desk', supported_color_modes: ['brightness'], brightness: 128}}}, areas: [{area_id: 'den', name: 'Den'}], devices: [], entities: [{entity_id: 'light.desk', area_id: 'den'}]};
  const p = normalizeProfile({id: 'x', askFirst: ['light.desk']}), m = buildModel(ha, {placed: {}, names: {}});
  const html = menuSheet({m, p, states: ha.states}, {id: 'light.desk', section: 'room:den'});
  assert.match(html, /data-act="ask-first"[^>]*>[\s\S]*?Ask before switching/);
});

test('177: the bug report redactor takes out names, IDs, addresses and tokens, and keeps versions', async () => {
  const {redact, bugReport, noteError, caughtErrors, domainCounts} = await import('../src/core/bugreport.js');
  const t = redact('Sam’s Kitchen Lamp (light.kitchen_lamp) at http://10.0.0.5:8123/x, 192.168.1.20, fe80::1:2:3:4, nas.local, me@example.com, token eyJabc.def.ghi and abcdefghijklmnopqrstuvwxyz0123456789; PG Dash 3.15.0, Chrome 138', ['Sam', 'Kitchen Lamp', 'Kitchen']);
  for (const bad of ['Sam', 'Kitchen', 'light.kitchen', '10.0.0.5', '192.168', 'fe80', 'nas.local', 'example.com', 'eyJ', 'abcdefghijklmnop']) assert.ok(!t.includes(bad), `${bad} in: ${t}`);
  assert.match(t, /<name>’s <name> \(<id>\)/);
  assert.match(t, /3\.15\.0, Chrome 138/);
  assert.equal(redact('Den', ['Den']), '<name>');
  assert.equal(redact('Golden', ['Den']), 'Golden', 'only whole words');
  for (let i = 0; i < 25; i++) noteError('test', new Error(`boom ${i} in switch.garage_heater`));
  assert.equal(caughtErrors().length, 20);
  assert.deepEqual(domainCounts({'light.a': {}, 'light.b': {}, 'sensor.c': {}}), [['light', 2], ['sensor', 1]]);
  const r = bugReport({version: '3.15.0', installed: '3.15.0', browser: {name: 'Chrome', version: 138}, ha: '2026.12.1', layout: 'tablet', width: 1280, height: 800, ratio: 2, theme: 'auto · flat', pages: ['rooms'], kiosk: true,
    states: {'person.sam': {attributes: {friendly_name: 'Sam'}}, 'light.x': {}}, names: ['Sam'], errors: caughtErrors()});
  assert.match(r, /PG Dash: 3\.15\.0\n/); assert.match(r, /Home Assistant: 2026\.12\.1/); assert.match(r, /Kiosk Satellite: yes/);
  assert.match(r, /Entities: light 1, person 1/);
  assert.match(r, /boom 24 in <id>/); assert.ok(!/boom 4 /.test(r), 'the newest 20');
  assert.ok(!/Sam|garage_heater/.test(r));
  assert.equal(redact('HeadlessChrome/159.0.0.0 Safari', []), 'HeadlessChrome/159.0.0.0 Safari', 'a version is not an address');
  assert.match(bugReport({ha: '2026.12.1', names: ['Home', 'Light'], states: {'light.a': {}}}), /Home Assistant: 2026\.12\.1[\s\S]*Entities: light 1/, 'its own words stay');
});

test('195: a TV that can’t turn itself on gets Turn on through its device’s other player or power switch, or Home Assistant’s Wake on LAN', async () => {
  const {buildModel} = await import('../src/core/model.js');
  const {powerCalls, MP} = await import('../src/core/actions.js');
  const tv = (extra = {}) => ({state: 'off', attributes: {friendly_name: 'Frame', device_class: 'tv', supported_features: 256 | 4 | 8, ...extra}});
  const base = extra => ({states: {'media_player.frame': tv(), ...extra.states}, areas: [{area_id: 'den', name: 'Den'}], devices: [{id: 'd1', name: 'Frame', area_id: 'den', mac: 'aa:bb:cc:dd:ee:ff'}],
    entities: [{entity_id: 'media_player.frame', device_id: 'd1'}, ...(extra.entities || [])], wol: extra.wol});
  let m = buildModel(base({}), {});
  assert.ok(!(m.entities['media_player.frame'].features & MP.on), 'no way to turn it on: no button');
  m = buildModel(base({wol: true}), {});
  assert.ok(m.entities['media_player.frame'].features & MP.on);
  assert.deepEqual(powerCalls(m.entities['media_player.frame'], true), [{domain: 'wake_on_lan', service: 'send_magic_packet', data: {mac: 'aa:bb:cc:dd:ee:ff'}}]);
  m = buildModel(base({wol: true, states: {'switch.frame_power': {state: 'off', attributes: {friendly_name: 'Frame Power'}}}, entities: [{entity_id: 'switch.frame_power', device_id: 'd1'}]}), {});
  assert.deepEqual(powerCalls(m.entities['media_player.frame'], true)[0], {domain: 'switch', service: 'turn_on', data: {entity_id: 'switch.frame_power'}});
  m = buildModel(base({states: {'switch.frame_picture_mode': {state: 'off', attributes: {friendly_name: 'Picture mode'}}}, entities: [{entity_id: 'switch.frame_picture_mode', device_id: 'd1'}]}), {});
  assert.ok(!m.entities['media_player.frame'].powerOn, 'a switch that isn’t its power never turns it on');
  assert.deepEqual(powerCalls(m.entities['media_player.frame'], false)[0].service, 'turn_off');
});

test('196: Announcements settings: quiet hours is HA-nnounce’s own switch, the shown-only rows are gone, and the voice is heard on this display', async () => {
  const fs = await import('node:fs');
  const an = fs.readFileSync(new URL('../src/ui/announce.js', import.meta.url), 'utf8');
  const idx = fs.readFileSync(new URL('../src/index.js', import.meta.url), 'utf8');
  for (const gone of ["setRow('Volume'", "setRow('Chime'", "setRow('Longest recording'", "setRow('Typed messages'", "setRow('Speakers it may use'"]) assert.ok(!an.includes(gone), gone);
  assert.match(an, /data-act="ann-quiet" data-id="\$\{esc\(qs\)\}" role="switch"/);
  assert.match(idx, /case 'ann-quiet': this\._haptic\(\); return this\._call\(\[\{domain: 'switch', service: 'toggle'/);
  assert.match(idx, /r\.platform === 'hannounce' && r\.entity_id\.startsWith\('switch\.'\)/);
  assert.match(idx, /callApi\('POST', 'tts_get_url', \{engine_id: engine, message: VOICE_SAMPLE/);
  assert.match(idx, /new Audio\(this\._hass\.hassUrl \? this\._hass\.hassUrl\(r\.path\) : r\.path\)/);
});

test('197 (4.1.0): Settings → Family: the page, Lists & chores and Family & activity, each list or choice a page further in', async () => {
  const fs = await import('node:fs');
  const f = fs.readFileSync(new URL('../src/ui/family.js', import.meta.url), 'utf8');
  const body = f.slice(f.indexOf('export function familySettings'), f.indexOf('/** Settings → Family → Chores (item 146)'));
  assert.match(body, /setCard\('Lists & chores', `\$\{subRow\('lists', 'To-do lists'[\s\S]*subRow\('chores', 'Chores'[\s\S]*setCard\('Family & activity', `\$\{subRow\('people', 'People'[\s\S]*subRow\('activity', 'Activity & sounds'/);
  assert.match(body, /ctx\.sub === 'people'\) return setCard\('On this display', who[^;]*\+ ringCard\(ctx, setCard\);/);
  assert.match(body, /ctx\.sub === 'activity'\) return setCard\('Activity', sounds/);
  assert.match(body, /Coin flip sounds/);
  assert.match(f, /Which phone rings · this login/);
});

test('199: a computer’s larger text follows its real screen, not the size chosen, and 2K and 4K aren’t roomy', async () => {
  const {uiScale, densityFor, pcSizeOf} = await import('../src/core/device.js');
  const {resolveLayout} = await import('../src/core/layout.js');
  const s = (deviceSize, native) => uiScale({deviceType: 'desktop', deviceSize}, {width: 3840, height: 2030}, {width: 3840, height: 2160}, native);
  assert.equal(s('pc-small', [3840, 2160]), 1.75, 'Small chosen on a 4K screen at 100%: as large as Extra large');
  assert.equal(s('pc-medium', [3840, 2160]), 1.75);
  assert.equal(s('pc-4k', [3840, 2160]), 1.75, 'unchanged where the choice was right');
  assert.equal(s('pc-4k', null), 1.75, 'the choice still counts where the screen can’t be told');
  assert.equal(s('pc-medium', null), 1);
  assert.deepEqual([pcSizeOf([1366, 768]), pcSizeOf([1920, 1080]), pcSizeOf([2560, 1440]), pcSizeOf([3840, 2160])], ['pc-small', 'pc-medium', 'pc-large', 'pc-4k']);
  const d = (deviceType, deviceSize) => densityFor({deviceType, deviceSize}, resolveLayout({width: 2560, height: 1300, deviceType}));
  assert.deepEqual([d('desktop', 'pc-large'), d('desktop', 'pc-4k'), d('tablet', 'large')], ['standard', 'standard', 'roomy']);
});

test('200: a display built by setup starts with photos, Round tiles, names on photos, Airing tips and Compact Tile Home; updates keep theirs', async () => {
  const {startSetup} = await import('../src/core/device.js');
  const {defaultProfile, normalizeProfile, newDisplayPatch} = await import('../src/core/profiles.js');
  const s = startSetup(defaultProfile('n'), {});
  assert.deepEqual([s.photos, s.tiles, s.photoNames], ['yes', 'small', 'show'], 'the photo questions start on the new defaults; each can be changed');
  const p = newDisplayPatch(s, defaultProfile('n'));
  assert.deepEqual([p.roomTiles, p.deviceTiles, p.photoNames, p.roomPopPhoto, p.airTips, p.tiles.space, p.tiles.roomPhoto], ['photos', 'smallphoto', true, true, true, 'compact', 'photo']);
  assert.equal(newDisplayPatch({...s, photos: 'no', tiles: 'large'}, defaultProfile('n')).deviceTiles, 'large', 'an answer wins');
  const d = defaultProfile('x');
  assert.deepEqual([d.roomsGray, d.roomIcons, d.roomActivity, d.roomCamera, d.airTips], [false, 'text', true, true, false], 'the defaults themselves are unchanged, so updates change nothing');
  assert.equal(normalizeProfile({id: 'old', room: 'den', tiles: {space: 'standard'}}).tiles.space, 'standard');
  const up = startSetup({...defaultProfile('u'), room: 'den', layout: 'wide'}, {rooms: {den: {}}});
  assert.equal(up.upgrade, true); assert.equal(up.photos, undefined, 'an upgraded display isn’t given them');
  assert.equal(startSetup(defaultProfile('e'), {edit: true}).photos, undefined);
});

test('211: a thermostat tile in heat or cool mode but idle is tinted, with an outlined badge; heating is brighter; off stays neutral', async () => {
  const {TILE_VIEWS} = await import('../src/ui/tiles.js');
  const {buildModel} = await import('../src/core/model.js');
  const {normalizeProfile} = await import('../src/core/profiles.js');
  const th = (state, action) => ({state, attributes: {friendly_name: 'Hall', current_temperature: 20, temperature: 21, hvac_action: action, supported_features: 1, hvac_modes: ['off', 'heat']}});
  const view = (state, action) => { const ha = {states: {'climate.hall': th(state, action)}, areas: [], devices: [], entities: [{entity_id: 'climate.hall'}]}; const m = buildModel(ha, {});
    return TILE_VIEWS.climate({m, p: normalizeProfile({id: 'x'}), states: ha.states}, 'climate.hall', 'w'); };
  assert.match(view('heat', 'heating').cls, /tt-heat/);
  const idle = view('heat', 'idle');
  assert.match(idle.cls, /tt-armed tt-arm-heat/); assert.match(idle.body, /tt-do armed heat/);
  assert.match(view('cool', 'idle').cls, /tt-arm-cool/);
  assert.doesNotMatch(view('off', 'off').cls, /tt-armed|tt-heat/);
});

test('212: a Room tile can leave out its temperature and humidity (This tile); kept per tile, on by default', async () => {
  const {cleanTiles, TILE_EDITS} = await import('../src/core/tileset.js');
  const sets = {m: [{id: 'a', name: 'Main', items: [{card: 'area.den', size: 'w'}]}]};
  assert.equal(cleanTiles({sets}).sets.m[0].items[0].noRead, undefined);
  const off = TILE_EDITS.noRead(sets.m, {screen: 0, i: 0, off: true});
  assert.equal(cleanTiles({sets: {m: off}}).sets.m[0].items[0].noRead, true);
  assert.equal(TILE_EDITS.noRead(off, {screen: 0, i: 0, off: false})[0].items[0].noRead, undefined);
  // 219 folded the switch into This tile → Top line: a tile that hid its temperature stays Off.
  const {roomTop} = await import('../src/core/tileset.js');
  assert.equal(roomTop({}, {noRead: true}), 'off');
});

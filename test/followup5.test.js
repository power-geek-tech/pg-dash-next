// Follow-up 5: device setup, the saved device profile and About's support summary.
import {test} from 'node:test';
import assert from 'node:assert/strict';
import {buildModel} from '../src/core/model.js';
import {resolveLayout} from '../src/core/layout.js';
import {browserInfo} from '../src/core/browser.js';
import {defaultProfile, normalizeProfile, createProfileStore} from '../src/core/profiles.js';
import {sizesFor, typesFor, hasDevice, isDevice, detectOs, detectDevice, uiScale, densityFor, isConfigured, startSetup, setupSteps, setupPick, setupMove, setupDone, setupPatch} from '../src/core/device.js';
import {withDraft} from '../src/core/quick.js';
import {allSettings} from './settings-pages.js';
import {renderSetup} from '../src/ui/setup.js';

const m = buildModel({areas: [{area_id: 'den', name: 'Den'}, {area_id: 'kitchen', name: 'Kitchen'}], entities: [], states: {}});
const answer = (s, ...values) => values.reduce(setupPick, s);
const fresh = () => ({...startSetup(defaultProfile('d'), {rooms: m.rooms}), deviceName: 'Den tablet', step: 'os'});   // named (item 50), the questions follow

test('every question needs an answer, and None is one for the room', () => {
  let s = fresh();
  assert.equal(s.upgrade, false);
  assert.equal(setupMove(s, 1), s, 'no skipping an unanswered question');
  s = answer(s, 'android', 'tablet');
  assert.equal(s.step, 'deviceSize');
  assert.deepEqual(setupSteps(s), ['name', 'os', 'deviceType', 'deviceSize', 'room', 'look', 'photos', 'tiles', 'photoNames', 'preset', 'review']);   // Quick Setup, since Follow-up 13
  assert.equal(setupMove(s, 1).step, 'deviceSize', 'the tablet size is required');
  s = setupPick(s, 'mini');
  assert.equal(setupDone(s), false);
  s = setupPick(s, '');
  assert.equal(s.step, 'look', 'how it looks is asked next (item 115)');
  s = setupPick(s, 'light');
  assert.equal(setupDone(s), false, 'the preset is asked next');
  s = setupPick(setupPick(s, 'no'), 'large');   // room photos and device tiles (3.7.5)
  s = withDraft(setupPick(s, 'house'), defaultProfile('d'), m);
  assert.equal(setupDone(s), true);
  assert.deepEqual(setupPatch(s), {os: 'android', deviceType: 'tablet', deviceSize: 'mini', room: null, deviceName: 'Den tablet', name: 'Den tablet', theme: 'light'});
});

test('tablet sizes are tailored to the system; phones skip them', () => {
  assert.deepEqual(sizesFor('ios').map(z => z.label), ['iPad mini', 'iPad', 'iPad Pro 11″', 'iPad Pro 13″']);
  assert.deepEqual(sizesFor('android').map(z => z.label), ['Mini', 'Small', 'Medium', 'Large']);
  assert.deepEqual(setupSteps(answer(fresh(), 'ios', 'phone')), ['name', 'os', 'deviceType', 'room', 'look', 'photos', 'tiles', 'photoNames', 'preset', 'review']);
  const html = renderSetup(answer(fresh(), 'ios', 'tablet'), {m});
  assert.match(html, /iPad mini[\s\S]*iPad Pro 11″[\s\S]*iPad Pro 13″/);
  assert.doesNotMatch(html, /Echo Show|>Medium</);
  assert.match(html, /data-act="setup-next" disabled/);
  assert.match(renderSetup(answer(fresh(), 'android', 'tablet'), {m}), /Echo Show 5[\s\S]*Fire HD 10/);
});

test('changing an earlier answer asks again only where the later one no longer fits', () => {
  let s = answer(fresh(), 'android', 'tablet', 'medium', 'den');
  s = setupPick({...s, step: 'os'}, 'ios');
  assert.deepEqual([s.deviceType, s.deviceSize, s.room], ['tablet', null, 'den']);
  assert.equal(setupDone(s), false);
  const pc = setupPick({...s, step: 'os'}, 'computer');
  assert.deepEqual([pc.deviceType, pc.deviceSize, pc.step], ['desktop', null, 'deviceSize'], 'a computer goes straight to its resolution');
  assert.equal(setupPick({...pc, step: 'os'}, 'android').deviceType, null);
});

test('the room step lists Home Assistant areas and Custom; with no areas, Custom still works', () => {
  const s = answer(fresh(), 'computer', 'pc-medium'), html = renderSetup(s, {m});
  assert.match(html, />Custom \(no single room\)<[\s\S]*>Den<[\s\S]*>Kitchen</);
  assert.doesNotMatch(html, /aria-pressed="true"/, 'Custom is not chosen for you');
  assert.match(renderSetup(s, {m: buildModel({areas: [], entities: [], states: {}})}), />Custom \(no single room\)<[\s\S]*no areas yet/);
});

test('a display already in use keeps everything and is offered Later; a new one is not', () => {
  const old = normalizeProfile({...defaultProfile('d', 'den'), os: undefined, name: 'Wall', aliases: {'light.a': 'Lamp'}, hidden: {'room:den': ['light.b']}, shortcuts: ['light.a'], dock: 'top', accent: 'mint', zoom: 130, updatedAt: 5});
  assert.equal(hasDevice(old), false);
  assert.equal(isConfigured(old), true);
  assert.equal(isConfigured({...defaultProfile('z'), updatedAt: 99}), false);
  const s = startSetup(old, {rooms: m.rooms});
  assert.equal(s.room, 'den');
  assert.match(renderSetup(s, {m}), /setup-later/);
  assert.doesNotMatch(renderSetup(fresh(), {m}), /setup-later|setup-cancel/);
  const after = normalizeProfile({...old, ...setupPatch(setupPick(answer(s, 'android', 'tablet', 'medium'), 'den'))});
  assert.deepEqual(after, {...old, os: 'android', deviceType: 'tablet', deviceSize: 'medium'});
  // A phone that already runs with no room has answered None; a wall display hasn't.
  const roomless = {...old, room: null};
  assert.equal(startSetup(roomless, {rooms: m.rooms, phone: true}).room, '');
  assert.equal(startSetup(roomless, {rooms: m.rooms}).room, undefined);
});

test('editing from Settings never touches the room', () => {
  const p = {...defaultProfile('d', 'den'), os: 'android', deviceType: 'tablet', deviceSize: 'small'};
  let s = startSetup(p, {rooms: m.rooms, edit: true});
  assert.equal(setupDone(s), true);
  s = answer(s, 'ios', 'tablet', 'ipad-mini');
  assert.deepEqual(setupPatch(s), {os: 'ios', deviceType: 'tablet', deviceSize: 'ipad-mini'});
});

test('the three fields survive saving and reloading; bad combinations are dropped', async () => {
  const mem = new Map(), local = {getItem: k => mem.get(k) ?? null, setItem: (k, v) => mem.set(k, v)};
  const store = createProfileStore({connection: null, local});
  await store.load();
  await store.save({...store.current(), os: 'android', deviceType: 'tablet', deviceSize: 'mini'});
  const again = createProfileStore({connection: null, local});
  await again.load();
  assert.ok(isDevice(again.current(), {os: 'android', deviceType: 'tablet', deviceSize: 'mini'}));
  const n = x => { const {os, deviceType, deviceSize} = normalizeProfile({...defaultProfile('d'), ...x}); return [os, deviceType, deviceSize]; };
  assert.deepEqual(n({os: 'ios', deviceType: 'tablet', deviceSize: 'mini'}), ['ios', 'tablet', null]);
  assert.deepEqual(n({os: 'ios', deviceType: 'phone', deviceSize: 'ipad'}), ['ios', 'phone', null]);
  assert.deepEqual(n({os: 'toString', deviceType: 'phone'}), [null, null, null]);
  for (const [os, type] of [['ios', 'tablet'], ['android', 'tablet'], ['computer', 'desktop']]) for (const z of sizesFor(os)) assert.deepEqual(n({os, deviceType: type, deviceSize: z.id}), [os, type, z.id]);
  assert.deepEqual(n({os: 'computer', deviceType: 'tablet', deviceSize: 'small'}), ['computer', 'desktop', null], '1.5.2 computers are asked for their resolution');
  assert.deepEqual(typesFor('android'), ['phone', 'tablet']);
});

test('the profile sets spacing, and the real screen still decides', () => {
  const d = (deviceSize, width, height) => densityFor({deviceType: 'tablet', deviceSize}, resolveLayout({width, height, deviceType: 'tablet'}));
  assert.equal(d('medium', 1280, 800), 'standard');
  assert.equal(d('medium', 640, 1024), 'standard');
  assert.equal(d('small', 1280, 800), 'tight');
  assert.equal(d('mini', 960, 480), 'standard', 'the Mini layout has its own spacing');
  assert.equal(d('ipad-pro-13', 1376, 1000), 'roomy');
  assert.equal(d('ipad-pro-13', 1032, 1340), 'roomy');
  assert.equal(d('large', 1280, 720), 'standard', 'a large panel with a small viewport has no room to spare');
  assert.equal(densityFor({deviceType: null, deviceSize: null}, resolveLayout({width: 1280, height: 800})), 'standard');
  assert.equal(resolveLayout({width: 600, height: 1000, deviceType: 'phone'}).name, 'phone');
  assert.equal(resolveLayout({width: 600, height: 1000, deviceType: 'tablet'}).name, 'portrait');
  assert.equal(resolveLayout({width: 1000, height: 600, deviceType: 'phone'}).name, 'compact', 'rotation still counts');
});

test('About separates selected from detected and follows the profile', () => {
  const about = (p, detected) => { const h = allSettings({m, p, layout: resolveLayout({width: 1280, height: 744}), household: {hidden: []}, states: {}, synced: true, version: '9.9.9', browser: {name: 'Android WebView', version: 155}, detected}); return h.slice(h.indexOf('data-key="about-setup"')); };
  const p = {...defaultProfile('d', 'den'), os: 'android', deviceType: 'tablet', deviceSize: 'medium'}, det = {os: 'android', width: 1280, height: 800, ratio: 1.5};
  const html = about(p, det), [sel, found] = html.split('Detected on device');
  assert.match(sel, /Selected in setup[\s\S]*Android[\s\S]*Tablet[\s\S]*Medium/);
  assert.match(found, /This dashboard[\s\S]*9\.9\.9[\s\S]*Wide · chosen automatically/);
  assert.match(found, /1280 × 800 at 1\.5×[\s\S]*1280 × 744[\s\S]*Landscape[\s\S]*Android WebView 155/);
  assert.doesNotMatch(html, /Den/, 'no household names in the screenshot');
  assert.match(about({...p, os: 'ios', deviceSize: 'ipad-mini'}, det).split('Detected')[0], /iOS \/ iPadOS[\s\S]*iPad mini/);
  assert.match(about(defaultProfile('d'), det), /Not answered/);
});

test('systems and Apple web views are recognized', () => {
  const PAD = 'Mozilla/5.0 (iPad; CPU OS 18_2 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Mobile/15E148';
  const MAC = 'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/605.1.15 (KHTML, like Gecko)';
  assert.equal(detectOs(PAD), 'ios');
  assert.equal(detectOs(MAC, 5), 'ios');
  assert.equal(detectOs(MAC, 0), 'computer');
  assert.equal(detectOs('Mozilla/5.0 (Linux; Android 17; KFTRWI; wv)'), 'android');
  assert.equal(detectOs(''), null);
  assert.deepEqual(browserInfo(PAD), {name: 'iOS WebView', version: 18});
  assert.deepEqual(browserInfo(MAC), {name: 'WebKit WebView', version: null});
  assert.deepEqual(browserInfo('Mozilla/5.0 (iPhone; CPU iPhone OS 17_5 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/17.5 Mobile/15E148 Safari/604.1'), {name: 'Safari', version: 17});
});

test('setup tags what it detects: type, and size only from a recognized model', () => {
  const wv = (model, mobile = '') => `Mozilla/5.0 (Linux; Android 11; ${model} Build/X; wv) AppleWebKit/537.36 (KHTML, like Gecko) Version/4.0 Chrome/138.0.0.0${mobile} Safari/537.36`;
  const d = x => { const r = detectDevice(x); return [r.os, r.deviceType, r.deviceSize]; };
  for (const [model, size] of [['KFTRWI', 'medium'], ['KFTRPWI', 'medium'], ['KFTUWI', 'medium'], ['KFSNWI', 'medium'], ['KFMAWI', 'medium'], ['ATTQUWI', 'medium'], ['KFONWI', 'small'], ['KFRAWI', 'small'],
    ['KFRAPWI', 'small'], ['KFRASWI', 'small'], ['KFQUWI', 'small'], ['KFJWI', 'small'], ['KFARWI', 'mini'], ['ATSPWI', 'large'], ['SM-X110', 'small'], ['SM-X210', 'medium'], ['Pixel Tablet', 'medium']])
    assert.deepEqual(d({ua: wv(model)}), ['android', 'tablet', size], model);
  // Converted Echo Shows call themselves Mobile: the name or the codename settles it.
  assert.deepEqual(d({ua: wv('Echo Show 5 1st Gen (KS)', ' Mobile'), width: 960, height: 480}), ['android', 'tablet', 'mini']);
  assert.deepEqual(d({ua: wv('K', ' Mobile'), model: 'Amazon athena', kiosk: true}), ['android', 'tablet', 'small']);
  assert.deepEqual(d({ua: wv('Echo Show 15')}), ['android', 'tablet', 'large']);
  // The kitchen kind of smart display: same board, two sizes.
  assert.deepEqual(d({ua: wv('iot_msm8x53_som'), width: 641, height: 1024, ratio: 1.875, kiosk: true}), ['android', 'tablet', 'medium']);
  assert.deepEqual(d({ua: wv('iot_msm8x53_som'), width: 1280, height: 800}), ['android', 'tablet', 'small']);
  assert.deepEqual(d({ua: wv('Pixel 9', ' Mobile'), width: 412, height: 915}), ['android', 'phone', null]);
  assert.deepEqual(d({ua: wv('Unknown', ' Mobile'), landscape: true}), ['android', 'tablet', null]);
  assert.deepEqual(d({ua: wv('Unknown'), width: 1280, height: 800}), ['android', 'tablet', null], 'no guess from pixels');
  const mac = 'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/605.1.15 (KHTML, like Gecko)', pad = (width, height) => d({ua: mac, touchPoints: 5, width, height})[2];
  assert.deepEqual([pad(744, 1133), pad(1180, 820), pad(834, 1210), pad(1376, 1032), pad(768, 1024)], ['ipad-mini', 'ipad', 'ipad-pro-11', 'ipad-pro-13', null]);
  assert.deepEqual(d({ua: 'Mozilla/5.0 (iPhone; CPU iPhone OS 18_2 like Mac OS X) AppleWebKit/605.1.15'}), ['ios', 'phone', null]);
  assert.deepEqual(d({ua: mac}), ['computer', 'desktop', null]);

  const detected = {os: 'android', deviceType: 'tablet', deviceSize: 'medium'}, tagged = s => [...renderSetup(s, {m, detected}).matchAll(/data-v="([\w-]+)"(?:(?!<\/button>)[\s\S])*class="tag"/g)].map(x => x[1]);
  assert.deepEqual(tagged(fresh()), ['android']);
  assert.deepEqual(tagged(answer(fresh(), 'android')), ['tablet']);
  assert.deepEqual(tagged(answer(fresh(), 'android', 'tablet')), ['medium']);
  assert.deepEqual(tagged(answer(fresh(), 'computer')), [], 'no tag once the answer differs from what was detected');
  assert.doesNotMatch(renderSetup(answer(fresh(), 'android'), {m, detected}), /aria-pressed="true"/, 'a tag never chooses');
});

test('a computer is asked for its resolution, and it is detected through display scaling and zoom', () => {
  let s = answer(fresh(), 'computer');
  assert.deepEqual(setupSteps(s), ['name', 'os', 'deviceSize', 'room', 'look', 'photos', 'tiles', 'photoNames', 'preset', 'review']);
  const win = (width, height, ratio = 1) => detectDevice({ua: 'Mozilla/5.0 (Windows NT 10.0; Win64; x64)', touchPoints: 10, width, height, ratio}).deviceSize;
  const html = renderSetup(s, {m, detected: {os: 'computer', deviceType: 'desktop', deviceSize: 'pc-large'}});
  assert.match(html, /Small[\s\S]*Below 1080p[\s\S]*Medium[\s\S]*Large[\s\S]*1440p[\s\S]*Detected[\s\S]*Extra large[\s\S]*4K/);
  assert.equal(html.match(/Detected/g).length, 1);
  assert.doesNotMatch(html, /Echo|Desktop|Tablet/);
  s = answer(s, 'pc-4k', '');
  assert.deepEqual(setupPatch(s), {os: 'computer', deviceType: 'desktop', deviceSize: 'pc-4k', room: null, deviceName: 'Den tablet', name: 'Den tablet'});
  for (const [w, h, want] of [[1366, 768, 'pc-small'], [1440, 900, 'pc-small'], [1600, 900, 'pc-small'], [1680, 1050, 'pc-small'], [1920, 1080, 'pc-medium'], [1920, 1200, 'pc-medium'], [1080, 1920, 'pc-medium'],
    [2560, 1080, 'pc-medium'], [2560, 1440, 'pc-large'], [2560, 1600, 'pc-large'], [3440, 1440, 'pc-large'], [3840, 2160, 'pc-4k'], [3840, 2400, 'pc-4k'], [5120, 2160, 'pc-4k'], [5120, 2880, 'pc-4k']]) {
    assert.equal(win(w, h), want, `${w}×${h}`);
    for (const scale of [1.25, 1.5, 2]) assert.equal(win(Math.round(w / scale), Math.round(h / scale), scale), want, `${w}×${h} with Windows at ${scale * 100}%`);
    for (const zoom of [1.1, 0.9]) assert.equal(win(w, h, zoom), want, `${w}×${h} zoomed to ${zoom * 100}%`);
  }
  assert.equal(win(1728, 1117, 2), 'pc-large', 'a 16-inch MacBook Pro');
  assert.equal(win(2240, 1260, 2), 'pc-4k', 'a 24-inch iMac');
});

test('computer sizes set spacing, and Settings can change the size directly', () => {
  const d = (deviceSize, width, height) => densityFor({deviceType: 'desktop', deviceSize}, resolveLayout({width, height, deviceType: 'desktop'}));
  assert.deepEqual([d('pc-small', 1366, 650), d('pc-medium', 1920, 950), d('pc-large', 2560, 1300), d('pc-4k', 1280, 600)], ['tight', 'standard', 'standard', 'standard']   /* 199: computers aren't roomy */);
  const p = {...defaultProfile('d', 'den'), os: 'computer', deviceType: 'desktop', deviceSize: 'pc-medium'};
  const html = allSettings({m, p, layout: resolveLayout({width: 1920, height: 950}), household: {hidden: []}, states: {}, synced: true, version: 't', browser: null,
    detected: {os: 'computer', deviceType: 'desktop', deviceSize: 'pc-large', screen: [2560, 1440], width: 1920, height: 950, ratio: 1}});
  assert.match(html, /Computer · Medium \(about 1080p\)/);
  // 4.1.0: Model or size opens the list of sizes; the one chosen is ticked
  assert.match(html, /data-k="deviceSize" data-v="pc-medium" aria-pressed="true"[\s\S]*Medium · About 1080p<[\s\S]*Large · About 1440p \(2K\) · Detected</);
  assert.match(html, /Resolution[\s\S]*Screen<\/span><b>2560 × 1440/);
  assert.doesNotMatch(allSettings({m, p: {...p, os: 'android', deviceType: 'phone', deviceSize: null}, layout: resolveLayout({width: 412, height: 900}), household: {hidden: []}, states: {}, synced: true, version: 't', browser: null}), /data-set="deviceSize"/);
});

test('high-resolution computers get larger text, unless the system already enlarges it', () => {
  const s = (deviceSize, w, h, aw = w, ah = h - 130) => uiScale({deviceType: 'desktop', deviceSize}, {width: aw, height: ah}, {width: w, height: h});
  assert.deepEqual([s('pc-small', 1366, 768), s('pc-medium', 1920, 1080), s('pc-medium', 3840, 2160)], [1, 1, 1], 'only Large and Extra large');
  assert.deepEqual([s('pc-large', 2560, 1440), s('pc-large', 3440, 1440), s('pc-large', 1440, 2560)], [1.25, 1.25, 1.25]);
  assert.deepEqual([s('pc-4k', 3840, 2160), s('pc-4k', 2560, 1440), s('pc-4k', 1920, 1080)], [1.75, 1.25, 1], '4K at 100%, 150% and 200% in Windows');
  assert.equal(s('pc-large', 1728, 1117), 1, 'a MacBook');
  assert.equal(s('pc-4k', 1920, 1080), 1, 'a wrong choice on a 1080p screen does no harm');
  assert.equal(s('pc-large', 2560, 1440, 1280, 1300), 1.15, 'half the screen');
  assert.equal(s('pc-4k', 3840, 2160, 1000, 600), 1, 'a small window');
  for (const [w, h] of [[1280, 720], [1400, 900], [1920, 1000], [2560, 1310], [3840, 2030]]) {
    const layout = scale => resolveLayout({width: w, height: h, deviceType: 'desktop', scale}).name;
    assert.equal(layout(s('pc-4k', 3840, 2160, w, h)), layout(1), `${w}×${h} keeps its layout`);
  }
  assert.equal(uiScale({deviceType: 'tablet', deviceSize: 'large'}, {width: 3840, height: 2000}, {width: 3840, height: 2160}), 1, 'tablets never');
  assert.equal(uiScale({deviceType: 'desktop', deviceSize: 'pc-4k'}, {width: 3840, height: 2000}, undefined), 1);
});

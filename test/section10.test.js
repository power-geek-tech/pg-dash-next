// Section 10: visual polish. A per-display background tint for the flat theme (alongside the unchanged dark/light
// modes and accents), and light motion that stops for reduced-motion devices, on request, or on a slow display.
import {test} from 'node:test';
import assert from 'node:assert/strict';
import {normalizeProfile, defaultProfile, TINTS} from '../src/core/profiles.js';
import {motionState, isSlow, sampleFps, SLOW_FPS} from '../src/core/motion.js';
import {allSettings} from './settings-pages.js';
import {buildModel} from '../src/core/model.js';
import {CSS} from '../src/ui/styles.js';

test('tint and motion are saved per display, default to Auto, and reject unknown values', () => {
  const d = defaultProfile('d');
  assert.equal(d.tint, 'auto');
  assert.equal(d.motion, 'auto');
  for (const t of ['red', 'green', 'blue', 'purple', 'neutral']) assert.equal(normalizeProfile({...d, tint: t}).tint, t);
  assert.equal(normalizeProfile({...d, tint: 'chartreuse'}).tint, 'auto');
  assert.equal(normalizeProfile({...d, motion: 'off'}).motion, 'off');
  assert.equal(normalizeProfile({...d, motion: 'fast'}).motion, 'auto');
  // Older profiles (no tint, no motion) keep today's look, and theme/accent are untouched by a tint.
  const old = normalizeProfile({id: 'd', theme: 'light', accent: 'mint'});
  assert.deepEqual([old.tint, old.motion, old.theme, old.accent], ['auto', 'auto', 'light', 'mint']);
  // A saved profile survives a JSON round trip (what HA and localStorage hold).
  const saved = JSON.parse(JSON.stringify(normalizeProfile({...d, tint: 'purple', motion: 'on'})));
  assert.deepEqual([normalizeProfile(saved).tint, normalizeProfile(saved).motion], ['purple', 'on']);
});

test('motion: reduced-motion holds everything still; Background motion Off stops the drift; Auto stops only the drift on a slow display; On ignores the frame check', () => {
  assert.equal(motionState('auto').mode, 'on');
  assert.equal(motionState('auto', {slow: true}).mode, 'lite');
  assert.equal(motionState('on', {slow: true}).mode, 'on');
  assert.equal(motionState('off').mode, 'still');                // Background motion off: only the drift stops
  for (const p of ['auto', 'on']) {
    const s = motionState(p, {reduced: true});
    assert.equal(s.mode, 'off');
    assert.match(s.why, /reduced motion/);
  }
});

test('the frame check: two samples, the better counts; a hidden page gives no verdict', async () => {
  const seq = list => { let i = 0; return async () => list[i++]; };
  const now = async () => {};
  assert.equal(await isSlow(seq([12, 22]), now), true);
  assert.equal(await isSlow(seq([12, 55]), now), false);        // one busy moment doesn't decide it
  assert.equal(await isSlow(seq([null, SLOW_FPS - 1]), now), true);
  assert.equal(await isSlow(seq([null, null]), now), null);
  // sampleFps counts frames over the window and gives up when the page is hidden
  let t = 0;
  const raf = cb => setImmediate(() => { t += 20; cb(t); });
  assert.equal(Math.round(await sampleFps(1000, raf, () => t, () => false)), 50);
  assert.equal(await sampleFps(1000, raf, () => t, () => true), null);
});

test('Settings → Look offers Studio the tints and motion, marking this display’s choice', () => {
  const house = {areas: [{area_id: 'den', name: 'Den'}], entities: [], states: {}};
  const p = normalizeProfile({...defaultProfile('d'), skin: 'studio', tint: 'green', motion: 'off'});
  const html = allSettings({m: buildModel(house), p, layout: {name: 'wide', width: 1280, height: 800}, household: {hidden: []}, states: {}, synced: true, version: 't', browser: null, motion: motionState(p.motion)});
  for (const t of TINTS) assert.match(html, new RegExp(`data-k="tint" data-v="${t}"`));
  assert.match(html, /data-k="tint" data-v="green" aria-pressed="true" aria-label="Background: Green"/);
  assert.match(html, /data-k="tint" data-v="red" aria-pressed="false"/);
  assert.match(html, /data-k="motion" data-v="off" aria-pressed="true"/);
  assert.match(html, /The background holds still/);
  assert.match(html, /data-k="animations" data-v="false" role="switch" aria-checked="true"/);
  // theme and accent rows are still there
  assert.match(html, /data-k="theme" data-v="light"/);
  assert.match(html, /data-k="accent" data-v="amber"/);
});

test('styles: every tint has a dark and a light palette; cards drop the backdrop blur; motion modes are wired', () => {
  for (const t of TINTS.filter(t => t !== 'auto')) {
    assert.match(CSS, new RegExp(`\\.pg\\[data-tint=${t}\\]\\{--amb-base:`));
    assert.match(CSS, new RegExp(`\\.pg\\[data-theme=light\\]\\[data-tint=${t}\\]\\{--amb-base:`));
  }
  assert.match(CSS, /\.card,\.logo,\.rc\{backdrop-filter:none/);
  assert.match(CSS, /\.pg\[data-sheet\]\) \.blob\{animation-play-state:paused\}/);
  assert.match(CSS, /:is\(\.pg\[data-motion=off\],\.pg\[data-motion=static\]\) \.blob\{animation:none\}/);
  assert.match(CSS, /\.pg\[data-motion=still\] \.blob\{animation:none\}/);
  assert.match(CSS, /prefers-reduced-motion:reduce\)\{\.blob\{animation:none\}/);
});

test('Animations off (low-power mode): saved per display, overrides everything, and makes the page fully static', () => {
  const d = defaultProfile('d');
  assert.equal(d.animations, true);
  assert.equal(normalizeProfile({...d, animations: false}).animations, false);
  assert.equal(normalizeProfile({id: 'd'}).animations, true);              // older profiles keep animations
  assert.equal(normalizeProfile({...d, animations: 'nope'}).animations, true);
  for (const pref of ['auto', 'on', 'off']) for (const reduced of [false, true]) {
    assert.equal(motionState(pref, {animations: false, reduced, slow: true}).mode, 'static');
  }
  // Settings: the switch reads off, and Background motion is hidden while everything is static.
  const house = {areas: [{area_id: 'den', name: 'Den'}], entities: [], states: {}};
  const p = normalizeProfile({...d, animations: false});
  const html = allSettings({m: buildModel(house), p, layout: {name: 'wide', width: 1280, height: 800}, household: {hidden: []}, states: {}, synced: true, version: 't', browser: null, motion: motionState(p.motion, {animations: false})});
  assert.match(html, /data-k="animations" data-v="true" role="switch" aria-checked="false"/);
  assert.match(html, /everything holds still, for older or slower displays/);
  assert.doesNotMatch(html, /data-k="motion"/);
  // CSS: no animation, transition or blur; plain gradients instead of blurred blobs.
  assert.match(CSS, /\.pg\[data-motion=static\]\) :is\(\*,\*::before,\*::after\)\{animation-duration:\.01s!important;animation-iteration-count:1!important/);
  assert.match(CSS, /\.pg\[data-motion=static\] :is\(\*,\*::before,\*::after\)\{backdrop-filter:none!important/);
  assert.match(CSS, /\.pg\[data-motion=static\] \.blob\{filter:none/);
});


test('Flat, the default, offers mode and accent but no background: nothing moves behind its cards', () => {
  const house = {areas: [{area_id: 'den', name: 'Den'}], entities: [], states: {}};
  const p = normalizeProfile({...defaultProfile('d'), accent: 'mint', weatherFx: false});   // Enhanced animations (on by default since 2.15.7) offer Background motion
  assert.equal(p.skin, 'flat');
  assert.equal(defaultProfile('d').accent, 'blue');
  const html = allSettings({m: buildModel(house), p, layout: {name: 'wide', width: 1280, height: 800}, household: {hidden: []}, states: {}, synced: true, version: 't', browser: null, motion: motionState(p.motion)});
  for (const a of ['blue', 'sky', 'mint', 'iris', 'coral', 'amber']) assert.match(html, new RegExp(`data-k="accent" data-v="${a}"`));
  assert.match(html, /data-k="accent" data-v="mint" aria-pressed="true"/);
  assert.match(html, /data-k="theme" data-v="light"/);
  assert.doesNotMatch(html, /data-k="tint"/);
  assert.doesNotMatch(html, /data-k="motion"/);
  for (const a of ['blue', 'sky', 'mint', 'iris', 'coral', 'amber']) {
    assert.match(CSS, new RegExp(`\\.pg\\[data-skin=flat\\]\\[data-accent=${a}\\]\\{--accent:`));
    assert.match(CSS, new RegExp(`\\.pg\\[data-skin=flat\\]\\[data-theme=light\\]\\[data-accent=${a}\\]\\{--accent:`));
  }
});

// Device setup: one question per screen (system, device type, tablet size or screen resolution, Home room), then Quick Setup on a new display. Shown on
// its first run, once (without Quick Setup) on displays set up before device profiles existed, and from Settings. Nothing is saved until the end.
import {icon} from './icons.js';
import {esc} from './html.js';
import {presetChoices, quickReview} from './quick.js';
import {PRESETS} from '../core/profiles.js';
import {OS_NAMES, TYPE_NAMES, typesFor, sizesFor, setupSteps, setupAnswered, setupIsLast, setupDone} from '../core/device.js';
import {spaceNameInput} from './spaces.js';

const OS_CHOICES = [['ios', 'tabletup', 'iPhone and iPad'], ['android', 'android', 'Phones, tablets, Fire tablets, converted smart displays'], ['computer', 'monitor', 'Windows, Mac, Linux, ChromeOS']];
const TYPE_ICONS = {phone: 'phone', tablet: 'tablet'};
const TYPE_NOTES = {
  ios: {phone: 'iPhone', tablet: 'iPad'},
  android: {phone: 'Any Android phone', tablet: 'Includes Fire tablets and smart displays'},
};

/** A tablet drawn to scale, so the sizes can be compared at a glance. */
function sizeGlyph({inches, ratio}) {
  const k = 4.1, h = inches * k / Math.hypot(1, ratio), w = h * ratio, x = (60 - w) / 2, y = (36 - h) / 2, n = v => v.toFixed(1);
  return `<svg class="dev" viewBox="0 0 60 36" aria-hidden="true"><rect x="${n(x)}" y="${n(y)}" width="${n(w)}" height="${n(h)}" rx="2.6"/><path d="M${n(30 - w * .12)} ${n(y + h - 2.6)}h${n(w * .24)}"/></svg>`;
}

/** A computer screen: a laptop for the low resolutions, then monitors that grow with theirs, each with its resolution on it. */
function pcGlyph({inches, laptop, tag}) {
  const h = inches * 1.9, w = h * 16 / 9, x = (60 - w) / 2, y = (32 - h) / 2, b = y + h, n = v => v.toFixed(1);
  const stand = laptop ? `M${n(x - 4)} ${n(b + 2.4)}h${n(w + 8)}` : `M30 ${n(b)}v3M${n(30 - w * .16)} ${n(b + 3)}h${n(w * .32)}`;
  return `<svg class="dev pc" viewBox="0 0 60 36" aria-hidden="true"><rect x="${n(x)}" y="${n(y)}" width="${n(w)}" height="${n(h)}" rx="1.8"/><path d="${stand}"/><text x="30" y="${n(y + h / 2 + 2.3)}">${tag}</text></svg>`;
}

const choice = (value, picked, art, label, range, note, tag = '') => `<button class="dchoice" data-act="setup-pick" data-v="${esc(value)}" aria-pressed="${picked}">
    ${art}<b>${esc(label)}</b>${range ? `<span class="rng">${esc(range)}</span>` : ''}<small>${esc(note)}</small>${tag ? `<i class="tag">${esc(tag)}</i>` : ''}</button>`;

const QUESTIONS = {
  os: () => ['What does this device run?', 'For a converted device, choose what it runs now.'],
  deviceType: () => ['What kind of device is it?', ''],
  deviceSize: s => (s.os === 'ios' ? ['Which iPad is it?', 'Choose the closest screen size.'] : s.os === 'computer' ? ['What’s the screen’s resolution?', 'The screen’s own resolution, not the window’s size. Choose the closest one.'] : ['How big is the screen?', 'Measured corner to corner. Choose the closest one.']),
  room: () => ['Which room is this device in?', 'Home shows this room’s lights, fans and media. Choose Custom for a device that moves around or covers the whole house, then pick its devices from any room.'],
  preset: s => ['How will this display be used?', s.quick ? 'Choose a starting point. You can adjust what it suggests before anything changes.' : 'Choose a starting point. Next, you can turn pages, rooms and devices on or off.'],
  review: s => [s.quick === 'adjust' ? 'Devices on this display' : `Review ${PRESETS[s.preset].label}`, 'Tap anything to turn it on or off here. Other displays and Home Assistant permissions don’t change.'],
};

const TAG = 'Detected';

/** `seen` is detectDevice()'s answer. Its type and size only count while the chosen system (and type) match what was detected. */
function body(s, m, seen, p) {
  if (s.step === 'preset') return presetChoices(s, m, s.quick ? p?.room : s.room, s.quick ? p?.preset : null);
  if (s.step === 'review') return s.draft ? quickReview(s, m) : '';
  const type = seen.os === s.os ? seen.deviceType : null, size = type === s.deviceType ? seen.deviceSize : null;
  if (s.step === 'os') return `<div class="dchoices">${OS_CHOICES.map(([id, ic, note]) => choice(id, s.os === id, icon(ic), OS_NAMES[id], '', note, seen.os === id ? TAG : '')).join('')}</div>`;
  if (s.step === 'deviceType') return `<div class="dchoices">${typesFor(s.os).map(id => choice(id, s.deviceType === id, icon(TYPE_ICONS[id]), TYPE_NAMES[id], '', TYPE_NOTES[s.os][id], type === id ? TAG : '')).join('')}</div>`;
  if (s.step === 'deviceSize') return `<div class="dchoices sizes">${sizesFor(s.os).map(z => choice(z.id, s.deviceSize === z.id, s.os === 'computer' ? pcGlyph(z) : sizeGlyph(z), z.label, z.range, z.note, size === z.id ? TAG : '')).join('')}</div>`;
  const floors = [...m.floors.map(f => [f.name, f.rooms]), ...(m.unassignedRooms.length ? [[m.floors.some(f => f.rooms.length) ? 'Other' : 'Rooms', m.unassignedRooms]] : [])].filter(([, rs]) => rs.length);
  const chip = (id, name) => `<button class="chip" data-act="setup-pick" data-v="${esc(id)}" aria-pressed="${s.room === id}">${esc(name)}</button>`;
  const custom = `<button class="chip custom" data-act="setup-pick" data-v="" aria-pressed="${s.room === ''}"><b>Custom (no single room)</b><small>Pick devices from any room</small></button>`;
  // Custom asks for a name now; devices are added from the card on Home. Nothing is saved until Finish.
  const named = s.room === '' ? `<label class="space-name"><span>What should this be called?</span>${spaceNameInput(s.spaceName ?? p?.spaces?.[0]?.name ?? '', 'data-setup-space')}</label>` : '';
  return `<div class="pickrooms none">${custom}</div>${named}
    ${floors.length ? floors.map(([name, rs]) => `<div class="floor-t">${esc(name)}</div><div class="pickrooms">${rs.map(id => chip(id, m.rooms[id].name)).join('')}</div>`).join('')
      : '<div class="empty">Home Assistant has no areas yet. Choose Custom for now, then pick a room in Settings once you’ve added areas.</div>'}`;
}

/** A new display that looks like one already set up here, opened at another address: use that one? (deviceMark in device.js) */
function twinCard(s) {
  if (!s.twins?.length || s.step !== 'os') return '';
  const one = s.twins.length === 1;
  return `<section class="card twin" data-key="setup-twin"><div class="eyebrow">Already set up?</div><h2>${one ? `Is this the ${esc(s.twins[0].name)}?` : 'Is this one of these displays?'}</h2>
    <p>It looks like a device already set up here, opened at another address (away from home, or through Nabu Casa). Each address keeps its own copy in the browser, so it didn’t recognize itself. Its settings are saved in Home Assistant, so it can pick them up again.</p>
    <div class="setup-nav">${s.twins.map(t => `<button class="chip accent" data-act="setup-same" data-v="${esc(t.id)}">${icon('check')}${one ? 'Yes, use its settings' : esc(t.name)}</button>`).join('')}
      <button class="chip" data-act="setup-same-no">No, set up a new display</button></div></section>`;
}

export function renderSetup(s, {m, p = null, detected = {}}) {
  const steps = setupSteps(s), i = steps.indexOf(s.step), last = setupIsLast(s), [title, hint] = QUESTIONS[s.step](s);
  const ready = last ? setupDone(s) : setupAnswered(s, s.step);
  const leave = s.edit ? ['setup-cancel', 'Cancel'] : s.upgrade ? ['setup-later', 'Later'] : null;
  return `<div class="setup view" data-key="setup-${s.step}">${twinCard(s)}<section class="card">
    <div class="eyebrow">${s.quick ? 'Quick Setup' : s.edit ? 'This device' : 'Device setup'}${steps.length > 1 ? ` · Step ${i + 1}` : ''}</div><h1>${title}</h1>
    <p>${s.upgrade && s.step === 'os' ? 'New in this version: a few questions about this device. Your current settings stay as they are. ' : ''}${hint}</p>
    ${body(s, m, detected, p)}
    <div class="setup-nav">${i ? `<button class="chip" data-act="setup-back">${icon('back')}Back</button>` : ''}${leave ? `<button class="chip" data-act="${leave[0]}">${leave[1]}</button>` : ''}
      <button class="chip accent go" data-act="${last ? 'setup-finish' : 'setup-next'}" ${ready ? '' : 'disabled'}>${last ? (s.edit ? 'Save' : 'Finish') : 'Next'}</button></div>
  </section></div>`;
}

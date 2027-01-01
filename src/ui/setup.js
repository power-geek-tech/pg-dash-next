// Device setup: one question per screen (new or synced with another display, system, device type, tablet size or screen resolution, Home room, then how it looks), then Quick Setup on a new display. Shown on
// its first run, once (without Quick Setup) on displays set up before device profiles existed, and from Settings. Nothing is saved until the end.
import {icon} from './icons.js';
import {esc} from './html.js';
import {presetChoices, quickReview} from './quick.js';
import {PRESETS} from '../core/profiles.js';
import {OS_NAMES, TYPE_NAMES, agoWords, leftoversFor, typesFor, sizesFor, setupSteps, setupAnswered, setupIsLast, setupDone} from '../core/device.js';
import {spaceNameInput} from './spaces.js';

const OS_CHOICES = [['ios', 'tabletup', 'iPhone and iPad'], ['android', 'android', 'Phones, tablets, Fire tablets, converted smart displays'], ['computer', 'monitor', 'Windows, Mac, Linux, ChromeOS']];
const LOOKS = [['auto', 'cloudsun', 'Auto', 'Light by day, dark at night'], ['dark', 'moon', 'Dark', 'Dark all the time'], ['light', 'sun', 'Light', 'Light all the time']];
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
  start: () => ['Set up this display', 'Start a new display, or share the settings of one you’ve already set up.'],
  name: s => ['What should this device be called?', s.start === 'sync' ? 'So you can tell your synced devices apart, such as Sam’s phone or Office Mac.' : 'Such as Kitchen tablet or Sam’s phone. It tells your displays apart, and you can change it in Settings.'],
  // 3.8.1: which way it goes, in so many words: this device takes the other's dashboard, and that one isn't changed.
  syncWith: s => ['Which display should this sync with?', `This device takes that display’s pages, rooms, theme and favorites. That display isn’t changed. After this, a change on either one shows on both. Next, choose what kind of device this is.${s.user ? ` Only displays set up while signed in to Home Assistant as ${esc(s.user)} are listed.` : ''}`],
  leftover: s => { const one = leftoversFor(s).length === 1;
    return [`This device has ${one ? 'a display' : 'displays'} of its own saved`, `${one ? 'It was' : 'They were'} set up on this device before. Once it syncs, ${one ? 'it isn’t' : 'they aren’t'} used here any more. The display you’re syncing with isn’t changed either way.`]; },
  os: () => ['What does this device run?', 'For a converted device, choose what it runs now.'],
  deviceType: () => ['What kind of device is it?', ''],
  deviceSize: s => (s.os === 'ios' ? ['Which iPad is it?', 'Choose the closest screen size.'] : s.os === 'computer' ? ['What’s the screen’s resolution?', 'The screen’s own resolution, not the window’s size. Choose the closest one.'] : ['How big is the screen?', 'Measured corner to corner. Choose the closest one.']),
  room: () => ['Which room is this device in?', 'Home shows this room’s lights, fans and media. Choose Custom for a device that moves around or covers the whole house, then pick its devices from any room.'],
  look: () => ['How should it look?', 'More themes, such as Studio, Starship and Synthwave, are in Settings → Appearance.'],
  photos: () => ['Show room photos?', 'Each room’s picture from its area in Home Assistant, on the Rooms page, the Inside reading on Home and the room’s popup. Rooms without one stay plain. More options are in Settings → Rooms.'],
  tiles: s => (s.photos === 'yes' ? ['How big should device tiles be?', 'Lights, switches, fans and shades in a room. Hold one to give it a photo. More options are in Settings → Rooms → Device tiles.']
    : ['How big should device tiles be?', 'Lights, switches, fans and shades in a room. More options are in Settings → Rooms → Device tiles.']),
  photoNames: () => ['Show room names on the photos?', 'Each room tile shows its name over its photo, or the photo alone. You can hide single rooms by holding them, and change this in Settings → Rooms → Names on photos.'],
  preset: s => ['How will this display be used?', s.quick ? 'Choose a starting point. You can adjust what it suggests before anything changes.' : 'Choose a starting point. Next, you can turn pages, rooms and devices on or off.'],
  review: s => [s.quick === 'adjust' ? 'Devices on this display' : `Review ${PRESETS[s.preset].label}`, 'Tap anything to turn it on or off here. Other displays and Home Assistant permissions don’t change.'],
};

const TAG = 'Detected';

/** `seen` is detectDevice()'s answer. Its type and size only count while the chosen system (and type) match what was detected. */
function body(s, m, seen, p) {
  if (s.step === 'preset') return presetChoices(s, m, s.quick ? p?.room : s.room, s.quick ? p?.preset : null);
  if (s.step === 'review') return s.draft ? quickReview(s, m) : '';
  const linkNote = s.linked ? `<p class="setup-link">${icon('check')}<span>Use display <b>“${esc(s.linked)}”</b>? It’s chosen below · or pick New display</span></p>` : s.linkGone ? `<p class="setup-link">${icon('info')}<span>That setup link’s display is gone · set this one up, or sync with another</span></p>` : '';
  if (s.step === 'start') return `${linkNote}<div class="dchoices">${choice('new', s.start === 'new', icon('plus'), 'New display', '', 'Set up this screen on its own, with its own pages, rooms and look.')}${choice('sync', s.start === 'sync', icon('refresh'), 'Sync with another', '', 'Use the dashboard of a display you’ve already set up. That display stays as it is, and after this a change on either one shows on both. You’ll still choose what kind of device this is.')}</div>`;
  if (s.step === 'name') return `${s.others?.length ? '' : linkNote}<label class="space-name"><input class="field" data-setup-name value="${esc(s.deviceName || '')}" maxlength="60" placeholder="Kitchen tablet" autocomplete="off" aria-label="Device name"></label>`;
  if (s.step === 'syncWith') return `${s.edit ? `<p class="setup-warn">${icon('alert')}<span>This device’s own dashboard is set aside and replaced by that display’s. <b>Stop syncing</b> in Settings brings it back.</span></p>` : ''}<div class="dchoices">${s.others.map(o => `<div class="dchoice-wrap">${choice(o.id, s.syncWith === o.id, icon('monitor'), o.name, o.last ? `Last used ${agoWords(o.last)}` : o.at ? `Last changed ${agoWords(o.at)}` : '', [o.words || 'Set up display', o.room && m.rooms[o.room]?.name].filter(Boolean).join(' · '), o.twin ? 'Looks like this one' : '')}
    <button class="chip ghost sync-del${s.delAsk === o.id ? ' ask' : ''}" data-act="sync-del" data-v="${esc(o.id)}">${s.delAsk === o.id ? 'Tap again to delete' : 'Delete'}</button></div>`).join('')}</div>
    ${s.delAsk ? '<p class="fix">Deleting a display removes its settings for good. A device still using it starts setup again.</p>' : ''}`;
  if (s.step === 'leftover') {
    const list = leftoversFor(s), one = list.length === 1;
    return `<p class="fix">${list.map(o => `<b>${esc(o.name)}</b> · ${esc([o.words, o.last ? `last used ${agoWords(o.last)}` : o.at && `last changed ${agoWords(o.at)}`].filter(Boolean).join(' · '))}`).join('<br>')}</p>
    <div class="dchoices">${choice('delete', s.leftover === 'delete', icon('trash'), one ? 'Delete it' : 'Delete them', '', `Removes ${one ? 'its' : 'their'} settings for good, so the list of displays stays tidy.`)}${choice('keep', s.leftover === 'keep', icon('archive'), one ? 'Keep it' : 'Keep them', '', `${one ? 'It stays' : 'They stay'} in the list of displays to sync with, and you can delete ${one ? 'it' : 'them'} there later.`)}</div>`;
  }
  const type = seen.os === s.os ? seen.deviceType : null, size = type === s.deviceType ? seen.deviceSize : null;
  if (s.step === 'os') return `<div class="dchoices">${OS_CHOICES.map(([id, ic, note]) => choice(id, s.os === id, icon(ic), OS_NAMES[id], '', note, seen.os === id ? TAG : '')).join('')}</div>`;
  if (s.step === 'deviceType') return `<div class="dchoices">${typesFor(s.os).map(id => choice(id, s.deviceType === id, icon(TYPE_ICONS[id]), TYPE_NAMES[id], '', TYPE_NOTES[s.os][id], type === id ? TAG : '')).join('')}</div>`;
  if (s.step === 'photos') return `<div class="dchoices">${choice('yes', s.photos === 'yes', icon('image'), 'Show photos', '', 'Rooms with a picture in Home Assistant show it')}${choice('no', s.photos === 'no', icon('grid'), 'No photos', '', 'Icons and colors only')}</div>`;
  if (s.step === 'tiles') return `<div class="dchoices">${s.photos === 'yes'
    ? choice('small', s.tiles === 'small', icon('circle'), 'Small', '', 'Round: a device’s photo in a circle in place of its icon, so more fit') + choice('large', s.tiles === 'large', icon('image'), 'Large', '', 'Photo: a device’s photo behind its tile')
    : choice('small', s.tiles === 'small', icon('apps'), 'Small icons', '', 'Compact tiles, so a room’s devices fit without scrolling') + choice('large', s.tiles === 'large', icon('grid'), 'Large icons', '', 'Bigger tiles, easier to tap')}</div>`;
  if (s.step === 'photoNames') return `<div class="dchoices">${choice('show', s.photoNames === 'show', icon('sofa'), 'Show names', '', 'The room’s name over its photo')}${choice('hide', s.photoNames === 'hide', icon('image'), 'Photo only', '', 'The name stays for screen readers and while arranging')}</div>`;
  if (s.step === 'look') return `<div class="dchoices">${LOOKS.map(([id, ic, label, note]) => choice(id, s.look === id, icon(ic), label, '', note)).join('')}</div>`;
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

/** The last button while syncing (3.8.1): *Sync with Wall Panel*, so the direction shows before the tap; plain *Sync* without a name. */
export function syncLabel(s) {
  const o = (s.others || []).find(x => x.id === s.syncWith), name = String(o?.name || '').trim();
  return name ? `Sync with ${name.length > 24 ? `${name.slice(0, 23)}…` : name}` : 'Sync';
}

export function renderSetup(s, {m, p = null, detected = {}}) {
  const steps = setupSteps(s), i = steps.indexOf(s.step), last = setupIsLast(s), [title, hint] = QUESTIONS[s.step](s);
  const ready = last ? setupDone(s) : setupAnswered(s, s.step);
  const leave = s.edit ? ['setup-cancel', 'Cancel'] : s.upgrade ? ['setup-later', 'Later'] : null;
  return `<div class="setup view" data-key="setup-${s.step}"><section class="card">
    <div class="eyebrow">${s.quick ? 'Quick Setup' : s.edit && s.start === 'sync' ? 'Sync with another' : s.edit ? 'This device' : 'Device setup'}${steps.length > 1 ? ` · Step ${i + 1}` : ''}</div><h1>${title}</h1>
    <p>${s.upgrade && s.step === 'os' ? 'New in this version: a few questions about this device. Your current settings stay as they are. ' : ''}${hint}</p>
    ${body(s, m, detected, p)}
    <div class="setup-nav">${i ? `<button class="chip" data-act="setup-back">${icon('back')}Back</button>` : ''}${leave ? `<button class="chip" data-act="${leave[0]}">${leave[1]}</button>` : ''}
      <button class="chip accent go" data-act="${last ? 'setup-finish' : 'setup-next'}" ${ready ? '' : 'disabled'}>${last ? (s.start === 'sync' ? `<span class="go-t">${esc(syncLabel(s))}</span>` : s.edit ? 'Save' : 'Finish') : 'Next'}</button></div>
  </section></div>`;
}

// Night Clock's screen (Clock Mode until 3.0), Settings → Screen Saver and the quick-action list. Returns HTML; index.js opens,
// moves and closes it. The other screen savers are drawn in savers.js, in the same layer.
import {icon} from './icons.js';
import {esc, entityIcon} from './html.js';
import {clockParts, timeText, whenText, usDate} from '../core/time.js';
import {TIME_SIZES, TEXT_OPACITY, CLOCK_POS, CLOCK_IDLE, CLOCK_MAX_ACTIONS, LIGHTS_OFF, TIMER_ACTION, clockActions, tapCloses, isDial, secondsShown} from '../core/clock.js';
import {analogFace} from './analog.js';
import {clockTimers} from './timers.js';
import {hasService} from '../core/profiles.js';
import {itemName} from './arrange.js';
import {calendarMark, severalCalendars} from './calmark.js';
import {weatherIcon, weatherLabel, alarmFor} from './home.js';
import {SAVERS, SAVER_NAMES, SAVER_NOTES, SAVER_RULES_MAX, SAVER_FACES, FRUIT_TONES, BROKER_TONES, CUSTOM_ACCENTS, cleanSaver, SAVER_VIDEO_SECONDS} from '../core/saver.js';
import {zDate} from '../core/zone.js';

const MAX_EVENTS = 3;
const whole = n => Math.round(n);

/** The next alarm within a day, as the Home page would show it ("6:30 AM"); null with none coming or the alarm clock off. */
export function clockAlarm(ctx) {
  const id = alarmFor(ctx), at = id && Date.parse(ctx.states[id]?.state);
  return at && at > ctx.now && at - ctx.now < 864e5 ? timeText(new Date(at), ctx.use24) : null;
}

/** The information that moves as one block: the time, then the date, weather and alarm, then what's next. */
export function clockFace(ctx) {
  const {p, now, use24, weather} = ctx, c = p.clock, w = c.weather && weather?.entity;
  const alarm = clockAlarm(ctx);
  const sub = [
    c.date ? `<span>${esc(usDate(now, {weekday: 'long', month: 'long', day: 'numeric'}))}</span>` : '',
    w ? `<span>${icon(weatherIcon(w.state))}${w.temperature != null ? `<b class="num">${whole(w.temperature)}°</b>` : ''}${esc(weatherLabel(w.state))}</span>` : '',
    alarm ? `<span aria-label="Next alarm ${esc(alarm)}">${icon('bell')}<b class="num">${esc(alarm)}</b></span>` : '',
  ].join('');
  // The same calendars as Home's Up next: the ones on for this display, and none with the Calendar page off.
  const max = ctx.layout.tiny ? 1 : ctx.layout.name === 'mini' ? 2 : MAX_EVENTS;
  const evs = c.events && hasService(p, 'calendar') ? (ctx.events || []).filter(e => e.end > now).slice(0, max) : [];
  const several = evs.length > 0 && severalCalendars(ctx.m || {}, p);
  const face = c.time === false ? 'none' : c.face || 'digital';
  // Big: the numerals fill the screen, so only the date and weather line goes with them (no timers or events).
  if (face === 'big') return `${bigTime(now, use24, ctx.layout)}${sub ? `<div class="ck-sub">${sub}</div>` : ''}`;
  const time = face === 'none' ? '' : isDial(face) ? `<div class="ck-dial" data-key="ck-dial-${face}-${c.dial || 'plain'}">${analogFace({now, look: face === 'character' ? 'character' : c.dial || 'plain', seconds: secondsShown(c, ctx.motion), label: timeText(now, use24)})}</div>`
    : `<div class="ck-time num">${clockParts(now, use24).time}</div>`;
  return `${time}
    ${sub ? `<div class="ck-sub">${sub}</div>` : ''}
    ${clockTimers(ctx)}
    ${evs.length ? `<div class="ck-events">${evs.map(e => clockEvent(e, now, use24, several)).join('')}</div>` : ''}`;
}

/** The Big face: heavy numerals filling the screen, hours beside the minutes on a wide screen and over them on a tall one. */
function bigTime(now, use24, layout = {}) {
  const [h, m] = clockParts(now, use24).time.split(':'), tall = layout.height > layout.width * 1.05;
  return `<div class="ck-big num${tall ? ' tall' : ''}" aria-label="${esc(timeText(now, use24))}"><span>${h}</span>${tall ? '' : '<i>:</i>'}<span>${m}</span></div>`;
}

// One event: its time and title, and with several calendars on, whose calendar it's from (a dot and a short name).
function clockEvent(e, now, use24, several) {
  const mark = several ? calendarMark(e) : null;
  return `<div data-key="ck-${esc(e.key)}"><span class="num">${esc(whenText(e, now, use24))}</span>${mark ? mark.dot : ''}<b>${esc(e.title)}</b>${mark ? mark.tag : ''}</div>`;
}

/** A quick action's name and icon, or null when it isn't available here (no Home room, or the entity is gone). */
function actionItem({m, p}, id) {
  if (id === LIGHTS_OFF) return m.rooms[p.room]?.lights.length ? {id, name: 'Lights off', icon: icon('power')} : null;
  if (id === TIMER_ACTION) return p.timersOn === false ? null : {id, name: 'Timer', icon: icon('clock')};
  const e = m.entities[id];
  return e ? {id, e, name: itemName(m, id), icon: entityIcon(e)} : null;
}
export function clockActionItems(ctx) { return clockActions(ctx.p.clock).map(id => actionItem(ctx, id)).filter(Boolean); }

/** The buttons along the bottom, shown after a tap: the quick actions, then the way out (with Tap anywhere to close, a hint instead of Exit). */
export function clockControls(ctx) {
  const out = tapCloses(ctx.p.clock) ? '<div class="ck-hint">Tap anywhere again to close the screen saver</div>'
    : `<button class="ck-exit" data-act="clock-exit" data-key="ck-exit">${icon('x')}<span>Close</span></button>`;
  return `${clockActionItems(ctx).map(({id, e, name, icon: ic}) => `<button class="${e?.on ? 'on' : ''}" data-act="${id === LIGHTS_OFF ? 'clock-lights-off' : id === TIMER_ACTION ? 'clock-timer' : 'run'}" data-id="${esc(id)}" data-key="cka-${esc(id)}" ${e && !e.available ? 'disabled' : ''}>${ic}<span>${esc(name)}</span></button>`).join('')}
    ${out}`;
}

// ── Settings ──

const idleWords = s => (!s ? 'Off' : `${s / 60} min`);
/** One of Clock Mode's on/off settings. Weather and Calendar show theirs too. */
export const clockSwitch = (k, on, name, note) => `<div class="set-row inline"><div><b>${name}</b><span>${note}</span></div>
          <button class="set-switch" data-act="clock-set" data-k="${k}" data-v="${!on}" role="switch" aria-checked="${on}" aria-label="${name}"><span class="switch ${on ? 'on' : ''}"><i></i></span></button></div>`;

/** Every quarter hour, plus the saved time if it's another one. */
function timeSelect(k, value, label, use24, attr = 'data-clock') {
  const all = Array.from({length: 96}, (_, i) => `${String(Math.floor(i / 4)).padStart(2, '0')}:${String(i % 4 * 15).padStart(2, '0')}`);
  if (!all.includes(value)) all.push(value);
  return `<label class="ck-when"><span>${label}</span><select class="field" ${attr}="${k}" aria-label="Screen saver ${label.toLowerCase()}">${all.sort().map(t => `<option value="${t}" ${t === value ? 'selected' : ''}>${clockTimeText(t, use24)}</option>`).join('')}</select></label>`;
}
function clockTimeText(t, use24) { return timeText(zDate(2000, 0, 1, +t.slice(0, 2), +t.slice(3)), use24); }

const SV_THUMB = {none: '<div class="sv-thumb none"><i></i></div>', clock: '<div class="sv-thumb clock">10:42</div>', fruit: '<div class="sv-thumb fruit">10:42</div>',
  broker: '<div class="sv-thumb broker"><span>10<i>42</i></span><em></em></div>', pixel: '<div class="sv-thumb pixel"><b>10:42</b></div>', custom: '<div class="sv-thumb custom"><b>10:42</b></div>'};
const TONE_NAMES = {dawn: 'Dawn', sea: 'Sea', moss: 'Moss', dusk: 'Dusk', sky: 'Sky', lime: 'Lime', coral: 'Coral', grape: 'Grape', snow: 'White', amber: 'Amber', mint: 'Mint', rose: 'Rose', violet: 'Violet'};
const ACCENT_SWATCH = {snow: '#ffffff', amber: '#ffb54d', mint: '#6fe3b4', sky: '#7cc6ff', rose: '#ff8fae', violet: '#b8a0ff'};
const FACE_NAMES = {digital: 'Digital', big: 'Big', analog: 'Analog', character: 'Bolt'};
const svSelect = (attrs, value, label) => `<select class="field" ${attrs} aria-label="${label}">${SAVERS.map(k => `<option value="${k}" ${k === value ? 'selected' : ''}>${SAVER_NAMES[k]}</option>`).join('')}</select>`;

/** Whose Options show: the saver chosen at the top, and none with None. */
export function optionsSaver(ctx) {
  const k = cleanSaver(ctx.p.saver).kind;
  return k === 'none' ? null : k;
}
/** The section's one Preview, at the top right of the page: the saver whose Options are showing. */
export function clockHeadAction(ctx) {
  const k = optionsSaver(ctx);
  return k ? `<button class="chip sv-prev" data-act="clock" data-v="${k}">${icon('clockmode')}Preview</button>` : '';
}

/** Settings → Screen Saver (3.0, item 71; Clock Mode until then): the savers, the chosen one's Options, the Schedule, then General Settings. */
export function clockCard(ctx) {
  const {m, p, kiosk, use24, motion} = ctx, c = p.clock, acts = clockActionItems(ctx), tc = tapCloses(c), sv = cleanSaver(p.saver), edit = optionsSaver(ctx);
  const idle = c.idle ? `After ${idleWords(c.idle)} without a tap${kiosk ? ' · this display’s kiosk app keeps its own screensaver away while PG Dash is open' : ''}`
    : kiosk ? 'Off · this display’s kiosk app shows its own screensaver, as set there' : 'Off · for displays without a screensaver of their own';
  const calOff = !hasService(p, 'calendar') || !m.calendars.length;
  const picks = `<div class="sv-picks" role="group" aria-label="Screen saver">${SAVERS.map(k => `<button class="sv-pick" data-act="saver" data-op="kind" data-v="${k}" aria-pressed="${sv.kind === k}">${SV_THUMB[k]}<b>${SAVER_NAMES[k]}</b><small>${SAVER_NOTES[k]}</small></button>`).join('')}</div>`;
  const rules = sv.rules.map((r, i) => `<div class="set-row sv-rule">${timeSelect(`${i}:from`, r.from, 'Start', use24, 'data-saver-rule')}${timeSelect(`${i}:to`, r.to, 'End', use24, 'data-saver-rule')}
      ${svSelect(`data-saver-rule="${i}:kind"`, r.kind, `Screen saver from ${clockTimeText(r.from, use24)}`)}<button class="iconbtn sm" data-act="saver" data-op="remove:${i}" aria-label="Remove this time">${icon('trash')}</button></div>`).join('');
  const rest = sv.kind === 'none' ? 'No screen saver' : SAVER_NAMES[sv.kind];
  return `<section class="card" data-key="clock-card">
        <div class="set-row inline"><div><b>Screen saver</b><span>${sv.kind === 'none' ? 'None · PG Dash leaves the screen to your kiosk browser’s own screensaver, except where the Schedule says otherwise' : `${esc(SAVER_NAMES[sv.kind])}${sv.rules.length ? ', except at the times in the Schedule' : ', all day'}`}</span></div></div>
        ${picks}
      </section>
      ${edit ? `<section class="card" data-key="saver-opts">
        <div class="card-h"><h3>${esc(SAVER_NAMES[edit])} options</h3></div>
        ${edit === 'clock' ? nightClockRows(ctx) : saverRows(ctx, edit, sv.looks[edit])}
      </section>` : ''}
      <section class="card" data-key="saver-rules">
        <div class="card-h"><h3>Schedule</h3></div>
        <div class="set-row inline"><div><b>Times</b><span>${sv.rules.length ? `Each starts its screen saver by itself, and closes it at its end · ${esc(rest)} the rest of the time` : `${esc(rest)} all day · add a time to start another by itself, such as Night Clock from 9 PM`}</span></div>${sv.rules.length < SAVER_RULES_MAX ? `<button class="chip" data-act="saver" data-op="add">${icon('plus')}Add a time</button>` : ''}</div>
        ${rules}
        ${sv.rules.length ? '<p class="set-note">If you close it early, it comes back after 5 minutes without a tap.</p>' : ''}
      </section>
      <section class="card">
        <div class="card-h"><h3>General settings</h3></div>
        <p class="set-note">For every screen saver.</p>
        <div class="set-row"><div><b>Start by itself</b><span>${idle}</span></div>
          <div class="seg">${CLOCK_IDLE.map(v => `<button data-act="clock-set" data-k="idle" data-v="${v}" aria-pressed="${c.idle === v}">${idleWords(v)}</button>`).join('')}</div></div>
        ${clockSwitch('date', c.date, 'Date', 'With the time')}
        ${clockSwitch('weather', c.weather, 'Weather', 'The temperature and conditions outside')}
        ${clockSwitch('events', c.events, 'Upcoming events', calOff ? 'None to show · the Calendar page is off, or there are no calendars' : 'From the calendars on for this display')}
        <div class="set-row inline"><div><b>Quick actions</b><span>${acts.length ? esc(acts.map(a => a.name).join(' · ')) : 'None'} · tap the screen saver to show them</span></div><button class="chip" data-act="clock-actions">${icon('plus')}Choose</button></div>
        ${clockSwitch('tapClose', tc, 'Tap anywhere to close', !tc ? 'Off · close it with Close, under the buttons' : acts.length ? 'The first tap shows the buttons, the next one outside them closes · the buttons never close it' : 'One tap closes it · there are no quick actions to show')}
        ${clockSwitch('shift', c.shift, 'Reduce burn-in', burnInWords(c, motion))}
        ${kiosk ? clockSwitch('dim', c.dim, 'Dim the screen', c.dim ? 'Night Clock lowers it to its lowest level · a tap brightens it for a moment' : 'Off · the screen keeps its brightness') : ''}
      </section>`;
}

// The rows every saver's Options share: the time, its face and dial, the seconds hand, size, strength and position. `set(k, v)`
// writes the button's data attributes: Night Clock's go to `clock` (clock-set), the others' to their own look (saver look).
function timeRows(l, faces, set, motion) {
  const seg = (k, value, name, note, opts) => `<div class="set-row"><div><b>${name}</b><span>${note}</span></div>
          <div class="seg">${opts.map(([v, n]) => `<button ${set(k, v)} aria-pressed="${String(value) === String(v)}">${n}</button>`).join('')}</div></div>`;
  const sw = (k, on, name, note) => `<div class="set-row inline"><div><b>${name}</b><span>${note}</span></div><button class="set-switch" ${set(k, !on)} role="switch" aria-checked="${on}" aria-label="${name}"><span class="switch ${on ? 'on' : ''}"><i></i></span></button></div>`;
  const dial = l.face === 'analog' || l.face === 'character', t = l.time !== false;
  return `${sw('time', t, 'Show the time', t ? 'The large time, with what goes with it' : 'Off · only what goes with it shows')}
        ${t ? seg('face', l.face || 'digital', 'Clock face', FACE_WORDS[l.face] || FACE_WORDS.digital, faces.map(f => [f, FACE_NAMES[f]])) : ''}
        ${t && l.face === 'analog' ? seg('dial', l.dial || 'plain', 'Dial', DIAL_WORDS[l.dial] || DIAL_WORDS.plain, [['plain', 'Plain'], ['numerals', 'Numbers'], ['minimal', 'Minimal']]) : ''}
        ${t && dial ? sw('seconds', l.seconds === true, 'Seconds hand', !l.seconds ? 'Off · the hands move once a minute' : motion?.mode === 'on' ? 'Sweeps round the dial' : 'Hidden while animations are off or reduced on this display') : ''}
        ${t ? seg('timeSize', l.timeSize, 'Time size', 'How large the time is', [['s', 'Small'], ['m', 'Medium'], ['l', 'Large'], ['xl', 'Largest']]) : ''}
        ${seg('textOpacity', l.textOpacity, 'Text strength', l.textOpacity === 100 ? 'Full · the time and everything with it' : 'Fainter, so more of the background shows through', TEXT_OPACITY.map(v => [v, `${v}%`]))}
        <div class="set-row"><div><b>Position</b><span>${POS_WORDS[l.pos] || 'The middle'} of the screen · Reduce burn-in still moves it a little from there</span></div>
          <div class="ck-pos" role="group" aria-label="Clock position">${CLOCK_POS.map(v => `<button ${set('pos', v)} aria-pressed="${l.pos === v}" aria-label="${POS_WORDS[v]}"><i></i></button>`).join('')}</div></div>`;
}

/** Night Clock's Options: what Clock Mode's Screen card was. */
function nightClockRows(ctx) {
  const c = ctx.p.clock;
  return `${timeRows(c, ['digital', 'big', 'analog', 'character'], (k, v) => `data-act="clock-set" data-k="${k}" data-v="${v}"`, ctx.motion)}
        ${c.photo ? oldPhotoRows(c) : ''}`;
}
const shiftWhatRow = c => `<div class="set-row"><div><b>What moves</b><span>${{text: 'The clock only · the photo stays still', photo: 'The photo only · it shifts a few pixels every 5 minutes, too little to notice', both: 'The clock, and the photo by a few pixels every 5 minutes'}[c.shiftWhat]}</span></div>
          <div class="seg">${[['text', 'Clock'], ['photo', 'Photo'], ['both', 'Both']].map(([v, n]) => `<button data-act="clock-set" data-k="shiftWhat" data-v="${v}" aria-pressed="${c.shiftWhat === v}">${n}</button>`).join('')}</div></div>`;

/** Another saver's Options: its colors (or Custom's photo and accent), then the same time rows as Night Clock. */
function saverRows(ctx, k, l) {
  const set = (key, v) => `data-act="saver" data-op="look" data-s="${k}" data-k="${key}" data-v="${v}"`;
  const tone = (name, list) => `<div class="set-row"><div><b>${name}</b><span>${TONE_NAMES[l.tone]}</span></div>
          <div class="seg">${list.map(v => `<button ${set('tone', v)} aria-pressed="${l.tone === v}">${TONE_NAMES[v]}</button>`).join('')}</div></div>`;
  const own = k === 'fruit' ? tone('Color', FRUIT_TONES) : k === 'broker' ? tone('Colors', BROKER_TONES)
    : k === 'pixel' ? '<p class="set-note">Its sky follows the sun: dawn, day, dusk and a starry night, with the house’s window lit after dark. Its dial is drawn in pixels too.</p>'
    : `${l.photo ? `<div class="set-row"><div><b>Photo</b><span>Your own photo, filling the screen · a soft shade keeps the text readable</span></div><button class="chip" ${set('photo', '')}>Clear photo</button></div>
        <div class="set-row"><div><b>Photo blur</b><span>${{clear: 'None · the photo as it is', weak: 'A light blur', medium: 'A medium blur', strong: 'A strong blur · only colors and shapes'}[l.photoLook]}</span></div>
          <div class="seg">${[['clear', 'None'], ['weak', 'Weak'], ['medium', 'Medium'], ['strong', 'Strong']].map(([v, n]) => `<button ${set('photoLook', v)} aria-pressed="${l.photoLook === v}">${n}</button>`).join('')}</div></div>`
      : `<div class="set-row"><div><b>Photo</b><span>None yet · without one, a deep wash of the accent color</span></div><label class="chip">${icon('upload')}Upload a photo<input type="file" accept="image/*" data-clock-photo="custom" hidden></label></div>`}
        ${l.video ? `<div class="set-row"><div><b>Video <span class="sv-exp">Experimental</span></b><span>Loops behind the clock${l.photo ? ' · in place of the photo' : ''}${ctx.motion?.mode === 'static' || ctx.motion?.mode === 'off' ? ' · holds still while motion is off' : ''}</span></div><button class="chip" data-act="saver-video-clear">Clear video</button></div>
        <div class="set-row"><div><b>Video sound</b><span>${l.videoSound ? 'On · the video plays its sound' : 'Off · the video plays silently'}</span></div>
          <div class="seg"><button ${set('videoSound', false)} aria-pressed="${!l.videoSound}">Off</button><button ${set('videoSound', true)} aria-pressed="${l.videoSound}">On</button></div></div>`
      : `<div class="set-row"><div><b>Video <span class="sv-exp">Experimental</span></b><span>A short video that loops behind the clock · MP4 or WebM, up to ${SAVER_VIDEO_SECONDS} seconds and 16 MB</span></div><label class="chip">${icon('upload')}Upload a video<input type="file" accept="video/mp4,video/webm,video/quicktime" data-saver-video hidden></label></div>`}
        <p class="set-note">The video is experimental, and not recommended for older or slower tablets: playing it all night takes much more power than a photo, and a weak tablet can run warm or stutter.</p>
        <div class="set-row"><div><b>Accent color</b><span>${TONE_NAMES[l.accent]} · on the date, the icons and the minute hand</span></div>
          <div class="sv-swatches" role="group" aria-label="Accent color">${CUSTOM_ACCENTS.map(v => `<button ${set('accent', v)} aria-pressed="${l.accent === v}" aria-label="${TONE_NAMES[v]}" style="--sw:${ACCENT_SWATCH[v]}"><i></i></button>`).join('')}</div></div>`;
  return own + timeRows(l, SAVER_FACES[k], set, ctx.motion);
}

const DIAL_WORDS = {plain: 'Marks round the edge, and a dot for each minute', numerals: 'The twelve numbers round the edge', minimal: 'Only four marks, for 12, 3, 6 and 9'};
const FACE_WORDS = {digital: 'The time in numbers, with everything under it', big: 'Huge numbers that fill the screen, with the date and weather · no events or timers', analog: 'A clock with hands, with everything under it', character: 'Bolt the robot tells the time with his arms, with everything under it'};
const POS_WORDS = {tl: 'Top left', tc: 'Top', tr: 'Top right', ml: 'Left', c: 'The middle', mr: 'Right', bl: 'Bottom left', bc: 'Bottom', br: 'Bottom right'};
const segRow = (k, value, name, note, opts) => `<div class="set-row"><div><b>${name}</b><span>${note}</span></div>
          <div class="seg">${opts.map(([v, n]) => `<button data-act="clock-set" data-k="${k}" data-v="${v}" aria-pressed="${value === v}">${n}</button>`).join('')}</div></div>`;
/** What the card carries for the position, size and strength settings (CSS reads them). */
export const clockLook = c => ({pos: c.pos || 'c', scale: TIME_SIZES[c.timeSize] || 1, opacity: (c.textOpacity || 100) / 100});

function burnInWords(c, motion) {
  if (!c.shift) return 'Off · everything stays in one place';
  if (c.photo && c.shiftWhat === 'photo') return 'Shifts the photo a few pixels every 5 minutes';
  return ['off', 'static'].includes(motion?.mode) ? 'Moves the clock a little every minute, without animation' : 'Glides the clock to a new spot every minute';
}

// Night Clock's photo (issue 2): since 3.0 a photo is Custom's, so Night Clock can't take a new one. One set before stays, as it was,
// with Clear background, its blur and what moves, until it's cleared.
function oldPhotoRows(c) {
  const looks = [['clear', 'None'], ['weak', 'Weak'], ['medium', 'Medium'], ['strong', 'Strong']];
  return `<div class="set-row"><div><b>Background photo</b><span>Set before 3.0 · for a new photo, choose Custom</span></div><button class="chip" data-act="clock-photo-clear">Clear background</button></div>
        <div class="set-row"><div><b>Photo blur</b><span>${{clear: 'None · the photo as it is', weak: 'A light blur · the photo still easy to make out', medium: 'A medium blur · softer, and the time stands out more', strong: 'A strong blur · only colors and shapes, so the time stands out most'}[c.photoLook]}</span></div>
          <div class="seg">${looks.map(([v, n]) => `<button data-act="clock-set" data-k="photoLook" data-v="${v}" aria-pressed="${c.photoLook === v}">${n}</button>`).join('')}</div></div>
        ${c.shift ? shiftWhatRow(c) : ''}`;
}

/** What Home's shortcut picker shows when it's choosing quick actions: its own title and count, and the built-in Lights off first. */
export function clockPicker(m, p) {
  const chosen = clockActionItems({m, p}).map(a => a.id);
  return {title: 'Screen saver quick actions', note: `<b>${chosen.length}</b> of up to ${CLOCK_MAX_ACTIONS}`, lead: lightsOffPick(m, p, chosen) + timerPick(chosen)};
}

function timerPick(chosen) {
  const on = chosen.includes(TIMER_ACTION);
  return `<button class="pick ${on ? 'sel' : ''}" data-act="pick" data-id="${TIMER_ACTION}"><span class="ic">${icon('clock')}</span><span style="min-width:0"><b>Timer</b><small>Closes the screen saver and opens the Timer</small></span><span class="st">${on ? icon('check') : ''}</span></button>`;
}

function lightsOffPick(m, p, chosen) {
  const room = m.rooms[p.room];
  if (!room?.lights.length) return '';
  const on = chosen.includes(LIGHTS_OFF);
  return `<button class="pick ${on ? 'sel' : ''}" data-act="pick" data-id="${LIGHTS_OFF}"><span class="ic">${icon('power')}</span><span style="min-width:0"><b>Lights off</b><small>All of ${esc(room.name)}’s lights</small></span><span class="st">${on ? icon('check') : ''}</span></button>`;
}

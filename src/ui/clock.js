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
import {SAVERS, SAVER_NAMES, SAVER_NOTES, SAVER_RULES_MAX, SAVER_FACES, FRUIT_TONES, BROKER_TONES, CUSTOM_ACCENTS, cleanSaver, SAVER_VIDEO_SECONDS, ruleProblem} from '../core/saver.js';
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

/** A sub-page row (Settings' subRow, kept here so the bundle has no cycle): a name, its value, and a chevron. */
const svNav = (id, name, value) => `<button class="pgs-nav" data-act="set-sub" data-v="${id}" data-key="sub-${id}"><b>${name}</b><span class="pgs-val">${esc(value)}</span><span class="go">${icon('chev')}</span></button>`;
const svDateText = v => { if (!v) return ''; const [y, m, d] = v.split('-').map(Number); return usDate(zDate(y, m - 1, d)); };
/** A time's dates in words: Every day, Dec 24, Dec 24 every year, Dec 20 – Jan 5 every year. */
export function ruleDates(r) {
  if (!r.when || r.when === 'daily') return 'Every day';
  if (ruleProblem(r)) return ruleProblem(r);
  const strip = v => (r.yearly ? svDateText(v).replace(/,? \d{4}$/, '') : svDateText(v));
  return `${r.when === 'range' ? `${strip(r.start)} – ${strip(r.end)}` : strip(r.start)}${r.yearly ? ' every year' : ''}`;
}

/**
 * Settings → Screen Saver (3.0, item 71; Clock Mode until then; laid out as lists in 4.1.0): the saver, its options and Preview, the
 * Schedule, then the general settings. Choosing the saver, its options and the Schedule are pages of their own (ctx.sub).
 */
export function clockCard(ctx) {
  const {m, p, kiosk, use24, motion, sub} = ctx, c = p.clock, acts = clockActionItems(ctx), tc = tapCloses(c), sv = cleanSaver(p.saver), edit = optionsSaver(ctx);
  if (sub === 'saver') return saverPicks(sv);
  if (sub === 'look') return edit ? `<section class="card" data-key="saver-opts"><div class="card-h"><h3>${edit === 'clock' ? 'Clock' : esc(SAVER_NAMES[edit])}</h3></div>${edit === 'clock' ? nightClockRows(ctx) : saverRows(ctx, edit, sv.looks[edit])}</section>` : saverPicks(sv);
  if (sub === 'schedule') return scheduleRows(sv, use24);
  if (sub === 'nowplaying') return nowPlayingPicks(ctx, sv);
  const idle = c.idle ? `After ${idleWords(c.idle)} without a tap${kiosk ? ' · this display’s kiosk app keeps its own screensaver away while PG Dash is open' : ''}`
    : kiosk ? 'Off · this display’s kiosk app shows its own screensaver, as set there' : 'Off · for displays without their own';
  const calOff = !hasService(p, 'calendar') || !m.calendars.length, n = sv.rules.length;
  return `<section class="card" data-key="clock-card">
        <div class="card-h"><h3>Screen saver</h3></div>
        <p class="set-note">${sv.kind === 'none' ? 'None · PG Dash leaves the screen to your kiosk browser’s own screensaver, except where the Schedule says otherwise.' : `${esc(SAVER_NAMES[sv.kind])}${n ? ', except at the times in the Schedule.' : ', all day.'}`}</p>
        ${svNav('saver', 'Screen saver', SAVER_NAMES[sv.kind])}
        ${edit ? svNav('look', 'Screen saver options', SAVER_NAMES[edit]) : ''}
      </section>
      <section class="card" data-key="saver-rules">
        <div class="card-h"><h3>Schedule</h3></div>
        ${svNav('schedule', 'Scheduled times', n ? `${n} time${n === 1 ? '' : 's'}` : 'None')}
      </section>
      <section class="card" data-key="saver-general">
        <div class="card-h"><h3>General</h3></div>
        <p class="set-note">For every screen saver.</p>
        <div class="set-row"><div><b>Start by itself</b><span>${idle}</span></div>
          <div class="seg">${CLOCK_IDLE.map(v => `<button data-act="clock-set" data-k="idle" data-v="${v}" aria-pressed="${c.idle === v}">${idleWords(v)}</button>`).join('')}</div></div>
        ${clockSwitch('date', c.date, 'Date', 'With the time')}
        ${clockSwitch('weather', c.weather, 'Weather', 'The temperature and conditions outside')}
        ${clockSwitch('events', c.events, 'Upcoming events', calOff ? 'None to show · the Calendar page is off, or there are no calendars' : 'From the calendars on for this display')}
        ${svNav('nowplaying', 'Now playing', npValue(ctx, sv))}
        <div class="set-row inline"><div><b>Quick actions</b><span>Tap the screen saver to show them</span></div><span class="pgs-val">${acts.length ? esc(acts.map(a => a.name).join(' · ')) : 'None'}</span><button class="chip" data-act="clock-actions">${icon('plus')}Choose</button></div>
        ${clockSwitch('tapClose', tc, 'Tap anywhere to close', !tc ? 'Off · close it with Close, under the buttons' : acts.length ? 'First tap shows buttons · next tap outside closes' : 'One tap closes it · there are no quick actions to show')}
        ${clockSwitch('shift', c.shift, 'Reduce burn-in', burnInWords(c, motion))}
        ${kiosk ? clockSwitch('dim', c.dim, 'Dim the screen', c.dim ? 'Night Clock lowers it to its lowest level · a tap brightens it for a moment' : 'Off · the screen keeps its brightness') : ''}
      </section>`;
}

/** Now playing's value on Screen Saver's page: None, the one player's name, or how many. */
const npValue = ({m}, sv) => { const ids = sv.nowPlaying || [], n = ids.length; return !n ? 'None' : n > 1 ? `${n} players` : (m.mediaAll || []).find(x => x.id === ids[0])?.name || ids[0]; };
const NP_STATE = {playing: 'Playing', paused: 'Paused', buffering: 'Loading', idle: 'Idle', on: 'On', off: 'Off', standby: 'Off', unavailable: 'Offline', unknown: 'Offline'};
/**
 * Screen Saver → Now playing (5.1.2): every speaker and TV in Home Assistant, by room, each ticked or not. Any number can be chosen,
 * or none; the screen saver shows a line for each one that's playing. One chosen and since removed from Home Assistant stays listed.
 */
function nowPlayingPicks({m, states}, sv) {
  const chosen = sv.nowPlaying || [], all = [...(m.mediaAll || [])], have = new Set(all.map(x => x.id));
  for (const id of chosen) if (!have.has(id)) all.push({id, name: states?.[id]?.attributes?.friendly_name || id, room: null});
  const rooms = new Map();
  for (const x of all) { const r = m.rooms?.[x.room]?.name || 'No room'; if (!rooms.has(r)) rooms.set(r, []); rooms.get(r).push(x); }
  const order = [...rooms.keys()].sort((a, b) => (a === 'No room') - (b === 'No room') || a.localeCompare(b));
  const row = x => {
    const on = chosen.includes(x.id), s = states?.[x.id], a = s?.attributes || {};
    const what = !s ? 'Not in Home Assistant now' : s.state === 'playing' && (a.media_title || a.app_name) ? `Playing · ${a.media_title || a.app_name}` : NP_STATE[s.state] || s.state;
    return `<button class="pgs-pick" data-act="saver" data-op="np" data-v="${esc(x.id)}" aria-pressed="${on}" data-key="np-${esc(x.id)}"><span class="pgs-pt"><b>${esc(x.name)}</b><small>${esc(what)}</small></span><span class="pgs-check" aria-hidden="true">${on ? icon('check') : ''}</span></button>`;
  };
  if (!all.length) return `<section class="card" data-key="np-none"><p class="set-note">Home Assistant has no speakers or TVs yet.</p></section>`;
  return `<p class="set-note" data-key="np-note">Choose any number. The screen saver shows what each one is playing; with none playing, it shows nothing.</p>
    ${order.map(r => `<section class="card" data-key="np-room-${esc(r)}"><div class="card-h"><h3>${esc(r)}</h3></div>${rooms.get(r).sort((a, b) => a.name.localeCompare(b.name)).map(row).join('')}</section>`).join('')}`;
}

/** Screen Saver → Screen saver: None first, then each saver with its picture, as a list to pick from (Preview is the page's, at the top). */
function saverPicks(sv) {
  return `<section class="card" data-key="sv-picks">${SAVERS.map(k => `<button class="pgs-pick sv-row" data-act="saver" data-op="kind" data-v="${k}" aria-pressed="${sv.kind === k}" data-key="svp-${k}"><span class="pgs-thumb">${SV_THUMB[k]}</span><span class="pgs-pt"><b>${SAVER_NAMES[k]}</b><small>${SAVER_NOTES[k]}</small></span><span class="pgs-check" aria-hidden="true">${sv.kind === k ? icon('check') : ''}</span></button>`).join('')}</section>
`;
}

/**
 * Screen Saver → Schedule (4.1.0 dates): up to four times, each with When (every day, one date, or a range of dates, with Repeat
 * yearly), its start and end, and its screen saver. The first one that holds wins, so the order can be changed.
 */
function scheduleRows(sv, use24) {
  const rest = sv.kind === 'none' ? 'no screen saver' : SAVER_NAMES[sv.kind], n = sv.rules.length;
  const rule = (r, i) => {
    const when = r.when || 'daily', bad = ruleProblem(r), sel = (k, v, opts, label) => `<select class="field" data-saver-rule="${i}:${k}" aria-label="${label}">${opts.map(([o, t]) => `<option value="${o}" ${o === v ? 'selected' : ''}>${t}</option>`).join('')}</select>`;
    const date = (k, v, label) => `<label class="ck-when"><span>${label}</span><input class="field" type="date" data-saver-rule="${i}:${k}" value="${esc(v || '')}" aria-label="${label}, time ${i + 1}"></label>`;
    return `<div class="sv-rule2${r.on === false ? ' off' : ''}" data-key="svr-${i}">
          <div class="set-row inline sv-rh"><div><b>Time ${i + 1}</b><span>${esc(ruleDates(r))} · ${clockTimeText(r.from, use24)} – ${clockTimeText(r.to, use24)} · ${esc(SAVER_NAMES[r.kind])}${r.on === false ? ' · off' : ''}</span></div>
            <button class="set-switch" data-act="saver" data-op="rule:${i}" data-k="on" data-v="${r.on === false}" role="switch" aria-checked="${r.on !== false}" aria-label="Time ${i + 1}"><span class="switch ${r.on === false ? '' : 'on'}"><i></i></span></button></div>
          <div class="set-row"><div><b>When</b></div>${sel('when', when, [['daily', 'Every day'], ['date', 'Specific date'], ['range', 'Date range']], `When, time ${i + 1}`)}</div>
          ${when === 'daily' ? '' : `<div class="set-row sv-dates">${date('start', r.start, when === 'range' ? 'From' : 'Date')}${when === 'range' ? date('end', r.end, 'To') : ''}</div>
          <div class="set-row inline"><div><b>Repeat yearly</b><span>${r.yearly ? 'Every year on these dates, for holidays and birthdays' : 'Only in the year shown'}${r.start?.endsWith('-02-29') && r.yearly ? ' · February 29 holds only in leap years' : ''}</span></div>
            <button class="set-switch" data-act="saver" data-op="rule:${i}" data-k="yearly" data-v="${!r.yearly}" role="switch" aria-checked="${!!r.yearly}" aria-label="Repeat yearly, time ${i + 1}"><span class="switch ${r.yearly ? 'on' : ''}"><i></i></span></button></div>`}
          ${bad ? `<p class="set-note sv-bad" role="alert">${icon('alert')}${esc(bad)} · this time doesn’t start until it’s fixed</p>` : ''}
          <div class="set-row sv-rule">${timeSelect(`${i}:from`, r.from, 'Start', use24, 'data-saver-rule')}${timeSelect(`${i}:to`, r.to, 'End', use24, 'data-saver-rule')}
            ${svSelect(`data-saver-rule="${i}:kind"`, r.kind, `Screen saver, time ${i + 1}`)}</div>
          <div class="set-row sv-racts"><span class="row-chips">${i ? `<button class="chip" data-act="saver" data-op="move:${i}" data-by="-1">${icon('up')}Earlier</button>` : ''}${i < n - 1 ? `<button class="chip" data-act="saver" data-op="move:${i}" data-by="1">${icon('down')}Later</button>` : ''}</span><button class="chip danger" data-act="saver" data-op="remove:${i}">${icon('trash')}Remove</button></div>
        </div>`;
  };
  return `<section class="card" data-key="saver-rules">
        <div class="card-h"><h3>Scheduled times</h3></div>
        <p class="set-note">${n ? `Each starts its screen saver by itself and closes it at its end. If two hold at once, the first one listed wins. A time past midnight belongs to the day it starts. The rest of the time: ${esc(rest)}.` : `${esc(rest[0].toUpperCase() + rest.slice(1))} all day · add a time, for example Night Clock from 9 PM, or a holiday saver on its dates.`}</p>
        ${sv.rules.map(rule).join('')}
        <div class="set-row inline"><div><b>${n} of ${SAVER_RULES_MAX} times</b></div>${n < SAVER_RULES_MAX ? `<button class="chip" data-act="saver" data-op="add">${icon('plus')}Add a time</button>` : ''}</div>
        ${n ? '<p class="set-note">If you close it early, it comes back after 5 minutes without a tap.</p>' : ''}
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
        ${t && dial ? sw('seconds', l.seconds === true, 'Show seconds hand', !l.seconds ? 'Off · the hands move once a minute' : motion?.mode === 'on' ? 'Sweeps round the dial' : 'Hidden while animations are off or reduced on this display') : ''}
        ${t ? seg('timeSize', l.timeSize, 'Time size', 'How large the time is', [['s', 'Small'], ['m', 'Medium'], ['l', 'Large'], ['xl', 'Largest']]) : ''}
        ${seg('textOpacity', l.textOpacity, 'Text strength', l.textOpacity === 100 ? 'Full · the time and everything with it' : 'Fainter, so more of the background shows through', TEXT_OPACITY.map(v => [v, `${v}%`]))}
        <div class="set-row"><div><b>Position</b><span>${POS_WORDS[l.pos] || 'The middle'} · Reduce burn-in still nudges it</span></div>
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
  return ['off', 'static'].includes(motion?.mode) ? 'Moves the clock a little every minute, without animation' : 'Moves the clock every minute';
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

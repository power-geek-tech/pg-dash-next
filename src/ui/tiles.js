// Tiles (3.0): the optional second Home layout. A grid of cards in three sizes on one to five screens, each card one thing at a glance.
// The cards come from the register (src/core/cardreg.js); this file draws each kind (TILE_VIEWS) and the screen around them. Taps, slides
// and holds are PG Dash's own: a light is a `data-tile` like every device tile, anything else names an existing action and menu.
import {airvacBusy, airvacStatus} from '../core/airvac.js';
import {devIcon} from './player.js';
import {icon, guessIcon} from './icons.js';
import {shownTileFx} from '../core/motion.js';
import {esc, entityIcon, glowOf, menuSwitch, rowId, choresMineSwitch} from './html.js';
import {RR, RR_TEMP, RR_HUM, roomReadings, rrSection} from '../core/roomclimate.js';
import {swActive, swElapsed, swText} from '../core/stopwatch.js';
import {clockParts, greetingFor, whenText, timeText, agoText, alarmWhen, untilText, usDate} from '../core/time.js';
import {weatherIcon, weatherLabel, setpointText, coverStatus, fanStatus, speedLabel, avatar, primaryName, shortcutButton, thermostatName, alarmFor, roomDeviceIds, roomGrayNow} from './home.js';
import {shownClimate} from '../core/units.js';
import {fanStep, helperChange, alarmModes, volumeControl, volumePlayer} from '../core/actions.js';
import {skyScene, skyNight} from './wxsky.js';
import {energyParts, energyNow, batteryLevel, powerText, sparkPath, ENERGY_HOURS} from '../core/energy.js';
import {shownGames, gameStatus, sportIcon} from '../core/sports.js';
import {carReading, carWhere, carLockState} from '../core/cars.js';
import {carDrawing, carCard} from './vehicles.js';
import {wrestlingMark} from '../core/wrestling.js';
import {stateKind} from '../core/statehistory.js';
import {timerLeft, leftText, TIMER_PRESETS} from '../core/timers.js';
import {alarmsComing} from '../core/alarms.js';
import {laundryText} from '../core/laundry.js';
import {shortcutItem, plainEffect} from '../core/lightfx.js';
import {haTileView, haMenuRows} from './hacards.js';
import {roomOf} from '../core/spaces.js';
import {roomStatus} from './rooms.js';
import {amSeg} from './actionmenu.js';
import {tilePhotoOf} from '../core/tilephotos.js';
import {photoRows} from './photorows.js';
import {roomPicLayer} from './roompic.js';
import {daylight} from '../core/daylight.js';
import {CARD_REG, cardOf, cardSizes, cardExists, addChoices, withHaNew, startScreens, isSingle, HELPER_WORDS} from '../core/cardreg.js';
import {clockWx, roomTop, tilesOn, tileLayout, screensFor, cleanTiles, TILE_SIZE_NAMES, TILE_CLASS_NAMES} from '../core/tileset.js';
import {analogFace} from './analog.js';
import {shownTiles, suggestSwap, tileFits, placeTiles, tileMoveSpot, tileDims, dimAxis, tilesFit, TILE_SCREENS_MAX} from '../core/tiles.js';
import {dockOf, hasService} from '../core/profiles.js';
import {watchingNow} from '../core/watching.js';
import {choreBoard, choresListId, familyPeople, homeChoresPerson, mineBoard} from '../core/family.js';
import {comingsText} from '../core/comings.js';
import {lightsOn, houseState, housePlaying, secureTitle, secureWord} from './house.js';
import {lockSettling} from '../core/issues.js';
import {isHidden} from '../core/arrange.js';
import {countsAsLight} from '../core/model.js';
import {zDate, zDay, zHour, zMinute, zMonth, zSecond, zWeekday, zYear} from '../core/zone.js';

const tlR = n => (n == null || !Number.isFinite(+n) ? '–' : Math.round(n));
const tlHd = (ic, t, badge = '') => `<div class="tt-hd">${icon(ic)}<span>${esc(t)}</span>${badge}</div>`;
/** The small lit "doing" icon in a header's corner, only while something is happening. */
const tlDoing = (ic, c = '') => `<i class="tt-do ${c}">${ic === 'eq' ? '<b></b><b></b><b></b>' : icon(ic)}</i>`;
const tlFx = (ctx, html) => (ctx.tileFx === 'off' ? '' : html);
const tlBg = (ctx, cls, css = '', inner = '') => tlFx(ctx, `<i class="tt-bg ${cls}" style="${css}" aria-hidden="true">${inner}</i>`);
/**
 * A team's crest on a sports tile (3.7.0): its logo, or (logos off, none, or it doesn't load) its short name on a disc in its color,
 * as on the Sports page. A logo is only ever a web address (`spLogo()`).
 */
const tlBadge = (t, logos) => (logos && t?.logo
  ? `<span class="tt-logo has-logo"><img src="${esc(t.logo)}" alt="" loading="lazy" onerror="this.parentNode.classList.remove('has-logo');this.remove()"><b>${esc(String(t.abbr || '').slice(0, 4))}</b></span>`
  : `<span class="tt-logo" style="--c:${esc(t?.color || 'var(--track)')}"><b>${esc(String(t?.abbr || '').slice(0, 4))}</b></span>`);
/** The tile's picture (3.7.0): the logos large and faint behind it, drawn once and never moving; with none, or none loading, the sport's icon. */
const tlCrest = (logos, ic, one = false) => `<span class="tt-crest${one ? ' one' : ''}" aria-hidden="true">${logos.map((l, i) => (l ? `<img class="g${i}" src="${esc(l)}" alt="" loading="lazy" onerror="this.remove()">` : '')).join('')}</span><span class="tt-bgic tt-spic" aria-hidden="true">${icon(ic)}</span>`;
const tlName = (ctx, id, fallback) => ctx.p.aliases?.[id] || fallback;
/** A device's name: its short name on a screen named for its room ("Ceiling" on Living Room), else with the room ("Living Room Ceiling"). */
const tlDev = (ctx, e) => ctx.p.aliases?.[e.id] || (ctx.screenName && ctx.m.rooms[e.room]?.name === ctx.screenName ? e.name : e.fullName || e.name);

/** This display's Tiles setup now: the grid, the arrangement's class, and its screens (its own, or the starting point it hasn't changed). */
export function tilesNow(ctx) {
  const {p, layout} = ctx, t = cleanTiles(p.tiles), dock = dockOf(p, layout.name, layout.width > layout.height);
  const {grid, cls} = tileLayout(layout, dock, t.space);
  const own = screensFor(t, cls);
  const screens = own || startScreens(ctx, t.start, cls, grid);
  return {t, grid, cls, screens, own: !!own && (t.layouts === 'one' || !!t.sets[cls]), dock};
}

/** Every light, fan and shade in a room card's or a room's lamps' colors, for the glow behind it. */
function roomGlow(ctx, ids) {
  const lit = ids.map(id => ctx.m.entities[id]).filter(e => e?.kind === 'light' && e.on && countsAsLight(e)).slice(0, 4), spots = ['86% 20%', '96% 70%', '62% 98%', '55% 8%'];
  return lit.length ? tlBg(ctx, 'tt-glow', `background:${lit.map((e, i) => `radial-gradient(circle at ${spots[i]},rgba(${glowOf(e)},.34),transparent 46%)`).join(',')}`) : '';
}

/**
 * A room's picture behind a tile (item 109): the room tile, a thermostat's or reading's room with Room photos on, and Room climate
 * always (`always`). Gray, as on the Rooms page, while the room has lights and none is on. {pic, cls}, both empty with no picture.
 */
function roomPhoto(ctx, rid, always = false) {
  const own = tileOwnPhoto(ctx);   // GitHub #50: the tile's own choice wins
  if (own) return own.pic ? {pic: own.pic, cls: ' tt-pic'} : own;
  const R = rid ? roomOf(ctx, rid) : null, pic = R && (always || ctx.p.tiles?.roomPhoto === 'photo') ? roomPicLayer(ctx, R) : '';
  if (!pic) return {pic: '', cls: ''};
  return {pic, cls: ` tt-pic${roomGrayNow(ctx, rid) ? ' tt-gray' : ''}`};
}

/**
 * A tile's own photo on Tile Home (GitHub #50), from its menu: Off, a picture for this tile alone, or null to follow the display's
 * settings (Default). Off is {pic: '', cls: ''}, so the tile is plain.
 */
function tileOwnPhoto(ctx) {
  const ph = ctx.tileItem?.photo;
  if (ph === 'off') return {pic: '', cls: ''};
  const pic = ph ? roomPicLayer(ctx, {picture: ph}) : '';
  return pic ? {pic, cls: ' tt-pic tt-shot'} : null;
}

/**
 * A shortcut tile's own photo (item 110): this display's, else the household's, under the room tiles' scrim. {pic, cls}, both empty
 * without one; a picture that doesn't load removes itself (roomPicLayer's handler) and the tile has its icon again.
 */
function shortcutPhoto(ctx, id) {
  const own = tileOwnPhoto(ctx);   // GitHub #50
  if (own) return own;
  const ph = tilePhotoOf(ctx.p.tilePhotos, ctx.tilePhotos, id), pic = ph ? roomPicLayer(ctx, {picture: ph.url}) : '';
  return pic ? {pic, cls: ' tt-pic tt-shot'} : {pic: '', cls: ''};
}

/** A light's, switch's, fan's or shade's own photo on its tile (item 111): as a shortcut's, in gray while it's off or closed. */
function devicePhoto(ctx, e, on) {
  const ph = shortcutPhoto(ctx, e.id);
  return ph.pic ? {pic: ph.pic, cls: `${ph.cls}${on ? '' : ' tt-gray'}`} : ph;
}

/** Stars for the night sky, as one background each (static) and a few that twinkle: positions are fixed, so every display agrees. */
const SKY_STARS = (() => {
  let a = 11; const r = () => (a = (a * 16807) % 2147483647) / 2147483647, dot = () => `radial-gradient(circle at ${(4 + r() * 92).toFixed(1)}% ${(4 + r() * 62).toFixed(1)}%,#fff ${r() > .7 ? 1.6 : 1}px,transparent ${r() > .7 ? 2.4 : 1.8}px)`;
  return {still: Array.from({length: 12}, dot).join(','), tw: Array.from({length: 5}, dot).join(',')};
})();
/**
 * The light outside behind the clock (3.7.0, item 108): the tile is the sky, from sun.sun (`daylight()`): blue by day, warm at dawn and
 * dusk, deep blue with a crescent moon and stars at night, the sun or moon on its arc between sunrise and sunset. Static gradients,
 * painted once a minute with the clock; only the stars' opacity moves. The phase also goes on the tile (`sky-<phase>`) for its ink.
 */
function daySky(ctx, night = false) {
  const d = night ? {phase: 'night', sun: false, f: nightArc(ctx.now)} : daylight(ctx.states, ctx.now), x = 8 + d.f * 84, y = 82 - Math.sin(d.f * Math.PI) * 60, low = d.phase === 'dawn' || d.phase === 'dusk';
  const orb = d.sun ? '<b class="sun"></b>' : low ? '' : '<b class="moon"></b>';
  const stars = d.phase === 'day' ? '' : `<s style="background:${SKY_STARS.still}"></s>${d.phase === 'night' ? `<s class="tw" style="background:${SKY_STARS.tw}"></s>` : ''}`;
  return {phase: d.phase, html: tlBg(ctx, `tt-sky ${d.phase}`, `--x:${x.toFixed(1)}%;--y:${y.toFixed(1)}%;--hx:${d.phase === 'dawn' || (d.phase !== 'dusk' && d.f < .5) ? 15 : 85}%`, `${stars}<u></u>${orb}`)};
}

/** 218's Always night: the moon along its arc by the clock, from 6 PM to 6 AM, as daylight() would draw it at night. */
const nightArc = now => ((zHour(now) + 6) % 24 + zMinute(now) / 60) / 12 % 1;

/** "2 PM", or "14:00" in 24-hour time. */
const tlHour = (ctx, at) => { const hr = zHour(new Date(at)); return ctx.use24 ? `${hr}:00` : `${hr % 12 || 12} ${hr < 12 ? 'AM' : 'PM'}`; };
/** Running timers and appliances as small pills (the clock's), with a countdown that ticks by itself (data-end). */
function watchPills(ctx, max) {
  const run = watchingNow(ctx).filter(w => w.state === 'running' || w.state === 'paused'), sw = ctx.sw;
  // The stopwatch too (3.1.0), while it runs or holds a time: it counts up by itself (data-sw-from).
  if (swActive(sw)) run.push({open: 'sw-open', id: '', key: 'sw', icon: 'stopwatch', name: 'Stopwatch', text: swText(swElapsed(sw, +ctx.now)), from: sw.run ? sw.run - sw.acc : 0});
  if (!run.length) return '';
  const pill = w => w.key === 'sw' ? `<button class="tt-pill" data-act="sw-open" data-key="tp-sw">${icon('stopwatch')}Stopwatch <b class="num"${w.from ? ` data-sw-from="${w.from}"` : ''}>${esc(w.text)}</b></button>` : `<button class="tt-pill" data-act="${w.open}" data-id="${esc(w.id)}" data-key="tp-${esc(w.key)}">${icon(w.icon)}${esc(w.name)} <b class="num"${w.endsAt && w.state === 'running' ? ` data-end="${w.endsAt}"` : ''}>${esc(w.text)}</b></button>`;
  return `<div class="tt-pills">${run.slice(0, max).map(pill).join('')}${run.length > max ? `<span class="tt-pill">+${run.length - max}</span>` : ''}</div>`;
}

/** The thermostat's tint: orange only while it's heating and blue only while cooling, by the Climate card's own rule (hvacActivity). */
const runningOf = c => (c && c.available && c.mode !== 'off' ? c.activity : null);

const camLive = (ctx, e) => (ctx.p.liveCameras || []).includes(e.id) && e.available;
const camSrc = (ctx, e) => (e.picture && e.available ? `${ctx.hassUrl(e.picture)}${e.picture.includes('?') ? '&' : '?'}t=${ctx.camTick || 0}` : '');

/** A car's level: battery, else fuel. */
function carLevel(ctx, car) {
  const b = carReading(ctx.states, car.battery), f = carReading(ctx.states, car.fuel), lvl = b?.value ?? f?.value;
  return {lvl: Number.isFinite(+lvl) ? Math.round(lvl) : null, ev: !!b, charging: car.charging ? ctx.states[car.charging]?.state === 'on' || /charging/i.test(ctx.states[car.charging]?.state || '') : false};
}

/**
 * Each kind's picture: (ctx, id, size) → {cls, label, body}. `label` is what a screen reader says, with the state. Every kind in the
 * register has one, for each of its sizes; the plain card draws anything else.
 */
export const TILE_VIEWS = {
  clock: (ctx, id, z) => {
    const c = clockParts(ctx.now, ctx.use24), date = usDate(ctx.now, {weekday: 'long', month: 'long', day: 'numeric'});
    const alarm = z === 'l' || z === 'w' ? alarmLines(ctx, z === 'l' ? 3 : 1) : '';
    const t = cleanTiles(ctx.p.tiles), look = t.clock, secs = t.clockSec && ctx.motion?.mode === 'on', label = `${c.time}${c.ampm ? ` ${c.ampm}` : ''}, ${date}${clockWx(t, ctx.tileItem) && ctx.weather?.entity ? `, ${weatherLabel(ctx.weather.entity.state)} ${tlR(ctx.weather.entity.temperature)}°` : ''}`;
    const pills = watchPills(ctx, z === 'l' ? 3 : z === 'w' ? 1 : 0), w = clockWx(t, ctx.tileItem) ? ctx.weather?.entity : null;   // 201: Weather on the clock
    // 218 (GitHub #76): the tile's own background, Sky (as it was), Always night or Plain, and its digits' color
    const bg = ctx.tileItem?.bg, ink = ctx.tileItem?.digits ? ` tt-ink-${ctx.tileItem.digits}` : '';
    const sky = bg === 'plain' ? {html: ''} : w ? {html: ctx.tileFx === 'off' ? '' : skyScene(w.state, bg === 'night' || skyNight(ctx.states, ctx.now)).replace('data-key="wxsky"', `data-key="wxsky-${esc(ctx.tileKey || 'tt')}"`), phase: 'wx'} : daySky(ctx, bg === 'night'), lit = `${sky.html ? ` sky-${sky.phase}` : ''}${ink}`;
    const wxTag = w ? `<div class="tt-clk-wx" aria-hidden="true">${icon(weatherIcon(w.state))}<b class="num">${tlR(w.temperature)}°</b>${z !== 's' && ctx.weather.hi != null ? `<small class="num">H ${tlR(ctx.weather.hi)}° · L ${tlR(ctx.weather.lo)}°</small>` : ''}</div>` : '';
    const greet = `${alarm}<div><div class="tt-greet">${esc(greetingFor(zHour(ctx.now), primaryName(ctx)))}</div><div class="tt-s">${esc(date)}</div></div>`;
    // Beside a dial, the stacked numbers or the one-line time on a wide tile, there's room for the date, one alarm and one pill.
    const side = `<div class="tt-clk-side"><div class="tt-s">${esc(date)}</div>${alarm}${pills}</div>`;
    if (look !== 'digital' && look !== 'stacked') {   // a dial; Bolt is too small to read on a small tile, so it gets the plain dial there
      const lk = look === 'character' && z === 's' ? 'plain' : look;
      const dial = `<div class="tt-dial" data-key="tt-dial-${lk}">${analogFace({now: ctx.now, look: lk, seconds: secs, label: timeText(ctx.now, ctx.use24)})}</div>`;
      return {cls: `clk tt-an tt-an-${lk}${lit}`, label, body: `${sky.html}${wxTag}${dial}${z === 'l' ? greet + pills : z === 'w' ? side : ''}`};
    }
    const sec = secs ? `<span class="tt-sec" data-tsec>:${String(zSecond(ctx.now)).padStart(2, '0')}</span>` : '';
    const [hh, mm] = c.time.split(':');
    if (look === 'stacked') return {cls: `clk tt-stk${lit}`, label, body: `${sky.html}${wxTag}<div class="tt-clock tt-stack num"><span>${hh}</span><span>${mm}${sec}${c.ampm ? `<small>${c.ampm}</small>` : ''}</span></div>${z === 'l' ? greet + pills : z === 'w' ? side : ''}`};
    // Wide: the time beside its side column, as the stacked numbers have it. Under the time, the date, alarm and pills were cut off.
    if (z === 'w') return {cls: `clk tt-dw${lit}`, label, body: `${sky.html}${wxTag}<div class="tt-clock num">${c.time}${sec}${c.ampm ? `<small>${c.ampm}</small>` : ''}</div>${side}`};
    return {cls: `clk${lit}`, label, body: `${sky.html}${wxTag}<div class="tt-clock num">${c.time}${sec}${c.ampm ? `<small>${c.ampm}</small>` : ''}</div>
      ${z === 'l' ? greet : ''}
      ${pills}`};
  },
  // Around the house (217): counted as Classic's card and the Security page count it; alerts beside All secure, never in its place. A tap opens houseSheet.
  status: (ctx, id, z) => {
    const {secure, issues, open, alerts} = houseState(ctx), lights = hasService(ctx.p, 'rooms') ? lightsOn(ctx.m, ctx.p).length : 0, playing = housePlaying(ctx);
    const n = (k, one) => `${k} ${one}${k === 1 ? '' : 's'}`, lines = [];
    if (issues.length) lines.push(['shieldalert', issues.length === 1 ? issues[0].title : `${issues.length} need attention`, issues.some(i => i.severity === 'bad') ? 'bad' : 'warn']);
    if (open.length) lines.push([open.some(e => e.kind === 'lock') ? 'unlock' : 'garage', secureTitle(open), 'warn']);
    if (secure && !issues.length && !open.length) lines.push(['shield', secureWord(ctx, lockSettling(ctx.m) || 'All secure')?.title || lockSettling(ctx.m) || 'All secure', 'good']);
    if (alerts.length) lines.push(['alert', n(alerts.length, 'alert'), alerts.some(i => i.key.startsWith('safety:')) ? 'bad' : 'warn']);
    if (lights) lines.push(['bulb', `${n(lights, 'light')} on`, '']);
    if (playing.length) lines.push(['music', playing.length > 1 ? `${playing.length} players playing` : `${playing[0].title || playing[0].app || 'Playing'} · ${playing[0].name}`, '']);
    const look = issues.length || open.length || alerts.some(i => i.key.startsWith('safety:')), shown = lines.length ? lines : [['check', 'All clear', 'good']];
    return {cls: look ? 'tt-attn' : '', label: `Around the house: ${shown.map(l => l[1]).join(', ')}`,
      body: `${tlHd('home', 'Around the house')}<div class="tt-lines">${shown.slice(0, z === 'l' ? 6 : 3).map(([ic, t, sev]) => `<div class="tt-li ${sev}">${icon(ic)}<span>${esc(t)}</span></div>`).join('')}</div>`};
  },
  // Announcements (3.2.0): each saved group recalls its speakers at a tap, as on the Announcements page; Announce opens the page, ready.
  announce: (ctx, id, z) => {
    const sets = ctx.annSets || [], last = ctx.p.announceLast, hid = ctx.p.hidden?.ann || [];
    const picked = g => { const ids = g.ids.filter(x => !hid.includes(x)); return !!last && (last.kind === 'set' ? last.id === g.id : ids.length > 0 && ids.length === (last.ids || []).length && ids.every(x => last.ids.includes(x))); };
    const now = sets.find(picked), n = last?.kind === 'pick' ? (last.ids || []).length : 0;
    const who = now ? now.name : n ? (n === 1 ? '1 speaker' : `${n} speakers`) : 'Choose speakers';
    const go = `<button class="btn primary tt-ann-go" data-act="nav" data-v="announce">${icon('megaphone')}Announce</button>`;
    if (z === 's') return {cls: 'tt-ann tt-ann-s', label: `Announcements: ${who}`, body: `${tlHd('megaphone', 'Announce')}<div class="tt-s">${esc(who)}</div>${go}`};
    const chips = sets.slice(0, z === 'l' ? 8 : 3).map(g => `<button class="chip tog ${picked(g) ? 'on' : ''}" data-act="ann-group" data-id="${esc(g.id)}" aria-pressed="${picked(g)}">${icon('group')}${esc(g.name)}</button>`).join('');
    return {cls: 'tt-ann', label: `Announcements: ${who}`, body: `${tlHd('megaphone', 'Announcements')}<div class="tt-ann-g">${chips || '<div class="tt-s">Save a speaker group on the Announcements page to recall it here</div>'}</div>${go}`};
  },
  sc: (ctx, id, z) => {
    const items = ctx.p.shortcuts.map(x => shortcutItem(ctx.m, x)).filter(Boolean).slice(0, z === 'l' ? 8 : 4);
    return {cls: 'tt-scs', label: 'Favorites', body: `${tlHd('grid', 'Favorites')}<div class="tt-scg">${items.map(x => shortcutButton(x, {...ctx, arrange: null})).join('')}</div>`};
  },
  energy: (ctx, id, z) => {
    const p = ctx.p.energy ? ctx.p : {...ctx.p, energy: 'auto'}, parts = energyParts(p, ctx.energy?.rates, ctx.states) || [], now = energyNow(parts, ctx.states), h = ctx.energy?.hist;
    const pts = h?.key === parts.map(r => r.id).join() ? h.points : null, g = z !== 's' && pts && sparkPath(pts, 300, 90);
    const [num, unit] = powerText(now.use).split(' '), solar = now.by?.solar, level = batteryLevel(ctx.energy?.rates, ctx.states);
    // What the Classic card says about its graph (GitHub #47): the span and the peak, and on Large the average and the low too.
    const vals = g?.line ? pts.map(q => q[1]).filter(v => v != null) : [], avg = vals.length ? vals.reduce((a, b) => a + b, 0) / vals.length : null;
    const axis = g?.line ? `<div class="tt-enax num"><span>${ENERGY_HOURS} h · Peak ${esc(powerText(g.hi))}</span>${z === 'l' && avg != null ? `<span>Avg ${esc(powerText(avg))} · Low ${esc(powerText(Math.min(...vals)))}</span>` : ''}<span>Now</span></div>` : '';
    return {cls: `tt-en${axis ? ' ax' : ''}`, label: `Energy: ${powerText(now.use)}${g?.hi != null ? `, peak ${powerText(g.hi)} in ${ENERGY_HOURS} hours` : ''}`, body: `${tlHd('bolt', 'Energy', solar > 0 ? tlDoing('sun', 'sunny') : '')}
      ${g?.line ? `<svg class="tt-chart" viewBox="0 0 300 90" preserveAspectRatio="none" aria-hidden="true"><path class="a" d="${g.area}"/><path class="l" d="${g.line}"/></svg>` : ''}
      <div><div class="tt-v num">${esc(num)}${unit ? `<small>${esc(unit)}</small>` : ''}</div><div class="tt-s">${now.use == null ? 'Not reporting' : solar != null ? `Solar ${esc(powerText(solar))}` : 'House using now'}${level != null ? ` · Battery ${level}%` : ''}</div></div>${axis}`};
  },
  timers: (ctx, id, z) => {
    const t = (ctx.timers || [])[0];
    return {cls: '', label: t ? `Timer: ${leftText(timerLeft(t, +ctx.now))} left` : 'Timers', body: `${tlHd('clock', 'Timers', t ? tlDoing('clock') : '')}
      ${t ? `<div class="tt-v num"${t.state === 'running' ? ` data-end="${t.endsAt}"` : ''}>${t.state === 'ringing' ? 'Done' : leftText(timerLeft(t, +ctx.now))}</div>`
        : `<div class="tt-chips">${TIMER_PRESETS.slice(1, z === 'w' ? 5 : 3).map(n => `<button class="tt-pill" data-act="timer-start" data-v="${n * 60}">${n} min</button>`).join('')}</div>`}`};
  },
  weather: (ctx, id, z) => {
    const w = ctx.weather?.entity;
    if (!w) return null;
    const hours = z === 's' ? [] : (ctx.forecast?.hourly || []).slice(0, z === 'l' ? 6 : 4);
    const hr = hours.length ? `<div class="tt-hours" style="--n:${hours.length}">${hours.map((h, i) => `<span><small>${i ? esc(tlHour(ctx, h.datetime)) : 'Now'}</small>${icon(weatherIcon(h.condition))}<b class="num">${tlR(h.temperature)}°</b></span>`).join('')}</div>` : '';
    const sky = ctx.tileFx === 'off' ? '' : skyScene(w.state, skyNight(ctx.states, ctx.now)).replace('data-key="wxsky"', `data-key="wxsky-${esc(ctx.tileKey || 'tt')}"`);
    return {cls: 'tt-sky', label: `Outside: ${weatherLabel(w.state)}, ${tlR(w.temperature)}°`, body: `${sky}${tlHd(weatherIcon(w.state), 'Outside')}
      <div class="tt-split"><div><div class="tt-v num">${tlR(w.temperature)}°</div><div class="tt-s num">${ctx.weather.hi != null ? `H ${tlR(ctx.weather.hi)}° · L ${tlR(ctx.weather.lo)}°` : esc(weatherLabel(w.state))}</div></div>${hr}</div>`};
  },
  climate: (ctx, id, z) => {
    const e0 = ctx.m.entities[id];
    if (!e0) return null;
    const c = shownClimate(e0), act = runningOf(c), name = tlName(ctx, id, thermostatName(c));
    const lo = c.low ?? c.target, hi = c.high ?? c.target, say = !c.available ? 'Offline' : act === 'heat' ? `Heating to ${tlR(c.low ?? c.target)}°` : act === 'cool' ? `Cooling to ${tlR(c.high ?? c.target)}°`
      : c.mode === 'off' ? 'Off' : c.low != null && c.high != null ? `Keep ${tlR(lo)}–${tlR(hi)}°` : setpointText(c);
    const own = shortcutPhoto(ctx, id), ph = own.pic ? own : roomPhoto(ctx, e0.room);   // its own photo (GitHub #43), else its room's with Room photos on (item 109); the tint's breath stays over it
    // 211 (GitHub #65): switched on but idle (heat mode, the room already warm) is tinted too, lighter than while it runs.
    const armed = !act && c.available && ({heat: 'heat', cool: 'cool', heat_cool: 'auto', auto: 'auto'})[c.mode];
    return {cls: `${act ? `tt-${act}` : armed ? `tt-armed tt-arm-${armed}` : ''}${ph.cls}`, label: `${name}: ${tlR(c.current)}°, ${say}`, body: `${ph.pic}${act ? tlBg(ctx, 'tt-breath') : ''}${tlHd('thermo', name, act ? tlDoing(act === 'heat' ? 'flame' : 'snow', act) : armed ? tlDoing(armed === 'cool' ? 'snow' : armed === 'heat' ? 'flame' : 'thermo', `armed ${armed}`) : '')}
      <div><div class="tt-v num">${tlR(c.current)}°</div><div class="tt-s">${esc(say)}${z === 'w' && c.humidity != null ? ` · ${tlR(c.humidity)}% humidity` : ''}</div></div>`};
  },
  reading: (ctx, id, z) => {
    const s = (ctx.m.sensors?.[id]?.air && ctx.m.readings?.[id]) || ctx.m.sensors?.[id] || ctx.m.readings?.[id];   // an air reading: its text, in its unit
    if (!s) return null;
    const v = s.kind === 'reading' ? s.text : s.value != null ? `${tlR(s.value)}${s.kind === 'humidity' ? '%' : '°'}` : '–', name = tlName(ctx, id, s.name);
    const ph = roomPhoto(ctx, s.room);
    return {cls: ph.cls.trim(), label: `${name}: ${v}`, body: `${ph.pic}${tlHd(s.kind === 'humidity' ? 'droplet' : 'thermo', name)}<div><div class="tt-v num">${esc(v ?? '–')}</div><div class="tt-s">${esc(ctx.m.rooms[s.room]?.name || (s.available === false ? 'Offline' : ''))}</div></div>`};
  },
  // Any sensor (item 167): its value large, its room (or Offline) under it; lit while a binary sensor is on.
  sensor: (ctx, id, z) => {
    const s = ctx.m.sensorItem?.(id);
    if (!s) return null;
    const name = tlName(ctx, id, s.fullName), sub = !s.available ? '' : ctx.m.rooms[s.room]?.name || '';
    return {cls: `tt-sensor${s.lit ? ' on' : ''}${s.available ? '' : ' unavail'}`, label: `${name}: ${s.text}`, body: `${tlHd(guessIcon(s), name)}<div><div class="tt-v${/^-?\d/.test(s.text) ? ' num' : ''}">${esc(s.text)}</div>${sub ? `<div class="tt-s">${esc(sub)}</div>` : ''}</div>`};
  },
  // Room climate (item 109): the room's picture (whenever it has one), its first reading large and the rest beside it; a tap opens their history.
  roomclimate: (ctx, id, z) => {
    const rid = id.slice(RR.length), R = ctx.m.rooms[rid];
    if (!R) return null;
    const all = roomReadings(ctx.m, rid), rs = roomReadings(ctx.m, rid, ctx.p), name = tlName(ctx, id, R.name), ph = roomPhoto(ctx, rid, true);
    if (!all.length) return null;
    const txt = x => (x.kind === 'reading' || x.value == null ? x.text : `${tlR(x.value)}${x.kind === 'humidity' ? '%' : '°'}`), [top, ...rest] = rs;
    const ic = x => (x.kind === 'humidity' ? 'droplet' : x.kind === 'temperature' ? 'thermo' : 'gauge');
    const more = z === 's' ? `<div class="tt-s">${esc(rest.slice(0, 2).map(x => (x.kind === 'humidity' ? `${txt(x)} humidity` : `${x.name} ${txt(x)}`)).join(' · ') || (top ? '' : 'Every reading is hidden'))}</div>`
      : z === 'l' ? `${top ? '' : '<div class="tt-s">Every reading is hidden</div>'}<div class="tt-rrl">${rest.map(x => `<span>${icon(ic(x))}<span class="tt-pt">${esc(x.name)}</span><b class="num">${esc(txt(x))}</b></span>`).join('')}</div>`
      : `${top ? '' : '<div class="tt-s">Every reading is hidden</div>'}<div class="tt-chips tt-rr">${rest.map(x => `<span class="tt-pill">${icon(ic(x))}<span class="tt-pt">${esc(x.kind === 'humidity' && x.key === RR_HUM ? txt(x) : `${x.name} ${txt(x)}`)}</span></span>`).join('')}</div>`;
    return {cls: `tt-rclim${ph.cls}`, label: `${name}: ${rs.map(x => `${x.name} ${txt(x)}`).join(', ') || 'every reading hidden'}`, body: `${ph.pic}${tlHd(top ? ic(top) : 'thermo', name)}
      <div>${top ? `<div class="tt-v num">${esc(txt(top))}</div>${top.key === RR_TEMP ? '' : `<div class="tt-s">${esc(top.name)}</div>`}` : ''}${more}</div>`};
  },
  light: (ctx, id, z) => {
    const e = ctx.m.entities[id];
    if (!e) return null;
    const pct = e.on ? (e.dimmable ? e.brightness || 100 : 100) : 0, name = tlDev(ctx, e), ph = devicePhoto(ctx, e, e.on);
    return {tile: true, cls: `tt-lt${e.on ? ' on' : ''}${e.dimmable ? '' : ' onoff'}${e.available ? '' : ' unavail'}${ph.cls}`, style: `--v:${pct / 100};--c:${glowOf(e)}`, label: `${name}, ${!e.available ? 'offline' : e.on ? `${pct} percent` : 'off'}`,
      body: `${ph.pic}<span class="fill"></span><div class="tt-row"><span class="tt-ic">${entityIcon(e, false)}</span><span class="pct num">${e.on && e.dimmable ? `${pct}%` : ''}</span></div>
        <div><div class="tt-n">${esc(name)}</div><div class="tt-s">${!e.available ? 'Offline' : e.on ? (!plainEffect(e.effect) ? esc(e.effect) : 'On') : 'Off'}</div></div>`};
  },
  fan: (ctx, id) => {
    const e = ctx.m.entities[id];
    if (!e) return null;
    const step = fanStep(e), n = e.speeds, frac = e.on ? (n ? step / n : 1) : 0, name = tlDev(ctx, e), ph = devicePhoto(ctx, e, e.on);
    return {tile: true, cls: `tt-fan${e.on ? ' on' : ''}${n ? '' : ' onoff'}${e.available ? '' : ' unavail'}${ph.cls}`, style: `--v:${frac};--c:120,200,255;--spd:${e.on ? Math.max(1, Math.round(frac * 3)) : 1}`, label: `${name}, ${fanStatus(e)}`,
      body: `${ph.pic}<span class="fill"></span><div class="tt-row"><span class="tt-ic">${e.pgIcon ? entityIcon(e) : icon('fan')}</span><span class="pct">${e.on && n ? esc(speedLabel(e, step)) : ''}</span></div><div><div class="tt-n">${esc(name)}</div><div class="tt-s">${esc(e.available ? fanStatus(e) : 'Offline')}</div></div>`};
  },
  shade: (ctx, id) => {
    const e = ctx.m.entities[id];
    if (!e) return null;
    const open = e.available && e.state !== 'closed' && e.state !== 'unknown', v = !open ? 0 : e.position != null ? e.position / 100 : 1, name = tlDev(ctx, e), ph = devicePhoto(ctx, e, open);
    return {tile: true, cls: `tt-shade${open ? ' on' : ''}${e.available ? '' : ' unavail'}${e.features & 4 ? '' : ' onoff'}${ph.cls}`, style: `--v:${v};--c:150,190,235`, label: `${name}, ${coverStatus(e)}`,
      body: `${ph.pic}<span class="fill"></span><div class="tt-row"><span class="tt-ic">${entityIcon(e)}</span><span class="pct num"></span></div><div><div class="tt-n">${esc(name)}</div><div class="tt-s">${esc(coverStatus(e))}</div></div>`};
  },
  'lights-on': ctx => {
    const on = lightsOn(ctx.m, ctx.p), lit = new Set(on.map(e => e.id)), all = [...on, ...Object.values(ctx.m.entities).filter(e => e.kind === 'light' && countsAsLight(e) && !lit.has(e.id) && !isHidden(ctx.p, `room:${e.room}`, e.id))], rooms = new Set(on.map(e => e.room).filter(Boolean)).size;
    return {cls: '', label: `Lights on: ${on.length}`, body: `${tlHd('bulb', 'Lights on')}<div><div class="tt-v num">${on.length}</div><div class="tt-s">${on.length ? `${rooms || 1} room${rooms === 1 ? '' : 's'}` : 'All off'}</div></div>
      ${tlFx(ctx, `<span class="tt-bulbs" aria-hidden="true">${all.slice(0, 12).map(e => `<i class="${e.on ? 'on' : ''}" style="--c:${glowOf(e)}"></i>`).join('')}</span>`)}`};
  },
  player: (ctx, id, z) => {
    const e = ctx.m.entities[id];
    if (!e) return null;
    const play = e.state === 'playing', paused = e.state === 'paused', art = e.picture && (play || paused) ? ctx.hassUrl(e.picture) : '', name = tlName(ctx, id, ctx.m.rooms[e.room] && ctx.m.players.filter(x => ctx.m.entities[x]?.room === e.room).length === 1 ? ctx.m.rooms[e.room].name : e.fullName || e.name);
    const title = play || paused ? e.title || e.app || (play ? 'Playing' : 'Paused') : e.available ? (e.state === 'off' ? 'Off' : 'Nothing playing') : 'Offline';
    const btn = play || paused ? `<button class="tt-rnd on" data-act="media" data-cmd="toggle" data-id="${esc(id)}" aria-label="${play ? 'Pause' : 'Play'} ${esc(name)}">${icon(play ? 'pause' : 'play')}</button>` : '';
    const small = z === 's', vp = volumePlayer(ctx.m, e), vol = vp.available && !['off', 'standby'].includes(vp.state) ? volumeControl(vp).kind : null;
    // A slide turns the volume (_volSlide): the bar fills like a light's while it moves, then fades. Behind it, the cover, large and soft.
    // GitHub #53: only Small has the cover behind it (it shows no thumbnail); Wide and Large show the cover as a thumbnail, so behind them a
    // faint music note (a TV's screen for a TV) instead of the same picture stretched across the tile, whether or not there's a cover (3.12.1).
    const shown = ctx.volShow?.id === id, step = ctx.volShow?.step;
    const tv = devIcon(e) === 'tv', plic = `<span class="tt-bgic tt-plic" aria-hidden="true">${icon(tv ? 'tv' : 'music')}</span>`;   // #53: from its device class, and with no cover too
    const bar = vol ? `<span class="tt-vol${shown ? ' on' : ''}" style="--vol:${vol === 'level' ? vp.volume ?? 0 : 0}" aria-hidden="true"><i></i><b>${vol === 'level' ? `${Math.round((vp.volume ?? 0) * 100)}%` : step > 0 ? 'Volume up' : step < 0 ? 'Volume down' : 'Volume'}</b></span>` : '';
    return {cls: `tt-pl${art ? ' arted' : ''}${paused ? ' paused' : ''}${vol ? ' canvol' : ''}`, style: '', label: `${name}: ${title}${play ? ', playing' : paused ? ', paused' : ''}${vol === 'level' ? `, volume ${Math.round((vp.volume ?? 0) * 100)} percent` : ''}`,
      body: `${art ? small ? `<canvas class="tt-blur" width="${BLUR_PX}" height="${BLUR_PX}" data-blur="${esc(art)}" aria-hidden="true"></canvas>`
        : plic : small ? '' : plic}${bar}${tlHd(tv ? 'tv' : 'speaker', name, play ? tlDoing('eq') : '')}
      ${small ? `<div class="tt-row tt-bot"><div class="tt-two">${esc(title)}</div>${btn}</div>`
        : `<div class="tt-row tt-bot">${art ? `<span class="tt-art" style="background-image:url('${esc(art)}')"></span>` : ''}<div class="tt-grow"><div class="tt-n tt-clip">${esc(title)}</div><div class="tt-s tt-clip">${esc(play || paused ? e.artist || '' : '')}</div></div>${btn}</div>`}`};
  },
  camera: (ctx, id) => {
    const e = ctx.m.entities[id];
    if (!e) return null;
    const live = camLive(ctx, e), src = camSrc(ctx, e), name = tlName(ctx, id, e.fullName || e.name);
    return {cls: 'tt-cam', label: `${name}: ${!e.available ? 'offline' : live ? 'live' : 'snapshot'}`, body: `<span class="nofeed">${icon('camera')}</span>${src ? `<img class="feed" src="${esc(src)}" alt="" onerror="this.style.visibility='hidden'" onload="this.style.visibility=''">` : ''}
      ${live ? `<span class="cam-stream" data-camera-stream="${esc(id)}" data-keep></span>` : ''}<span class="tt-lv">${!e.available ? 'Offline' : live ? '<i class="tt-dot"></i>Live' : 'Snapshot'}</span><span class="tt-cap">${esc(name)}</span>`};
  },
  locks: ctx => {
    const ls = Object.values(ctx.m.entities).filter(e => e.kind === 'lock'), bad = ls.filter(e => !(e.available && !e.jammed && e.locked === true && e.state !== 'locking' && e.state !== 'unlocking'));
    const word = !bad.length ? 'All locked' : bad.length === 1 ? (bad[0].locked === false ? `${bad[0].name} unlocked` : `${bad[0].name} not confirmed`) : `${bad.length} not locked`;
    return {cls: bad.length ? 'tt-warn' : 'tt-safe', label: `Locks: ${word}`, body: `${bad.length ? '' : tlBg(ctx, 'tt-shield')}${tlHd(bad.length ? 'unlock' : 'lock', 'Locks')}<div><div class="tt-n">${esc(word)}</div><div class="tt-s">${ls.length} lock${ls.length === 1 ? '' : 's'}</div></div>`};
  },
  lock: (ctx, id) => {
    const e = ctx.m.entities[id];
    if (!e) return null;
    const busy = e.state === 'locking' || e.state === 'unlocking', sure = e.available && !e.jammed && e.locked != null && !busy;
    const st = !e.available ? 'Not responding' : e.jammed ? 'Jammed' : busy ? (e.state === 'locking' ? 'Locking…' : 'Unlocking…') : e.locked === true ? 'Locked' : e.locked === false ? 'Unlocked' : 'Unknown';
    const name = tlName(ctx, id, e.fullName || e.name);
    return {cls: sure && e.locked ? 'tt-safe' : 'tt-warn', label: `${name}: ${st}`, body: `${sure && e.locked ? tlBg(ctx, 'tt-shield') : ''}${tlHd(sure && e.locked ? 'lock' : sure ? 'unlock' : 'shieldalert', name)}<div class="tt-row tt-bot"><div class="tt-grow"><div class="tt-n">${esc(st)}</div>${e.since ? `<div class="tt-s">${esc(agoText(e.since, ctx.now))}</div>` : ''}</div></div>`};
  },
  gate: (ctx, id) => {
    const e = ctx.m.entities[id];
    if (!e) return null;
    const open = e.available && e.state !== 'closed', name = tlName(ctx, id, e.fullName || e.name);
    const close = e.available && (e.state === 'open' || e.state === 'opening') ? `<button class="tt-pill" data-act="garage-close" data-id="${esc(id)}">${icon('download')}Close</button>` : '';
    return {tile: true, cls: !e.available ? 'tt-warn' : open ? 'tt-warn' : '', label: `${name}: ${coverStatus(e)}`, body: `${tlBg(ctx, `tt-gdoor${open ? ' up' : ''}`, '', '<b></b>')}${tlHd('garage', name)}<div class="tt-row tt-bot"><div class="tt-grow"><div class="tt-n">${esc(!e.available ? 'Not responding' : coverStatus(e))}</div></div>${close}</div>`};
  },
  doors: (ctx, id, z) => {
    const ds = Object.values(ctx.m.entities).filter(e => e.kind === 'opening'), open = ds.filter(e => e.available && e.open), off = ds.filter(e => !e.available);
    const word = open.length ? (open.length === 1 ? `${open[0].name} open` : `${open.length} open`) : off.length ? `${off.length} not responding` : 'All closed';
    return {cls: open.length || off.length ? 'tt-warn' : '', label: `Doors and windows: ${word}`, body: `${tlHd(open.length ? 'dooropen' : 'door', 'Doors & windows')}<div><div class="tt-n">${esc(word)}</div>${z === 'w' && open.length > 1 ? `<div class="tt-s">${esc(open.slice(0, 3).map(e => e.name).join(', '))}</div>` : `<div class="tt-s">${ds.length} sensor${ds.length === 1 ? '' : 's'}</div>`}</div>`};
  },
  opening: (ctx, id) => {
    const e = ctx.m.entities[id];
    if (!e) return null;
    const open = e.available && e.open, name = tlName(ctx, id, e.fullName || e.name);
    return {cls: !e.available || open ? 'tt-warn' : '', label: `${name}: ${!e.available ? 'not responding' : open ? 'open' : 'closed'}`,
      body: `${tlHd(e.where === 'window' ? 'window' : open ? 'dooropen' : 'door', open ? 'Open' : name)}<div><div class="tt-n">${esc(open ? name : !e.available ? 'Not responding' : 'Closed')}</div>${e.since ? `<div class="tt-s">${open ? `For ${esc(agoText(e.since, ctx.now).replace(/ ago$/, ''))}` : esc(agoText(e.since, ctx.now))}</div>` : ''}</div>`};
  },
  safety: ctx => {
    // 257: a sensor left out of Home's alerts doesn't turn the tile red; while it's going off the tile names it, quietly, never All clear
    const out = new Set(ctx.p.safetyIgnored || []), ss = Object.values(ctx.m.entities).filter(e => e.kind === 'safety'), mine = ss.filter(e => !out.has(e.id));
    const on = mine.filter(e => e.alarm), off = mine.filter(e => !e.available), quiet = on.length ? [] : ss.filter(e => out.has(e.id) && e.alarm);
    const word = on.length ? `${on[0].name}` : off.length ? `${off.length} not responding` : quiet.length ? quiet[0].name : 'All clear';
    const sub = on.length ? 'Detected' : !off.length && quiet.length ? 'Not counted on Home' : `${ss.length} sensor${ss.length === 1 ? '' : 's'}`;
    return {cls: on.length ? 'tt-bad' : off.length ? 'tt-warn' : '', label: `Smoke and leaks: ${word}${sub === 'Not counted on Home' ? `, ${sub}` : ''}`, body: `${tlHd(on.length ? 'alert' : 'droplet', 'Smoke & leaks')}<div><div class="tt-n">${esc(word)}</div><div class="tt-s">${sub}</div></div>`};
  },
  alarm: (ctx, id) => {
    const e = ctx.m.entities[id];
    if (!e) return null;
    const st = ctx.states[id]?.state || 'unknown', name = tlName(ctx, id, e.fullName || e.name), word = st === 'unavailable' ? 'Not responding' : st.replace(/_/g, ' ').replace(/^./, c => c.toUpperCase());
    const ph = shortcutPhoto(ctx, id);   // GitHub #43
    return {cls: `${st === 'triggered' ? 'tt-bad' : /^armed/.test(st) ? 'tt-safe' : ''}${ph.cls}`, label: `${name}: ${word}`, body: `${ph.pic}${tlHd('shield', name)}<div><div class="tt-n">${esc(word)}</div></div>`};
  },
  car: (ctx, id, z) => {
    const car = (ctx.m.cars || []).find(c => `car.${c.id}` === id);
    if (!car) return null;
    const {lvl, ev, charging} = carLevel(ctx, car), rng = carReading(ctx.states, car.range), lock = car.lock ? carLockState(ctx.states, car.lock) : null, where = carWhere(ctx.states, car.where);
    const low = lvl != null && lvl < (ctx.p.carLow || 15), name = tlName(ctx, `device:${car.id}`, car.name);
    const lockWord = lock === 'locked' ? 'Locked' : lock === 'unlocked' ? 'Unlocked' : lock ? 'Lock not confirmed' : '';
    const pic = car.picture ? `<img src="${esc(car.picture)}" alt="">` : carDrawing(0);
    const btns = z === 'l' ? `<div class="tt-chips">${lock === 'unlocked' ? `<button class="tt-pill" data-act="car-lock" data-id="${esc(car.lock)}">${icon('lock')}Lock</button>` : lock ? `<button class="tt-pill" data-act="car-unlock" data-id="${esc(car.lock)}">${icon('unlock')}Unlock</button>` : ''}${car.start ? `<button class="tt-pill" data-act="car-start" data-id="${esc(car.start)}">${icon('power')}Start</button>` : ''}<button class="tt-pill" data-act="car-details" data-v="${esc(car.id)}">Details</button></div>` : '';
    return {cls: `tt-car${lock === 'unlocked' ? ' tt-warn' : ''}`, label: `${name}: ${lvl ?? '–'} percent${rng ? `, ${rng.text} ${rng.unit}` : ''}${lockWord ? `, ${lockWord.toLowerCase()}` : ''}`,
      body: `${ev && charging ? tlBg(ctx, 'tt-charge', `--p:${lvl || 0}%`, '<b></b>') : ''}${tlHd('car', name, ev && charging ? tlDoing('bolt', 'good') : '')}
      <span class="tt-carpic${z === 's' ? ' faint' : ''}">${pic}</span>
      <div>${z === 'l' ? `<div class="tt-bar"><i style="--p:${lvl || 0}%;${ev ? 'background:var(--good)' : low ? 'background:var(--bad)' : ''}"></i></div>` : ''}
        <div class="tt-n num">${lvl != null ? `${lvl}%` : '–'}${rng ? ` <small>${esc(rng.text)} ${esc(rng.unit)}</small>` : ''}</div>
        <div class="tt-s">${esc([lockWord, z !== 's' ? where : ''].filter(Boolean).join(' · ') || (charging ? 'Charging' : ev ? 'Battery' : 'Fuel'))}</div>${btns}</div>`};
  },
  /** A humidifier or vacuum (item 164): its icon, name and what it's doing; lit while it runs, amber with a full tank or an error. */
  airvac: (ctx, id) => {
    const e = ctx.m.entities[id];
    if (!e) return null;
    const name = tlDev(ctx, e), st = airvacStatus(e), busy = e.available && airvacBusy(e), warn = e.tankFull || e.activity === 'error';
    return {cls: `tt-plain onoff${busy ? ' on' : ''}${warn ? ' tt-warn' : ''}${e.available ? '' : ' unavail'}`, style: '--v:0;--c:56,189,248', label: `${name}: ${st}`, body: `<div class="tt-row"><span class="tt-ic">${entityIcon(e)}</span><span class="pct"></span></div><div><div class="tt-n">${esc(name)}</div><div class="tt-s">${esc(st)}</div></div>`};
  },
  switch: (ctx, id) => TILE_VIEWS.plain(ctx, id, 's'),
  scene: (ctx, id, z) => TILE_VIEWS.action(ctx, id, z),
  script: (ctx, id, z) => TILE_VIEWS.action(ctx, id, z),
  /** A scene or script: its own icon large behind its name. */
  action: (ctx, id, z) => {
    const e = ctx.m.entities[id];
    if (!e) return null;
    const name = tlName(ctx, id, e.fullName || e.name), what = {scene: 'Scene', script: 'Script', input_button: 'Button'}[e.domain] || 'Favorite', running = e.domain === 'script' && e.state === 'on';
    const say = !e.available ? 'Offline' : running ? 'Running' : what;
    const ph = shortcutPhoto(ctx, id);
    return {cls: `tt-act${running ? ' on' : ''}${e.available ? '' : ' unavail'}${ph.cls}`, label: `${name}, ${say.toLowerCase()}`,
      body: `${ph.pic}<span class="tt-bgic" aria-hidden="true">${entityIcon(e)}</span><div class="tt-row"><span class="tt-ic">${icon('play')}</span></div><div><div class="tt-n tt-clip">${esc(name)}</div><div class="tt-s">${esc(say)}</div></div>`};
  },
  /** A toggle helper: as an automation, with its photo in gray while it's off, as a switch's (GitHub #50). */
  'helper-toggle': (ctx, id) => {
    const v = TILE_VIEWS.plain(ctx, id), e = ctx.m.entities[id], ph = v ? devicePhoto(ctx, e, e.on) : null;
    return v && {...v, tile: true, cls: `${v.cls} tt-auto${ph.cls}`, label: `${v.label}, toggle`, body: ph.pic + v.body};
  },
  'helper-button': (ctx, id, z) => TILE_VIEWS.action(ctx, id, z),
  /** A number, choice list, counter, text or date: what it says now; a wide number or counter has − and + too. */
  helper: (ctx, id, z) => {
    const e = ctx.m.entities[id];
    if (!e) return null;
    const name = tlName(ctx, id, e.fullName || e.name), v = helperText(ctx, e), steps = z === 'w' && e.available && e.num != null;
    const btn = (by, ic, l) => `<button class="tt-rnd" data-act="helper-step" data-id="${esc(id)}" data-by="${by}" aria-label="${l}"${helperChange(e, 'step', by).calls.length ? '' : ' disabled'}>${icon(ic)}</button>`;
    return {cls: `tt-hlp${e.available ? '' : ' unavail'}`, label: `${name}: ${v}`, body: `<div class="tt-hd">${entityIcon(e)}<span>${esc(name)}</span></div>
      <div class="tt-row tt-bot"><div class="tt-grow"><div class="${e.num != null ? 'tt-v' : 'tt-n'} num tt-clip">${esc(v)}${e.num != null && e.unit ? `<small>${esc(e.unit)}</small>` : ''}</div><div class="tt-s">${esc(e.available ? HELPER_WORDS[e.domain] : 'Offline')}</div></div>
      ${steps ? `<span class="tt-steps">${btn(-1, 'minus', 'Less')}${btn(1, 'plus', 'More')}</span>` : ''}</div>`};
  },
  automation: (ctx, id) => {
    const v = TILE_VIEWS.plain(ctx, id), ph = v ? shortcutPhoto(ctx, id) : null;
    return v && {...v, tile: true, cls: `${v.cls} tt-auto${ph.cls}`, label: `${v.label}, automation`, body: ph.pic + v.body};
  },
  room: (ctx, id, z) => {
    const rid = id.startsWith('area.') ? id.slice(5) : id, R = roomOf(ctx, rid);
    if (!R) return null;
    const ids = roomDeviceIds(ctx, rid), lit = ids.filter(x => ctx.m.entities[x]?.kind === 'light' && ctx.m.entities[x].on && countsAsLight(ctx.m.entities[x])).length, name = tlName(ctx, id, R.name);
    // 219 (GitHub #77): under the name, the temperature, the status line (what needs attention), either as it's needed, or nothing.
    const top = roomTop(cleanTiles(ctx.p.tiles), ctx.tileItem), status = top === 'auto' || top === 'status' ? roomStatus(ctx, R, {shades: top === 'status'}) : [];
    const quiet = top === 'off' || top === 'status' || status.length > 0, t = quiet ? null : R.temperature, hum = quiet ? null : R.humidity, scenes = (R.scenes || []).filter(x => ctx.m.entities[x]).slice(0, z === 'l' ? 4 : 2);
    const off = lit ? `<button class="tt-pill" data-act="room-off" data-room="${esc(rid)}">${icon('power')}All off</button>` : '';
    // A bigger tile does more (GitHub #19, 3.1.0): Wide adds a chip for each light that's on (a tap turns it off), Large one for every
    // light, fan and switch in the room (a tap toggles it). Wide keeps them on one row that scrolls sideways (GitHub #31: a second
    // row was cut in half); Large wraps them, and a long name ends in an ellipsis.
    const devs = z === 's' ? [] : ids.map(x => ctx.m.entities[x]).filter(e => e?.available && countsAsLight(e) && (z === 'l' ? ['light', 'fan', 'switch'].includes(e.kind) : e.kind === 'light' && e.on));
    const {pic, cls: picCls} = roomPhoto(ctx, rid);
    const chip = e => `<button class="tt-pill${e.on ? ' on' : ''}" data-act="toggle" data-id="${esc(e.id)}" aria-pressed="${!!e.on}" aria-label="${esc(e.name)}: ${e.on ? 'on' : 'off'}">${icon(e.kind === 'fan' ? 'fan' : e.kind === 'switch' ? 'power' : 'bulb')}<span class="tt-pt">${esc(e.name)}</span></button>`;
    return {cls: `tt-room${devs.length ? ' tt-ctl' : ''}${picCls}`, label: `${name}: ${status.length ? `${status.map(x => x.text).join(', ')}, ` : ''}${lit ? `${lit} light${lit === 1 ? '' : 's'} on` : 'lights off'}${t != null ? `, ${tlR(t)}°` : ''}`, body: `${pic || roomGlow(ctx, ids)}${tlHd('sofa', pic && ctx.p.photoNames === false ? '' : name)}
      <div>${statusLine(status, z, rid, top !== 'temp' && t == null)}${t != null ? `<div class="tt-v num">${tlR(t)}°${hum != null && z !== 's' ? `<small>${tlR(hum)}%</small>` : ''}</div>` : ''}<div class="tt-s">${lit ? `${lit} light${lit === 1 ? '' : 's'} on` : 'Lights off'}</div>
      ${z !== 's' ? `<div class="tt-chips">${off}${devs.map(chip).join('')}${scenes.map(x => `<button class="tt-pill" data-act="run" data-id="${esc(x)}"><span class="tt-pt">${esc(ctx.m.entities[x].name)}</span></button>`).join('')}<button class="tt-pill tt-more" data-act="open-room" data-room="${esc(rid)}" style="display:none">+</button></div>` : ''}</div>`};
  },
  people: (ctx, id, z) => {
    const favBtn = (x, face) => `<button class="tt-av" data-act="person" data-id="${esc(x.id)}" aria-label="${esc(x.name)}">${face}</button>`;
    const ps = ctx.m.people, home = ps.filter(x => x.home).length;
    // Large (3.2.0): each person with where they are and Find, when this login may ring them.
    if (z === 'l') return {cls: 'tt-fam-l', label: `Family: ${home} of ${ps.length} home`, body: `${tlHd('people', 'Family', `<small class="tt-badge">${home} of ${ps.length} home</small>`)}<div class="tt-fl">${ps.slice(0, 6).map(x => {
      const r = ctx.ringFor?.(x.id), can = r?.can && r.ready && r.pick, on = r?.phase === 'ringing' || r?.phase === 'calling';
      const find = can ? `<button class="tt-pill${on ? ' on' : ''}" data-act="${r.phase === 'ringing' ? 'ring-stop' : 'ring-go'}" data-id="${esc(x.id)}"${r.phase === 'calling' ? ' disabled' : ''}>${r.phase === 'calling' ? '<i class="ring-spin" aria-hidden="true"></i>' : icon(r.phase === 'ringing' ? 'x' : 'phone')}${r.phase === 'ringing' ? 'Stop' : 'Find'}</button>` : '';
      return `<div class="tt-fp">${favBtn(x, avatar(x, ctx.hassUrl, 'person'))}<div class="tt-grow"><b>${esc(x.name.split(' ')[0])}</b><span>${esc(x.where || (x.home ? 'Home' : x.label))}</span></div>${find}</div>`; }).join('')}</div>`};
    // GitHub #30: Wide gives each person a column with their name and where they are; on every size a face opens that person's popup.
    if (z === 'w') return {cls: 'tt-fam-w', label: `Family: ${home} of ${ps.length} home`, body: `${tlHd('people', 'Family', `<small class="tt-badge">${home} of ${ps.length} home</small>`)}<div class="tt-fw">${ps.slice(0, 4).map(x => `<div class="tt-fwp">${favBtn(x, avatar(x, ctx.hassUrl))}<b>${esc(x.name.split(' ')[0])}</b><span>${esc(x.where || (x.home ? 'Home' : x.label))}</span></div>`).join('')}</div>`};
    return {cls: '', label: `Family: ${home} of ${ps.length} home`, body: `${tlHd('people', 'Family')}<div><div class="tt-fam">${ps.slice(0, 5).map(x => favBtn(x, avatar(x, ctx.hassUrl))).join('')}</div><div class="tt-s">${home} of ${ps.length} home</div></div>`};
  },
  person: (ctx, id, z) => {
    const x = ctx.m.people.find(y => y.id === id);
    if (!x) return null;
    const name = tlName(ctx, id, x.name), where = x.where || (x.home ? 'Home' : x.label);
    // Wide (3.2.0): where they are, since when, and whether their phone is still reporting, always on screen.
    const since = z === 'w' && x.changed ? `Since ${timeText(new Date(x.changed), ctx.use24)}` : '';
    const phone = [x.battery != null ? `Phone ${tlR(x.battery)}%` : '', z === 'w' && x.phone?.status === 'offline' ? 'Phone off' : ''].filter(Boolean).join(' · ');
    return {cls: z === 'w' ? 'tt-pw' : '', label: `${name}: ${where}`, body: `${tlHd('people', name)}<div class="tt-row tt-bot">${avatar(x, ctx.hassUrl)}<div class="tt-grow"><div class="tt-n tt-clip">${esc(where)}</div>${since ? `<div class="tt-s">${esc(since)}</div>` : ''}${phone ? `<div class="tt-s">${esc(phone)}</div>` : ''}</div></div>`};
  },
  find: (ctx, id, z) => {
    const [, pid, svc] = id.split('~'), x = ctx.m.people.find(y => y.id === pid), r = x && ctx.ringFor?.(pid, svc);
    if (!x || !r) return null;
    const first = x.name.split(' ')[0], dev = r.pick, title = tlName(ctx, id, svc && dev ? `Ring ${dev.name}` : `Find ${first}`);
    const line = !r.can ? 'Only an administrator or the person can ring' : !r.ready ? 'Set up Ring device in Settings → Family' : !dev ? 'No phone linked' : r.phase === 'calling' ? `Reaching ${dev.name}…`
      : r.phase === 'ringing' ? (z === 's' ? 'Tap to stop' : 'Ringing · tap to stop') : r.phase === 'timeout' ? (z === 's' ? 'Tap to ring' : 'Stopped after 10 minutes · tap to ring') : z === 's' || svc ? 'Tap to ring' : `Tap to ring ${dev.name}`;
    const mark = r.phase === 'calling' ? '<i class="ring-spin" aria-hidden="true"></i>' : icon(r.phase === 'ringing' ? 'x' : 'phone');
    return {cls: `tt-find${r.phase === 'ringing' || r.phase === 'calling' ? ' on' : ''}`, label: `${title}: ${line}`, body: `${tlHd('phone', title)}<div class="tt-row tt-bot">${avatar(x, ctx.hassUrl)}<div class="tt-grow"><div class="tt-s">${esc(line)}</div></div><span class="tt-find-b">${mark}</span></div>`};
  },
  chores: (ctx, id, z) => {
    const people = familyPeople(ctx.states || {}), list = choresListId(ctx.m, ctx.p), items = list ? ctx.todo?.[list] : null;
    const e = list && ctx.m.entities[list], can = !!e && !!(e.features & 4);
    const mine = homeChoresPerson(ctx), title = mine ? `${mine.short}’s chores` : 'Today’s chores';   // item 146: a display set to a person
    const rows = mineBoard(choreBoard(items || [], ctx.now, people), mine).flatMap(g => g.rows.map(r => ({...r, who: mine ? null : g.person}))).sort((a, b) => a.done - b.done);
    const left = rows.filter(r => !r.done).length;
    const row = r => `<button class="tt-tk${r.done ? ' done' : ''}" ${can ? `data-act="fam-tick" data-id="${esc(list)}" data-uid="${esc(r.uid)}"` : 'disabled'} aria-pressed="${r.done}"><i>${icon('check')}</i><span>${esc(r.summary)}</span>${r.who ? `<em>${esc(r.who.short)}</em>` : ''}</button>`;
    return {cls: 'tt-chores', label: `${title}: ${rows.length ? `${left} of ${rows.length} left` : 'none'}`, body: `${tlHd('tasks', title, rows.length ? `<small class="tt-badge">${rows.length - left}/${rows.length}</small>` : '')}
      <div class="tt-tasks">${!items ? '<div class="tt-s">Loading…</div>' : rows.length ? rows.slice(0, z === 'l' ? 7 : 3).map(row).join('') : `<div class="tt-s">${mine ? esc(`Nothing for ${mine.short} today`) : 'Nothing to do today'}</div>`}</div>`};
  },
  comings: (ctx, id, z) => {
    const list = ctx.comings, who = c => ctx.m.people.find(x => x.id === c.id);
    const rows = (list || []).filter(who).slice(0, z === 'l' ? 7 : 3).map(c => `<div class="tt-cw ${c.kind}">${avatar(who(c), ctx.hassUrl)}<span><b>${esc(who(c).name.split(' ')[0])}</b> ${esc(comingsText(c))}</span><em>${esc(timeText(new Date(c.at), ctx.use24))}</em></div>`).join('');
    return {cls: 'tt-comings', label: `Who came and went: ${list?.length ? `${who(list[0])?.name || ''} ${comingsText(list[0])}` : 'nothing today'}`, body: `${tlHd('people', 'Who came and went')}<div class="tt-cws">${list == null ? '<div class="tt-s">Asking Home Assistant…</div>' : rows || '<div class="tt-s">Nobody has come or gone today</div>'}</div>`};
  },
  quickadd: (ctx, id, z) => {
    const list = id.slice(4), e = ctx.m.entities[list];
    if (!e) return null;
    const name = e.fullName || e.name, open = (ctx.todo?.[list] || []).filter(i => i.status !== 'completed');
    return {cls: 'tt-qa', label: `Add to ${name}: ${open.length} on it`, body: `${tlHd('plus', `Add to ${name}`, `<small class="tt-badge">${open.length} on it</small>`)}
      <form class="tadd tt-qa-f" data-fam-add="${esc(list)}"><input class="field" name="item" placeholder="${esc(`Add to ${name}`)}" aria-label="${esc(`Add to ${name}`)}" autocomplete="off" maxlength="200" data-key="qa-${esc(list)}"><button class="iconbtn sm" aria-label="Add">${icon('plus')}</button></form>
      <div class="tt-s tt-qa-last">${esc(open.slice(-(z === 'l' ? 5 : 2)).reverse().map(i => i.summary).join(' · '))}</div>`};
  },
  message: (ctx, id, z) => {
    const to = ctx.msg?.to || [], people = ctx.m.people.filter(x => (r => r?.can && r.list.length)(ctx.ringFor?.(x.id)));
    const chips = people.map(x => `<button class="tt-pill${to.includes(x.id) ? ' on' : ''}" data-act="msg-to" data-id="${esc(x.id)}" aria-pressed="${to.includes(x.id)}">${esc(x.name.split(' ')[0])}</button>`).join('');
    return {cls: 'tt-msg', label: 'Message the family', body: `${tlHd('talk', 'Message the family')}<div class="tt-chips">${chips}</div>
      <form class="tadd tt-qa-f" data-msg-form><input class="field" data-msg-text placeholder="${to.length ? 'Your message' : 'Choose who gets it'}" aria-label="Message" autocomplete="off" maxlength="300" data-key="msg-text"><button class="iconbtn sm" aria-label="Send"${to.length ? '' : ' disabled'}>${icon('send')}</button></form>`};
  },
  today: (ctx, id, z) => {
    const pid = id.slice(6), x = ctx.m.people.find(y => y.id === pid);
    if (!x) return null;
    const end = zDate(zYear(ctx.now), zMonth(ctx.now), zDay(ctx.now) + 1);
    const evs = (ctx.events || []).filter(e => ctx.calPeople?.[e.calendarId] === pid && e.end > ctx.now && e.start < end);
    const list = choresListId(ctx.m, ctx.p), items = list ? ctx.todo?.[list] : null, can = !!(list && ctx.m.entities[list]?.features & 4);
    const mine = choreBoard(items || [], ctx.now, familyPeople(ctx.states || {})).find(g => g.person?.id === pid)?.rows || [];
    const n = z === 'l' ? 7 : 3, first = x.name.split(' ')[0];
    const lines = [...evs.map(e => `<div class="tt-ev" style="--c:${esc(e.color)}"><span>${esc(e.title)}</span><em>${esc(whenText(e, ctx.now, ctx.use24, ctx.p.upNextDate))}</em></div>`),
      ...mine.map(r => `<button class="tt-tk${r.done ? ' done' : ''}" ${can ? `data-act="fam-tick" data-id="${esc(list)}" data-uid="${esc(r.uid)}"` : 'disabled'} aria-pressed="${r.done}"><i>${icon('check')}</i><span>${esc(r.summary)}</span></button>`)].slice(0, n);
    return {cls: 'tt-today tt-chores', label: `Today for ${first}: ${evs.length} events, ${mine.filter(r => !r.done).length} chores left`, body: `${tlHd('calendar', `Today for ${first}`)}<div class="tt-tasks tt-evs">${lines.join('') || `<div class="tt-s">Nothing for ${esc(first)} today</div>`}</div>`};
  },
  agenda: (ctx, id, z) => {
    const evs = (ctx.events || []).filter(e => e.end > ctx.now).slice(0, 8);   // as many as the tile has room for (CSS keeps the whole rows)
    return {cls: 'tt-ag', label: evs.length ? `Calendar: ${evs[0].title}, ${whenText(evs[0], ctx.now, ctx.use24, ctx.p.upNextDate)}` : 'Calendar: nothing', body: `${evs[0] ? tlBg(ctx, 'tt-wash', `--c:${evs[0].color}`) : ''}${tlHd('calendar', 'Calendar')}
      <div class="tt-evs">${evs.length ? evs.map(e => `<div class="tt-ev" style="--c:${esc(e.color)}"><span>${esc(e.title)}</span><em>${esc(whenText(e, ctx.now, ctx.use24, ctx.p.upNextDate))}</em></div>`).join('') : '<div class="tt-s">Nothing on the calendar this week</div>'}</div>`};
  },
  month: ctx => {
    const d = ctx.now, y = zYear(d), mo = zMonth(d), lead = zWeekday(zDate(y, mo, 1)), len = zDay(zDate(y, mo + 1, 0));
    const dots = day => [...new Set((ctx.events || []).filter(e => { const s = new Date(e.start); return zYear(s) === y && zMonth(s) === mo && zDay(s) === day; }).map(e => e.color))].slice(0, 3);
    const cells = [...Array(lead).fill('<i></i>'), ...Array.from({length: len}, (_, i) => `<i class="${i + 1 === zDay(d) ? 'td' : ''}"><b>${i + 1}</b><u>${dots(i + 1).map(c => `<s style="background:${esc(c)}"></s>`).join('')}</u></i>`)];
    return {cls: 'tt-mon', label: `Calendar: ${usDate(d, {month: 'long'})}`, body: `${tlHd('calendar', usDate(d, {month: 'long', year: 'numeric'}))}<div class="tt-month">${'SMTWTFS'.split('').map(x => `<em>${x}</em>`).join('')}${cells.join('')}</div>`};
  },
  todo: (ctx, id, z) => {
    const e = ctx.m.entities[id];
    if (!e) return null;
    const items = (ctx.todo?.[id] || []).filter(i => i.status !== 'completed'), name = tlName(ctx, id, e.fullName || e.name), can = e.features & 4;
    return {cls: '', label: `${name}: ${items.length} left`, body: `${tlHd('tasks', name)}${z === 's' ? `<div><div class="tt-v num">${items.length}</div><div class="tt-s">left</div></div>`
      : `<div class="tt-tasks">${items.slice(0, z === 'l' ? 6 : 2).map(i => `<button class="tt-tk" ${can ? `data-act="todo-tick" data-id="${esc(id)}" data-uid="${esc(i.uid)}"` : 'disabled'}><i>${icon('check')}</i><span>${esc(i.summary)}</span></button>`).join('') || '<div class="tt-s">Nothing on this list</div>'}</div>`}`};
  },
  sports: (ctx, id, z) => {
    const games = shownGames(ctx.states, ctx.p, ctx.now), g = games[0];
    if (!g) return {cls: 'tt-nogame', label: 'Sports: no games', body: `${tlCrest([], 'trophy')}${tlHd('trophy', 'Sports')}<div class="tt-s">No games</div>`};
    return TILE_VIEWS.team(ctx, `team:${g.id}`, z, games.filter(x => x.state === 'IN').length > 0 ? 'Game on now' : 'Sports');
  },
  team: (ctx, id, z, head = null) => {
    const g = shownGames(ctx.states, ctx.p, ctx.now).find(x => `team:${x.id}` === id);
    if (!g) return null;
    const st = gameStatus(g, ctx.now, {use24: ctx.use24}), logos = ctx.p.sportsLogos !== false, ic = sportIcon(g);
    if (g.kind === 'show') {
      const mark = wrestlingMark(g);
      return {cls: 'tt-show', style: `--ta:${esc(mark.color || g.team.color || 'var(--accent)')}`, label: `${g.team.name}: ${g.show.name}, ${st}`, body: `${tlCrest(logos ? [mark.logo] : [], ic, true)}${tlHd(ic, head || tlName(ctx, g.id, g.team.name))}
      <div class="tt-row tt-bot">${tlBadge(mark, logos)}<div class="tt-grow"><div class="tt-n tt-clip">${esc(g.show.name)}</div><div class="tt-s">${g.state === 'IN' ? '<i class="tt-dot"></i>' : ''}${esc(st)}</div></div></div>`};
    }
    const scored = (g.state === 'IN' || g.state === 'POST') && g.team.score != null && g.opp.score != null, alone = g.state === 'BYE' || g.state === 'NONE';
    return {cls: `tt-game${g.state === 'IN' ? ' tt-live' : ''}`, style: `--ta:${esc(g.team.color || '#2962c4')};--tb:${esc(g.opp.color || '#8c582a')}`, label: `${g.team.name || g.team.abbr}${scored ? ` ${g.team.score}, ${g.opp.name || g.opp.abbr} ${g.opp.score}` : alone ? '' : ` ${g.home ? 'vs' : 'at'} ${g.opp.name || g.opp.abbr}`}. ${st}`,
      body: `${tlCrest(logos ? [g.team.logo, alone ? null : g.opp.logo] : [], ic)}${tlHd(ic, head || tlName(ctx, g.id, g.team.name || g.team.abbr))}
      <div><div class="tt-score">${tlBadge(g.team, logos)}${scored ? `<b class="num">${g.team.score}</b><b class="num dim">${g.opp.score}</b>` : alone ? '' : `<span class="tt-vs">${g.home ? 'vs' : 'at'}</span>`}${alone ? '' : tlBadge(g.opp, logos)}</div>
      <div class="tt-s">${g.state === 'IN' ? '<i class="tt-dot"></i>' : ''}${esc(st)}</div></div>`};
  },
  appliance: (ctx, id, z) => {
    const w = watchingNow(ctx, true).find(x => x.card === id);
    if (!w) return null;
    const done = w.state === 'done', ph = shortcutPhoto(ctx, id);   // GitHub #43: a washer's or dryer's own photo
    return {cls: `${done ? 'tt-done' : w.state === 'running' ? 'tt-run' : ''}${ph.cls}`, label: `${w.name}: ${w.text}`, body: `${ph.pic}${w.state === 'running' && w.part != null ? tlBg(ctx, 'tt-wave', `--p:${Math.round(w.part * 100)}%`, '<b></b>') : ''}${tlHd(w.icon, w.name)}
      <div class="tt-row tt-bot"><div class="tt-grow"><div class="tt-n num"${w.endsAt && w.state === 'running' ? ` data-end="${w.endsAt}"` : ''}>${esc(w.text)}</div><div class="tt-s">${esc(w.sub || '')}</div></div>
      ${done ? `<button class="tt-rnd on" data-act="watch-got" data-id="${esc(w.key)}" aria-label="Got it, ${esc(w.name)}">${icon('check')}</button>` : ''}</div>`};
  },
  hacard: (ctx, id) => haTileView(ctx, id),
  plain: (ctx, id) => {
    const e = ctx.m.entities[id];
    if (!e) return null;
    const name = tlDev(ctx, e), st = !e.available ? 'Offline' : e.on === true ? 'On' : e.on === false ? 'Off' : String(ctx.states[id]?.state || '').replace(/_/g, ' ');
    const safe = e.kind === 'switch', ph = safe ? devicePhoto(ctx, e, e.on) : e.domain === 'button' ? shortcutPhoto(ctx, id) : {pic: '', cls: ''};   // an automation adds its own photo; a button has one too (GitHub #50)
    return {tile: safe, cls: `tt-plain onoff${e.on ? ' on' : ''}${e.available ? '' : ' unavail'}${ph.cls}`, style: '--v:0;--c:56,189,248', label: `${name}: ${st}`, body: `${ph.pic}<div class="tt-row"><span class="tt-ic">${entityIcon(e)}</span><span class="pct"></span></div><div><div class="tt-n">${esc(name)}</div><div class="tt-s">${esc(st)}</div></div>`};
  },
};

/** One tile, with what its tap and its hold do. `at` is "<screen>:<place>" for its menu's This tile group. */
/** A tile's place in its screen's grid (GitHub #35), as CSS: `spot` is [column, row] from 0. Without one, the grid's own flow places it. */
export const tileSpot = (spot, size) => (([w, h]) => `${spot[1] + 1}/${spot[0] + 1}/span ${h}/span ${w}`)(tileDims(size));
export const tilePos = (spot, size) => (spot ? `grid-area:${tileSpot(spot, size)};` : '');

export function tileHtml(ctx, it, at, {came = false, preview = false} = {}) {
  const c = cardOf(it.card, ctx.m), arranging = ctx.arrange === 'tiles', pos = tilePos(it.at, it.size), spot = it.at ? ` data-at="${it.at.join(',')}"` : '';
  if (!c || !cardExists(it.card, ctx)) return arranging ? `<div class="card tt tt-${it.size} tt-gone" data-move="${esc(at)}"${spot} style="${pos}" data-key="tt-${esc(it.card)}"><span class="rm" data-act="tile-remove" data-v="${esc(at)}" role="button" aria-label="Remove">${icon('minus')}</span><div class="tt-s">Not available</div></div>` : '';
  const view = (TILE_VIEWS[c.id] || TILE_VIEWS.plain)({...ctx, tileKey: it.card, tileAt: at, tileItem: it, picFocus: it.focus || null}, it.card, it.size);
  if (!view) return '';
  const key = `tt-${it.card}${preview ? '-pv' : ''}`;
  if (preview) return `<div class="card tt tt-${it.size} ${view.cls || ''}" style="${view.style || ''}" aria-hidden="true">${view.body}</div>`;
  if (arranging) return `<div class="card tt tt-${it.size} ${view.cls || ''} wiggle" data-move="${esc(at)}"${spot} data-key="${esc(key)}-mv" style="${pos}${view.style || ''}"><span class="rm" data-act="tile-remove" data-v="${esc(at)}" role="button" aria-label="Remove ${esc(view.label)}">${icon('minus')}</span>${view.body}</div>`;
  const sec = `tiles:${at}`, cls = `card tt tt-${it.size} ${view.cls || ''}${came ? ' tt-came' : ''}`;
  // A light, fan, shade or switch: PG Dash's device tile, so a tap switches it, a slide dims it and a hold opens its own panel.
  if (view.tile && c.open === 'toggle' || (view.tile && c.id === 'plain')) return `<div class="${cls}" role="button" tabindex="0" data-tile="${esc(it.card)}" data-sec="${esc(sec)}" data-key="${esc(key)}" style="${pos}${view.style || ''}" aria-label="${esc(view.label)}">${view.body}</div>`;
  const tap = tileTap(ctx, c, it.card);
  return `<div class="${cls}" role="button" tabindex="0" ${tap} data-hold="${esc(it.card)}" data-sec="${esc(sec)}" data-key="${esc(key)}" style="${pos}${view.style || ''}" aria-label="${esc(view.label)}">${view.body}</div>`;
}

/**
 * A tap on a tile that isn't a device tile: the basic control or the thing itself (a hold has the rest). A lock locks, or asks before it
 * unlocks, as Classic's lock tile does; a game or show opens the one the tile shows; Outside opens the forecast.
 */
function tileTap(ctx, c, id) {
  const e = ctx.m.entities[id];
  if (c.id === 'hacard') return '';   // its touches are the card's own
  if (c.id === 'quickadd' || c.id === 'message') return 'data-act="tile-focus"';   // a tile with a text box: a tap puts the cursor in it, never moves away while typing
  if (c.id === 'today') return `data-act="person" data-id="${esc(id.slice(6))}"`;
  if (c.id === 'weather') return `data-act="weather" data-id="${esc(ctx.weather?.entity?.id || '')}"`;
  if (c.id === 'find') {   // rings (or stops) at a tap; with nothing to ring, the person's popup says why
    const [, pid, svc] = id.split('~'), r = ctx.ringFor?.(pid, svc), d = svc || r?.pick?.service || '';
    if (!r?.can || !r.ready || !r.pick) return `data-act="person" data-id="${esc(pid)}"`;
    return r.phase === 'calling' ? 'aria-busy="true"' : `data-act="${r.phase === 'ringing' ? 'ring-stop' : 'ring-go'}" data-id="${esc(pid)}" data-v="${esc(d)}"`;
  }
  if (c.id === 'lock') {
    const busy = e?.state === 'locking' || e?.state === 'unlocking', sure = !!e && e.available && !e.jammed && e.locked != null && !busy;
    return sure ? `data-act="${e.locked ? 'ask-unlock' : 'lock'}" data-id="${esc(id)}"` : `data-act="state-history" data-id="${esc(id)}"`;
  }
  if (c.id === 'sports' || c.id === 'team') {
    const games = shownGames(ctx.states, ctx.p, ctx.now), g = c.id === 'sports' ? games[0] : games.find(x => `team:${x.id}` === id);
    return g ? `data-act="team-open" data-id="${esc(g.id)}"${g.show?.id ? ` data-show="${esc(g.show.id)}"` : ''}` : 'data-act="nav" data-v="sports"';
  }
  const open = c.open === 'toggle' ? 'state-history' : c.open;
  return open === 'nav' ? `data-act="nav" data-v="${esc(c.page)}"` : open === 'open-room' ? `data-act="open-room" data-room="${esc(id.startsWith('area.') ? id.slice(5) : id)}"`
    : open === 'car-details' ? `data-act="car-details" data-v="${esc(id.slice(4))}"`
    : `data-act="${esc(open)}" data-id="${esc(id)}"`;
}

/** What comes forward on the first screen: open doors and windows (amber), and finished appliances and timers (green). */
export function tileAlerts(ctx, t) {
  const out = [];
  if (t.urgent) for (const i of ctx.issues || []) if (/^open:/.test(i.key)) out.push({card: i.key.slice(5), kind: 'warn', title: i.title});
  if (t.finished) for (const w of watchingNow(ctx)) if (w.state === 'done') out.push({card: w.card, kind: 'done', title: `${w.name} done`});
  return out;
}

/**
 * 219: a Room tile's status line. Small shows the first part in short, Wide the first and "+N", Large two and "+N". A tap goes where
 * the first part is listed: doors and windows, or smoke and leaks, in the popups the Doors and Smoke & leaks tiles open (a room's
 * panel lists them only when added by hand), garage doors on Security, shades and media in the room's panel. With nothing to say,
 * a room with door or window sensors says All closed, and one without has no line, so the chips move up (`room` is false while
 * the temperature stands there instead).
 */
const STATUS_TO = {doors: 'data-act="tiles-open" data-id="doors"', safety: 'data-act="tiles-open" data-id="safety"', security: 'data-act="nav" data-v="security"'};
const STATUS_AT = {shades: 'rs-Shades & covers', media: 'rs-media'};
function statusLine(parts, z, rid, room) {
  if (!parts.length) return room && parts.closed ? `<div class="tt-stl ok"><span class="tt-sti">${icon('check')}<b>All closed</b></span></div>` : '';
  const n = z === 'l' ? 2 : 1, shown = parts.slice(0, n), more = parts.length - shown.length, to = parts[0].to, at = STATUS_AT[to];
  return `<button class="tt-stl" ${STATUS_TO[to] ? `${STATUS_TO[to]}${to === 'doors' || to === 'safety' ? ` data-room="${esc(rid)}"` : ''}` : `data-act="open-room" data-room="${esc(rid)}"${at ? ` data-at="${esc(at)}"` : ''}`} aria-label="${esc(parts.map(x => x.text).join(', '))}">${shown.map((x, k) => `<span class="tt-sti${x.tone ? ` ${x.tone}` : ''}">${icon(x.ic)}<b>${esc(z === 's' ? x.short : x.text)}</b>${more && k === shown.length - 1 ? `<i class="tt-stm">+${more}</i>` : ''}</span>`).join('')}</button>`;
}

/** The Tiles Home: the screens side by side (they swipe), and their names under them. */
/**
 * A room tile's chips, whole ones only (GitHub #31 again, 3.8.1): chips past the tile's edge are hidden and the last place shows
 * "+N", which opens the room. Run after the view is drawn and on a resize; it only hides and shows, so a redraw starts it afresh.
 * All off (or the first chip) always stays.
 */
export function fitRoomChips(root) {
  for (const row of root.querySelectorAll('.tt-room .tt-chips')) {
    const more = row.querySelector('.tt-more');
    if (!more) continue;
    const kids = [...row.children].filter(c => c !== more);
    for (const c of kids) c.style.display = '';
    more.style.display = 'none';
    if (!row.clientWidth || !kids.length) continue;
    const top = row.getBoundingClientRect().top, right = row.getBoundingClientRect().right, h = row.clientHeight;
    const out = c => { const r = c.getBoundingClientRect(); return r.bottom - top > h + 1 || r.right > right + 1; };
    const shown = kids.filter(c => !out(c));
    if (shown.length === kids.length) continue;
    for (const c of kids) if (!shown.includes(c)) c.style.display = 'none';
    more.style.display = '';
    for (;;) {
      const n = kids.length - shown.length;
      more.textContent = `+${n}`;
      more.setAttribute('aria-label', `${n} more, open the room`);
      if (!out(more) || shown.length <= 1) break;
      shown.pop().style.display = 'none';
    }
  }
}

export function renderTiles(ctx) {
  const {p} = ctx, now = tilesNow(ctx), {grid, screens, t} = now;
  const al = tileAlerts(ctx, t), alertIds = al.map(a => a.card), smaller = (id, z) => (z === 's' ? null : (s => (s.includes(z === 'l' ? 'w' : 's') ? (z === 'l' ? 'w' : 's') : s.includes('s') ? 's' : null))(cardSizes(cardOf(id, ctx.m) || {sizes: 's'}, id, ctx)));
  const fx = shownTileFx(t.fx, p.effects !== false), fxCtx = {...ctx, tileFx: fx};   // 4.1.0: Calm at most while Performance mode is Low power (Enhanced display effects off)
  const waitingAll = [];
  const pages = screens.map((s, si) => {
    const live = s.items.filter(x => cardExists(x.card, ctx) || ctx.arrange === 'tiles');
    const pairs = live.map(x => [x.card, x.size, !!x.keep, x.at]);
    const shown = si === 0 && ctx.arrange !== 'tiles' ? shownTiles(pairs, alertIds, grid, smaller) : shownTiles(pairs, [], grid, smaller);
    if (si === 0) waitingAll.push(...shown.waiting);
    const idx = new Map(s.items.map((x, i) => [x.card, i]));
    const html = shown.tiles.map(x => tileHtml({...fxCtx, screenName: s.name}, {...(s.items[idx.get(x.id)] || {}), card: x.id, size: x.size, at: x.at}, `${si}:${idx.has(x.id) ? idx.get(x.id) : -1}`, {came: x.came})).join('');
    // While arranging, every row is there to drop on; otherwise an unused last row gives the others its height
    const used = shown.tiles.reduce((n, x) => (x.at ? Math.max(n, x.at[1] + tileDims(x.size)[1]) : n), 0);
    const rows = ctx.arrange === 'tiles' ? grid.rows : Math.max(grid.rows - 1, used || 1);
    return `<div class="tt-page" data-screen="${si}" data-key="ttp-${esc(s.id)}" style="--rows:${rows}"${ctx.arrange === 'tiles' ? ` data-section="tiles:${si}"` : ''} aria-label="${esc(s.name)}">${html || `<div class="tt-none">Press and hold here to add a card</div>`}</div>`;
  }).join('');
  const page = Math.min(ctx.tilePage || 0, screens.length - 1);
  const waits = waitingAll.map(id => al.find(a => a.card === id)).filter(Boolean);
  const pill = a => `<button class="tt-wait ${a.kind === 'done' ? 'ok' : ''}" data-act="tiles-open" data-id="${esc(a.card)}" data-key="tw-${esc(a.card)}">${icon(a.kind === 'done' ? 'check' : 'dooropen')}${esc(a.title)}</button>`;
  // Settings → Home Page → Screen indicator (GitHub #36): the names, small dots, or nothing. Something waiting always shows its pill.
  // While arranging, the names are always there, with a + after them: drop a tile on one to move it to that screen (GitHub #49).
  const arr = ctx.arrange === 'tiles', ind = arr && t.indicator === 'none' ? 'labels' : t.indicator, names = arr || (screens.length > 1 && ind !== 'none');
  const tab = (s, i) => `<button role="tab" data-act="tiles-screen" data-v="${i}" ${i === page ? 'aria-current="true" aria-selected="true"' : 'aria-selected="false"'} data-key="tt-tab-${esc(s.id)}"${ind === 'dots' ? ` aria-label="${esc(s.name)}"` : ''}>${ind === 'dots' ? '<i></i>' : esc(s.name)}</button>`;
  const tabs = names || waits.length ? `<div class="tt-tabs${ind === 'dots' ? ` dots${waits.length ? ' tall' : ''}` : ''}" role="tablist">${waits.map(pill).join('')}${names ? screens.map(tab).join('') : ''}${arr && screens.length < TILE_SCREENS_MAX ? `<button class="tt-tab-new" data-act="tiles-screen-add" data-v="new" aria-label="A new screen" data-key="tt-tab-new">${icon('plus')}</button>` : ''}</div>` : '';
  const dim = dimAxis(t.dim, screens.length);
  return `<div class="view tiles-home" data-key="tiles" data-dim="${dim}" data-tfx="${fx}" data-space="${t.space}" style="--cols:${grid.cols}"><div class="tt-pages" data-tt-pages data-page="${page}">${pages}</div>${tabs}</div>`;
}

/** The tiles that can show a picture (GitHub #50): a room's, a reading's, a thermostat's, a device's or a shortcut's. */
const PIC_TILES = new Set(['action', 'alarm', 'appliance', 'automation', 'climate', 'fan', 'helper-button', 'helper-toggle', 'light', 'plain', 'reading', 'room', 'roomclimate', 'scene', 'script', 'shade', 'switch']);

/**
 * This tile's photo (GitHub #50): Default follows the display's settings, Off is plain, and Custom is a picture for this tile alone
 * (uploaded to Home Assistant, so admins only). With a picture, nine spots to tap say which part of it the crop keeps.
 */
function tilePicRows(ctx, c, it, at) {
  if (!c || !PIC_TILES.has(c.id)) return '';
  const st = ic => `<span class="st" style="background:var(--track)">${icon(ic)}</span>`, ph = it.photo || 'default';
  const seg = `<div class="gn gsw"><span class="st" style="background:var(--track)">${icon('camera')}</span><span class="gsw-t">Photo</span><div class="seg"><button data-act="tile-pic" data-v="${esc(at)}" data-z="default" aria-pressed="${ph === 'default'}">Default</button><button data-act="tile-pic" data-v="${esc(at)}" data-z="off" aria-pressed="${ph === 'off'}">Off</button>${ctx.admin || (ph !== 'default' && ph !== 'off') ? `<button data-act="tile-pic" data-v="${esc(at)}" data-z="custom" aria-pressed="${ph !== 'default' && ph !== 'off'}"${ctx.admin ? '' : ' disabled'}>Custom</button>` : ''}</div>${ctx.admin ? `<input type="file" accept="image/*" data-tile-own="${esc(at)}" hidden>` : ''}</div>`;
  const note = ph === 'default' ? '' : `<div class="gn" aria-disabled="true">${st('info')}${ph === 'off' ? 'No photo on this tile' : 'A photo for this tile alone'}<span>${ph === 'off' ? 'Default shows the room’s or device’s again' : ctx.admin ? 'Tap Custom to choose another' : 'Only an administrator can change it'}</span></div>`;
  const view = (TILE_VIEWS[c.id] || TILE_VIEWS.plain)({...ctx, tileKey: it.card, tileAt: at, tileItem: it}, it.card, it.size), src = view?.body?.match(/<i class="tt-rph"[^>]*><img src="([^"]+)"/)?.[1];
  const f = it.focus || [50, 50], spots = [15, 50, 85];
  const frame = src && ph !== 'off' ? `<div class="gn gsw tt-frame-row"><span class="st" style="background:var(--track)">${icon('grid')}</span><span class="gsw-t">Framing<small>Tap the part to keep in view</small></span>
    <div class="tt-frame" style="--fx:${f[0]}%;--fy:${f[1]}%"><img src="${src}" alt="" style="object-position:${f[0]}% ${f[1]}%">${spots.flatMap(y => spots.map(x => `<button data-act="tile-pic-focus" data-v="${esc(at)}" data-f="${x},${y}" style="left:${x}%;top:${y}%" aria-pressed="${Math.abs(f[0] - x) < 18 && Math.abs(f[1] - y) < 18}" aria-label="Keep the ${y === 15 ? 'top' : y === 50 ? 'middle' : 'bottom'}${x === 50 ? '' : ` ${x === 15 ? 'left' : 'right'}`} in view"></button>`)).join('')}</div></div>` : '';
  return seg + note + frame;
}

/** The size, move, keep and remove rows every tile's menu gets, under its own menu's rows. `at` is "<screen>:<place>". */
export function tileGroup(ctx, at) {
  const now = tilesNow(ctx), [si, i] = at.split(':').map(Number), s = now.screens[si], it = s?.items[i];
  if (!it) return '';
  const c = cardOf(it.card, ctx.m), sizes = cardSizes(c, it.card, ctx).split('');
  const spots = placeTiles(s.items.map(x => [x.card, x.size, false, x.at]), now.grid), mine = spots[i], key = a => (a ? a[1] * 100 + a[0] : 1e4);
  const first = !spots.some((a, k) => k !== i && key(a) < key(mine)), last = !spots.some((a, k) => k !== i && key(a) > key(mine));
  const row = (attrs, ic, label, sub = '') => `<button class="gn" ${attrs}><span class="st" style="background:var(--track)">${icon(ic)}</span>${esc(label)}<span>${esc(sub)}</span></button>`;
  if (ctx.p.locked) return '';
  const others = now.screens.map((x, k) => [x, k]).filter(([, k]) => k !== si);
  const e = ctx.m.entities[it.card], hist = e && stateKind(e) ? row(`data-act="state-history" data-id="${esc(it.card)}"`, 'clock', 'History', 'What it did, and when') : '';
  return `${hist ? `<div class="actions-list tt-menu">${hist}</div>` : ''}<div class="sect-t tt-grp">This tile</div><div class="actions-list tt-menu">
    ${sizes.length > 1 ? `<div class="gn gsw"><span class="st" style="background:var(--track)">${icon('apps')}</span><span class="gsw-t">Size</span><div class="seg">${sizes.map(z => `<button data-act="tile-size" data-v="${esc(at)}" data-z="${z}" aria-pressed="${z === it.size}">${TILE_SIZE_NAMES[z]}</button>`).join('')}</div></div>` : ''}
    ${amSeg('Move', [['tile-move', `data-v="${esc(at)}" data-by="-1"`, 'Earlier', false, first], ['tile-move', `data-v="${esc(at)}" data-by="1"`, 'Later', false, last], ...others.map(([x, k]) => ['tile-move', `data-v="${esc(at)}" data-to="${k}"`, `To ${x.name}`, false, false])])}
    ${screenPicture(ctx, now, si, i, null, true)}
    ${tilePicRows(ctx, c, it, at)}
    ${photoRows(ctx, it.card)}
    ${c?.id === 'clock' && ctx.weather?.entity ? menuSwitch('tile-wx', 'sun', 'Weather on the clock', 'Its sky and the temperature, as the Outside tile shows them', clockWx(cleanTiles(ctx.p.tiles), it), `data-v="${esc(at)}"`) : ''}
    ${c?.id === 'clock' ? amSeg('Background', [['sky', 'Sky'], ['night', 'Night'], ['plain', 'Plain']].map(([k, l]) => ['tile-bg', `data-v="${esc(at)}" data-z="${k}"`, l, k === (it.bg || 'sky')])) + amSeg('Digits', [['auto', 'Automatic'], ['white', 'White'], ['black', 'Black']].map(([k, l]) => ['tile-digits', `data-v="${esc(at)}" data-z="${k}"`, l, k === (it.digits || 'auto')])) : ''}
    ${c?.id === 'room' ? (v => amSeg('Top line', [['auto', 'Automatic'], ['temp', 'Temperature'], ['status', 'Open items'], ['off', 'Off']].map(([k, l]) => ['tile-line', `data-v="${esc(at)}" data-z="${k}"`, l, k === v])))(roomTop(cleanTiles(ctx.p.tiles), it)) : ''}
    ${menuSwitch('tile-keep', 'check', 'Always show', 'Nothing that comes forward covers it', !!it.keep, `data-v="${esc(at)}"`)}
    ${row(`data-act="tile-arrange"`, 'grid', 'Arrange this screen', 'Drag the tiles into order')}
    ${row(`data-act="tile-remove" data-v="${esc(at)}"`, 'trash', 'Remove', `From ${s.name} · add it again any time`)}
    ${row('data-act="set-open" data-v="home"', 'settings', 'Home Page settings', '')}
  </div>`;
}

/**
 * A small picture of a screen as it's drawn, its free places too, with one tile marked. With `pick` ({size, at}, Add a card), each free
 * place is a button that chooses where the new card goes (GitHub #35), and the card's room is marked there. With `move` (the tile
 * menu, 5.0.2, GitHub #82), each free place the marked tile fits in is a button that moves it there (tile-move-cell).
 */
export function screenPicture(ctx, now, si, mark = -1, pick = null, move = false) {
  const s = now.screens[si];
  if (!s) return '';
  const {cols, rows} = now.grid, items = s.items.map((x, k) => [x, k]).filter(([x]) => cardExists(x.card, ctx));
  const tiles = items.map(([x]) => [x.card, x.size, false, x.at]), spots = placeTiles(tiles, now.grid), full = new Set(), me = items.findIndex(([, k]) => k === mark);
  const cells = items.map(([x, k], n) => { const a = spots[n]; if (!a) return ''; const [w, h] = tileDims(x.size);
    for (let i = 0; i < w; i++) for (let j = 0; j < h; j++) full.add(`${a[0] + i},${a[1] + j}`);
    return `<i class="${k === mark ? 'me' : ''}" style="${tilePos(a, x.size)}">${icon(cardOf(x.card, ctx.m)?.icon || 'power')}</i>`; }).join('');
  let free = '', moves = 0;
  for (let y = 0; y < rows; y++) for (let x = 0; x < cols; x++) {
    if (full.has(`${x},${y}`)) continue;
    const spot = `grid-area:${y + 1}/${x + 1}`, to = move && me >= 0 && tileMoveSpot(tiles, now.grid, me, [x, y]);
    if (to) moves++;
    free += pick ? `<button class="tt-mini-free" style="${spot}" data-act="tile-add-cell" data-v="${x},${y}" aria-label="Put it here: column ${x + 1}, row ${y + 1}"></button>`
      : to ? `<button class="tt-mini-free" style="${spot}" data-act="tile-move-cell" data-v="${si}:${mark}" data-z="${x},${y}" data-stay aria-label="Move it here: column ${x + 1}, row ${y + 1}"></button>` : `<b class="tt-mini-free" style="${spot}"></b>`;
  }
  const mine = pick?.at ? `<i class="me new" style="${tilePos(pick.at, pick.size)}">${icon('plus')}</i>` : '';
  return `<div class="tt-mini" style="--n:${cols};--r:${rows}"${pick || moves ? '' : ' aria-hidden="true"'}>${free}${cells}${mine}</div>${moves ? '<p class="hint tt-mini-h">Tap an empty place to move it there</p>' : ''}`;
}

/**
 * Moving tile `si:i` so it covers the free place `cell` (the tile menu's picture, 5.0.2): every tile on the screen keeps the place
 * it's drawn in now, so nothing else shifts, and this one goes to the nearest spot that covers the cell; null when it can't.
 * Returns the `places` edit's spots, by the screen's item index.
 */
export function tileMoveSpots(ctx, now, si, i, cell) {
  const s = now.screens[si];
  if (!s?.items[i]) return null;
  const items = s.items.map((x, k) => [x, k]).filter(([x]) => cardExists(x.card, ctx)), tiles = items.map(([x]) => [x.card, x.size, false, x.at]);
  const me = items.findIndex(([, k]) => k === i), to = me >= 0 && tileMoveSpot(tiles, now.grid, me, cell);
  if (!to) return null;
  const spots = placeTiles(tiles, now.grid), out = s.items.map(() => null);
  items.forEach(([, k], n) => { out[k] = n === me ? to : spots[n]; });
  return out;
}

/** The alarms coming up around the house (3.0): every phone and display with one set, soonest first; this display's own says so. */
export function upcomingAlarms(ctx) {
  if (ctx.p.alarm === 'off') return null;   // Settings → Home Page → Alarm clock → Off
  const own = alarmFor(ctx), now = +ctx.now, out = [];
  const ids = Object.keys(ctx.states).filter(id => /^sensor\.\w*next_alarm$/.test(id) && ctx.states[id].attributes?.device_class === 'timestamp');
  for (const id of ids) {
    const s = ctx.states[id], at = Date.parse(s.state), snooze = Date.parse(ctx.states[id.replace(/next_alarm$/, 'alarm_snoozed_until')]?.state);
    if (snooze > now) out.push({id, at: snooze, snoozed: true, own: id === own, name: s.attributes.friendly_name || id});
    else if (at > now) out.push({id, at, snoozed: false, own: id === own, name: s.attributes.friendly_name || id});
  }
  for (const a of out) a.name = a.name.replace(/\s*next alarm$/i, '').trim() || 'Alarm';
  // The household's Home Assistant alarms (punch list 65): everyone's, and this display's person's.
  for (const {a, at} of alarmsComing(ctx.alarms || [], ctx.states, now, ctx.p.person)) out.push({id: `pga:${a.id}`, at, snoozed: false, own: false, name: a.name || 'Alarm'});   // named, never "This display": it rings where it was set to
  return ids.length || ctx.alarms?.length ? out.sort((a, b) => a.at - b.at) : null;
}
/** The clock tile's alarm lines: up to `n`, or a quiet "No alarms set" where the house has alarms that can be set. */
function alarmLines(ctx, n) {
  const all = upcomingAlarms(ctx);
  if (!all) return '';
  if (!all.length) return n > 1 ? `<div class="tt-alarms"><div class="tt-al none">${icon('bell')}<span>No alarms set</span></div></div>` : '';
  return `<div class="tt-alarms">${all.slice(0, n).map(a => `<button class="tt-al" data-act="alarms" data-id="${esc(a.id)}">${icon('bell')}<b class="num">${a.snoozed ? `Snoozed to ${timeText(new Date(a.at), ctx.use24)}` : esc(alarmWhen(new Date(a.at), ctx.use24))}</b><span>${esc(a.own ? 'This display' : a.name)} · ${esc(untilText(new Date(a.at), ctx.now))}</span></button>`).join('')}</div>`;
}

/** The soft cover behind a playing speaker's tile: its art drawn once, tiny, then stretched, so the display only scales a picture. */
export const BLUR_PX = 28;
const blurArt = new Map();
export function paintBlurs(root) {
  for (const c of root.querySelectorAll('canvas[data-blur]')) {
    const src = c.dataset.blur;
    if (c._src === src) continue;
    c._src = src;
    const draw = img => {
      if (c._src !== src) return;
      const g = c.getContext('2d'), sh = g.createLinearGradient(0, 0, 0, BLUR_PX);
      g.clearRect(0, 0, BLUR_PX, BLUR_PX);
      try { g.drawImage(img, 0, 0, BLUR_PX, BLUR_PX); } catch { /* not a picture */ }
      sh.addColorStop(0, 'rgba(8,10,14,.42)'); sh.addColorStop(1, 'rgba(8,10,14,.72)'); g.fillStyle = sh; g.fillRect(0, 0, BLUR_PX, BLUR_PX);   // so the words read on any cover
    };
    const have = blurArt.get(src);
    if (have?.complete && have.naturalWidth) { draw(have); continue; }
    const img = have || new Image();
    if (!have) { if (blurArt.size > 24) blurArt.clear(); blurArt.set(src, img); img.decoding = 'async'; img.src = src; }
    img.addEventListener('load', () => draw(img), {once: true});
  }
}

/** A card that's one of a kind on Tiles (Lights on, Locks…): its own rows, or Classic's card menu for those Classic has too. */
export function tileCardSheet(ctx, s) {
  const c = cardOf(s.id, ctx.m), close = `<span class="end"><button class="iconbtn" data-act="close-sheet" aria-label="Close">${icon('x')}</button></span>`;
  const row = (attrs, ic, label, sub = '') => `<button class="gn" ${attrs}><span class="st" style="background:var(--track)">${icon(ic)}</span>${esc(label)}<span>${esc(sub)}</span></button>`;
  const own = {
    clock: row('data-act="timer-open"', 'clock', 'Start a timer', 'Timers & watching') + row('data-act="alarms-open"', 'bell', 'Alarms', 'Set one for anyone in the house') + row('data-act="clock"', 'clockmode', 'Screen saver', 'Night Clock or another'),
    sc: row('data-act="add-sc"', 'plus', 'Add favorites', 'Scripts, scenes, lights & more'),
    chores: choresMineSwitch(ctx),
    status: row('data-act="alerts"', 'alert', 'Everything that needs attention', ''),
    energy: row('data-act="tiles-open" data-id="energy"', 'bolt', 'Energy now', 'The last six hours'),
    'lights-on': row('data-act="tiles-open" data-id="lights-on"', 'bulb', 'Every light', 'And All off'),
    locks: row('data-act="nav" data-v="security"', 'shield', 'Open Security', ''),
    doors: row('data-act="nav" data-v="security"', 'shield', 'Open Security', ''),
    safety: row('data-act="nav" data-v="security"', 'shield', 'Open Security', ''),
    sports: row('data-act="nav" data-v="sports"', 'trophy', 'Open the Sports page', '') + row('data-act="set-open" data-v="sports"', 'settings', 'Choose teams', ''),
    agenda: row('data-act="nav" data-v="calendar"', 'calendar', 'Open the Calendar', ''),
    month: row('data-act="nav" data-v="calendar"', 'calendar', 'Open the Calendar', ''),
    people: row('data-act="tiles-open" data-id="people"', 'people', 'Everyone', 'Where they are'),
    timers: row('data-act="timer-open"', 'clock', 'Start a timer', ''),
    hacard: ctx.p.locked ? '' : haMenuRows(s.id, row),
    roomclimate: row(`data-act="tiles-open" data-id="${esc(s.id)}"`, 'clock', 'History', 'Each reading over time') + row(`data-act="open-room" data-room="${esc(s.id.slice(RR.length))}"`, 'sofa', 'Open the room', ''),
    appliance: (a => (a?.status ? row(`data-act="state-history" data-id="${esc(a.status)}"`, 'clock', 'History', 'Its cycles, and when') + row(`data-act="more" data-id="${esc(a.status)}"`, 'settings', 'More settings', 'Home Assistant') : ''))((ctx.m.laundry || []).find(a => `wash.${a.id}` === s.id)),
  }[c?.id] || '';
  return `<div class="sheet-h"><span class="iconbtn" style="background:rgba(var(--glow),.2);color:var(--accent)">${icon(c?.icon || 'grid')}</span><div><h2>${esc(c?.id === 'hacard' ? cardName(ctx, s.id) : c?.id === 'roomclimate' ? tlName(ctx, s.id, ctx.m.rooms[s.id.slice(RR.length)]?.name || 'Room') : c?.name || 'Card')}</h2><span>${c?.id === 'hacard' ? 'Home Assistant card on Home' : c?.id === 'roomclimate' ? 'Room climate on Home' : 'Card on Home'}</span></div>${close}</div>
    ${own ? `<div class="actions-list">${own}</div>` : ''}${c?.id === 'clock' && !ctx.p.locked ? `<div class="sect-t">Its look</div><div class="tt-clk-set">${clockTileRows(ctx)}</div>` : ''}${c?.id === 'roomclimate' && !ctx.p.locked ? rrSwitches(ctx, s.id.slice(RR.length)) : ''}`;
}

/** Room climate's hold menu (item 109): a switch for each of the room's readings, shown or hidden on this display. */
function rrSwitches(ctx, rid) {
  const all = roomReadings(ctx.m, rid), shown = new Set(roomReadings(ctx.m, rid, ctx.p).map(x => x.key));
  const ic = x => (x.kind === 'humidity' ? 'droplet' : x.kind === 'temperature' ? 'thermo' : 'gauge');
  return all.length ? `<div class="sect-t">Readings</div><div class="actions-list">${all.map(x => menuSwitch('rr-show', ic(x), x.name, x.text, shown.has(x.key), `data-room="${esc(rid)}" data-id="${esc(x.key)}"`)).join('')}</div>` : '';
}

/** Puts the This tile group into a menu's popup, above the ID line at its foot (or at its end). */
export function withTileGroup(html, group) {
  if (!group) return html;
  const foot = html.lastIndexOf('<div class="am-foot');   // 4.1.0: the Action Menu's foot line stays last
  const at = foot >= 0 ? foot : html.lastIndexOf('<button class="menu-id');
  return at >= 0 ? html.slice(0, at) + group + html.slice(at) : html + group;
}

// ---- Add a card ---------------------------------------------------------------------------------------------------------------

/**
 * Add a card, from holding empty space: a search over everything, then the kinds as tiles with how many each has; then a kind's cards;
 * then the size and screen, with a live preview of the real tile. `s` is the sheet: {screen, q, kind, card, size, to, swap}.
 */
export function tileAddSheet(ctx, s) {
  const now = tilesNow(ctx);
  const close = `<span class="end"><button class="iconbtn" data-act="close-sheet" aria-label="Close">${icon('x')}</button></span>`;
  if (s.card) return tilePlaceSheet(ctx, s, now, close);
  if (s.change) return `<div class="sheet-h"><div><h2>${esc(s.title)}</h2><span>In this tile, at the same size</span></div>${close}</div><div data-tile-list>${tileAddList(ctx, s, now)}</div>`;
  if (s.kind && !(s.q || '').trim()) return `<div class="sheet-h"><button class="iconbtn" data-act="tile-add-kind" data-v="" aria-label="Back">${icon('back')}</button><div><h2>${esc(s.kind)}</h2><span>Choose one</span></div>${close}</div><div data-tile-list>${tileAddList(ctx, s, now)}</div>`;
  return `<div class="sheet-h"><span class="iconbtn" style="background:var(--accent);color:#fff">${icon('plus')}</span><div><h2>Add a card</h2><span>To ${esc(now.screens[s.screen ?? 0]?.name || 'Main')}</span></div>${close}</div>
    <input class="field tt-q" data-tile-q value="${esc(s.q || '')}" placeholder="Search everything" autocomplete="off" aria-label="Search for a card"><div data-tile-list>${tileAddList(ctx, s, now)}</div>`;
}

/** What's under the search box: what was found, a kind's cards, or the kinds with how many each has. Redrawn alone while typing. */
export function tileAddList(ctx, s, now = tilesNow(ctx)) {
  const groups = s.change ? addChoices(ctx) : withHaNew(addChoices(ctx)), seen = now.t.seen, q = (s.q || '').trim().toLowerCase();
  const here = new Set((now.screens[s.to ?? s.screen ?? 0]?.items || []).map(x => x.card));
  const pick = x => `<button class="pick${here.has(x.id) ? ' on' : ''}" ${here.has(x.id) ? 'disabled aria-disabled="true"' : `data-act="${x.id === 'ha~new' ? 'hacard-new' : s.change ? 'tile-change-do' : 'tile-add-card'}" data-id="${esc(x.id)}"`}><span class="ic">${icon(x.icon)}</span><span><b>${esc(x.name)}</b><small>${esc(here.has(x.id) ? 'Already on this screen' : x.sub || '')}</small>${rowId(ctx.states?.[x.id] ? x.id : '', ctx.p.showIds)}</span></button>`;
  if (q) {
    // By name, room or entity ID (3.1.0): `cover.` lists the covers, `open_outer` finds script.open_outer_door; every word must match.
    const words = q.split(/\s+/), hay = x => `${x.name} ${x.sub || ''} ${x.id}`.toLowerCase();
    const hits = groups.flatMap(g => g.cards).filter(x => words.every(w => hay(x).includes(w))).slice(0, 80);
    return `<div class="picker">${hits.map(pick).join('') || '<p class="hint">Nothing by that name or ID.</p>'}</div>`;
  }
  if (s.kind) return `<div class="picker">${(groups.find(x => x.kind === s.kind)?.cards || []).map(pick).join('')}</div>`;
  const isNew = kind => !!seen && CARD_REG.filter(c => c.kind === kind).some(c => !seen.includes(c.id));
  return `<div class="tt-kinds">${groups.map(g => `<button class="${isNew(g.kind) ? 'new' : ''}" data-act="tile-add-kind" data-v="${esc(g.kind)}"><span class="ic">${icon(CARD_REG.find(c => c.kind === g.kind)?.icon || 'grid')}</span><b>${esc(g.kind)}</b><small>${g.cards.length}${isNew(g.kind) ? ' · New' : ''}</small></button>`).join('')}</div>
    <div class="actions-list" style="margin-top:16px"><button class="gn" data-act="tile-arrange"><span class="st" style="background:var(--track)">${icon('grid')}</span>Adjust layout<span></span></button><button class="gn" data-act="set-open" data-v="home"><span class="st" style="background:var(--track)">${icon('settings')}</span>Home Page settings<span></span></button></div>`;
}

/** The place a card of this size takes to cover the free place tapped (`cell`): there if it fits, else up or left of it, else null. */
export function cellAt(tiles, id, size, grid, cell) {
  if (!cell) return null;
  const [w, h] = tileDims(size);
  for (let dy = 0; dy < h; dy++) for (let dx = 0; dx < w; dx++) {
    const at = [cell[0] - dx, cell[1] - dy];
    if (at[0] >= 0 && at[1] >= 0 && tileFits(tiles, id, size, grid, null, at)) return at;
  }
  return null;
}

function tilePlaceSheet(ctx, s, now, close) {
  const c = cardOf(s.card, ctx.m), sizes = cardSizes(c, s.card, ctx).split(''), size = sizes.includes(s.size) ? s.size : c.id === 'hacard' ? 'l' : sizes[0];
  const to = s.to ?? s.screen ?? 0, scr = now.screens[to], tiles = (scr?.items || []).filter(x => cardExists(x.card, ctx)).map(x => [x.card, x.size, !!x.keep, x.at]);
  const at = scr ? cellAt(tiles, s.card, size, now.grid, s.at) : null;
  const fits = scr ? tileFits(tiles, s.card, size, now.grid) : true, swap = fits ? null : s.swap ?? suggestSwap(tiles, s.card, size, now.grid);
  // GitHub #35: what does fit, when this size doesn't
  const dimsOf = z => tileDims(z).join('×'), room = scr && !fits ? sizes.filter(z => z !== size && tileFits(tiles, s.card, z, now.grid)) : [];
  const roomFor = scr && !fits ? ['l', 'w', 's'].find(z => tileFits(tiles, s.card, z, now.grid)) : null;
  const needs = scr && !fits ? `<p class="hint">A ${TILE_SIZE_NAMES[size].toLowerCase()} tile needs ${dimsOf(size)}; ${roomFor ? `the most room free on ${esc(scr.name)} is ${dimsOf(roomFor)}` : `${esc(scr.name)} has no free place`}.${room.length ? '' : ' Replace a tile, or choose another screen.'}</p>${room.length ? `<div class="seg">${room.map(z => `<button data-act="tile-add-size" data-v="${z}">Add it ${TILE_SIZE_NAMES[z].toLowerCase()}</button>`).join('')}</div>` : ''}` : '';
  const name = addChoices(ctx).flatMap(g => g.cards).find(x => x.id === s.card)?.name || c.name;
  const isCam = c.id === 'camera', live = isCam && (ctx.p.liveCameras || []).includes(s.card);
  const verb = !scr ? `Add to a new screen` : fits ? `Add to ${scr.name}` : swap != null ? `Replace ${cardName(ctx, tiles[swap][0])}` : '';
  const pv = tileHtml({...ctx, arrange: null, tileFx: now.t.fx}, {card: s.card, size}, '0:0', {preview: true});
  return `<div class="sheet-h"><button class="iconbtn" data-act="tile-add-card" data-id="" aria-label="Back">${icon('back')}</button><div><h2>${esc(name)}</h2><span>${esc(c.name)}</span></div>${close}</div>
    <div class="tt-addp"><div class="tt-pv" style="--pw:${size === 's' ? 1 : 2};--ph:${size === 'l' ? 2 : 1}">${pv}</div><div>
      ${sizes.length > 1 ? `<div class="sect-t">Size</div><div class="seg">${sizes.map(z => `<button data-act="tile-add-size" data-v="${z}" aria-pressed="${z === size}">${TILE_SIZE_NAMES[z]}</button>`).join('')}</div>` : ''}
      <div class="sect-t">Screen</div><div class="seg">${now.screens.map((x, k) => `<button data-act="tile-add-to" data-v="${k}" aria-pressed="${k === to}">${esc(x.name)}</button>`).join('')}${now.screens.length < 5 ? `<button data-act="tile-add-to" data-v="new" aria-pressed="${!scr}">New screen</button>` : ''}</div>
      ${isCam ? `<div class="sect-t">Picture</div><div class="seg"><button data-act="tile-add-live" data-v="1" aria-pressed="${live}">Live</button><button data-act="tile-add-live" data-v="0" aria-pressed="${!live}">Snapshot</button></div>` : ''}
      ${needs}${scr && !fits ? (swap != null ? `<div class="sect-t">Or replace</div><div class="seg">${tiles.map((x, k) => [x, k]).filter(([x, k]) => tileFits(tiles, s.card, size, now.grid, k) && !x[2] || k === swap).map(([x, k]) => `<button data-act="tile-add-swap" data-v="${k}" aria-pressed="${k === swap}">${esc(cardName(ctx, x[0]))}</button>`).join('')}</div>`
        : '') : ''}
      ${scr ? `${fits ? `<div class="sect-t">Place</div><p class="hint">${at ? 'Where it goes · tap another free place to move it' : 'The first free place · or tap a free place to choose'}</p>` : ''}${screenPicture(ctx, now, to, -1, fits ? {size, at} : null)}` : ''}
    </div></div>
    <div class="sheet-actions"><button class="btn primary" ${verb ? `data-act="tile-add-do" data-z="${size}"${swap != null ? ` data-swap="${swap}"` : ''}${at && fits ? ` data-at="${at.join(',')}"` : ''}` : 'disabled'}>${icon('plus')}${esc(verb || 'No room here')}</button></div>`;
}

/** A card's name on this display. */
export function cardName(ctx, id) {
  const c = cardOf(id, ctx.m);
  if (!c) return id;
  if (isSingle(c)) return c.name;
  return addChoices(ctx).flatMap(g => g.cards).find(x => x.id === id)?.name || ctx.m.entities[id]?.name || c.name;
}

// ---- The popups Tiles adds ----------------------------------------------------------------------------------------------------

/** The popups for cards that had none: Energy, Lights on, Doors & windows, Smoke & leaks, Locks, Up next, Family, Shortcuts, All games. */
/** What a helper says now, as words: a number as Home Assistant has it, a date and time in this display's clock. */
export function helperText(ctx, e) {
  if (!e.available) return 'Offline';
  if (e.secret) return e.value ? 'Hidden' : 'Empty';   // 4.1.0: a password text helper never shows what it holds
  if (e.num != null) return String(e.num);
  if (e.domain === 'input_datetime' && e.value) {
    const [d, t] = e.hasDate ? e.value.split(' ') : [null, e.value], [y, mo, da] = (d || '').split('-').map(Number), [h, mi] = (t || '').split(':').map(Number);
    const day = d && y ? usDate(zDate(y, mo - 1, da), {month: 'short', day: 'numeric'}) : '';
    const time = e.hasTime && t ? (ctx.use24 ? `${String(h).padStart(2, '0')}:${String(mi).padStart(2, '0')}` : `${h % 12 || 12}:${String(mi).padStart(2, '0')} ${h < 12 ? 'AM' : 'PM'}`) : '';
    return [day, time].filter(Boolean).join(', ') || e.value;
  }
  return e.value === '' ? 'Empty' : e.value;
}

export function tilePopSheet(ctx, s, extra = {}) {
  const close = `<span class="end"><button class="iconbtn" data-act="close-sheet" aria-label="Close">${icon('x')}</button></span>`;
  const head = (ic, t, sub) => `<div class="sheet-h"><span class="iconbtn" style="background:rgba(var(--glow),.2);color:var(--accent)">${icon(ic)}</span><div><h2>${esc(t)}</h2><span>${esc(sub)}</span></div>${close}</div>`;
  const li = (attrs, ic, t, sub, end = '') => `<div class="tt-li2" ${attrs}><span class="st">${ic}</span><div><b>${esc(t)}</b><small>${esc(sub)}</small></div>${end}</div>`;
  const {m} = ctx, id = s.id;
  if (id === 'lights-on') {
    const on = lightsOn(m, ctx.p).sort((a, b) => a.fullName.localeCompare(b.fullName));
    return `${head('bulb', 'Lights on', on.length ? `${on.length} on` : 'All off')}${on.length ? `<div class="sheet-actions" style="justify-content:flex-start;margin:0 0 14px"><button class="btn primary" data-act="house-off">${icon('power')}All off</button></div>` : ''}
      <div class="tt-list">${on.map(e => `<button class="gn" data-act="toggle" data-id="${esc(e.id)}"><span class="st" style="background:rgba(${glowOf(e)},.3);color:rgb(${glowOf(e)})">${entityIcon(e, false)}</span>${esc(e.fullName || e.name)}<span>${e.dimmable ? `${e.brightness || 100}%` : 'On'}</span></button>`).join('') || '<p class="hint">Every light is off.</p>'}</div>`;
  }
  if (id === 'doors' || id === 'safety' || id === 'locks') {
    const k = id === 'doors' ? 'opening' : id === 'safety' ? 'safety' : 'lock';
    const bad = e => (k === 'opening' ? e.available && e.open : k === 'safety' ? e.alarm : !(e.available && e.locked === true && !e.jammed)) || !e.available;
    const list = Object.values(m.entities).filter(e => e.kind === k).sort((a, b) => bad(b) - bad(a) || a.fullName.localeCompare(b.fullName));
    const word = e => (!e.available ? 'Not responding' : k === 'opening' ? (e.open ? 'Open' : 'Closed') : k === 'safety' ? (e.alarm ? 'Detected' : 'Clear') : e.jammed ? 'Jammed' : e.state === 'locking' ? 'Locking…' : e.state === 'unlocking' ? 'Unlocking…' : e.locked === true ? 'Locked' : e.locked === false ? 'Unlocked' : 'Unknown');
    const end = e => (k === 'lock' && e.available && e.locked === false ? `<button class="chip" data-act="lock" data-id="${esc(e.id)}">${icon('lock')}Lock</button>` : '');
    const row = e => li(`data-act="state-history" data-id="${esc(e.id)}" role="button" tabindex="0"`, icon(k === 'lock' ? (e.locked ? 'lock' : 'unlock') : k === 'safety' ? 'alert' : e.open ? 'dooropen' : 'door'), e.fullName || e.name, `${word(e)}${e.since ? ` · ${agoText(e.since, ctx.now)}` : ''}`, end(e)).replace('class="tt-li2"', `class="tt-li2${bad(e) ? ' warn' : ''}"`);
    // 5.0.2 (GitHub #77): opened from a Room tile's status line, the room's own come first, under This room, then the rest of the
    // house, so what the line counted is what the popup shows first. A room with none of its own gets the plain list.
    const here = s.room ? list.filter(e => e.room === s.room) : [], away = here.length ? list.filter(e => e.room !== s.room) : list;
    const rows = here.length ? `<div class="sect-t">This room</div><div class="tt-list">${here.map(row).join('')}</div>${away.length ? '<div class="sect-t">Elsewhere in the house</div>' : ''}` : '';
    return `${head(k === 'lock' ? 'lock' : k === 'safety' ? 'droplet' : 'door', k === 'lock' ? 'Locks' : k === 'safety' ? 'Smoke & leaks' : 'Doors & windows', `${list.filter(bad).length} need${list.filter(bad).length === 1 ? 's' : ''} attention`)}
      ${rows}<div class="tt-list">${away.map(row).join('')}</div>`;
  }
  if (id === 'agenda') {
    const evs = (ctx.events || []).filter(e => e.end > ctx.now).slice(0, 20);
    return `${head('calendar', 'Calendar', `${evs.length} event${evs.length === 1 ? '' : 's'}`)}<div class="tt-list">${evs.map(e => li(`data-act="cal-event" data-v="${esc(e.key)}" role="button" tabindex="0" style="--c:${esc(e.color)}"`, '<i class="tt-evbar"></i>', e.title, `${whenText(e, ctx.now, ctx.use24, ctx.p.upNextDate)}${e.where ? ` · ${e.where}` : ''}`)).join('') || '<p class="hint">Nothing on the calendar this week.</p>'}</div>`;
  }
  if (id === 'people') return `${head('people', 'Family', `${m.people.filter(x => x.home).length} of ${m.people.length} home`)}<div class="tt-list">${m.people.map(x => `<button class="tt-li2" data-act="person" data-id="${esc(x.id)}">${avatar(x, ctx.hassUrl)}<div><b>${esc(x.name)}</b><small>${esc(x.label)}${x.battery != null ? ` · phone ${tlR(x.battery)}%` : ''}</small></div></button>`).join('')}</div>`;
  if (id === 'sc') return `${head('grid', 'Favorites', `${ctx.p.shortcuts.length}`)}<div class="tt-scg big">${ctx.p.shortcuts.map(x => shortcutButton(shortcutItem(m, x), {...ctx, arrange: null})).join('')}</div>`;
  if (id === 'sports') return `${head('trophy', 'Games', '')}<div class="tt-list">${shownGames(ctx.states, ctx.p, ctx.now).map(g => li(`data-act="team-open" data-id="${esc(g.id)}" role="button" tabindex="0"`, icon('trophy'), g.kind === 'show' ? g.show.name : `${g.team.abbr} ${g.home ? 'vs' : 'at'} ${g.opp.abbr}`, gameStatus(g, ctx.now, {use24: ctx.use24}))).join('')}</div>`;
  if (id === 'energy') {
    const p = ctx.p.energy ? ctx.p : {...ctx.p, energy: 'auto'}, parts = energyParts(p, ctx.energy?.rates, ctx.states) || [], now = energyNow(parts, ctx.states), h = ctx.energy?.hist;
    const pts = h?.key === parts.map(r => r.id).join() ? h.points : null, g = pts && sparkPath(pts, 600, 160);
    const LBL = {grid: ['Grid', 'plug'], solar: ['Solar', 'sun'], battery: ['Battery', 'battery']}, level = batteryLevel(ctx.energy?.rates, ctx.states);
    return `${head('bolt', 'Energy', now.use == null ? 'Not reporting' : `${powerText(now.use)} now`)}
      ${g?.line ? `<svg class="tt-chart big" viewBox="0 0 600 160" preserveAspectRatio="none" aria-hidden="true"><path class="a" d="${g.area}"/><path class="l" d="${g.line}"/></svg><div class="en-axis"><span>${ENERGY_HOURS} h ago</span><span>Peak ${powerText(g.hi)}</span><span>Now</span></div>` : '<p class="hint">The graph shows once the last six hours have loaded.</p>'}
      <div class="tt-boxes">${[...Object.keys(now.by), ...now.missing].filter(k => LBL[k]).map(k => `<div class="tt-box">${icon(LBL[k][1])}<b class="num">${now.missing.includes(k) ? '–' : esc(powerText(now.by[k]))}</b><small>${LBL[k][0]}${k === 'battery' && level != null ? ` ${level}%` : ''}</small></div>`).join('')}</div>
      <div class="sheet-actions" style="justify-content:flex-start">${parts[0] ? `<button class="btn" data-act="more" data-id="${esc(parts[0].id)}">History in Home Assistant</button>` : ''}</div>`;
  }
  if (cardOf(id, m)?.id === 'helper') {
    const e = m.entities[id], word = HELPER_WORDS[e.domain], name = tlName(ctx, id, e.fullName || e.name), v = helperText(ctx, e);
    const step = (by, ic, l) => `<button class="iconbtn big" data-act="helper-step" data-id="${esc(id)}" data-by="${by}" aria-label="${l}"${helperChange(e, 'step', by).calls.length ? '' : ' disabled'}>${icon(ic)}</button>`;
    const hist = e.secret ? '' : `<button class="btn" data-act="state-history" data-id="${esc(id)}">History</button>`;
    if (e.domain === 'input_select') return `${head('apps', name, `${word} · ${v}`)}<div class="tt-list">${e.options.map(o => `<button class="tt-li2${o === e.value ? ' on' : ''}" data-act="helper-pick" data-id="${esc(id)}" data-v="${esc(o)}"${e.available ? '' : ' disabled'} aria-pressed="${o === e.value}"><span class="st">${icon(o === e.value ? 'check' : 'apps')}</span><div><b>${esc(o)}</b></div></button>`).join('')}</div>`;
    if (e.num != null) return `${head(e.domain === 'counter' ? 'plus' : 'gauge', name, `${word}${e.min != null && e.max != null ? ` · ${e.min} to ${e.max}${e.unit ? ` ${e.unit}` : ''}` : ''}`)}
      <div class="tt-hstep">${step(-1, 'minus', 'Less')}<div class="tt-v num">${esc(v)}${e.unit ? `<small>${esc(e.unit)}</small>` : ''}</div>${step(1, 'plus', 'More')}</div>
      <div class="sheet-actions" style="justify-content:flex-start">${e.domain === 'counter' && e.available ? `<button class="btn" data-act="helper-reset" data-id="${esc(id)}">Reset${e.initial != null ? ` to ${e.initial}` : ''}</button>` : ''}${hist}</div>`;
    return `${head(e.domain === 'input_datetime' ? 'clock' : 'input', name, word)}<div class="tt-hval">${esc(v)}</div><div class="sheet-actions" style="justify-content:flex-start">${hist}</div>`;
  }
  if (cardOf(id, m)?.id === 'car') {
    const i = (m.cars || []).findIndex(c => `car.${c.id}` === id);
    return i < 0 ? '' : `<div class="sheet-h tt-carh"><span></span>${close}</div><div class="tt-carpop">${carCard(ctx, m.cars[i], i)}</div>`;
  }
  if (cardOf(id, m)?.id === 'alarm') {
    const e = m.entities[id], st = ctx.states[id]?.state || 'unknown', modes = e?.available ? alarmModes(e) : [];
    return `${head('shield', tlName(ctx, id, e?.fullName || 'Alarm'), st === 'unavailable' ? 'Not responding' : st.replace(/_/g, ' ').replace(/^./, c => c.toUpperCase()))}
      ${modes.length ? `<div class="seg alarmseg">${modes.map(([v, label]) => `<button data-act="ask-alarm" data-id="${esc(id)}" data-v="${v}" aria-pressed="${st === v}">${esc(label)}</button>`).join('')}</div>` : ''}`;
  }
  if (cardOf(id, m)?.id === 'climate' && extra.thermostat) return `<div class="sheet-h"><span class="iconbtn" style="background:rgba(var(--glow),.2);color:var(--accent)">${icon('thermo')}</span><div><h2>${esc(tlName(ctx, id, thermostatName(m.entities[id])))}</h2><span>${esc(m.rooms[m.entities[id].room]?.name || 'Thermostat')}</span></div>${close}</div><div class="tt-tstat">${extra.thermostat}</div>`;
  return '';
}

/** Which Tiles cards have a popup of their own here (the tap opens it), rather than an existing one. */
export const TILE_POPS = ['lights-on', 'doors', 'safety', 'locks', 'agenda', 'people', 'sc', 'sports', 'energy', 'climate', 'car', 'alarm'];

// ---- Settings → Home Page ------------------------------------------------------------------------------------------------------

const tlSeg = (k, cur, choices) => `<div class="seg">${choices.map(([v, n]) => `<button data-act="tiles-set" data-k="${k}" data-v="${v}" aria-pressed="${String(cur) === String(v)}">${n}</button>`).join('')}</div>`;

const tlToggle = (k, on, label, note) => `<div class="set-row inline"><div><b>${esc(label)}</b><span>${esc(note)}</span></div><button class="set-switch" data-act="tiles-set" data-k="${k}" data-v="${!on}" role="switch" aria-checked="${on}" aria-label="${esc(label)}"><span class="switch ${on ? 'on' : ''}"><i></i></span></button></div>`;

/** The clock tile's look (item 68): Digital, Analog or Bolt, then the kind of each, and seconds. Settings and the clock tile's hold menu. */
export function clockTileRows(ctx) {
  const t = cleanTiles(ctx.p.tiles), lk = t.clock, dig = lk === 'digital' || lk === 'stacked', an = ['plain', 'numerals', 'minimal'].includes(lk);
  const words = {digital: 'The time in numbers', stacked: 'The hours over the minutes', plain: 'Hands, with marks round the edge', numerals: 'Hands, with the twelve numbers', minimal: 'Hands, and four marks', character: 'Bolt the robot tells the time with his arms · the plain dial on a small tile'};
  const on = ctx.motion?.mode === 'on';
  return `<div class="set-row"><div><b>Clock tile</b><span>${dig ? 'The time in numbers' : an ? 'A clock with hands' : words.character}</span></div>${tlSeg('clock', dig ? 'digital' : an ? 'plain' : lk, [['digital', 'Digital'], ['plain', 'Analog'], ['character', 'Bolt']]).replace(dig ? 'data-v="digital"' : an ? 'data-v="plain"' : '\u0000', `data-v="${lk}"`)}</div>
    ${dig ? `<div class="set-row"><div><b>Numbers</b><span>${lk === 'stacked' ? 'Stacked, and larger' : 'On one line'}</span></div>${tlSeg('clock', lk, [['digital', 'One line'], ['stacked', 'Stacked']])}</div>` : ''}
    ${an ? `<div class="set-row"><div><b>Dial</b><span>${words[lk]}</span></div>${tlSeg('clock', lk, [['plain', 'Plain'], ['numerals', 'Numbers'], ['minimal', 'Minimal']])}</div>` : ''}
    ${tlToggle('clockSec', t.clockSec, 'Seconds', !t.clockSec ? 'Off · the clock changes once a minute' : on ? (dig ? 'Counting after the minutes' : 'A hand sweeps round the dial') : 'Hidden while animations are off or reduced on this display')}`;
}

/**
 * Layouts (GitHub #46): one arrangement for every window size, or each its own. With its own, the row names the size shown now and the
 * others that have one saved, since nothing else on the page says they exist.
 */
function layoutsRow(now) {
  const t = now.t, here = `${TILE_CLASS_NAMES[now.cls]} · ${now.grid.cols} × ${now.grid.rows}`;
  const others = Object.keys(t.sets).filter(c => c !== now.cls).map(c => TILE_CLASS_NAMES[c]);
  const sub = t.layouts === 'one' ? `Same at every size: the tiles move to fit a smaller or larger window · ${here} here`
    : `This window is ${here}, ${t.sets[now.cls] ? 'with its own layout' : 'using another size’s layout until you change it'}${others.length ? ` · ${others.join(', ')} ${others.length > 1 ? 'have' : 'has'} ${others.length > 1 ? 'their' : 'its'} own` : ''}`;
  return `<div class="set-row" data-key="tiles-layouts"><div><b>Layouts</b><span>${esc(sub)}</span></div><div class="seg"><button data-act="tiles-layouts" data-v="one" aria-pressed="${t.layouts === 'one'}">Same at every size</button><button data-act="tiles-layouts" data-v="each" aria-pressed="${t.layouts !== 'one'}">Each size its own</button></div></div>`;
}

/** Home style, and (on Tiles) everything about its screens. Settings → Home Page, and the same panel from a tile's menu. */
export function tilesSettings(ctx, part = '') {
  const {p, layout} = ctx, fits = tilesFit(layout), on = p.homeStyle === 'tiles';
  const style = `<div class="set-row"><div><b>Home style</b><span>${fits ? (on ? 'Tiles: cards in three sizes on one to five screens' : 'Classic: PG Dash’s own Home') : 'Tiles needs a larger screen'}</span></div>${fits || on ? `<div class="seg"><button data-act="set" data-k="homeStyle" data-v="classic" aria-pressed="${!on}">Classic</button><button data-act="set" data-k="homeStyle" data-v="tiles" aria-pressed="${on}">Tiles</button></div>` : ''}</div>`;
  if (!on || !fits) return !part || part === 'style' ? style : '';
  const now = tilesNow(ctx), t = now.t;
  const screens = now.screens.map((s, i) => `<div class="tt-scr" data-key="tts-${esc(s.id)}"><div class="tt-scr-h"><input class="field" data-tile-name="${i}" value="${esc(s.name)}" maxlength="30" aria-label="Name of screen ${i + 1}">
      <button class="iconbtn sm" data-act="tiles-screen-move" data-v="${i}" data-by="-1" ${i ? '' : 'disabled'} aria-label="Earlier">${icon('up')}</button><button class="iconbtn sm" data-act="tiles-screen-move" data-v="${i}" data-by="1" ${i < now.screens.length - 1 ? '' : 'disabled'} aria-label="Later">${icon('down')}</button>
      <button class="iconbtn sm" data-act="tiles-screen-remove" data-v="${i}" ${now.screens.length > 1 ? '' : 'disabled'} aria-label="Remove ${esc(s.name)}">${icon('trash')}</button></div>
      ${screenPicture(ctx, now, i)}
      <div class="tt-scr-list">${s.items.map((x, k) => { const c = cardOf(x.card, ctx.m), sz = c ? cardSizes(c, x.card, ctx).split('') : ['s'];
        return `<div class="tt-scr-li"><b>${esc(c ? cardName(ctx, x.card) : x.card)}${cardExists(x.card, ctx) ? '' : ' <small>Not available</small>'}</b>${sz.length > 1 ? `<div class="seg">${sz.map(z => `<button data-act="tile-size" data-v="${i}:${k}" data-z="${z}" aria-pressed="${z === x.size}">${TILE_SIZE_NAMES[z]}</button>`).join('')}</div>` : ''}
          <button class="iconbtn sm" data-act="tile-move" data-v="${i}:${k}" data-by="-1" ${k ? '' : 'disabled'} aria-label="Earlier">${icon('up')}</button><button class="iconbtn sm" data-act="tile-remove" data-v="${i}:${k}" aria-label="Remove">${icon('minus')}</button></div>`; }).join('')}</div>
      <button class="chip" data-act="tile-add" data-v="${i}">${icon('plus')}Add a card</button></div>`).join('');
  // 4.1.0 (the approved redesign): Settings → Home Page shows the style and Tile effects, with Layouts & screens and Clock tile on pages of their own.
  const fx = `<div class="set-row"><div><b>Tile effects</b><span>Full: color and movement. Calm: color without movement. Off: plain tiles.${p.effects === false && t.fx === 'full' ? ' Performance mode is Low power on this display (This Device), so Full shows as Calm here.' : ''}</span></div>${p.effects === false && t.fx === 'full' ? '<span class="pgs-val">Calm (effects off)</span>' : ''}${tlSeg('fx', t.fx, [['full', 'Full'], ['calm', 'Calm'], ['off', 'Off']])}</div>`;
  const look = `<div class="set-row"><div><b>Tile size</b><span>${({large: 'Large · the fewest, biggest tiles, readable from across the room', standard: 'Standard', compact: 'Compact · the most tiles, for a screen you stand close to'})[t.space]} · ${now.grid.cols} × ${now.grid.rows} here</span></div>${tlSeg('space', t.space, [['large', 'Large'], ['standard', 'Standard'], ['compact', 'Compact']])}</div>
<div class="set-row"><div><b>Room photos</b><span>${t.roomPhoto === 'photo' ? 'Photo: rooms, thermostats and room readings show their room’s picture from Home Assistant’s area settings · rooms without one stay plain' : 'Plain · or rooms, thermostats and room readings with their room’s picture from Home Assistant'}</span></div>${tlSeg('roomPhoto', t.roomPhoto, [['plain', 'Plain'], ['photo', 'Photo']])}</div>
${t.roomPhoto === 'photo' ? `<div class="set-row inline"><div><b>Gray when the lights are off</b><span>${p.roomsGray ? 'A room’s picture is in gray while all its lights are off · on the Rooms page too' : 'Off · every picture in color · on the Rooms page too'}</span></div><button class="set-switch" data-act="set" data-k="roomsGray" data-v="${!p.roomsGray}" role="switch" aria-checked="${p.roomsGray}" aria-label="Gray when the lights are off"><span class="switch ${p.roomsGray ? 'on' : ''}"><i></i></span></button></div>` : ''}
<div class="set-row"><div><b>Slide to dim</b><span>${t.dim === 'auto' ? 'Up and down once there’s more than one screen' : t.dim === 'up' ? 'Up and down; sideways changes screens' : 'Sideways, as everywhere in PG Dash'}</span></div>${tlSeg('dim', t.dim, [['side', 'Sideways'], ['up', 'Up and down'], ['auto', 'Automatic']])}</div>
${tlToggle('urgent', t.urgent, 'Bring urgent things forward', 'An open door or window comes forward on the first screen, in amber')}
${tlToggle('finished', t.finished, 'Bring finished things forward', 'A finished washer, dryer or timer comes forward in green until Got it')}
${now.screens.length > 1 ? `<div class="set-row"><div><b>Screen indicator</b><span>${({labels: 'The screens’ names under the tiles', dots: 'Small dots: tap one, or swipe · the tiles get the room', none: 'Nothing: swipe between screens · the tiles get the room'})[t.indicator]}</span></div>${tlSeg('indicator', t.indicator, [['labels', 'Labels'], ['dots', 'Dots'], ['none', 'None']])}</div>` : ''}`;
  const scr = `<div class="set-row"><div><b>Add a card</b><span>Or press and hold any empty space on Home</span></div><button class="chip" data-act="tile-add" data-v="0">${icon('plus')}Add a card</button></div>
${layoutsRow(now)}
<div class="set-row"><div><b>Start from</b><span>Replaces ${t.layouts === 'one' ? 'the' : 'this size’s'} screens with a starting point built from the house</span></div><div class="seg"><button data-act="tiles-start" data-v="one">One screen</button><button data-act="tiles-start" data-v="three">Three screens</button></div></div>
<div class="set-row"><div><b>Screens</b><span>${now.screens.length} of 5${now.own ? '' : ' · a starting point until you change it'}</span></div>${now.screens.length < 5 ? `<button class="chip" data-act="tiles-screen-add">${icon('plus')}Add a screen</button>` : ''}</div>
<div class="tt-scrs">${screens}</div>`;
  return part === 'style' ? style : part === 'fx' ? fx : part === 'clock' ? clockTileRows(ctx) : part === 'look' ? look : part === 'screens' ? scr : `${style}${fx}${look}${clockTileRows(ctx)}${scr}`;
}


/**
 * Classic's Add a card (3.0): first in the menu for holding an open part of Home. It brings back hidden Home cards and adds a camera, a
 * speaker or TV, a shortcut, or a device to the Custom Home room, each through the setting Classic already has.
 */
export function classicAddSheet(ctx, hidden) {
  const close = `<span class="end"><button class="iconbtn" data-act="close-sheet" aria-label="Close">${icon('x')}</button></span>`;
  const row = (attrs, ic, label, sub = '') => `<button class="gn" ${attrs}><span class="st" style="background:var(--track)">${icon(ic)}</span>${esc(label)}<span>${esc(sub)}</span></button>`;
  const {m, p} = ctx;
  return `<div class="sheet-h"><span class="iconbtn" style="background:var(--accent);color:#fff">${icon('plus')}</span><div><h2>Add a card</h2><span>To Home on this display</span></div>${close}</div>
    ${hidden.length ? `<div class="sect-t">Hidden from Home</div><div class="actions-list">${hidden.map(([id, name, ic]) => row(`data-act="unhide-item" data-sec="home-cards" data-id="card.${esc(id)}"`, ic, name, 'Show it again')).join('')}</div>` : ''}
    <div class="sect-t">Add</div><div class="actions-list">
      ${m.cameras.length ? row('data-act="home-cam-open"', 'camera', 'A camera', 'Which one Home shows') : ''}
      ${(m.mediaAll || m.players).length ? row('data-act="home-add"', 'speaker', 'A speaker or TV', 'This display’s players') : ''}
      ${row('data-act="add-sc"', 'grid', 'A favorite', 'Scripts, scenes, lights & more')}
      ${row('data-act="hacard-new"', 'layout', 'A Home Assistant card', 'Any Lovelace card, in YAML')}
      ${!m.rooms[p.room] ? row('data-act="space-add"', 'plus', 'A device to the Custom Home room', 'Lights, locks, doors & more') : row('data-act="set-open" data-v="find"', 'search', 'A device to the room card', 'Find a Device, then Move to another room')}
      ${row('data-act="set-open" data-v="home"', 'settings', 'Home Page settings', '')}
    </div>`;
}

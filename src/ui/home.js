// The Home page: the display's own room, with the clock, weather, agenda, alerts and its shortcuts.
// Every room uses the same layout. Returns HTML; index.js binds the events.
import {homeTimers} from './timers.js';
import {icon} from './icons.js';
import {airvacBusy, airvacStatus} from '../core/airvac.js';
import {esc, entityIcon, glowOf, rowId, menuSwitch, choresMineSwitch, menuIdLine} from './html.js';
import {amHead, amSubHead, amGroup, amRow, amFoot, amSeg} from './actionmenu.js';
import {bdPhotos, bdGreeting, bdWhen} from './birthday.js';
import {greetingFor, clockParts, whenText, timeText, alarmWhen, untilText, usDate} from '../core/time.js';
import {fanStep} from '../core/actions.js';
import {shownClimate} from '../core/units.js';
import {COVER, countsAsLight} from '../core/model.js';
import {micLabel} from '../core/voice.js';
import {lockSettling} from '../core/issues.js';
import {hasService, pageEntry} from '../core/profiles.js';
import {choresListId, familyListIds} from '../core/family.js';
import {homeKind, homeArrangement, homeMoved, homeColumns, homeAreas, homeCards, isHaCard} from '../core/homelayout.js';
import {arranged, isHidden, HOME_CARDS} from '../core/arrange.js';
import {itemBits, sectionAttr, settingsLink, itemName} from './arrange.js';
import {houseRow, houseRows, secureOn, secureLine, alertsLine, homeIssueList, secureWord} from './house.js';
import {cardHold, foldButton, foldCount, foldHead, HOME_CARD_INFO} from './cards.js';
import {homePlayers} from '../core/players.js';
import {MAX_HOME_PLAYERS} from '../core/profiles.js';
import {shownGames, gameStatus} from '../core/sports.js';
import {wrestlingMark} from '../core/wrestling.js';
import {playerRow, addPlayerButton, homeMediaHeading} from './player.js';
import {playerListRow} from './media.js';
import {skyScene, skyNight} from './wxsky.js';
import {homeSpace, roomOf, spaceKey, isSpaceId} from '../core/spaces.js';
import {energyParts, energyNow, batteryLevel, powerText, sparkPath, ENERGY_HOURS} from '../core/energy.js';
import {laundryRoomText} from '../core/laundry.js';
import {updateNotice} from './update.js';
import {shortcutItem, isFxId, plainEffect} from '../core/lightfx.js';
import {haCardsHome, haCardHome, homeHaShown} from './hacards.js';
import {homeHaCards, haCardOf, haCardName, haConfig} from '../core/hacards.js';
import {alarmsComing} from '../core/alarms.js';
import {tilePhotoSrc, deviceTileSize} from '../core/tilephotos.js';
import {cleanTiles} from '../core/tileset.js';
import {roomPicLayer} from './roompic.js';
import {zDayKey, zHour} from '../core/zone.js';

const WX = {
  'clear-night': ['moon', 'Clear'], cloudy: ['cloud', 'Cloudy'], exceptional: ['alert', 'Severe'], fog: ['cloud', 'Fog'], hail: ['snow', 'Hail'],
  lightning: ['rain', 'Storms'], 'lightning-rainy': ['rain', 'Storms'], partlycloudy: ['cloudsun', 'Partly cloudy'], pouring: ['rain', 'Pouring'],
  rainy: ['rain', 'Rain'], snowy: ['snow', 'Snow'], 'snowy-rainy': ['snow', 'Sleet'], sunny: ['sun', 'Sunny'], windy: ['wind', 'Windy'], 'windy-variant': ['wind', 'Windy'],
};
export function weatherIcon(cond) { return (WX[cond] || ['cloudsun'])[0]; }
export function weatherLabel(cond) { return (WX[cond] || [null, cond ? cond.replace(/-/g, ' ') : ''])[1]; }
const r0 = n => (n == null ? '–' : Math.round(n));

// `b` is itemBits() for the tile's section: hold for the menu, or wiggle and drag while arranging.
const NO_BITS = {on: false, cls: '', attrs: '', badge: ''};
const tileAttrs = (e, b) => `${b.on ? '' : `data-tile="${esc(e.id)}"`} ${b.attrs} data-key="${esc(e.id)}${b.on ? '-mv' : ''}"`;

/**
 * A device tile's photo (3.7.0, item 111), from roomTiles(): `ph` is {src, round}. Behind a large tile (Photo, with the room tiles'
 * dark scrim and white text, gray while off), or `round` in place of its icon (Small with photos). A picture that doesn't load
 * removes itself, so the tile is as it was without one. {cls, bg, ic}, all empty without a photo.
 */
const BAD_DEV_PIC = "(window.pgDashBadPics=window.pgDashBadPics||new Set).add(this.getAttribute('src'));var t=this.closest('.tile');if(t)t.classList.remove('ph','ph-r','ph-off');this.parentNode.remove()";
function devPic(ph, on) {
  if (!ph?.src) return {cls: '', bg: '', ic: ''};
  const img = `<img src="${esc(ph.src)}" alt="" loading="lazy" decoding="async" onerror="${BAD_DEV_PIC}">`;
  return ph.round ? {cls: ' ph-r', bg: '', ic: `<i class="tph-r" aria-hidden="true">${img}</i>`}
    : {cls: ` ph${on ? '' : ' ph-off'}`, bg: `<i class="tph" aria-hidden="true">${img}</i>`, ic: ''};
}

export function lightTile(e, b = NO_BITS, ph = null) {
  if (!e.available) return `<button class="tile unavail${b.cls}" ${tileAttrs(e, b)}>${b.badge}<span class="top"><span class="ic">${entityIcon(e, false)}</span></span><span><b>${esc(e.name)}</b><small>Offline</small></span></button>`;
  const v = e.on ? (e.dimmable ? Math.max(.06, (e.brightness || 100) / 100) : 1) : 0, pic = devPic(ph, e.on);
  // `lvl`: the tile shows a brightness level (a narrow portrait tile shows it in place of the status word)
  return `<button class="tile lt ${e.on ? 'on' : ''} ${e.dimmable ? (e.on ? 'lvl' : '') : 'onoff'}${pic.cls}${b.cls}" ${tileAttrs(e, b)} style="--v:${v};--tglow:${glowOf(e)};--bulb:${glowOf(e)}">
    ${b.badge}${pic.bg}<span class="fill"></span>
    <span class="top"><span class="ic">${entityIcon(e, false)}${pic.ic}</span><span class="pct num">${e.on && e.dimmable ? `${e.brightness || 100}%` : ''}</span></span>
    <span><b>${esc(e.name)}</b><small>${e.on ? (e.members ? `Group · ${e.members.length} lights` : !plainEffect(e.effect) ? esc(e.effect) : 'On') : 'Off'}</small></span></button>`;
}

const SPEED_WORDS = {2: ['Low', 'High'], 3: ['Low', 'Medium', 'High'], 4: ['Low', 'Medium', 'High', 'Max']};
export function speedLabel(e, step) { return step ? (SPEED_WORDS[e.speeds]?.[step - 1] || `${Math.round(step * 100 / (e.speeds || 1))}%`) : ''; }
const cap = t => String(t).replace(/_/g, ' ').replace(/^\w/, c => c.toUpperCase());
/** "Medium", "Speed 2 of 5", "60%", or the preset ("Turtle"), for a fan that's on. */
export function fanStatus(e) {
  if (!e.on) return 'Off';
  if (e.preset) return cap(e.preset);
  const step = fanStep(e);
  if (!e.speeds) return 'On';
  return e.speeds > 10 ? `${Math.round(e.percentage ?? 100)}%` : SPEED_WORDS[e.speeds] ? speedLabel(e, step) : `Speed ${step} of ${e.speeds}`;
}
export function presetLabel(p) { return cap(p); }

export function fanTile(e, b = NO_BITS, ph = null) {
  if (!e.available) return `<button class="tile unavail${b.cls}" ${tileAttrs(e, b)}>${b.badge}<span class="top"><span class="ic">${e.pgIcon ? entityIcon(e) : icon('fan')}</span></span><span><b>${esc(e.name)}</b><small>Offline</small></span></button>`;
  // Speed: a sideways drag sets it (in steps, or by percent when the fan has many), like dimming a light.
  const step = fanStep(e), n = e.speeds, frac = e.on ? (n ? step / n : 1) : 0, pic = devPic(ph, e.on);
  return `<button class="tile fan ${e.on ? 'on' : ''} ${n ? '' : 'onoff'}${pic.cls}${b.cls}" ${tileAttrs(e, b)} style="--v:${frac};--spd:${e.on ? Math.max(1, Math.round(frac * 4)) : 1};--tglow:120,200,255">
    ${b.badge}${pic.bg}<span class="fill"></span>
    <span class="top"><span class="ic">${e.pgIcon ? entityIcon(e) : icon('fan')}${pic.ic}</span><span class="pct">${e.on && n ? speedLabel(e, step) : ''}</span></span>
    <span><b>${esc(e.name)}</b><small>${fanStatus(e)}</small></span></button>`;
}

export function switchTile(e, b = NO_BITS, ph = null) {
  const pic = devPic(ph, e.on);
  return `<button class="tile sw onoff ${!e.available ? 'unavail' : e.on ? 'on' : ''}${pic.cls}${b.cls}" ${tileAttrs(e, b)} style="--v:${e.on ? 1 : 0}">${b.badge}${pic.bg}<span class="fill"></span>
    <span class="top"><span class="ic">${entityIcon(e)}${pic.ic}</span><span class="pct"></span></span><span><b>${esc(e.name)}</b><small>${!e.available ? 'Offline' : e.on ? 'On' : 'Off'}</small></span></button>`;
}

/**
 * A humidifier, dehumidifier or robot vacuum (item 164): what it's doing, lit while it runs. A tap opens its popup (power, target and
 * mode; or Start, Pause and Dock), never switching it at once (`_toggle()` in index.js); a hold has its menu, as any device.
 */
export function airvacTile(e, b = NO_BITS, ph = null) {
  const busy = e.available && airvacBusy(e), pic = devPic(ph, busy), text = airvacStatus(e), warn = e.tankFull || e.activity === 'error';
  return `<button class="tile sw onoff apl ${!e.available ? 'unavail' : busy ? 'on' : ''}${warn ? ' apl-warn' : ''}${pic.cls}${b.cls}" ${tileAttrs(e, b)} aria-label="${esc(`${e.name}: ${text}`)}" style="--v:${busy ? 1 : 0}">${b.badge}${pic.bg}<span class="fill"></span>
    <span class="top"><span class="ic">${entityIcon(e)}${pic.ic}</span><span class="pct num">${e.kind === 'humidifier' && e.on && e.target != null ? `${Math.round(e.target)}%` : ''}</span></span><span><b>${esc(e.name)}</b><small>${esc(text)}</small></span></button>`;
}

/**
 * A washer or dryer (3.0.0): its Power switch's tile says what the cycle is doing ("Rinsing · done 8:39 AM", "Finished
 * 7:31 AM"), since the switch alone can read Off mid-cycle. Lit while running. A tap opens the status in Home Assistant
 * (laundry-open), never switching the power; Turn on and off stay in its hold menu.
 */
export function laundryTile(e, a, b = NO_BITS, use24 = false, now = new Date()) {
  const busy = a.phase === 'running' || a.phase === 'paused', off = !a.phase;
  const text = laundryRoomText(a, t => { const d = new Date(t); return `${zDayKey(d) === zDayKey(now) ? '' : `${usDate(d, {weekday: 'short'})} `}${timeText(d, use24)}`; });
  return `<button class="tile sw onoff laundry ${off ? 'unavail' : busy ? 'on' : ''}${a.phase === 'finished' ? ' done' : ''}${b.cls}" ${tileAttrs(e, b)} style="--v:${busy ? 1 : 0}">${b.badge}<span class="fill"></span>
    <span class="top"><span class="ic">${icon(a.kind)}</span><span class="pct"></span></span><span><b>${esc(/\bpower\b/i.test(e.name) ? a.name : e.name)}</b><small>${esc(text)}</small></span></button>`;   // "Washer", not "Washer Power", unless renamed here
}

/**
 * A washer or dryer in its room's panel (GitHub #16), for one with no Power switch to show it: what it's doing, its door and when it
 * last finished. A tap opens its status in Home Assistant, with its history, as a washer's Power switch tile does.
 */
export function laundryRoomTile(a, use24 = false, now = new Date()) {
  const busy = a.phase === 'running' || a.phase === 'paused', off = !a.phase;
  const fmt = t => { const d = new Date(t), today = zDayKey(d) === zDayKey(now); return `${today ? '' : `${usDate(d, {weekday: 'short'})} `}${timeText(d, use24)}`; };
  const text = laundryRoomText(a, fmt);
  return `<button class="tile sw onoff laundry ${off ? 'unavail' : busy ? 'on' : ''}${a.phase === 'finished' ? ' done' : ''}" data-act="more" data-id="${esc(a.status)}" data-key="lr-${esc(a.id)}" aria-label="${esc(`${a.name}: ${text}`)}" style="--v:${busy ? 1 : 0}"><span class="fill"></span>
    <span class="top"><span class="ic">${icon(a.kind)}</span><span class="pct"></span></span><span><b>${esc(a.name)}</b><small>${esc(text)}</small></span></button>`;
}

/** The washers and dryers a room's panel shows as their own tiles: in the room, or with a sensor put there by hand; not those its Power switch already shows. */
export function roomLaundry(m, R, shownIds = []) {
  return (m.laundry || []).filter(a => (a.room === R.id || (a.sensors || []).some(id => (R.readings || []).includes(id))) && !(a.power && shownIds.includes(a.power)));
}

/** "Open", "40% open", "Closing…", or "Ready" for a one-way shade that never says where it is. */
export function coverStatus(e) {
  if (!e.available) return 'Offline';
  if (e.state === 'opening') return 'Opening…';
  if (e.state === 'closing') return 'Closing…';
  if (e.state === 'closed') return 'Closed';
  if (e.state !== 'open') return 'Ready';
  return e.position != null && e.position > 0 && e.position < 100 ? `${Math.round(e.position)}% open` : 'Open';
}

/**
 * A lock, in a Custom Home room: a tap locks it, and unlocking asks first (ask-unlock, unless this display switched that off).
 * An offline, jammed or unknown lock is never shown as locked, and a tap only opens its history.
 */
export function lockTile(e, b = NO_BITS) {
  const busy = e.state === 'locking' || e.state === 'unlocking', sure = e.available && !e.jammed && e.locked != null;
  const status = !e.available ? 'Offline' : e.jammed ? 'Jammed' : busy ? (e.state === 'locking' ? 'Locking…' : 'Unlocking…') : e.locked === true ? 'Locked' : e.locked === false ? 'Unlocked' : 'Unknown';
  const act = b.on ? '' : sure && !busy ? `data-act="${e.locked ? 'ask-unlock' : 'lock'}" data-id="${esc(e.id)}"` : `data-act="state-history" data-id="${esc(e.id)}"`;
  return `<button class="tile lk onoff ${sure && e.locked ? 'ok' : 'bad'}${b.cls}" ${act} ${b.attrs} data-key="${esc(e.id)}${b.on ? '-mv' : ''}" aria-label="${esc(e.name)}: ${status}${sure && !busy ? `. Tap to ${e.locked ? 'unlock' : 'lock'}` : ''}">${b.badge}
    <span class="top"><span class="ic">${icon(!sure ? 'shieldalert' : e.locked ? 'lock' : 'unlock')}</span></span><span><b>${esc(e.name)}</b><small>${status}</small></span></button>`;
}

/** A door or window contact, in a Custom Home room: status only. A tap opens its history; offline never reads as closed. */
export function openingTile(e, b = NO_BITS) {
  const open = e.available && e.open, inside = e.where === 'inside';
  const status = !e.available ? 'Offline' : open ? 'Open' : 'Closed';
  return `<button class="tile op onoff ${!e.available ? 'unavail bad' : open ? `on${inside ? '' : ' bad'}` : 'ok'}${b.cls}" ${b.on ? '' : `data-act="state-history" data-id="${esc(e.id)}"`} ${b.attrs} data-key="${esc(e.id)}${b.on ? '-mv' : ''}">${b.badge}
    <span class="top"><span class="ic">${icon(e.where === 'window' ? 'window' : open ? 'dooropen' : 'door')}</span></span><span><b>${esc(e.name)}</b><small>${status}</small></span></button>`;
}

/** A shade, blind or other cover: a tap opens or closes it (or stops one that's moving), a sideways drag sets how far, where it can. A garage, gate or door only opens its panel, which asks. */
export function coverTile(e, b = NO_BITS, ph = null) {
  const slides = e.available && !e.access && (e.features & COVER.position), open = e.available && e.state !== 'closed' && e.state !== 'unknown', v = !open ? 0 : e.position != null ? e.position / 100 : 1, pic = devPic(ph, open);
  return `<button class="tile cover ${!e.available ? 'unavail' : open ? 'on' : ''} ${slides ? '' : 'onoff'}${pic.cls}${b.cls}" ${tileAttrs(e, b)} style="--v:${v};--tglow:150,190,235">${b.badge}${pic.bg}<span class="fill"></span>
    <span class="top"><span class="ic">${entityIcon(e)}${pic.ic}</span><span class="pct num"></span></span><span><b>${esc(e.name)}</b><small>${coverStatus(e)}</small></span></button>`;
}

/**
 * The room's devices this display shows, in its order. Natural order: groups, then lights by name, then fans.
 * Hidden ones are left out (and so are skipped by the room's counts and "All off"). Shades, blinds and other covers come next, every one
 * (a garage, gate or door is on Security, so it's here only when added), then switches: those added by hand, and with `all` (the room's panel) every one.
 */
export function roomDeviceIds({m, p}, roomId, all = false) {
  const R = roomOf({m, p}, roomId);
  if (!R) return [];
  // A Custom Home room holds what was added to it, in the order it was added (until arranged).
  if (R.space) return arranged(p, `room:${roomId}`, R.items);
  const lights = R.lights.map(id => m.entities[id]).filter(Boolean)
    .sort((a, b) => (!!b.members - !!a.members) || (b.available - a.available) || a.name.localeCompare(b.name));
  const fans = R.fans.map(id => m.entities[id]).filter(Boolean);
  const byHand = id => Object.hasOwn(p.placed || {}, id), byName = (a, b) => m.entities[a].name.localeCompare(m.entities[b].name);
  // Shades and blinds come in by themselves, as lights do; switches only when added by hand (or in the room's panel).
  const covers = (R.covers || []).filter(id => byHand(id) || !m.entities[id].access).sort(byName);
  const switches = (R.switches || []).filter(id => all || byHand(id) || m.entities[id].laundry).sort(byName);   // a washer or dryer comes in by itself
  const appl = (R.appliances || []).filter(id => m.entities[id] && (all || byHand(id))).sort(byName);   // humidifiers and vacuums (item 164): the room's panel, or Home by hand
  return arranged(p, `room:${roomId}`, [...lights, ...fans].map(e => e.id).concat(covers, switches, appl));
}

/**
 * Device tiles (item 111) on this screen, for a group of light, switch, fan or shade tiles: `cls` makes them short (Small, Small with
 * photos), and `photo(id)` is the device's photo for its tile ({src, round}) with Photo (behind) or Small with photos (round), else null.
 */
export function deviceTiles(ctx) {
  const size = deviceTileSize(ctx.p, ctx.layout?.name), round = size === 'smallphoto', withPic = round || size === 'photo';
  return {cls: round || size === 'small' ? ' dt-s' : '',
    photo: id => (withPic ? (src => (src ? {src, round} : null))(tilePhotoSrc(ctx.p.tilePhotos, ctx.tilePhotos, id, ctx.hassUrl || (u => u))) : null)};
}

export function roomTiles(ctx, roomId, only = null) {
  const sec = `room:${roomId}`, anyRoom = isSpaceId(roomId), {photo} = deviceTiles(ctx);
  return (only || roomDeviceIds(ctx, roomId)).map(id => {
    // A Custom Home room's devices come from any room, so they keep the room in their name ("Garage Door", not "Door").
    const e0 = ctx.m.entities[id], e = anyRoom ? {...e0, name: e0.fullName || e0.name} : e0, b = itemBits(ctx, sec, id);
    const wash = e.laundry && ctx.m.laundry?.find(a => a.id === e.laundry);
    if (wash) return laundryTile(e, wash, b, ctx.use24, ctx.now || new Date());
    return (({fan: fanTile, switch: switchTile, cover: coverTile, lock: lockTile, opening: openingTile, humidifier: airvacTile, vacuum: airvacTile})[e.kind] || lightTile)(e, b, photo(id));
  });
}

/** The room's scenes as chips (their own section, so they can be renamed, hidden and ordered). */
export function sceneChips(ctx, roomId) {
  const sec = `scenes:${roomId}`;
  const ids = arranged(ctx.p, sec, (ctx.m.rooms[roomId]?.scenes || []).filter(id => ctx.m.entities[id]));
  return ids.length ? `<div class="rscenes" ${sectionAttr(sec)}>${ids.map(id => {
    const s = ctx.m.entities[id], b = itemBits(ctx, sec, id);
    const tog = s.domain === 'input_boolean' ? ` aria-pressed="${!!s.on}"` : '';   // 192: a toggle helper says whether it's on
    return `<button class="chip${b.cls}${tog && s.on ? ' on' : ''}" ${b.on ? '' : `data-act="run" data-id="${esc(id)}"`}${tog} ${b.attrs} data-key="scn-${esc(id)}${b.on ? '-mv' : ''}">${b.badge}${entityIcon(s)}${esc(s.name)}</button>`;
  }).join('')}</div>` : '<div class="rscenes"></div>';
}

export function climateFor(m, roomId) {
  const R = m.rooms[roomId];
  if (R?.climate.length) return m.entities[R.climate[0]];
  const floor = R?.floor;
  const same = Object.values(m.rooms).find(r => r.floor && r.floor === floor && r.climate.length);
  if (same) return m.entities[same.climate[0]];
  return Object.values(m.entities).find(e => e.kind === 'climate') || null;
}

const MODE_ICON = {heat: 'flame', cool: 'snow', heat_cool: 'thermo', auto: 'thermo', fan_only: 'fan', dry: 'droplet', off: 'power'};
/** A setpoint as the thermostat steps it: whole degrees, or tenths for thermostats that step in halves. */
const deg = (c, v) => (v == null ? '–' : c.step >= 1 ? Math.round(v) : Math.round(v * 10) / 10);

/** The thermostat's mode as an icon; heat/cool shows a flame and a snowflake, the one running lit. */
function modeIcon(c) {
  if (c.mode !== 'heat_cool' && c.mode !== 'auto') return icon(MODE_ICON[c.mode] || 'thermo');
  const on = a => (c.activity === a ? '' : ' dim');
  return `<span class="dual"><span class="h${on('heat')}">${icon('flame')}</span><span class="c${on('cool')}">${icon('snow')}</span></span>`;
}

/** What the floor's thermostat is holding: "Keep 69–74°", "Heat to 70°", "Off". */
export function setpointText(e) {
  const c = shownClimate(e);
  if (!c.available) return 'Offline';
  if ((c.mode === 'heat_cool' || c.mode === 'auto') && c.low != null && c.high != null) return `Keep ${deg(c, c.low)}–${deg(c, c.high)}°`;
  if (c.mode === 'heat') return `Heat to ${deg(c, c.target)}°`;
  if (c.mode === 'cool') return `Cool to ${deg(c, c.target)}°`;
  if (c.mode === 'off') return 'Off';
  return cap(c.mode);
}

/** The inside temperature Home shows: the thermostat or sensor chosen for this display, else the Home room's thermostat, its floor's, or any. */
export function insideFor(m, p) {
  const s = m.sensors?.[p.inside], own = m.entities[p.inside];
  return (own?.kind === 'climate' && own) || (s?.kind === 'temperature' && s) || climateFor(m, p.room);
}
/** "Upstairs Thermostat" → "Upstairs". */
export const thermostatName = c => c.name.replace(/\s*thermostat$/i, '') || c.name;

/**
 * Outside and inside as two matching tiles: what it is and its icon, the temperature, then two lines. Outside opens the forecast and
 * inside opens Climate; holding either chooses where it gets its reading.
 */
/**
 * Whether a room's photo is in gray now (GitHub #26, #42): Gray when off is on, this display hasn't kept the room in color
 * (`roomsColor`), and the room has lights PG Dash can reach, none of them on. Light groups count only as on the Rooms page (GitHub #80), so a
 * room holding only a group, or only lights that are offline, stays in color.
 */
export function roomGrayNow(ctx, rid) {
  if (!ctx.p.roomsGray || (ctx.p.roomsColor || []).includes(rid)) return false;
  const ls = roomDeviceIds(ctx, rid).map(x => ctx.m.entities[x]).filter(e => e?.kind === 'light' && countsAsLight(e) && e.available);
  return ls.length > 0 && !ls.some(e => e.on);
}

/** The Inside tile's room picture (3.7.1), as Tiles' reading tiles show it: in gray while the room's lights are all off, with Gray when off. */
export function insidePic(ctx, rid) {
  const R = rid ? roomOf(ctx, rid) : null, layer = R ? roomPicLayer(ctx, R) : '';
  if (!layer) return null;
  return {layer, cls: ` gt-pic${roomGrayNow(ctx, rid) ? ' gt-gray' : ''}`};
}

export function weatherTiles(ctx) {
  const {weather, m, p, arrange} = ctx, w = weather?.entity, c = shownClimate(insideFor(m, p));
  // 4.1.0: the hold's ID is which reading it is (out or in), never its classes: a photo or gray look doesn't change what it opens.
  const tile = (cls, act, id, label, {name, ic, value, lines, sky = ''}) => `<button class="gt ${cls}" data-act="${act}" data-id="${esc(id)}"${arrange ? '' : ` data-hold="tile.${cls.split(' ')[0]}"`} data-key="gt-${cls.split(' ')[0]}" aria-label="${esc(label)}">
      ${sky}<span class="gl">${name}</span><span class="gi">${ic}</span><span class="gv num">${value}°</span><span class="gd"><b class="num">${lines[0]}</b><span class="num">${lines[1] || '&nbsp;'}</span></span></button>`;
  const out = w && !heroWx(ctx) ? tile('out', 'weather', w.id, `Weather: ${weatherLabel(w.state)}, ${r0(w.temperature)}°`, {name: 'Outside', ic: icon(weatherIcon(w.state)), value: r0(w.temperature),
    lines: [esc(weatherLabel(w.state)), weather.hi != null ? `H ${r0(weather.hi)}° · L ${r0(weather.lo)}°` : ''],
    sky: skyScene(w.state, skyNight(ctx.states, ctx.now))}) : '';
  let inside = '';
  // 3.7.1: with Settings → Home Page → Room photos on Photo (the same setting as Tiles'), the Inside reading shows its room's picture.
  const pic = c && cleanTiles(p.tiles).roomPhoto === 'photo' ? insidePic(ctx, c.room) : null;
  if (c && c.kind === 'temperature') {
    const room = c.left && !Object.values(p.roomSensors || {}).includes(c.id) ? null : m.rooms[c.room];
    inside = tile(`in${pic ? pic.cls : ''}`, 'open-climate', c.id, `${room?.name || c.name}: ${r0(c.value)}°`, {name: 'Inside', ic: icon('thermo'), value: r0(c.value),
      lines: [esc(room?.name || c.name), !c.available ? 'Offline' : room?.humidity != null ? `${r0(room.humidity)}% humidity` : esc(c.name)], sky: pic?.layer || ''});
  } else if (c) {
    const tint = c.activity === 'heat' ? 'var(--heat)' : c.activity === 'cool' ? 'var(--cool)' : c.mode === 'heat' ? 'color-mix(in srgb,var(--heat) 60%,var(--ink2))' : c.mode === 'cool' ? 'color-mix(in srgb,var(--cool) 60%,var(--ink2))' : 'var(--ink2)';
    const doing = c.activity === 'heat' ? ' · heating' : c.activity === 'cool' ? ' · cooling' : '';
    inside = tile(`in${pic ? pic.cls : ''}`, 'open-climate', c.id, `${c.name}: ${r0(c.current)}°, ${setpointText(c)}${doing}`, {name: 'Inside', ic: `<span style="color:${tint}">${modeIcon(c)}</span>`, value: r0(c.current),
      lines: [esc(setpointText(c)), `${esc(thermostatName(c))}<span class="gdo">${doing}</span>`], sky: pic?.layer || ''});
  }
  return out || inside ? `<div class="gtiles">${out}${inside}</div>` : '';
}

/** Weather & climate on Home. */
export function glanceCard(ctx, alarm = '') {
  const tiles = weatherTiles(ctx);
  return tiles || alarm ? `<section class="card a-glance" data-key="glance"${cardHold(ctx, 'glance')}>${tiles}${alarm}</section>` : '';
}

/** What a held tile opens: where it gets its reading (Automatic, or one of Home Assistant's). Moving and hiding the card come first, above a list that can be long. */
/**
 * Outside's or Inside's Action Menu (4.1.0, as approved): its source (Automatic or a chosen one) as a page of its own, its forecast or
 * Climate page, Climate & Weather settings, Move and Hide where Home can move it (never for the Weather page's own hero, `page`), and
 * Home Assistant's details for what it shows. `sub === 'pick'`: the list of sources, as before.
 */
export function sourceSheet(ctx, which, {page = false, sub = null} = {}) {
  const {m, p} = ctx, out = which === 'out', fixed = page || !homeKind(ctx.layout?.name), chosen = out ? p.weather : p.inside;
  const {auto, groups} = sourceChoices(ctx, which), known = groups.some(g => g.items.some(x => x.id === chosen));
  const title = out ? 'Outside' : 'Inside';
  if (sub === 'pick') {
    const row = (v, ic, name, sub2, on) => `<button class="pick ${on ? 'sel' : ''}" data-act="source" data-k="${out ? 'weather' : 'inside'}" data-v="${esc(v)}" data-key="src-${esc(v)}" aria-pressed="${on}"><span class="ic">${icon(ic)}</span><span style="min-width:0"><b>${esc(name)}</b><small>${esc(sub2)}</small></span>${rowId(v.includes('.') ? v : '', p.showIds)}<span class="st">${on ? icon('check') : ''}</span></button>`;
    return `${amSubHead(out ? 'Weather source' : 'Inside source', title)}
    <div class="src-list">${row('', 'sparkle', 'Automatic', auto, !known)}${groups.map(g => `${groups.length > 1 ? `<div class="sect-t">${g.title}</div>` : ''}${g.items.map(x => row(x.id, x.ic, x.name, x.sub, x.id === chosen)).join('')}`).join('')}</div>${amFoot('')}`;
  }
  const w = out ? ctx.weather?.entity : null, c = out ? null : shownClimate(insideFor(m, p));
  const pick = known ? groups.flatMap(g => g.items).find(x => x.id === chosen) : null;
  const id = out ? w?.id : c?.id;
  const line = out ? (w ? `Weather · ${r0(w.temperature)}° · ${weatherLabel(w.state)}` : 'Weather')
    : c ? [m.rooms[c.room]?.name || c.name, `${r0(c.kind === 'temperature' ? c.value : c.current)}°`].filter(Boolean).join(' · ') : 'Inside';
  const idA = id ? `data-id="${esc(id)}"` : '';
  const controls = amRow('am-sub', out ? 'cloudsun' : 'thermo', out ? 'Weather source' : 'Inside source', {chev: true, stay: true, value: pick?.name || 'Automatic', attrs: 'data-v="pick"'})
    + (out && w ? amRow('weather', 'calendar', 'Forecast', {chev: true, stay: true, attrs: idA}) : '')
    + (!out && c ? amRow('open-climate', 'thermo', 'Open Climate', {chev: true, attrs: idA}) : '');
  // 4.1.0: an administrator gives every display of this login this display's source (Automatic too), nothing else on them.
  const every = ctx.admin && !p.locked && ((ctx.displayCount || 0) > 1 || ctx.sharedOk) ? amRow('prop-all', 'monitor', 'Source on every display', {value: pick?.name || 'Automatic', sub: ctx.sharedOk ? 'Copy to every display, on every account' : `Copy to every display signed in as ${ctx.userName || 'this user'}`, attrs: `data-prop="${out ? 'weather' : 'inside'}" data-id=""`}) : '';
  const options = amRow('set-open', 'settings', 'Climate & Weather settings', {chev: true, attrs: 'data-v="climate"'}) + every;
  const org = fixed ? '' : amRow('home-arrange', 'move', 'Move', {value: 'On Home'}) + amRow('hide-item', 'eyeoff', 'Hide', {sub: 'Show it again in Settings → Home Page', attrs: `data-sec="${HOME_CARDS}" data-id="card.glance"`});
  const more = id ? amRow('more', 'home', 'Home Assistant details', {chev: true, attrs: idA}) : '';
  return `${amHead({ic: icon(out ? 'cloudsun' : 'thermo'), iconStyle: 'background:rgba(var(--glow),.16);color:var(--accent)', title, sub: line})}
    ${amGroup('Controls', controls)}${amGroup('Device options', options)}${amGroup('Organization', org)}${amGroup('More', more)}${amFoot(id && p.showIds ? menuIdLine(id) : '')}`;
}

/** The choices for a tile, for its menu and for Settings. → {auto: what Automatic uses now, groups: [{title, items: [{id, name, sub, ic}]}]} */
export function sourceChoices({m, p}, which) {
  if (which === 'out') {
    const items = m.weather.map(w => ({id: w.id, name: w.name, ic: weatherIcon(w.state), sub: ['unavailable', 'unknown'].includes(w.state) ? 'Offline' : `${r0(w.temperature)}° · ${weatherLabel(w.state)}`}));
    return {auto: items.length ? 'Picks the one with the fullest forecast' : 'Home Assistant has no weather service yet', groups: items.length ? [{title: 'Weather services', items}] : []};
  }
  const auto = climateFor(m, p.room), all = Object.values(m.sensors || {}).filter(s => s.kind === 'temperature');
  // One PG Dash leaves out of the rooms' readings can still be chosen here; it's listed apart, by its own name, so nobody takes a freezer for the kitchen.
  const used = s => !s.left || Object.values(p.roomSensors || {}).includes(s.id), where = s => (used(s) && m.rooms[s.room]?.name) || s.fullName || s.name;
  const groups = [{title: 'Thermostats', items: m.climates.map(id => m.entities[id]).map(c => ({id: c.id, name: thermostatName(c), ic: 'thermo', sub: c.available ? `${r0(shownClimate(c).current)}° · ${setpointText(c)}` : 'Offline'}))},
    ...[['Temperature sensors', all.filter(used)], ['Other temperature sensors', all.filter(s => !used(s))]].map(([title, list]) => ({title, items: list.sort((a, b) => where(a).localeCompare(where(b)) || a.name.localeCompare(b.name)).map(s => ({id: s.id, name: where(s), ic: 'thermo', sub: `${s.available ? `${r0(s.value)}°` : 'Offline'} · ${used(s) ? s.name : m.rooms[s.room]?.name || 'No room'}`}))}))].filter(g => g.items.length);
  return {auto: auto ? `${thermostatName(auto)} now · follows the Home room` : 'No thermostat found', groups};
}

export function alertRow(i) {
  const ic = i.key.startsWith('garage') ? 'garage' : i.key.startsWith('common') ? 'bulb' : i.key.startsWith('open') ? 'door' : i.severity === 'bad' ? 'shieldalert' : 'unlock';
  const label = {lock: 'Lock', close: 'Close', turn_off: 'Turn off'}[i.action] || 'View';
  return `<div class="alert ${i.severity === 'info' ? 'ok' : i.severity}" data-key="${esc(i.key)}"><span class="ic">${icon(ic)}</span><div><b>${esc(i.title)}</b><span>${esc(i.detail)}</span></div><button class="chip" data-act="fix" data-issue="${esc(i.key)}">${label}</button></div>`;
}

export function shortcutButton(item, ctx) {
  if (!item) return '';
  const e = {...item, name: item.fullName || item.name}, b = itemBits(ctx, 'shortcuts', e.id);
  if (isFxId(item.id)) return fxButton(item, b);
  // Arranging: drag anywhere to move; the red badge removes it from this display's shortcuts.
  if (b.on) return `<div class="sc${b.cls}" ${b.attrs} data-key="sc-${esc(e.id)}-mv">${b.badge}<span class="ic">${entityIcon(e)}</span><span>${esc(e.name)}</span></div>`;
  if (!e.available) return `<button class="sc unavail" ${b.attrs} data-key="sc-${esc(e.id)}"><span class="ic">${entityIcon(e)}</span><span>${esc(e.name)}<small>Offline</small></span></button>`;
  // A sensor (item 167): read-only, its value under its name; a tap opens its Home Assistant popup, with its history.
  if (e.kind === 'reading' && !ctx.m.entities[e.id]) return `<button class="sc sc-read${e.lit ? ' on' : ''}" data-act="more" ${b.attrs} data-id="${esc(e.id)}" data-key="sc-${esc(e.id)}" aria-label="${esc(`${e.name}: ${e.text}`)}"><span class="ic">${entityIcon(e)}</span><span>${esc(e.name)}<small>${esc(e.text)}</small></span></button>`;
  // 3.7.1: its photo, as Device tiles show them on this display: round in place of the icon (Round), or behind the button (Photo).
  const pic = shortcutPic(ctx, e.id);
  return `<button class="sc ${e.on ? (e.kind === 'light' ? 'on lit' : 'on') : ''}${pic.cls}" data-act="run" ${b.attrs} data-id="${esc(e.id)}" data-key="sc-${esc(e.id)}">${pic.bg}<span class="ic">${pic.ic || entityIcon(e)}</span><span>${esc(e.name)}</span></button>`;
}

/** A Classic Home shortcut's photo (3.7.1): {cls, bg, ic}, all empty without one or with Device tiles that show none. */
export function shortcutPic(ctx, id) {
  const size = deviceTileSize(ctx.p, ctx.layout?.name), none = {cls: '', bg: '', ic: ''};
  if (size !== 'smallphoto' && size !== 'photo') return none;
  const src = tilePhotoSrc(ctx.p.tilePhotos, ctx.tilePhotos, id, ctx.hassUrl || (u => u));
  if (!src || globalThis.pgDashBadPics?.has(src)) return none;
  const img = `<img src="${esc(src)}" alt="" loading="lazy" decoding="async" onerror="(window.pgDashBadPics=window.pgDashBadPics||new Set).add(this.getAttribute('src'));var t=this.closest('.sc');if(t)t.classList.remove('sc-pic','sc-r');this.parentNode.remove()">`;
  return size === 'smallphoto' ? {cls: ' sc-r', bg: '', ic: `<i class="scph-r" aria-hidden="true">${img}</i>`} : {cls: ' sc-pic', bg: `<i class="scph" aria-hidden="true">${img}</i>`, ic: ''};
}

/** A light's effect, preset or color as a shortcut (lightfx.js): a tap applies it to that light; lit while it's the one running. */
function fxButton(fx, b) {
  // Light's name, then the setting on a line of its own, so a long name is never what cuts the setting off. Renamed, just the new name.
  const label = fx.name === fx.haName ? `<b class="fx-n">${esc(fx.haName.slice(0, -fx.value.length - 1))}</b><small class="fx-v">${esc(fx.value)}</small>` : esc(fx.name);
  const ic = `<span class="ic"${fx.h != null ? ` style="color:hsl(${fx.h},100%,${100 - fx.s / 2}%)"` : ''}>${icon(fx.kind === 'color' ? 'brush' : 'sparkles')}</span>`;
  if (b.on) return `<div class="sc${b.cls}" ${b.attrs} data-key="sc-${esc(fx.id)}-mv">${b.badge}${ic}<span class="fx-l">${label}</span></div>`;
  if (!fx.available) return `<button class="sc unavail" ${b.attrs} data-key="sc-${esc(fx.id)}">${ic}<span class="fx-l">${label}<small>Offline</small></span></button>`;
  return `<button class="sc ${fx.on ? 'on lit' : ''}" data-act="fx-run" ${b.attrs} data-id="${esc(fx.id)}" data-key="sc-${esc(fx.id)}" aria-label="${esc(fx.name)}">${ic}<span class="fx-l">${label}</span></button>`;
}

/**
 * This display's alarm sensor: the one picked in Settings; else, under Kiosk Satellite, this tablet's own
 * ("<device name> Next alarm"); else the first working next-alarm sensor in the room.
 */
export function alarmFor({m, p, states, kioskName}) {
  if (p.alarm === 'off') return null;   // Settings → Home Page → Alarm clock → Off
  if (p.alarm && states[p.alarm]) return p.alarm;
  if (kioskName) {
    const want = `${kioskName} next alarm`.toLowerCase();
    const own = Object.keys(states).find(id => /^sensor\.\w*next_alarm$/.test(id) && (states[id].attributes?.friendly_name || '').toLowerCase() === want);
    if (own) return own;
  }
  const ids = m.rooms[p.room]?.alarms || [];
  return ids.find(id => states[id] && states[id].state !== 'unavailable') || ids[0] || null;
}

/**
 * The clock card's alarm pill (3.1.0, replacing the next-alarm row): this display's next alarm clock (or the snooze), else the next
 * Home Assistant alarm for this display's person (or everyone). Empty with none coming. Its time is short: "7:00 AM" within a day.
 */
export function alarmPill(ctx) {
  const {now, use24} = ctx, at = t => (t - now < 864e5 ? timeText(new Date(t), use24) : `${usDate(new Date(t), {weekday: 'short'})} ${timeText(new Date(t), use24)}`);
  const pill = (attrs, text, label) => `<button class="chip tm-chip al-pill" ${attrs} data-key="al-pill" aria-label="${esc(label)}">${icon('bell')}<b class="num">${esc(text)}</b></button>`;
  const alarmId = ctx.p.alarm === 'off' ? null : alarmFor(ctx), alarmAt = alarmId && Date.parse(ctx.states[alarmId]?.state);
  const snoozeId = alarmId && alarmId.replace(/next_alarm$/, 'alarm_snoozed_until'), snoozedTo = snoozeId && Date.parse(ctx.states[snoozeId]?.state);
  if (snoozedTo && snoozedTo > now) return pill(`data-act="alarms" data-id="${esc(alarmId)}"`, `Snoozed to ${timeText(new Date(snoozedTo), use24)}`, `Alarm snoozed until ${timeText(new Date(snoozedTo), use24)}, ${untilText(new Date(snoozedTo), now)}`);
  if (alarmAt && alarmAt > now) return pill(`data-act="alarms" data-id="${esc(alarmId)}"`, at(alarmAt), `Next alarm ${alarmWhen(new Date(alarmAt), use24)}, ${untilText(new Date(alarmAt), now)}`);
  const ha = ctx.p.alarm === 'off' ? null : alarmsComing(ctx.alarms || [], ctx.states, +now, ctx.p.person)[0];
  return ha ? pill('data-act="alarms-open"', at(ha.at), `${ha.a.name || 'Alarm'} ${alarmWhen(new Date(ha.at), use24)}, ${untilText(new Date(ha.at), now)}`) : '';
}

/**
 * 227: does Classic Home's Time card carry the weather on this display? Its choice (`clockWeather`, off unless turned on), a weather
 * service, and a Time card that's shown: the phone has none, Mini's one row has no room (its Outside tile is beside the clock
 * already), and a hidden one gives the weather back to the Outside tile.
 */
export const heroWx = ctx => !!(ctx.p.clockWeather && ctx.weather?.entity && !['phone', 'mini'].includes(ctx.layout?.name) && (!homeKind(ctx.layout?.name) || showsCard(ctx.p, 'clock')));

/** 227: the weather on the Time card, as Tile Home's clock shows it (201): the Outside tile's sky behind it, and its reading beside the greeting and date (a corner would meet a wide time such as 12:59), a button to the forecast. */
function heroWeather(ctx) {
  const {weather} = ctx, w = weather.entity, hl = weather.hi != null ? `H ${r0(weather.hi)}° · L ${r0(weather.lo)}°` : '';
  return {sky: skyScene(w.state, skyNight(ctx.states, ctx.now)).replace('data-key="wxsky"', 'data-key="wxsky-clock"'),
    tag: `<button class="hero-wx" data-act="weather" data-id="${esc(w.id)}" data-key="hero-wx" aria-label="${esc(`Weather: ${weatherLabel(w.state)}, ${r0(w.temperature)}°${hl ? `, high ${r0(weather.hi)}°, low ${r0(weather.lo)}°` : ''}`)}">${icon(weatherIcon(w.state))}<b class="num">${r0(w.temperature)}°</b><span class="hero-wxd"><b>${esc(weatherLabel(w.state))}</b>${hl ? `<small class="num">${hl}</small>` : ''}</span></button>`};
}

function hero(ctx, issues) {
  const {now, use24} = ctx;
  const c = clockParts(now, use24);
  const bd = ctx.bday || [];   // a birthday on (core/birthday.js): the greeting, the date line's lead and the photos say so
  const wx = heroWx(ctx) ? heroWeather(ctx) : null;
  // A tap anywhere on the card that isn't one of its buttons opens Timer, Alarm and Stopwatch (3.1.0); a hold still opens its menu.
  return `<section class="card hero a-clock${wx ? ' hero-sky' : ''}" data-key="clock" data-act="clock-tools" aria-label="Clock: timer, alarm and stopwatch"${cardHold(ctx, 'clock')}>
    ${wx ? wx.sky : ''}${bd.length ? bdPhotos(bd, ctx.hassUrl) : ''}<div class="clock num">${c.time}${c.ampm ? `<small>${c.ampm}</small>` : ''}</div>
    <div class="hero-sub"><div class="hero-txt"><div class="greet">${esc(bdGreeting(bd) || greetingFor(zHour(now), primaryName(ctx)))}</div>
    <div class="date">${bdWhen(bd, now)}${usDate(now, {weekday: 'long', month: 'long', day: 'numeric'})}</div></div>${wx ? wx.tag : ''}${micButton(ctx.mic)}</div>
    ${updateNotice(ctx)}${issues.length ? `<button class="chip hero-alert" data-act="alerts">${icon('alert')}${issues.length} alert${issues.length > 1 ? 's' : ''}</button>` : ''}
    ${homeTimers(ctx, {alarm: alarmPill(ctx)})}
  </section>`;
}

/**
 * The voice assistant's microphone on this display: green while listening for the wake word, red and slashed
 * while muted, gray and slashed when PG Dash can't reach it (a tap then explains what's needed).
 */
export function micButton(mic) {
  if (!mic || mic.status === 'none') return '';
  const label = micLabel(mic), cls = micClass(mic);
  return `<button class="iconbtn vmic ${cls}" data-act="mic" data-key="vmic" aria-label="${esc(label)}" title="${esc(label)}">${icon(mic.status === 'live' ? 'mic' : 'micoff')}</button>`;
}

/** The button's color class: green listening, red muted, gray unavailable (own names: `.live` is the camera badge). */
export const micClass = mic => mic.status === 'live' ? 'mic-on' : mic.status === 'muted' ? 'mic-off' : 'mic-na';

/** This display's primary user, by first name (a display alias wins), or null for a plain greeting. */
export function primaryName({m, p, states, user, layout}) {
  // A phone is someone's own: with no person chosen, the person linked to the Home Assistant user signed in on it (issue 7).
  const id = p.person || (layout?.name === 'phone' && user?.id ? Object.keys(states || {}).find(k => k.startsWith('person.') && states[k].attributes?.user_id === user.id) : null);
  if (!id) return null;
  return p.aliases?.[id] || m.people.find(x => x.id === id)?.name || null;
}

/** What's coming up on the calendars. Collapsed, no event shows at all, only how many there are. */
export function agenda(ctx, limit = 12) {
  const {p, events, now, use24} = ctx, open = p.agendaOpen !== false, when = e => whenText(e, now, use24, p.upNextDate);
  const evs = (events || []).filter(e => e.end > now).slice(0, limit);
  const line = e => `<div class="ev" style="--c:${e.color}" data-key="ev-${esc(e.key)}"><span class="bar"></span><div><b>${esc(e.title)}</b><span>${esc(e.where || e.calendar)}</span></div><div class="when ${when(e) === 'Now' ? 'now' : ''}">${esc(when(e))}</div></div>`;
  return `<section class="card a-agenda${open ? '' : ' folded'}" style="flex:${open ? '1' : 'none'};display:flex;flex-direction:column" data-key="agenda"${cardHold(ctx, 'agenda')}>
    ${foldHead(p, 'agendaOpen', 'Calendar', {count: evs.length, counted: n => `${n} event${n === 1 ? '' : 's'}`})}
    ${open ? `<div class="agenda">${evs.length ? evs.map(line).join('') : '<div class="empty">Nothing on the calendar this week.</div>'}</div>` : ''}
  </section>`;
}

/** The family, each with their photo and whether they're home. Collapsed, the title row still says how many are. */
export function peopleCard(ctx) {
  const {p, m} = ctx, open = p.peopleOpen !== false, n = m.people.length;
  // Find (3.2.0): one popup with a Ring button for each person this login may ring.
  const find = ctx.ringFor && m.people.some(x => (r => r?.can && r.ready && r.list.length)(ctx.ringFor(x.id))) ? `<button class="chip ghost fam-find" data-act="ring-find-open" aria-label="Find a phone">${icon('phone')}Find</button>` : '';
  return `<section class="card a-people${open ? '' : ' folded'}" data-key="people"${cardHold(ctx, 'people')}>${foldHead(p, 'peopleOpen', 'Family', {sub: `${m.people.filter(x => x.home).length} of ${n} home`, keep: true, extra: find})}${open ? `<div class="people" style="--n:${n}">${m.people.map(x => avatar(x, ctx.hassUrl, 'person')).join('')}</div>` : ''}</section>`;
}

/**
 * A person's photo (or initial) in a ring: green at Home, blue Away, red with a grayed photo when their phone is
 * confirmed offline, gray when its status is unknown (the corner dot then still shows Home or Away).
 * `act` makes it a button that opens their panel.
 */
export function avatar(x, hassUrl, act = null, cls = '') {
  const place = x.state === 'home' ? 'home' : x.where ? 'away' : 'none';
  const photo = `<span class="ph"${x.picture ? ` style="background-image:url('${esc(hassUrl(x.picture))}'),linear-gradient(140deg,var(--c),#333)"` : ''}>${x.picture ? '' : esc(x.name[0] || '?')}</span><i class="dot-${place}"></i>`;
  const attrs = `class="av ring-${x.ring}${cls ? ` ${cls}` : ''}" style="--c:${colorFor(x.id)}"`;
  const label = `${x.name}: ${x.label}`;
  return act ? `<button ${attrs} data-act="${act}" data-id="${esc(x.id)}" data-key="av-${esc(x.id)}" aria-label="${esc(label)}" title="${esc(label)}">${photo}</button>`
    : `<span ${attrs} role="img" aria-label="${esc(label)}">${photo}</span>`;
}

const PALETTE = ['#3fae7a', '#b07ad6', '#4a9eff', '#f2994a', '#e0679b', '#8a93a6', '#2bb6c4', '#d4b13f'];
export function colorFor(id) { let h = 0; for (const ch of String(id)) h = (h * 31 + ch.charCodeAt(0)) >>> 0; return PALETTE[h % PALETTE.length]; }

/** Is Around the house on this display's Home? Its lines come from Security, Rooms and Media; with all three off there's nothing to show. (Its settings keep the name it had before the two cards became one: Status.) */
export const showsStatus = p => p.statusCard !== false && ['security', 'rooms', 'media'].some(k => hasService(p, k));
/** Is this card on Home here? Any of them can be hidden, except where the layout is fixed. */
export const showsCard = (p, id) => (id === 'status' ? showsStatus(p) : !isHidden(p, HOME_CARDS, `card.${id}`));
/** With no Home room, the room card has only this display's players left to show when Around the house is a card of its own. */
const houseOnHome = ({m, p, layout}) => !m.rooms[p.room] && !homeSpace({m, p}) && !!homeKind(layout?.name) && showsStatus(p);
/**
 * Speakers & TVs as a card of their own (2.42.0): where Home's cards are arranged. Hidden, they go back in the room card. A phone (3.1.0)
 * keeps them in its Custom Home room's card, as before; without one, they're a card of their own.
 */
export const mediaApart = ({m, p, layout}) => !!homeKind(layout?.name) && showsCard(p, 'media') && (layout?.name !== 'phone' || !homeSpace({m, p}));
/** The camera on Home (2.42.0): the one chosen, or the first Security shows. */
export function homeCamId({m, p}) {
  if (m.entities[p.homeCamera]?.kind === 'camera') return p.homeCamera;
  return arranged(p, 'cameras', m.cameras.filter(id => m.entities[id]?.available))[0] || null;
}
/** The room Home's room card shows: the Home room, or this display's Custom Home room once it has a name or a device. */
export const homeRoomId = ({m, p}) => (m.rooms[p.room] ? p.room : (s => (s ? spaceKey(s) : null))(homeSpace({m, p})));
/** Does this card have anything to show? Weather & climate needs either one, or a phone's next alarm. Up next needs the Calendar page and a calendar, People needs people. */
export function hasCard(ctx, id) {
  const {m, p, layout, states, energy} = ctx;
  if (isHaCard(id)) return !!homeKind(layout?.name) && !!haCardOf(p, id) && !haCardOf(p, id).page;   // one of Home's Home Assistant cards (item 229)
  switch (id) {
    case 'energy': return !!homeKind(layout?.name) && !!energyParts(p, energy?.rates, states);
    case 'agenda': return hasService(p, 'calendar') && m.calendars.length > 0;
    case 'people': return m.people.length > 0;
    case 'glance': return m.weather.length > 0 || !!insideFor(m, p) || layout?.name === 'phone';
    case 'shades': return homeShadeIds({m, p, layout}).length > 0;
    // Speakers & TVs: this display's players, or the Add box while it has none (unless that was hidden). A phone (3.1.0): only the players it chose, no Add box.
    case 'media': if (layout?.name === 'phone') return !homeSpace({m, p}) && (h => !h.auto && h.ids.length > 0)(homePlayers({m, p}));   // not whether it's shown: a hidden one is offered in Add a card
      return !!homeKind(layout?.name) && (homePlayers({m, p}).ids.length > 0 || (p.mediaAdd !== false && (m.mediaAll || m.players).length > 0));
    case 'camera': return !!homeKind(layout?.name) && !!homeCamId({m, p});
    case 'hacards': return false;   // the marker for where a new Home Assistant card goes (homelayout.js): nothing to draw
    case 'chores': return !!homeKind(layout?.name) && hasService(p, 'tasks') && !!choresListId(m, p);
    case 'todo': return !!homeKind(layout?.name) && hasService(p, 'tasks') && familyListIds(m, p).length > 0;
    case 'sports': return !!homeKind(layout?.name) && shownGames(states, p, ctx.now || new Date()).length > 0;
    case 'room':
      if (layout?.name === 'phone') return !!homeSpace({m, p});
      // With no Home room, the room card held only the players: on their own card, there's nothing left for it.
      if (houseOnHome({m, p, layout})) return m.players.length > 0 && !mediaApart({m, p, layout});
      return true;
    default: return true;
  }
}
/**
 * The Home room's shades, blinds and drapes when they're a card of their own (since 2.36.0): a real Home room, a layout that
 * arranges Home's cards, and the card not hidden. Otherwise they stay in the room card with the lights, as before.
 */
export function homeShadeIds({m, p, layout}) {
  if (!m.rooms[p.room] || layout?.name === 'phone' || !homeKind(layout?.name)) return [];
  return roomDeviceIds({m, p}, p.room).filter(id => m.entities[id]?.kind === 'cover' && !m.entities[id].access);
}
const shadesApart = ctx => homeShadeIds(ctx).length > 0 && showsCard(ctx.p, 'shades');
/** Home with every card hidden. */
export const emptyHome = () => `<div class="view" data-key="home-empty"><div class="empty">Every card is hidden from Home. ${settingsLink('home', 'Home Page')}</div></div>`;

/**
 * Around the house: what needs attention (or that all is secure), the lights that are on and what's playing. Each line opens its page.
 * Collapsed, only its title, how many things need attention and the chevron show. `max` limits the list where there's little room.
 */
export function statusCard(ctx, max = Infinity) {
  const {m, p} = ctx, open = p.statusOpen !== false, secure = hasService(p, 'security'), issues = secure ? homeIssueList(ctx) : [];
  const E = Object.values(m.entities), home = m.people.filter(x => x.home).length;
  const locks = E.filter(e => e.kind === 'lock').length, garages = E.filter(e => e.kind === 'cover' && e.deviceClass === 'garage').length;
  const moving = secure ? lockSettling(m) : '', quiet = secure ? secureWord(ctx, moving || 'All secure') : null, okText = quiet?.title || moving || 'All secure';   // 257
  const summary = quiet ? quiet.detail : [locks ? (moving ? `A lock is ${moving.toLowerCase().replace('…', '')}` : 'Doors locked') : '', garages ? `garage${garages > 1 ? 's' : ''} closed` : ''].filter(Boolean).join(' · ') || 'Nothing needs attention';
  // Unlocked locks and open garage doors are one Locks & garage line (3.1.0); the rest (offline, jammed, open too long, smoke…) a row each.
  const folded = secure ? new Set(secureOn(ctx).map(e => e.id)) : new Set(), ignored = new Set(p.secureIgnored || []);
  const rows = issues.filter(i => !((i.action === 'lock' || i.action === 'close') && (folded.has(i.entities[0]) || ignored.has(i.entities[0]))));
  const sec = secure ? secureLine(ctx) : '', al = alertsLine(ctx);
  // Where room is short (a phone), every alarm and offline device keeps its row; past `max`, the rest are one line that opens Needs attention (217).
  const bad = rows.filter(i => i.severity === 'bad'), fit = rows.length <= max, shown = fit ? rows : bad.length >= max ? bad : [...bad, ...rows.filter(i => i.severity !== 'bad')].slice(0, max - 1);
  const more = rows.filter(i => !shown.includes(i)), moreLine = more.length ? houseRow('security', 'shieldalert', `${more.length} more need${more.length === 1 ? 's' : ''} attention`, `${more.slice(0, 2).map(i => i.title).join(', ')}${more.length > 2 ? ` +${more.length - 2}` : ''}`, 'warn', {act: 'data-act="alerts"', key: 'ph-row-attention'}) : '';
  // Alerts (217) sit beside All secure: a line of their own under it, never in its place.
  const body = () => (rows.length ? `<div class="status">${shown.map(alertRow).join('')}</div>`
    : secure && !sec && p.allSecure === 'row' ? `<div class="ph-rows">${houseRow('security', 'shield', okText, summary, 'ph-ok')}</div>` : '') + (sec || moreLine || al ? `<div class="ph-rows">${moreLine}${sec}${al}</div>` : '') + houseRows(ctx);
  // Nothing needs attention: All secure is a chip in the title line (2.15.8) unless Settings → Security asks for its own row. It opens Security.
  const ok = secure && !rows.length && !sec && p.allSecure !== 'row' ? `<button class="st-ok" data-act="nav" data-v="security" data-key="st-ok" aria-label="${okText}: ${esc(summary)}. Open Security" title="${esc(summary)}">${icon('shield')}<span>${okText}</span></button>` : '';
  return `<section class="card a-status ph-attn${open ? '' : ' folded'}" data-key="status"${cardHold(ctx, 'status')}>${foldHead(p, 'statusOpen', 'Around the house', {sub: m.people.length ? `${home} home` : '', count: rows.length + secureOn(ctx).length, extra: ok})}${open ? body() : ''}</section>`;
}

/** Shortcuts. With none, one wide Add button; after that, more are added from the menu that holding the card (or a shortcut) opens, or from Add in the title row while they're being arranged (there, because the end of a long list is out of sight). */
export function shortcutsCard(ctx) {
  const {m, p} = ctx, edit = ctx.arrange === 'shortcuts';
  const items = p.shortcuts.map(id => shortcutItem(m, id)).filter(Boolean);
  const folds = items.length && !edit && homeKind(ctx.layout?.name), open = !folds || p.shortcutsOpen !== false;   // a fixed layout has nothing to give the space to
  const paged = ctx.layout?.name === 'phone' && !edit && items.length > PHONE_SC_PAGE;   // arranging shows them all, to drag between
  const add = `<button class="sc add first" data-act="add-sc" data-key="sc-add" aria-label="Add favorites"><span>Add</span>${icon('plus')}</button>`;
  return `<section class="card sc-card a-sc${edit ? ' editing' : ''}${open ? '' : ' folded'}${items.length ? '' : ' none'}" style="flex:${open && items.length ? '1' : 'none'}" data-key="sc"${cardHold(ctx, 'sc')}>
    ${folds ? foldHead(p, 'shortcutsOpen', 'Favorites', {count: items.length, counted: n => `${n} favorite${n === 1 ? '' : 's'}`}) : `<div class="card-h"><h3>Favorites</h3>${edit && items.length ? `<span class="end"><button class="chip sc-more" data-act="add-sc" aria-label="Add more favorites">Add${icon('plus')}</button></span>` : ''}</div>`}
    ${!open ? '' : paged ? scPages(ctx, items) : `<div class="shortcuts" ${sectionAttr('shortcuts')}>${items.length ? items.map(e => shortcutButton(e, ctx)).join('') : add}</div>`}
    ${edit ? '' : haAway(ctx)}
  </section>`;
}
/**
 * Compact and Mini have no room for Home Assistant cards (GitHub #55): rather than lose them without a word, the Shortcuts card ends
 * with a button saying how many aren't shown here, which opens them in a popup (item 170). A tall Compact shows them instead.
 */
export function haAway(ctx) {
  const {p, layout} = ctx, name = {compact: 'Compact', mini: 'Mini'}[layout?.name], n = name && !compactHa(ctx) ? homeHaShown(p).length : 0;
  return n ? (t => `<button class="ha-away" data-act="ha-away" data-key="ha-away" aria-label="${t}. Show them" title="${t}">${icon('grid')}<span>${n} Home Assistant card${n === 1 ? '' : 's'}</span><b>Show</b>${icon('chev')}</button>`)(`${n} Home Assistant card${n === 1 ? '' : 's'} not shown in ${name}`) : '';
}

/** The height from which Compact has room for Home Assistant cards under the room's devices (item 170): a desktop window, not a wall tablet. */
export const COMPACT_HA_MIN_H = 850;
/** Does Compact draw Home's Home Assistant cards under the room card? Only when it's this tall, and the cards aren't hidden from Home. */
export const compactHa = ({p, layout}) => layout?.name === 'compact' && (layout.height || 0) >= COMPACT_HA_MIN_H && homeHaShown(p).length > 0;

/** How many shortcuts a phone's Home shows at once: three rows of two. */
export const PHONE_SC_PAGE = 6;
/**
 * A phone's shortcuts past six (3.7.4): pages of six, side by side, swiped like a phone's home screen, with a dot for each page under
 * them. The page in view is kept across redraws (ctx.scPage); a scroll listener in index.js moves the dots as the pages slide.
 */
function scPages(ctx, items) {
  const pages = [];
  for (let i = 0; i < items.length; i += PHONE_SC_PAGE) pages.push(items.slice(i, i + PHONE_SC_PAGE));
  const at = Math.min(ctx.scPage || 0, pages.length - 1);
  return `<div class="sc-pages" data-sc-pages data-key="sc-pages">${pages.map((pg, i) => `<div class="shortcuts sc-page" ${sectionAttr('shortcuts')} role="group" aria-label="Favorites, page ${i + 1} of ${pages.length}" data-key="sc-pg-${i}">${pg.map(e => shortcutButton(e, ctx)).join('')}</div>`).join('')}</div>
    <div class="sc-dots" data-key="sc-dots">${pages.map((_, i) => `<button class="sc-dot" data-act="sc-page" data-v="${i}" aria-label="Page ${i + 1} of ${pages.length}"${i === at ? ' aria-current="true"' : ''}></button>`).join('')}</div>`;
}

const ENERGY_LABEL = {grid: ['Grid', 'plug'], solar: ['Solar', 'sun'], battery: ['Battery', 'battery']};
/**
 * Energy: the power in use now, what the grid, solar panels and batteries each give where there's more than one, and a
 * graph of the last hours (a plain line, drawn once per load, nothing moving). Tap the number for Home Assistant's own panel.
 */
export function energyCard(ctx) {
  const {p, states} = ctx, parts = energyParts(p, ctx.energy?.rates, states) || [], now = energyNow(parts, states), h = ctx.energy?.hist;
  const pts = h?.key === parts.map(r => r.id).join() ? h.points : null, g = pts && sparkPath(pts, 300, 56);
  const kinds = [...Object.keys(now.by), ...now.missing].filter(k => ENERGY_LABEL[k]), main = parts.find(r => r.kind === 'grid') || parts[0];
  // A kind that isn't reporting stays in the list as "–", so the missing part is plain to see.
  const level = batteryLevel(ctx.energy?.rates, states);
  const split = kinds.length > 1 ? `<div class="en-by">${kinds.map(k => `<span>${icon(ENERGY_LABEL[k][1])}${ENERGY_LABEL[k][0]}${k === 'battery' && level != null ? ` ${level}%` : ''} <b class="num">${now.missing.includes(k) ? '–' : powerText(now.by[k])}</b></span>`).join('')}</div>` : '';
  const gone = now.missing.filter(k => ENERGY_LABEL[k]).map(k => ENERGY_LABEL[k][0]);
  const [num, unit] = powerText(now.use).split(' ');
  const graph = g?.line ? `<div class="en-plot"><svg class="en-graph" viewBox="0 0 300 56" preserveAspectRatio="none" aria-hidden="true"><path class="en-area" d="${g.area}"/><path class="en-line" d="${g.line}"/></svg>
    <div class="en-axis"><span>${ENERGY_HOURS} h</span><span>Peak ${powerText(g.hi)}</span><span>Now</span></div></div>` : '';
  const open = p.energyOpen !== false, sub = now.use == null ? (gone.length && gone.length < kinds.length ? `${gone.join(' and ')} not reporting` : 'Not reporting') : !open ? `${powerText(now.use)} now` : kinds.length > 1 || p.energy === 'auto' ? 'House using now' : 'Now';
  return `<section class="card a-energy${open ? '' : ' folded'}" data-key="energy"${cardHold(ctx, 'energy')}>${foldHead(p, 'energyOpen', 'Energy', {sub, keep: true})}
    ${open ? `<div class="en-body"><div class="en-left"><button class="en-now" data-act="more" data-id="${esc(main?.id || '')}" aria-label="Energy: ${esc(powerText(now.use))}. Open in Home Assistant"><b class="num">${num}</b>${unit ? `<span>${unit}</span>` : ''}</button>${split}</div>${graph}</div>` : ''}</section>`;
}

/** Shades on Home: the Home room's shades, with Open and Close for all of them. Same tiles and section as in the room card, so their order and hiding carry over. */
export function shadesCard(ctx) {
  const {m, p} = ctx, rid = p.room, sec = `room:${rid}`, es = homeShadeIds(ctx).map(id => m.entities[id]), [, name] = pageEntry('covers', p);
  const n = es.filter(e => e.available && (e.state === 'open' || e.state === 'opening' || (e.position ?? 0) > 0)).length, live = es.length > 1 && es.some(e => e.available) && !ctx.arrange;   // one shade: its tile does it
  const chip = (v, ic, label) => `<button class="iconbtn sm" data-act="shades-room" data-room="${esc(rid)}" data-v="${v}" title="${label} every one" aria-label="${label} every one">${icon(ic)}</button>`;
  const open = p.shadesOpen !== false, sub = es.length < 2 ? (n ? 'Open' : 'Closed') : n ? `${n} of ${es.length} open` : 'All closed';
  return `<section class="card a-shades${open ? '' : ' folded'}" data-key="shades"${cardHold(ctx, 'shades')}>${foldHead(p, 'shadesOpen', esc(name), {sub, keep: true, extra: live ? `<span class="end">${chip('open', 'up', 'Open')}${chip('close', 'down', 'Close')}</span>` : ''})}
    ${open ? (dt => `<div class="tiles${dt.cls}${ctx.arrange === sec ? ' arranging' : ''}" ${sectionAttr(sec)} style="grid-template-columns:repeat(${es.length > 4 ? 3 : 2},1fr)">${es.map(e => coverTile(e, itemBits(ctx, sec, e.id), dt.photo(e.id))).join('')}</div>`)(deviceTiles(ctx)) : ''}</section>`;
}

/**
 * Speakers & TVs on Home (2.42.0): this display's players as a card of their own, which moves, folds and hides like the
 * others. The same rows as in the room card, so their order and choices carry over. With two or more playing, Pause all.
 * A phone (3.10.0) has no + in the title: holding the card offers Add a media player instead.
 */
export function mediaCard(ctx) {
  const {m, p} = ctx, {ids} = homePlayers(ctx), es = ids.map(id => m.entities[id]).filter(Boolean), open = p.mediaOpen !== false;
  const playing = es.filter(e => e.state === 'playing');
  const sub = playing.length > 1 ? `${playing.length} playing` : playing.length ? `Playing on ${playing[0].name}` : es.length ? 'Nothing playing' : '';
  const btns = ctx.arrange ? '' : (playing.length > 1 ? `<button class="iconbtn sm" data-act="media-pause-all" title="Pause all" aria-label="Pause all">${icon('pause')}</button>` : '')
    + (open && es.length && es.length < MAX_HOME_PLAYERS && ctx.layout?.name !== 'phone' ? `<button class="iconbtn sm" data-act="home-add" title="Add a speaker or TV" aria-label="Add a speaker or TV">${icon('plus')}</button>` : '');
  return `<section class="card a-media${open ? '' : ' folded'}" data-key="media"${cardHold(ctx, 'media')}>${foldHead(p, 'mediaOpen', 'Media', {sub, keep: true, extra: btns ? `<span class="end">${btns}</span>` : ''})}${open ? homeMedia(ctx, false) : ''}</section>`;
}

/** The menu rows a camera on Home adds: watch it, live or snapshot (the same setting as on Security), and another camera. */
function camMenuRows(ctx, row) {
  const {m, p} = ctx, id = homeCamId(ctx), live = (p.liveCameras || []).includes(id);
  if (!id) return '';
  return row(`data-act="cam-open" data-id="${esc(id)}"`, 'camera', 'Watch live video', 'Large, with its status')
    + menuSwitch('cam-live', 'camera', 'Live view', 'Moving picture on Home and Security · off shows a snapshot', live, `data-id="${esc(id)}"`)
    + (m.cameras.filter(c => m.entities[c]).length > 1 ? row('data-act="home-cam-open"', 'swap', 'Change camera', esc(itemName(m, id))) : '');
}

/**
 * A camera on Home (2.42.0): the camera chosen in Settings → Home Page (or the first on Security), as on Security: a
 * snapshot that refreshes every 10 seconds, or live where Live view is on. Tap for its live video, full screen.
 */
export function cameraCard(ctx) {
  const {m, p} = ctx, id = homeCamId(ctx), e = m.entities[id], open = p.cameraOpen !== false;
  const live = (p.liveCameras || []).includes(id) && e.available;
  const src = e.picture && e.available ? `${ctx.hassUrl(e.picture)}${e.picture.includes('?') ? '&' : '?'}t=${ctx.camTick || 0}` : '';
  const sub = !e.available ? 'Offline' : live ? 'Live' : 'Snapshot';
  return `<section class="card a-camera${open ? '' : ' folded'}" data-key="camera"${cardHold(ctx, 'camera')}>${foldHead(p, 'cameraOpen', esc(itemName(m, id)), {sub, keep: true})}
    ${open ? `<button class="cam hcam" data-act="cam-open" data-id="${esc(id)}"${ctx.arrange ? '' : ` data-hold="${esc(id)}" data-sec="home-camera"`} data-key="hcam-${esc(id)}" aria-label="${esc(itemName(m, id))}: watch live video">
      <span class="nofeed">${icon('camera')}</span>${src ? `<img class="feed" src="${esc(src)}" alt="" onerror="this.style.visibility='hidden'" onload="this.style.visibility=''">` : ''}
      ${live ? `<span class="cam-stream" data-camera-stream="${esc(id)}" data-keep></span><span class="ts live"><i></i>LIVE</span>` : ''}</button>` : ''}</section>`;
}

/** A team's badge: its logo, or a dot in its own color where logos are off, it has none, or it doesn't load. Its short name is beside it either way. */
function teamBadge(t, logos) {
  const c = t.color ? ` style="--c:${esc(t.color)}"` : '';
  return logos && t.logo ? `<span class="sp-logo"${c}><img src="${esc(t.logo)}" alt="" loading="lazy" onerror="this.parentNode.classList.add('none')"></span>` : `<span class="sp-logo none"${c}></span>`;
}
/** One game: your team first, then the score or when it starts, then the other team. Tap for the game's details (src/ui/sports.js, 2.48.0). */
function gameRow(g, ctx) {
  if (g.kind === 'show') {   // a wrestling promotion's next show (2.49.0): its logo and name, then when the bell rings
    const st = gameStatus(g, ctx.now || new Date(), {use24: ctx.use24}), who = ctx.p.aliases?.[g.id] || g.team.name;
    return `<button class="sp-row wr-row${g.state === 'IN' ? ' sp-now' : ''}" data-act="team-open" data-id="${esc(g.id)}" data-key="sp-${esc(g.id)}" aria-label="${esc(`${who}: ${g.show.name}. ${st}`)}">
    <span class="sp-line wr-line"><span class="sp-side">${teamBadge(wrestlingMark(g), ctx.p.sportsLogos !== false)}<b>${esc(g.show.name)}</b></span></span>
    <span class="sp-st">${g.state === 'IN' ? '<i class="sp-dot"></i>' : ''}${esc(st)}<em>${esc(who)}</em></span></button>`;
  }
  const logos = ctx.p.sportsLogos !== false, scored = (g.state === 'IN' || g.state === 'POST') && g.team.score != null && g.opp.score != null;
  const side = (t, other) => `<span class="sp-side${g.state === 'POST' && other.winner && !t.winner ? ' lost' : ''}">${teamBadge(t, logos)}<b>${esc(t.abbr)}</b></span>`;
  const mid = scored ? `<b class="sp-score num"><span>${g.team.score}</span><i>–</i><span>${g.opp.score}</span></b>` : `<span class="sp-vs">${g.state === 'BYE' ? '' : g.home ? 'vs' : 'at'}</span>`;
  const status = gameStatus(g, ctx.now || new Date(), {use24: ctx.use24}), extra = g.state === 'PRE' && g.tv ? ` · ${g.tv}` : '';
  const label = `${g.team.name || g.team.abbr} ${scored ? `${g.team.score}, ${g.opp.name || g.opp.abbr} ${g.opp.score}` : `${g.home ? 'vs' : 'at'} ${g.opp.name || g.opp.abbr}`}. ${status}`;
  return `<button class="sp-row${g.state === 'IN' ? ' sp-now' : ''}" data-act="team-open" data-id="${esc(g.id)}" data-key="sp-${esc(g.id)}" aria-label="${esc(label)}">
    <span class="sp-line">${side(g.team, g.opp)}${g.state === 'BYE' ? '' : mid}${g.state === 'BYE' ? '' : side(g.opp, g.team)}</span>
    <span class="sp-st">${g.state === 'IN' ? '<i class="sp-dot"></i>' : ''}${esc(status + extra)}${g.league ? `<em>${esc(g.league)}</em>` : ''}</span></button>`;
}
/**
 * Sports scores (2.42.0): your teams' games from the TeamTracker integration, which PG Dash only reads. Games on now come
 * first, with a red dot, then the next to start and the latest results. Collapsed, a game that's on keeps its score in view.
 */
export function sportsCard(ctx) {
  const {p} = ctx, games = shownGames(ctx.states, p, ctx.now || new Date()), open = p.sportsOpen !== false, on = games.filter(g => g.state === 'IN');
  const top = on[0], sub = top && top.team.score != null ? `${top.team.abbr} ${top.team.score}–${top.opp.score} ${top.opp.abbr}` : on.length ? 'On now' : games[0]?.state === 'PRE' ? `Next: ${gameStatus(games[0], ctx.now || new Date(), {use24: ctx.use24})}` : 'Latest results';
  return `<section class="card a-sports${open ? '' : ' folded'}" data-key="sports"${cardHold(ctx, 'sports')}>${foldHead(p, 'sportsOpen', 'Sports', {sub: open && on.length ? `${on.length} on now` : sub, keep: true})}
    ${open ? `<div class="sp-list">${games.map(g => gameRow(g, ctx)).join('')}</div>` : ''}</section>`;
}

export function renderHome(ctx) {
  const {m, p} = ctx;
  const issues = hasService(p, 'security') ? homeIssueList(ctx) : [];
  // The Home room's players stay on Home even with the Media page off: that page is what reaches other rooms' players.
  const kind = homeKind(ctx.layout?.name);
  if (kind && ctx.arrange === 'home-cards') return arrangeHome(ctx, kind);
  const shows = id => hasCard(ctx, id) && (kind ? showsCard(p, id) : id !== 'status' || showsStatus(p));
  if (kind && !homeCards(kind, p).some(shows)) return emptyHome();
  const cards = {clock: () => hero(ctx, issues), glance: () => glanceCard(ctx), agenda: () => agenda(ctx), people: () => peopleCard(ctx), room: () => (homeRoomId(ctx) ? roomSection(ctx) : houseSection(ctx)), status: () => statusCard(ctx), energy: () => energyCard(ctx), shades: () => shadesCard(ctx), media: () => mediaCard(ctx), camera: () => cameraCard(ctx), sports: () => sportsCard(ctx), chores: () => ctx.homeFam?.(ctx, 'chores') || '', todo: () => ctx.homeFam?.(ctx, 'todo') || '', sc: () => shortcutsCard(ctx)};
  // A tall Compact (item 170): the room card takes the height its devices need, and Home's Home Assistant cards fill the rest of its column.
  const cmpHa = compactHa(ctx), card = id => (cmpHa && id === 'room' ? `<div class="cmp-left" data-key="cmp-left">${cards.room()}${haCardsHome(ctx)}</div>` : isHaCard(id) ? haCardHome(ctx, id) : cards[id]());
  const draw = ids => ids.filter(shows).map(card).join('');
  if (kind === 'portrait') return `<div class="home view" data-key="home" style='grid-template-areas:${homeAreas(homeArrangement(p, kind).filter(shows))}'><div class="col">${draw(homeArrangement(p, kind))}</div></div>`;
  // Short landscape screens place the same cards by grid area, so the order here doesn't matter to them.
  const cols = homeArrangement(p, 'wide').map(c => c.filter(shows)), own = kind === 'wide' && (homeMoved(p, 'wide') || cols.some(c => !c.length));
  return `<div class="home view${own ? ' own' : ''}${cmpHa ? ' cmp-ha' : ''}" data-key="home"${own ? ` style="grid-template-columns:${homeColumns(cols)}"` : ''}>
    ${cols.filter(c => !own || c.length).map(c => `<div class="col">${draw(c)}</div>`).join('\n    ')}
  </div>`;
}

/** What a Home card is called in its menu and while arranging; the room card goes by its room. */
export function homeCardName({m, p, layout}, id) { return isHaCard(id) ? (c => (c ? haCardName(c, haConfig(c.yaml).config) : 'Home Assistant card'))(haCardOf(p, id)) : id === 'shades' ? pageEntry('covers', p)[1] : id === 'camera' ? (c => (c ? itemName(m, c) : 'Camera'))(homeCamId({m, p})) : id === 'room' ? m.rooms[p.room]?.name || (homeSpace({m, p}) ? roomOf({m, p}, homeRoomId({m, p})).name : '') || (houseOnHome({m, p, layout}) ? 'Media' : 'Around the house') : HOME_CARD_INFO[id][0]; }

/**
 * Arranging Home: every card as a small block of the same size, in the display's columns (or one list), so they swap cleanly
 * whatever they hold. index.js reads the order back from here when one is dropped.
 */
export function arrangeHome(ctx, kind) {
  const {p} = ctx, saved = homeArrangement(p, kind), cols = kind === 'wide' ? saved : [saved];
  const block = id => `<div class="hcard wiggle" data-move="card.${id}" data-key="hc-${id}"><span class="rm" data-act="hide-item" data-sec="${HOME_CARDS}" data-id="card.${id}" role="button" aria-label="Hide ${esc(homeCardName(ctx, id))}">${icon('minus')}</span><span class="ic">${icon(isHaCard(id) ? 'layout' : HOME_CARD_INFO[id][1])}</span><b>${esc(homeCardName(ctx, id))}</b><span class="gp">${icon('grip')}</span></div>`;
  return `<div class="view homearr" data-key="home-arr"><div class="page-h"><h1>Arrange Home</h1><span class="sub">${kind === 'wide' ? 'Drag a card to any column' : 'Drag the cards into order'}</span>${homeMoved(p, kind) ? `<span class="end"><button class="chip" data-act="home-reset">${icon('refresh')}Standard layout</button></span>` : ''}</div>
    <div class="hcols" data-cards data-n="${cols.length}">${cols.map((c, i) => `<div class="hcol" data-section="home-cards" data-key="hcol-${i}">${c.filter(id => hasCard(ctx, id) && showsCard(p, id)).map(block).join('')}</div>`).join('')}</div></div>`;
}

/** The menu for Home's "Add a speaker or TV" box, held: add one, or hide the box so the room's devices get its space. */
export function addBoxSheet() {
  const row = (attrs, ic, label, sub) => `<button class="gn" ${attrs}><span class="st" style="background:var(--track)">${icon(ic)}</span>${label}<span>${sub}</span></button>`;
  return `<div class="sheet-h"><span class="iconbtn" style="background:rgba(var(--glow),.2);color:var(--accent)">${icon('music')}</span><div><h2>Add a speaker or TV</h2><span>Box on Home</span></div><span class="end"><button class="iconbtn" data-act="close-sheet" aria-label="Close">${icon('x')}</button></span></div>
    <div class="actions-list">
      ${row('data-act="home-add"', 'plus', 'Add a speaker or TV', 'Show its controls on Home')}
      ${row('data-act="media-add-hide"', 'eyeoff', 'Hide this box', 'More room for the lights and shades · show it again in Settings → Home Page')}
    </div>`;
}

/**
 * The room card's Device tiles (202; Small and Large since 5.1.2), for this room on this display: Auto follows Settings → Rooms, Small
 * is a room panel's small tile in more columns, Large is Home's tile as before. Saved as 'compact' and 'standard', as since 4.0.
 * The Action Menu's own segmented control, above its rows (inside the row list it was lost when the menu was tidied, 4.1.0 to 5.1.1).
 */
function roomTileSeg(ctx) {
  const ts = ctx.p.roomTileSize?.[homeRoomId(ctx)] || '';
  return amSeg('Device tiles on this display', [['', 'Auto'], ['compact', 'Small'], ['standard', 'Large']].map(([v, l]) => ['room-tsize', `data-v="${v}"`, l, ts === v]));
}
/** The menu for a Home card that was held. */
export function homeCardSheet(ctx, id) {
  const {p} = ctx, fixed = !homeKind(ctx.layout?.name), n = p.shortcuts.filter(x => shortcutItem(ctx.m, x)).length, foldable = {status: 'statusOpen', agenda: 'agendaOpen', sc: n ? 'shortcutsOpen' : null, people: 'peopleOpen', energy: 'energyOpen', shades: 'shadesOpen', media: 'mediaOpen', camera: 'cameraOpen', sports: 'sportsOpen', room: homeRoomId(ctx) ? (fixed ? null : 'roomOpen') : houseOnHome(ctx) ? null : 'houseOpen'}[id], space = id === 'room' && !ctx.m.rooms[p.room];
  const row = (attrs, ic, label, sub) => `<button class="gn" ${attrs}><span class="st" style="background:var(--track)">${icon(ic)}</span>${label}<span>${sub}</span></button>`;
  return `<div class="sheet-h"><span class="iconbtn" style="background:rgba(var(--glow),.2);color:var(--accent)">${icon(HOME_CARD_INFO[id][1])}</span><div><h2>${esc(homeCardName(ctx, id))}</h2><span>Card on Home</span></div><span class="end"><button class="iconbtn" data-act="close-sheet" aria-label="Close">${icon('x')}</button></span></div>
    ${id === 'room' ? roomTileSeg(ctx) : ''}
    <div class="actions-list">
      ${id === 'sc' ? row('data-act="add-sc"', 'plus', n ? 'Add more favorites' : 'Add favorites', 'Scripts, scenes, lights & more') : ''}
      ${id === 'sc' && n ? row('data-act="move" data-sec="shortcuts"', 'grid', 'Move favorites', 'In the card · or remove them') : ''}
      ${id === 'sc' && ctx.admin && !p.locked && (ctx.displayCount || 0) > 1 ? row('data-act="fav-scope"', 'star', 'Favorites on every display', 'Choose one favorite to add to or remove from them') : ''}
      ${space ? row('data-act="space-add"', 'plus', 'Add devices', 'Lights, locks, doors & more, from any room') : ''}
      ${space ? row('data-act="space-rename"', 'pencil', p.spaces?.[0]?.name.trim() ? 'Rename' : 'Name this card', esc(p.spaces?.[0]?.name.trim() || 'What should this be called?')) : ''}
      ${id === 'media' ? (ctx.layout?.name === 'phone' && homePlayers(ctx).ids.length < MAX_HOME_PLAYERS ? row('data-act="home-add"', 'plus', 'Add a Media Player', 'Show another on this display’s Home') : row('data-act="home-add"', 'plus', 'Choose Media Players', 'Which ones this display’s Home shows')) : ''}
      ${id === 'media' && homePlayers(ctx).ids.length > 1 ? row('data-act="move" data-sec="home-media"', 'grid', 'Move Media Players', 'In the card · or remove them') : ''}
      ${id === 'camera' ? camMenuRows(ctx, row) : ''}
      ${id === 'sports' && hasService(p, 'sports') ? row('data-act="nav" data-v="sports"', 'trophy', 'Open the Sports page', 'Every team, live scores and the schedule') : ''}
      ${id === 'sports' ? row('data-act="set-open" data-v="sports"', 'settings', 'Choose teams', 'Which TeamTracker teams show here') : ''}
      ${id === 'chores' ? choresMineSwitch(ctx) : ''}
      ${id === 'clock' && ctx.weather?.entity ? menuSwitch('set', 'cloudsun', 'Weather on the clock', 'Its sky and the temperature · the Outside tile makes way', !!p.clockWeather, `data-k="clockWeather" data-v="${!p.clockWeather}"`) : ''}
      ${id === 'room' ? row('data-act="home-room-open"', 'home', 'Change Home room', esc(ctx.m.rooms[p.room]?.name || 'Custom now')) : ''}
      ${fixed ? '' : row('data-act="home-arrange"', 'grip', id === 'sc' ? 'Move this card' : 'Move', 'On Home')}
      ${foldable && !fixed ? row(`data-act="set" data-k="${foldable}" data-v="${p[foldable] === false}"`, p[foldable] === false ? 'down' : 'up', p[foldable] === false ? 'Expand' : 'Collapse', 'On this display') : ''}
      ${fixed ? '' : row(`data-act="hide-item" data-sec="${HOME_CARDS}" data-id="card.${id}"`, 'eyeoff', id === 'sc' ? 'Hide this card' : id === 'camera' ? 'Hide from Home Screen' : 'Hide', id === 'media' && ctx.layout?.name !== 'phone' ? 'They go back in the room card · show it again in Settings → Home Page' : id === 'camera' ? 'It stays on Security · show it again in Settings → Home Page' : 'Show it again in Settings → Home Page')}
      ${row('data-act="set-open" data-v="home"', 'settings', 'Home Page settings', '')}
    </div>`;
}

/** In the room card's place on a display with no Home room: this display's players, under the house in a few lines where that isn't a card of its own. */
function houseSection(ctx) {
  if (houseOnHome(ctx)) return `<section class="card roomcard a-room" data-key="house"${cardHold(ctx, 'room')}><div class="room-h"><div><div class="eyebrow">This display</div><h2>Media</h2></div></div>${homeMedia(ctx, false)}</section>`;
  // Collapsed, the lines for lights and music go; the players below are this display's own and stay.
  const open = ctx.p.houseOpen !== false;
  return `<section class="card roomcard a-room${open ? '' : ' folded'}" data-key="house"${cardHold(ctx, 'room')}>
        <div class="room-h st-h"><div><div class="eyebrow">Whole house</div><h2>Around the house</h2></div>${foldCount(ctx.p, 'houseOpen', hasService(ctx.p, 'security') ? homeIssueList(ctx).length : 0)}${foldButton(ctx.p, 'houseOpen', 'Around the house')}</div>
        ${!open ? '' : houseRows(ctx) || `<div class="empty">Rooms and Media are off on this display. ${settingsLink('navigation', 'Layout &amp; Pages')}</div>`}
        <div class="rscenes"></div>
        ${mediaApart(ctx) ? '' : homeMedia(ctx)}
      </section>`;
}

/** The Home room's card: its devices (every one shows; past six the tiles go compact and scroll), scenes and players. */
export function roomSection(ctx) {
  const {m, p} = ctx, rid = homeRoomId(ctx), R = roomOf(ctx, rid);
  const apart = !R.space && shadesApart(ctx) ? new Set(homeShadeIds(ctx)) : null;   // shown on their own card
  const shown = roomDeviceIds(ctx, rid).filter(id => !apart?.has(id)), arranging = ctx.arrange === `room:${rid}`;
  const tiles = roomTiles(ctx, rid, shown), ts = p.roomTileSize?.[rid] || null, many = ts ? ts === 'compact' : tiles.length > 6;   // 202: this room's own size, else as before
  // 5.1.2: Small (saved as 'compact') is a room panel's small tile, with as many columns as fit, so a room's lights take fewer rows and
  // less scrolling; Large ('standard') and Auto are Home's tiles as before.
  const cols = ts === 'compact' && tiles.length > 6 && ctx.layout?.name !== 'phone' ? 4 : tiles.length > 4 ? 3 : 2, dtCls = ts === 'compact' ? ' dt-s ts-s' : ts === 'standard' ? '' : deviceTiles(ctx).cls;
  const lightsOn = shown.filter(id => m.entities[id]?.kind === 'light' && m.entities[id].on && countsAsLight(m.entities[id])).length;
  const fansOn = shown.filter(id => m.entities[id]?.kind === 'fan' && m.entities[id].on).length;
  const switchesOn = shown.filter(id => m.entities[id]?.kind === 'switch' && m.entities[id].on).length;   // counted, but All off leaves switches alone
  const media = mediaApart(ctx) ? '' : homeMedia(ctx);
  // Item 226: it folds like Home's other cards, where it's one card among them (Wide, Portrait). In Compact and Mini it's the
  // whole column, so it never folds there. Folded, its tiles and scenes go; the name, All off and this display's players stay.
  const foldable = !!homeKind(ctx.layout?.name), open = !foldable || p.roomOpen !== false;
  return `<section class="card roomcard a-room${media ? '' : ' no-media'}${open ? '' : ' folded'}" data-key="room"${cardHold(ctx, 'room')}>
        <div class="room-h st-h">
          <div><div class="eyebrow">This room</div><h2>${esc(R.name)}</h2>
            <div class="meta">${R.temperature != null ? `<span>${icon('thermo')}<span class="num">${Math.round(R.temperature)}°</span></span>` : ''}${R.humidity != null ? `<span>${icon('droplet')}<span class="num">${Math.round(R.humidity)}%</span></span>` : ''}${shown.some(id => m.entities[id].kind === 'light') ? `<span>${icon('bulb')}${lightsOn} on</span>` : ''}${shown.some(id => m.entities[id].kind === 'fan') ? `<span>${icon('fan')}${fansOn} on</span>` : ''}${shown.some(id => m.entities[id].kind === 'switch') ? `<span>${icon('power')}${switchesOn} on</span>` : ''}</div></div>
          <div class="end">${lightsOn + fansOn ? `<button class="chip" data-act="room-off" data-room="${esc(rid)}">${icon('power')}All off</button>` : ''}${R.space && tiles.length && !arranging ? `<button class="iconbtn sm" data-act="space-add" title="Add devices" aria-label="Add devices">${icon('plus')}</button>` : ''}${shown.length > 6 ? `<button class="iconbtn sm" data-act="room-sheet" data-room="${esc(rid)}" title="All devices" aria-label="All devices">${icon('grid')}</button>` : ''}</div>${arranging || !foldable ? '' : foldButton(p, 'roomOpen', R.name)}
        </div>
        ${!open ? '' : tiles.length ? `<div class="tiles ${many ? 'many' : ''} ${arranging ? 'arranging' : ''}${dtCls}" ${sectionAttr(`room:${rid}`)} style="grid-template-columns:repeat(${cols},1fr)">${tiles.join('')}</div>`
          : R.space ? (R.items.length ? `<div class="empty">Everything here is hidden on this display. ${settingsLink('hidden', 'Hidden Items')}</div>` : '') + `<button class="np-add first space-add" data-act="space-add" data-key="space-add">${icon('plus')}<span><b>Add devices</b><small>Lights, fans, switches, shades, locks, doors and windows, from any room</small></span></button>`
          : `<div class="empty">${R.lights.length + R.fans.length ? `Everything in this room is hidden on this display. ${settingsLink('hidden', 'Hidden Items')}` : 'No lights or fans in this room yet. Assign devices to this area in Home Assistant.'}</div>`}
        ${!open ? '' : R.space ? '<div class="rscenes"></div>' : sceneChips(ctx, rid)}
        ${media}
      </section>`;
}

/**
 * This display's speakers and TVs (section "home-media": hold for Change media player, Move, Remove). Each has
 * transport, volume and Browse. "+ Add" adds another; a display with none gets a full-width Add row.
 */
function homeMedia(ctx, heading = true) {
  const {m} = ctx, {ids} = homePlayers(ctx), sec = 'home-media', arranging = ctx.arrange === sec;
  const multi = ids.length > 1;
  // A phone (3.7.5): each one as a compact row, as on the Media page: its artwork, name and what's on, play/pause and its volume.
  // A tap opens its player; a hold opens its menu, with Change media player. Wider screens keep the larger player.
  const phone = ctx.layout?.name === 'phone';
  const rows = ids.map(id => {
    if (phone) return playerListRow(m.entities[id], ctx, {sec, act: 'player-open', vol: 'on'});
    const b = itemBits(ctx, sec, id);
    return playerRow(m.entities[id], ctx, {hold: b.attrs, cls: b.cls, badge: b.badge, multi, roomId: ctx.p.room});
  }).join('');
  if (!ids.length && !arranging && ctx.p.mediaAdd === false) return '';   // the Add box was held and hidden: the room's tiles get its space
  return `${arranging || !heading ? '' : homeMediaHeading(ids.length)}<div class="home-media ${arranging ? 'arranging' : ''} ${ids.length ? '' : 'none'}" ${sectionAttr(sec)}>${rows}${arranging ? '' : addPlayerButton(ids.length)}</div>`;
}

// Moving a display's settings to another device: the export file, checking one before it's used, and what it changes here.
// Pure functions: nothing is saved by this file, so a bad import can't leave a display half changed.
import {normalizeProfile} from './profiles.js';
import {ITEM_ID} from './arrange.js';
import {zDay, zMonth, zYear} from './zone.js';

export const EXPORT_FORMAT = 'pg-dash-settings';
/** The file format's version. A change an older PG Dash would misread needs a new number; new settings alone don't. */
export const EXPORT_VERSION = 1;
export const EXPORT_MAX_BYTES = 1e6;
/**
 * The import picker's file types. With none, some Android browsers and kiosk apps offer only the camera (punch list 53); with
 * only application/json, some pickers gray out a .json file they know as plain text or as no type at all, so those are in too.
 */
export const IMPORT_ACCEPT = '.json,.txt,application/json,text/plain,application/octet-stream';

const isObj = v => !!v && typeof v === 'object' && !Array.isArray(v);
const aText = v => typeof v === 'string', aFlag = v => typeof v === 'boolean', aNumber = v => Number.isFinite(v);
const aList = v => Array.isArray(v) && v.every(aText), orNull = f => v => v === null || f(v);
const aNames = v => isObj(v) && Object.values(v).every(aText);
const aSections = v => isObj(v) && Object.values(v).every(aList);

// The settings that travel, with the kind of value each must hold. Left out on purpose: the profile's id, the interface lock,
// whether the touch lesson was done here,
// the sync time, the (switched off) size, and everything in DEVICE_SETTINGS.
const PORTABLE = {
  name: aText, room: orNull(aText), preset: orNull(aText), rooms: v => v === 'all' || aList(v), roomsOff: aList, askFirst: aList, services: aList, pageOrder: aList, shortcuts: aList, climateShortcuts: aList, allOffSkip: aList, allOffKeep: aList, lightsIgnored: aList, safetyIgnored: aList, secureIgnored: aList, energy: orNull(aText), homePlayers: orNull(aList), roomPlayers: aSections, mediaAdded: aList, placed: aNames, roomSensors: aNames, contactKinds: aNames, laundryPicks: isObj, vehicleKinds: aNames, volumeFrom: aNames,
  aliases: aNames, icons: isObj, hidden: aSections, order: aSections, liveCameras: aList, ptzPresets: isObj, alarm: orNull(aText), timer: orNull(aText), weather: orNull(aText), inside: orNull(aText), alarmPanel: orNull(aText),
  protect: isObj, confirmSecurity: aFlag, hideSidebar: aFlag, showIds: aFlag, statusCard: aFlag, statusOpen: aFlag, statusAuto: aFlag, agendaOpen: aFlag, shortcutsOpen: aFlag, houseOpen: aFlag, roomOpen: aFlag, peopleOpen: aFlag, energyOpen: aFlag, shadesOpen: aFlag, mediaOpen: aFlag, mediaByRoom: aFlag, roomsGray: aFlag, roomIcons: aText, roomPopPhoto: aFlag, roomActivity: aFlag, airTips: aFlag, clockWeather: aFlag, roomCamera: aFlag, annView: aText, roomsNoName: aList, roomsColor: aList, cameraOpen: aFlag, sportsOpen: aFlag, homeCamera: orNull(aText), sportsOff: aList, wrShows: aList, sportsWhen: aText, sportsLogos: aFlag, sportsTeamTracker: aFlag, sportsWrestling: aFlag, climateOpen: aFlag, timersOn: aFlag, themeSchedule: isObj, birthdays: isObj, homeLayout: isObj, pageLayouts: isObj, person: orNull(aText), calendarsOff: aList, calView: aText, upNextDate: aText, camCols: aText, doorbell: isObj, roomTileSize: isObj, calExtras: isObj, calPageOff: aList, ticker: isObj, feed: isObj, saver: isObj, ignored: aList, dock: aText, dockWide: aText, dockPhone: aText, dockPhoneWide: orNull(aText), navScroll: aFlag, pgButton: isObj, defaultPage: aText, pageHelper: orNull(aText), idleHome: aNumber, popupClose: aNumber,
  unitTemp: aText, timeFormat: aText, timeZone: aText, unitMeasure: aText, tempStep: aText,
  announceMode: aText, announceVoice: orNull(isObj), announceClear: aNumber, announceDefault: orNull(aText),
  skin: aText, themeOpts: isObj, theme: aText, accent: aText, accentSliders: aFlag, weatherFx: aFlag, flatColor: aText, secFold: aList, choresList: orNull(aText), choresMine: aFlag, familyWho: aText, sounds: aFlag, roomTiles: aText, deviceTiles: aText, homeStyle: aText, tiles: orNull(isObj), watch: orNull(aList), carLow: aNumber, carHide: aList, carFold: isObj, carCard: isObj, coversName: aText, coverSwipe: aText, mediaAdd: aFlag, allSecure: aText, houseAlerts: aText, spaces: Array.isArray, haPages: Array.isArray, haCards: Array.isArray, updateNotice: aFlag, tint: aText, clock: isObj,
};
const CLOCK_KINDS = {idle: aNumber, schedule: aFlag, from: aText, to: aText, date: aFlag, weather: aFlag, events: aFlag, shift: aFlag, dim: aFlag, tapClose: orNull(aFlag), tapV: orNull(aNumber), actions: orNull(aList)};
// What the old device was. Its system, type and size are only shown; layout and motion are used if someone asks for them.
const DEVICE_KINDS = {os: orNull(aText), deviceType: orNull(aText), deviceSize: orNull(aText), layout: aText, motion: aText, animations: aFlag, effects: aFlag, perf: aText, rest: aNumber};
/** The settings that travel (item 180's Remove missing touches only these). */
export const PORTABLE_KEYS = Object.keys(PORTABLE);
/** The device settings an import can bring along when asked. */
export const FIT_SETTINGS = ['layout', 'motion', 'animations', 'effects', 'perf', 'rest'];
const ACCENT_NAMES = ['blue', 'sky', 'mint', 'iris', 'coral', 'amber'];
const CHOICES = ['dock', 'dockWide', 'dockPhone', 'dockPhoneWide', 'defaultPage', 'idleHome', 'popupClose', 'skin', 'theme', 'accent', 'tint', 'alarm', 'timer', 'weather', 'inside', 'alarmPanel', 'person', 'unitTemp', 'timeFormat', 'timeZone', 'unitMeasure', 'tempStep'];

const only = (from, kinds) => Object.fromEntries(Object.keys(kinds).filter(k => from[k] !== undefined).map(k => [k, from[k]]));

/** The file for one display, as text. */
export function exportSettings(profile, {version = '', now = new Date()} = {}) {
  const p = normalizeProfile(profile);
  return JSON.stringify({format: EXPORT_FORMAT, version: EXPORT_VERSION, app: version, exportedAt: now.toISOString(),
    device: only(p, DEVICE_KINDS), settings: only(p, PORTABLE)}, null, 2) + '\n';
}

/** "pg-dash-kitchen-display-2026-12-12.json" */
export function exportFileName(profile, now = new Date()) {
  const name = String(profile.name || '').normalize('NFKD').replace(/[^\w]+/g, '-').replace(/^-+|-+$/g, '').toLowerCase().slice(0, 40);
  const two = n => String(n).padStart(2, '0');
  return `pg-dash-${name || 'display'}-${zYear(now)}-${two(zMonth(now) + 1)}-${two(zDay(now))}.json`;
}

/** Checks a whole file. → {file} when every part of it can be trusted, otherwise {error} in words for the person who chose it. */
export function readSettings(text) {
  if (!aText(text) || !text.trim()) return {error: 'The file is empty.'};
  if (text.length > EXPORT_MAX_BYTES) return {error: 'The file is too big to be a PG Dash settings file.'};
  let f;
  try { f = JSON.parse(text.replace(/^﻿/, '')); } catch { return {error: 'This isn’t a complete PG Dash settings file. It may be damaged or cut short.'}; }
  if (!isObj(f) || f.format !== EXPORT_FORMAT) return {error: 'This isn’t a PG Dash settings file.'};
  if (!Number.isInteger(f.version) || f.version < 1) return {error: 'The file doesn’t say which version it is, so it can’t be used.'};
  if (f.version > EXPORT_VERSION) return {error: 'This file comes from a newer PG Dash. Update PG Dash on this device, then try again.'};
  if (!isObj(f.settings) || (f.device !== undefined && !isObj(f.device))) return {error: 'The file has no settings in it.'};
  const bad = (values, kinds) => Object.keys(kinds).find(k => values[k] !== undefined && !kinds[k](values[k]));
  const wrong = bad(f.settings, PORTABLE) || (f.settings.clock && bad(f.settings.clock, CLOCK_KINDS)) || bad(f.device || {}, DEVICE_KINDS);
  if (wrong) return {error: `The file is damaged: “${wrong}” holds something PG Dash can’t read.`};
  const settings = only(f.settings, PORTABLE);
  if (!Object.keys(settings).length) return {error: 'The file has no settings in it.'};
  return {file: {settings, device: only(f.device || {}, DEVICE_KINDS), app: aText(f.app) ? f.app.slice(0, 20) : '', exportedAt: Date.parse(f.exportedAt) || null}};
}

/**
 * What importing `file` would make of this display. Nothing is saved.
 * - Anything Home Assistant no longer has (`has.entity`, `has.area`, `has.device`) is left out and counted in `missing`.
 * - A choice this version doesn't offer keeps this display's own value and is listed in `unsupported`.
 * - The system, device type and size are always this display's own; layout and motion too, unless `fit`.
 * @param {object} current  this display's profile
 * @param {{entity: (id: string) => boolean, area: (id: string) => boolean, device: (id: string) => boolean}} has
 * @param {{fit?: boolean, keepName?: boolean}} [o]
 */
export function planImport(file, current, has, {fit = false, keepName = false} = {}) {
  const gone = new Set(), unsupported = [], s = {...file.settings};
  const there = id => {
    const ok = id.startsWith('pg.') || id.startsWith('card.') || id.startsWith('wrestling_show.') || (id.startsWith('area.') ? has.area(id.slice(5)) : has.entity(id));
    if (!ok && ITEM_ID.test(id)) gone.add(id);
    return ok;
  };
  const area = id => { const ok = has.area(id); if (!ok) gone.add(`area.${id}`); return ok; };
  // A list that loses everything goes back to automatic, rather than to an empty one nobody chose.
  const keep = (list, empty, test = there) => { const left = list.filter(test); return list.length && !left.length ? empty : left; };
  const sections = v => Object.fromEntries(Object.entries(v).filter(([k]) => !/^(room|sensors):/.test(k) || area(k.split(':')[1])).map(([k, ids]) => [k, ids.filter(there)]));

  if (keepName) delete s.name;
  if (s.room && !area(s.room)) s.room = null;
  if (Array.isArray(s.rooms)) s.rooms = keep(s.rooms, 'all', area);
  if (s.roomsOff) s.roomsOff = s.roomsOff.filter(area);
  if (s.roomsNoName) s.roomsNoName = s.roomsNoName.filter(area);
  if (s.shortcuts) s.shortcuts = keep(s.shortcuts, []);
  if (s.climateShortcuts) s.climateShortcuts = keep(s.climateShortcuts, []);
  if (s.allOffSkip) s.allOffSkip = s.allOffSkip.filter(there);
  if (s.allOffKeep) s.allOffKeep = s.allOffKeep.filter(there);
  if (s.lightsIgnored) s.lightsIgnored = s.lightsIgnored.filter(there);
  if (s.secureIgnored) s.secureIgnored = s.secureIgnored.filter(there);
  if (s.safetyIgnored) s.safetyIgnored = s.safetyIgnored.filter(there);
  if (s.askFirst) s.askFirst = s.askFirst.filter(there);
  if (s.energy && s.energy !== 'auto' && !there(s.energy)) s.energy = 'auto';   // a sensor this house doesn't have
  // A file from before 2.7 has one list of Home players: it belongs to the Home room it came with.
  if (s.homePlayers) s.roomPlayers = {[(s.room === undefined ? current.room : s.room) || '']: s.homePlayers, ...s.roomPlayers};
  delete s.homePlayers;
  if (s.roomPlayers) s.roomPlayers = Object.fromEntries(Object.entries(s.roomPlayers).filter(([r]) => !r || area(r)).map(([r, ids]) => [r, keep(ids, null)]).filter(([, ids]) => ids));
  if (s.mediaAdded) s.mediaAdded = s.mediaAdded.filter(there);
  if (s.calendarsOff) s.calendarsOff = keep(s.calendarsOff, []);
  if (s.ticker?.cals) s.ticker = {...s.ticker, cals: keep(s.ticker.cals, null)};   // none of its calendars here: Same as Up next
  if (s.feed && typeof s.feed === 'object') {   // the News Feed (230): its calendars the same way, and only devices and feeds this house has
    s.feed = {...s.feed, cals: s.feed.cals ? keep(s.feed.cals, null) : s.feed.cals};
    if (Array.isArray(s.feed.devices)) s.feed.devices = s.feed.devices.filter(d => d && there(d.id));
    if (Array.isArray(s.feed.feeds)) s.feed.feeds = s.feed.feeds.filter(there);
  }
  if (s.aliases) s.aliases = Object.fromEntries(Object.entries(s.aliases).filter(([id]) => there(id)));
  if (s.icons) s.icons = Object.fromEntries(Object.entries(s.icons).filter(([id]) => there(id)));   // item 147
  // A device added to a room that isn't here keeps its place on the display, without the room.
  if (s.placed) s.placed = Object.fromEntries(Object.entries(s.placed).filter(([id]) => there(id)).map(([id, r]) => [id, r && !area(r) ? '' : r]));
  if (s.roomSensors) s.roomSensors = Object.fromEntries(Object.entries(s.roomSensors).filter(([k, id]) => area(k.split('|')[0]) && (id === 'none' || there(id))));
  if (s.contactKinds) s.contactKinds = Object.fromEntries(Object.entries(s.contactKinds).filter(([id]) => there(id)));
  if (s.laundryPicks) s.laundryPicks = Object.fromEntries(Object.entries(s.laundryPicks).filter(([d]) => has.device(d)));
  if (s.vehicleKinds) s.vehicleKinds = Object.fromEntries(Object.entries(s.vehicleKinds).filter(([d]) => has.device(d)));
  if (s.volumeFrom) s.volumeFrom = Object.fromEntries(Object.entries(s.volumeFrom).filter(([id, from]) => there(id) && there(from)));
  for (const k of ['hidden', 'order']) if (s[k]) s[k] = sections(s[k]);
  for (const k of ['alarm', 'timer', 'weather', 'inside', 'alarmPanel', 'person', 'pageHelper']) if (s[k] && s[k] !== 'off' && s[k] !== 'kiosk' && !there(s[k])) s[k] = null;
  if (s.ignored) s.ignored = s.ignored.filter(k => !/^(battery|offline)\|/.test(k) || has.device(k.slice(k.indexOf('|') + 1)));
  if (s.roomTileSize) s.roomTileSize = Object.fromEntries(Object.entries(s.roomTileSize).filter(([r]) => r.startsWith('pg~') || area(r)));   // 202
  if (s.doorbell) { const d = s.doorbell; s.doorbell = {...d, id: d.id && there(d.id) ? d.id : null, cam: d.cam && there(d.cam) ? d.cam : null, buttons: (d.buttons || []).filter(there), ...(d.custom ? (there(d.custom) ? {custom: d.custom, customCam: d.customCam && there(d.customCam) ? d.customCam : null} : {custom: null, customCam: null}) : {})}; }   // 178, 179, 243
  if (s.clock) s.clock = {...current.clock, ...s.clock, ...(s.clock.actions ? {actions: keep(s.clock.actions, null)} : {})};

  if (fit) for (const k of FIT_SETTINGS) if (file.device[k] !== undefined) s[k] = file.device[k];
  const merged = {...current, ...s, navV: 5};
  const next = normalizeProfile(merged, current.id);
  for (const k of [...CHOICES, ...(fit ? ['layout', 'motion'] : [])]) {
    if (s[k] === undefined || (k === 'accent' ? ACCENT_NAMES.includes(s[k]) : next[k] === s[k])) continue;
    next[k] = current[k];
    unsupported.push(k);
  }
  return {profile: {...next, os: current.os, deviceType: current.deviceType, deviceSize: current.deviceSize}, missing: gone.size, gone: [...gone].sort(), unsupported};
}

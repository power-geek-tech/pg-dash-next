// Display profiles: what each screen in the house shows.
// Stored in Home Assistant (frontend user data, so every tablet signed in as that user can see and
// manage them) with a local copy on the device, so a cleared cache or a dropped connection never
// leaves a kid's tablet unconfigured. Each device remembers which profile is its own.
import {CAL_EXTRAS_NEW, cleanCalExtras, cleanCalPageOff} from './calextras.js';
import {cleanSections, ITEM_ID} from './arrange.js';
import {WR_SHOW_KEY} from './wrestling.js';
import {cleanPresets} from './ptz.js';
import {CAL_PALETTE} from './calcolors.js';
import {ISSUE_KEY} from './health.js';
import {normalizeHomeLayout, homeHaIds} from './homelayout.js';
import {normalizePageLayouts} from './pagelayout.js';
import {defaultClock, normalizeClock, isUploadedPhoto} from './clock.js';
import {BELL_DEFAULT, cleanDoorbell} from './doorbell.js';
import {cleanActive} from './mediaactive.js';
import {cleanFavs} from './mediafavs.js';
import {perfOf, REST_CHOICES} from './motion.js';
import {cleanTilePhotos, cleanDeviceTiles} from './tilephotos.js';
import {CONTACT_KINDS} from './model.js';
import {VEHICLE_KINDS} from './vehicles.js';
import {cleanCarFold, cleanCarCard} from './cars.js';
import {TEMP_UNITS, TIME_FORMATS, MEASURES, TEMP_STEPS} from './units.js';
import {normalizeSpaces} from './spaces.js';
import {cleanTiles} from './tileset.js';
import {cleanWatchCleared} from './watching.js';
import {normalizeSchedule, defaultRules, shownSkin, modeNow} from './schedule.js';
import {phaseOf} from './time.js';
import {normalizeBirthdays} from './birthday.js';
import {normalizeThemeOpts, OVER_FLAT_SKINS} from './themefile.js';
import {cleanPgButton, PG_CLOCK} from './pgbutton.js';
import {cleanTicker, TICKER_OFF} from './ticker.js';
import {cleanFeed, feedDefault} from './newsfeed.js';
import {cleanSaver, defaultSaver} from './saver.js';
import {cleanChoice, cleanVoice, cleanSets, cleanAnnClear, ANN_CLEAR_DEFAULT} from './announce.js';
import {cleanAlarms} from './alarms.js';
import {cleanCalView} from './calmonth.js';
import {cleanProtect} from './protect.js';
import {cleanHaCards, cleanHaPages, haPageKey, haPageOf} from './hacards.js';
import {TIME_ZONES, zHour} from './zone.js';

/** How many shortcuts the Climate page holds: a light, switch, fan or shade each. */
export const CLIMATE_SC_MAX = 8;
export const SERVICES = ['rooms', 'climate', 'weather', 'covers', 'media', 'security', 'calendar', 'tasks', 'vehicles', 'sports', 'announce', 'alerts'];
/** A phone's separate Around the house card became part of `card.status`; one hidden from before would only be counted, never shown. */
/**
 * Speakers & TVs, Camera and Sports scores joined Home's cards in 2.42.0 (homeV 1). A display saved before then starts with
 * all three hidden, once, so its Home looks as it did: its speakers and TVs stay in the room card. A new display hides only
 * the camera, until one is chosen. After that, their choice stands.
 */
function withNewCards(hidden, v) {
  if (v >= 2) return hidden;
  const cards = hidden['home-cards'] || [];
  // Today's chores and the to-do list (3.2.0, homeV 2) start hidden on every display, new or not, until added from Add a card.
  return {...hidden, 'home-cards': [...new Set([...cards, ...(v >= 1 ? [] : ['card.media', 'card.camera', 'card.sports']), 'card.chores', 'card.todo'])]};
}
/**
 * A phone that chose speakers or TVs for Home while its Speakers & TVs card was hidden (as phones set up before 2.42.0 start out)
 * showed none of them: on a phone that card is the only place they appear. Once (homeV 3, 3.7.5), such a phone shows the card.
 */
function withPhoneMedia(hidden, p, deviceType) {
  const cards = hidden['home-cards'] || [];
  if (p.homeV >= 3 || !(deviceType === 'phone' || p.layout === 'phone') || !cards.includes('card.media')) return hidden;
  if (!Object.values(p.roomPlayers || {}).some(ids => Array.isArray(ids) && ids.length)) return hidden;
  const left = cards.filter(id => id !== 'card.media'), out = {...hidden};
  if (left.length) out['home-cards'] = left; else delete out['home-cards'];
  return out;
}
/**
 * Home's Home Assistant cards are hidden one by one since 5.0 (item 229), as `card.ha~<id>`. Hidden as one card before (or by 4.x),
 * `card.hacards` hides each of them, once. While every one is hidden, `card.hacards` is kept too, so 4.x hides the one card it draws.
 * A card that's gone leaves the list.
 */
function withHaHidden(hidden, haIds) {
  const cards = hidden['home-cards'] || [], mark = 'card.hacards', one = k => `card.${k}`;
  const next = cards.filter(x => x !== mark && !(x.startsWith('card.ha~') && !haIds.includes(x.slice(5))));
  if (cards.includes(mark) && !cards.some(x => x.startsWith('card.ha~'))) next.push(...haIds.map(one));
  if (haIds.length && haIds.every(k => next.includes(one(k)))) next.push(mark);
  if (next.length === cards.length && next.every((x, i) => x === cards[i])) return hidden;
  const out = {...hidden};
  if (next.length) out['home-cards'] = next; else delete out['home-cards'];
  return out;
}
function withoutOldCards({'home-cards': cards = [], ...rest}) {
  const left = cards.filter(id => id !== 'card.house');
  return left.length ? {...rest, 'home-cards': left} : rest;
}
/** Navigation pages: [id, label, icon]. Home and Settings are always shown; the rest are SERVICES a display can turn off. */
export const PAGES = [['home', 'Home', 'home'], ['rooms', 'Rooms', 'grid'], ['climate', 'Climate', 'thermo'], ['weather', 'Weather', 'cloudsun'], ['covers', 'Shades', 'shade'], ['media', 'Media', 'music'],
  ['security', 'Security', 'shield'], ['calendar', 'Calendar', 'calendar'], ['tasks', 'Family', 'people'], ['vehicles', 'Vehicles', 'car'], ['sports', 'Sports', 'trophy'], ['announce', 'Announce', 'megaphone'], ['alerts', 'Alerts', 'bell']];
/** What a display calls its page of window coverings (`coversName`): its label and icon, in the navigation and everywhere else. */
export const COVER_NAMES = {shades: ['Shades', 'shade'], blinds: ['Blinds', 'blinds'], covers: ['Covers', 'covers'], drapes: ['Drapes', 'drapes']};
/** A page's [id, label, icon] on this display: only the coverings page goes by the display's own name for it. */
export function pageEntry(k, profile) {
  const own = haPageOf(profile || {}, k);   // a page of Home Assistant cards (item 119)
  if (own) return [k, own.name, own.icon];
  if (k === 'covers') return ['covers', ...(COVER_NAMES[profile?.coversName] || COVER_NAMES.shades)];
  return PAGES.find(([id]) => id === k);
}
/** Return-to-Default-Page choices in seconds after the last tap; 0 turns it off. */
export const IDLE_CHOICES = [0, 30, 60, 120, 300, 600];
export const DEFAULT_IDLE_HOME = 120;
/** How long a popup may sit untouched before it closes, in seconds (item 242; 0 = until closed; a screensaver still closes it). */
export const POPUP_CHOICES = [0, 30, 60, 120, 300];
export const DEFAULT_POPUP_CLOSE = 60;   // matches the tablet's Kiosk Satellite screensaver timeout
export const PROFILE_KEY = 'pg_dash_displays';
/** Security's lists that fold (security.js). */
export const SEC_FOLDS = ['summary', 'locks', 'shutters', 'doors-out', 'doors-in', 'safety'];
export const MAX_HOME_PLAYERS = 4, MAX_ADDED_PLAYERS = 100;
const DEVICE_KEY = 'pg-dash:display-id';
const LOCAL_KEY = 'pg-dash:displays';
const HOUSE_KEY = 'pg-dash:household';
const OWN_KEY = 'pg-dash:own';
/** What this device had before it synced from Settings, kept on this device only, so Stop syncing can bring it back. */
const BEFORE_SYNC_KEY = 'pg-dash:before-sync';
const BROWSER_KEY = 'pg-dash:browser';   // this browser, among the devices synced with one display (syncView)   // this display's profile again, where only it writes (see `recover`)

/** Quick Setup's presets: the pages and rooms each suggests (see quick.js). `rooms: 'home'` is the Home room only; `mediaIfAny` leaves Media out when that room has no speaker or TV. */
export const PRESETS = {
  house:   {label: 'Whole Home', services: [...SERVICES], rooms: 'all'},
  bedroom: {label: 'Bedroom', services: [...SERVICES], rooms: 'all', roomShortcuts: true},
  kid:     {label: 'Kids’ Room', services: ['climate', 'weather', 'media', 'calendar', 'tasks'], rooms: 'home', roomShortcuts: true, mediaIfAny: true},   // no Alerts: nothing there for a kid to act on
  guest:   {label: 'Guest', services: ['media'], rooms: 'home'},
};

export function defaultProfile(id, room = null) {
  return {id, name: 'New display', os: null, deviceType: null, deviceSize: null, room, preset: null, rooms: 'all', roomsOff: [], services: [...SERVICES], pageOrder: [], shortcuts: [], climateShortcuts: [], allOffSkip: [], allOffKeep: [], lightsIgnored: [], secureIgnored: [], safetyIgnored: [], askFirst: [], roomPlayers: {}, mediaAdded: [], placed: {}, roomSensors: {}, contactKinds: {}, laundryPicks: {}, vehicleKinds: {}, volumeFrom: {}, mediaActive: {added: {}, removed: {}}, aliases: {}, hidden: {'home-cards': ['card.camera', 'card.chores', 'card.todo']}, order: {}, liveCameras: [], camCols: 'auto', doorbell: {...BELL_DEFAULT}, roomTileSize: {}, ptzPresets: {}, homeCamera: null, sportsOff: [], wrShows: [], sportsWhen: 'always', sportsLogos: true, sportsTeamTracker: true, sportsWrestling: true, announceMode: 'voice', announceLast: null, announceVoice: null, announceClear: ANN_CLEAR_DEFAULT, announceDefault: null, alarm: null, energy: 'auto', timer: null, timerLast: null, timersOn: true, weather: null, inside: null, alarmPanel: null, protect: {ids: null, arm: 'armed_away'}, confirmSecurity: true, showIds: true, statusCard: true, statusOpen: true, statusAuto: true, agendaOpen: true, shortcutsOpen: true, houseOpen: true, roomOpen: true, peopleOpen: true, energyOpen: true, shadesOpen: true, mediaOpen: true, mediaByRoom: true, cameraOpen: true, sportsOpen: true, climateOpen: false, homeLayout: {}, pageLayouts: {}, person: null, calendarsOff: [], calView: 'month', upNextDate: 'off', calExtras: {...CAL_EXTRAS_NEW}, calPageOff: [], ticker: {...TICKER_OFF}, feed: feedDefault(), saver: defaultSaver(), ignored: [],
    hideSidebar: false, effects: true, perf: 'full', rest: 0, photoNames: true, navV: 6, homeV: 3, coversName: 'shades', coverSwipe: 'across', mediaAdd: true, layout: 'auto', dock: 'bottom', dockWide: 'left', dockPhone: 'bottom', dockPhoneWide: null, navScroll: true, pgButton: PG_CLOCK, defaultPage: 'home', pageHelper: null, idleHome: DEFAULT_IDLE_HOME, popupClose: DEFAULT_POPUP_CLOSE, unitTemp: 'auto', timeFormat: 'auto', timeZone: 'auto', unitMeasure: 'auto', tempStep: 'auto', locked: false, learned: false, skin: 'flat', themeOpts: {}, themeSchedule: {on: false, rules: defaultRules(), helper: null}, themeHold: null, birthdays: {on: true, list: [], calendar: null}, theme: 'auto', accent: 'blue', tint: 'auto', motion: 'auto', animations: true, accentSliders: false, weatherFx: true, clockWeather: false, fxV: 1, motionV: 1, flatColor: 'neutral', flatPhoto: null, roomTiles: 'large', deviceTiles: 'smallphoto', roomsGray: false, roomIcons: 'text', roomPopPhoto: true, roomsV: 1, roomActivity: true, airTips: false, roomCamera: true, annView: 'devices', photoLinkV: 1, findSeen: null, roomsNoName: [], roomsColor: [], icons: {}, tilePhotos: {}, homeStyle: 'classic', tiles: null, watch: null, carLow: 15, carHide: [], carFold: {}, secFold: [], carCard: {}, carStart: {}, allSecure: 'chip', houseAlerts: 'safety', choresList: null, choresMine: true, familyWho: 'auto', sounds: true, ringAnyone: false, spaces: [], haPages: [], haCards: [], updateNotice: true, updateLater: null, clock: defaultClock(), seen: null, usedAt: null, interactedAt: null, deviceName: null, devices: {}, updatedAt: 0};
}

export const DOCKS = ['top', 'bottom', 'left', 'right'];
const cleanDock = (v, standard) => (DOCKS.includes(v) ? v : standard);
/** The setting that holds the navigation's side in a layout. (`dock` alone is the upright one, its name since before there were others.) */
export const dockKey = (layout, landscape = false) => (layout === 'phone' ? (landscape ? 'dockPhoneWide' : 'dockPhone') : layout === 'portrait' ? 'dock' : 'dockWide');
/**
 * The two navigation settings this display uses: [upright, landscape]. Upright is the phone's own when it's a phone. Landscape is the
 * phone's own only with the layout set to Phone; on Auto a phone turned sideways gets a landscape layout (Mini), which uses dockWide.
 */
export const dockPair = (p, layout) => [layout === 'phone' || p.deviceType === 'phone' ? 'dockPhone' : 'dock', p.layout === 'phone' ? 'dockPhoneWide' : 'dockWide'];
/** Where the navigation sits. The Phone layout turned sideways keeps its upright place until one is chosen for landscape (dockPhoneWide null). */
export const dockOf = (p, layout, landscape = false) => p[dockKey(layout, landscape)] ?? p.dockPhone;

/** Device types offered for each system. A computer has only one, so it's never asked: its screen resolution is. */
export const DEVICE_TYPES = {ios: ['phone', 'tablet'], android: ['phone', 'tablet'], computer: ['desktop']};
const DEVICE_SIZES = {ios: ['ipad-mini', 'ipad', 'ipad-pro-11', 'ipad-pro-13'], android: ['mini', 'small', 'medium', 'large'], computer: ['pc-small', 'pc-medium', 'pc-large', 'pc-4k']};
/** The device profile's three fields (see device.js). null means not answered; an answer that doesn't fit the one before it is dropped. */
function cleanDevice(p) {
  const os = Object.keys(DEVICE_TYPES).includes(p.os) ? p.os : null;
  const deviceType = !os ? null : DEVICE_TYPES[os].includes(p.deviceType) ? p.deviceType : DEVICE_TYPES[os].length === 1 ? DEVICE_TYPES[os][0] : null;
  const deviceSize = (deviceType === 'tablet' || deviceType === 'desktop') && DEVICE_SIZES[os].includes(p.deviceSize) ? p.deviceSize : null;
  return {os, deviceType, deviceSize};
}

const isPlayer = x => typeof x === 'string' && /^media_player\.\w+$/.test(x);
const cleanPlayers = (v, max) => (Array.isArray(v) ? [...new Set(v.filter(isPlayer))].slice(0, max) : []);

/** A saved {id: text} map without the entries `ok` turns down. */
/** Washers and dryers set by hand (item 166): device → {kind, status, time}, each part optional; empty ones dropped. */
function cleanLaundry(v) {
  const out = {};
  for (const [dev, x] of Object.entries(v && typeof v === 'object' && !Array.isArray(v) ? v : {}).slice(0, 50)) {
    if (!/^[\w-]+$/.test(dev) || !x || typeof x !== 'object') continue;
    const o = {};
    if (x.kind === 'washer' || x.kind === 'dryer') o.kind = x.kind;
    if (typeof x.status === 'string' && /^sensor\.\w+$/.test(x.status)) o.status = x.status;
    if (x.time === 'none' || (typeof x.time === 'string' && /^sensor\.\w+$/.test(x.time))) o.time = x.time;
    if (Object.keys(o).length) out[dev] = o;
  }
  return out;
}
const cleanMap = (v, ok) => Object.fromEntries(Object.entries(v && typeof v === 'object' && !Array.isArray(v) ? v : {}).filter(([k, x]) => typeof x === 'string' && ok(k, x)).slice(0, 300));

/** Home's players for each Home room, as saved. Before 2.7 there was one list (`old`), which becomes that of the Home room set now. */
function cleanRoomPlayers(v, old, room) {
  const out = {};
  for (const [k, ids] of Object.entries(v && typeof v === 'object' && !Array.isArray(v) ? v : {}).slice(0, 300)) if (/^[\w-]*$/.test(k) && Array.isArray(ids)) out[k] = cleanPlayers(ids, MAX_HOME_PLAYERS);
  if (Array.isArray(old) && !out[room || '']) out[room || ''] = cleanPlayers(old, MAX_HOME_PLAYERS);
  return out;
}

const RETIRED = ['pin', 'homePlayers', 'zoom'];   // fields older versions saved and nothing reads anymore (homePlayers became roomPlayers; zoom was the dashboard scaling, removed in 3.1.1)
/** Fields a newer PG Dash saved and this one doesn't know. They're kept as they are, so going through this version doesn't undo them. */
function unknownFields(p, d) {
  return Object.fromEntries(Object.entries(p).filter(([k, v]) => !Object.hasOwn(d, k) && !RETIRED.includes(k) && k !== '__proto__' && v !== undefined && JSON.stringify(v).length < 20000).slice(0, 60));
}

/** Cleans a profile read from storage or an import. Unknown fields are kept untouched; bad values fall back. */
/**
 * Room photos, linked (3.7.1): Settings → Rooms → Room tiles *Photos* and Settings → Home Page → *Room photos* (Tiles' room tiles and
 * Classic's Inside reading) are one choice. Turning it on also turns on the room's photo in its popup and photos on device tiles and
 * shortcuts (Round, unless Photo is chosen); turning it off sets Rooms back to Large and Home back to Plain, and leaves the rest.
 */
/**
 * Setup's photo questions (3.7.5) for a new display: photos on turns on the linked room photos (photoLinkPatch) with device tiles
 * Round (small) or Photo (large), and whether photos show room names; no photos sets device tiles Small or Large. Unanswered: nothing.
 */
export function setupPhotoPatch(s, p) {
  if (s.photos === 'yes') return {...photoLinkPatch(p, true), deviceTiles: s.tiles === 'large' ? 'photo' : 'smallphoto', photoNames: s.photoNames !== 'hide'};
  if (s.photos === 'no') return {deviceTiles: s.tiles === 'large' ? 'large' : 'small'};
  return {};
}
/**
 * Item 200: what a display built by first-run setup starts with, beyond its answers (never on an update, an upgraded display or
 * an edit): the photo answers, Airing tips on, and Tile Home's Compact tiles. Bigger is a choice away in Settings.
 */
export function newDisplayPatch(s, p) {
  const ph = setupPhotoPatch(s, p);
  return {...ph, airTips: true, tiles: {...(ph.tiles || cleanTiles(p?.tiles)), space: 'compact', clockWx: true, roomStatus: true}, ...(s.deviceType === 'tablet' ? {doorbell: {...cleanDoorbell(p?.doorbell), on: true}} : {})};   // 178: a wall display or tablet shows the doorbell
}
export function photoLinkPatch(p, on) {
  const t = cleanTiles(p?.tiles);
  if (!on) return {roomTiles: p?.roomTiles === 'photos' ? 'large' : p?.roomTiles || 'large', tiles: {...t, roomPhoto: 'plain'}};
  return {roomTiles: 'photos', tiles: {...t, roomPhoto: 'photo'}, roomPopPhoto: true, deviceTiles: ['smallphoto', 'photo'].includes(p?.deviceTiles) ? p.deviceTiles : 'smallphoto'};
}
/** Is either room photo choice on (a display saved before they were linked may have just one). */
export const roomPhotosOn = p => p?.roomTiles === 'photos' || cleanTiles(p?.tiles).roomPhoto === 'photo';

export function normalizeProfile(p, id = p?.id) {
  const out = normalizeProfileFields(p, id);
  // Displays saved before the link (no photoLinkV) with either photo choice on get the whole set, once.
  return p && typeof p === 'object' && !(p.photoLinkV >= 1) && roomPhotosOn(out) ? {...out, ...photoLinkPatch(out, true)} : out;
}

function normalizeProfileFields(p, id = p?.id) {
  const d = defaultProfile(String(id || 'display'));
  if (!p || typeof p !== 'object') return d;
  const str = (v, fb) => (typeof v === 'string' ? v.slice(0, 120) : fb);
  const list = v => (Array.isArray(v) ? [...new Set(v.filter(x => typeof x === 'string'))] : null);
  const haCards = cleanHaCards(p.haCards, cleanHaPages(p.haPages).map(x => x.id)), haIds = homeHaIds({haCards});
  return {
    ...unknownFields(p, d),
    id: d.id,
    name: str(p.name, d.name),
    ...cleanDevice(p),
    room: str(p.room, null),
    // The Custom Home room: a space this display names and fills (src/core/spaces.js). Home shows it only with no Home room.
    spaces: normalizeSpaces(p.spaces),
    // Home Assistant cards on Home (3.1.0): {id, name, yaml}, the YAML as typed (src/core/hacards.js).
    haPages: cleanHaPages(p.haPages), haCards,
    // The Quick Setup preset this display last started from. Only a label: the settings it suggested are saved on their own.
    preset: Object.keys(PRESETS).includes(p.preset) ? p.preset : null,
    // The rooms this display shows: 'all' of them except roomsOff (a new room shows until switched off), or only those listed. The Home room always counts.
    rooms: p.rooms === 'all' ? 'all' : (list(p.rooms) || 'all'),
    roomsOff: (list(p.roomsOff) || []).slice(0, 300),
    // Alerts joined the pages in Section 8 (navV 2). Displays saved before then get it switched on once; after that, their choice stands.
    // Vehicles joined in 2.26 (navV 3): on for displays saved before then that show Security (a car unlocks), once. It's only in the navigation while the house has a car.
    services: (list(p.services) || d.services).filter(s => SERVICES.includes(s)).concat(Array.isArray(p.services) && !(p.navV >= 2) ? ['alerts'] : [], Array.isArray(p.services) && !(p.navV >= 3) && p.services.includes('security') ? ['vehicles'] : [],
      // The shades page joined in 2.27 (navV 4): on once for displays saved before then. It's only in the navigation while the house has shades.
      Array.isArray(p.services) && !(p.navV >= 4) ? ['covers'] : [],
      // The Sports page joined in 2.48.0 (navV 5): on once for displays saved before then. It's only in the navigation while Home Assistant has TeamTracker teams.
      Array.isArray(p.services) && !(p.navV >= 5) ? ['sports'] : [],
      // The Weather page joined in 3.1.0 (navV 6), split from Climate: on once for displays saved before then that show Climate. It's only in the navigation while Home Assistant has a weather service.
      Array.isArray(p.services) && !(p.navV >= 6) && p.services.includes('climate') ? ['weather'] : [])
      .filter((s, i, a) => a.indexOf(s) === i).sort((x, y) => SERVICES.indexOf(x) - SERVICES.indexOf(y)),
    navV: 6,
    homeV: 3,
    shortcuts: (list(p.shortcuts) || []).filter(s => /^[a-z_]+\.[\w]+$/.test(s)).slice(0, 24),
    allOffSkip: [...new Set((list(p.allOffSkip) || []).filter(s => /^(light|fan|cover|media_player|switch)\.[\w]+$/.test(s)))],
    allOffKeep: [...new Set((list(p.allOffKeep) || []).filter(s => /^(fan|switch)\.[\w]+$/.test(s)))],   // 3.7.1: appliances put back in All off   // held out of every All off (3.0.0); players out of All Media Off (3.1.0)
    lightsIgnored: [...new Set((list(p.lightsIgnored) || []).filter(s => /^light\.[\w]+$/.test(s)))],   // left out of Around the house's lights on (3.0.6)
    secureIgnored: [...new Set((list(p.secureIgnored) || []).filter(s => /^(lock|cover)\.[\w]+$/.test(s)))],
    safetyIgnored: [...new Set((list(p.safetyIgnored) || []).filter(s => /^binary_sensor\.[\w]+$/.test(s)))].slice(0, 200),   // 257: smoke, CO, gas and leak sensors left out of Home's alerts (Security and Alerts still show them)
    askFirst: [...new Set((list(p.askFirst) || []).filter(s => /^[a-z_]+\.[\w]+$/.test(s)))].slice(0, 200),   // scripts, scenes and switches that ask before a tap runs them (3.1.0)   // left out of Around the house's Locks & garage line (3.1.0)
    climateShortcuts: [...new Set((list(p.climateShortcuts) || []).filter(s => /^(light|switch|fan|cover)\.[\w]+$/.test(s)))].slice(0, CLIMATE_SC_MAX),   // the Climate page's own (2.37.0)
    // Speakers and TVs on Home, in order, for each Home room this display has had (players.js). A room not in here is automatic.
    roomPlayers: cleanRoomPlayers(p.roomPlayers, p.homePlayers, str(p.room, null)),
    // Players added by hand in Settings → Media: ones PG Dash wouldn't show by itself, or folds into another.
    mediaAdded: cleanPlayers(p.mediaAdded, MAX_ADDED_PLAYERS),
    // Devices added by hand in Settings → Find a Device, each with the room it goes in on this display ('' for none).
    placed: cleanMap(p.placed, (id, room) => ITEM_ID.test(id) && /^[\w-]*$/.test(room)),
    // The sensor chosen for a room's temperature or humidity, and what a door or window sensor was set to. Anything not in here is automatic.
    roomSensors: cleanMap(p.roomSensors, (key, id) => /^[\w-]+\|(temperature|humidity)$/.test(key) && /^(sensor\.\w+|weather\.\w+|none)$/.test(id)),
    laundryPicks: cleanLaundry(p.laundryPicks),
    contactKinds: cleanMap(p.contactKinds, (id, kind) => /^binary_sensor\.\w+$/.test(id) && CONTACT_KINDS.includes(kind)),
    // Devices set by hand to be a vehicle or part of the house (vehicles.js), and players whose volume is another's: a TV that plays through a sound bar.
    vehicleKinds: cleanMap(p.vehicleKinds, (id, kind) => /^[\w-]+$/.test(id) && VEHICLE_KINDS.includes(kind)),
    volumeFrom: cleanMap(p.volumeFrom, (id, from) => isPlayer(id) && isPlayer(from) && id !== from),
    // 5.1 Media: Start Media's picks and Remove from Active Players, this display's (mediaactive.js). Not exported: it's the list as it is now.
    mediaActive: cleanActive(p.mediaActive),
    // Names shown on this display only; Home Assistant's names are never changed.
    aliases: Object.fromEntries(Object.entries(p.aliases && typeof p.aliases === 'object' ? p.aliases : {})
      .filter(([k, v]) => ITEM_ID.test(k) && typeof v === 'string' && v.trim()).slice(0, 300).map(([k, v]) => [k, v.trim().slice(0, 60)])),
    // What this display hides and how it orders each section (see arrange.js).
    hidden: withHaHidden(withPhoneMedia(withNewCards(withoutOldCards(cleanSections(p.hidden)), p.homeV), p, cleanDevice(p).deviceType), haIds),
    order: cleanSections(p.order),
    // Whose next alarm Home shows: a sensor, null (automatic) or 'off' (Home shows no alarm row).
    // Home's Energy card (2.38.0, src/core/energy.js): 'auto' (the Energy dashboard's power sensors), a power sensor, or null (no card).
    // A new display starts on 'auto'; one saved before 2.38.0 has no such field, so its Home stays as it was.
    energy: p.energy === 'auto' || (typeof p.energy === 'string' && /^sensor\.[\w]+$/.test(p.energy)) ? p.energy : null,
    alarm: p.alarm === 'off' || (typeof p.alarm === 'string' && /^sensor\.[\w]+$/.test(p.alarm)) ? p.alarm : null,
    // Where this display starts a timer: null (automatic), 'kiosk' (Kiosk Satellite's own) or a timer.* helper.
    // Timers on this display (2.15.11): off hides the Timer buttons and the countdowns on Home and in Clock Mode.
    timersOn: p.timersOn !== false,
    timer: p.timer === 'kiosk' || (typeof p.timer === 'string' && /^timer\.[\w]+$/.test(p.timer)) ? p.timer : null,
    // The helper last picked in the Timer popup (5.0.2, GitHub #83): it opens on that one next time, while it's idle.
    timerLast: typeof p.timerLast === 'string' && /^timer\.[\w]+$/.test(p.timerLast) ? p.timerLast : null,
    // Home's two tiles: the weather service, and the thermostat or temperature sensor for inside. null: automatic.
    weather: typeof p.weather === 'string' && /^weather\.[\w]+$/.test(p.weather) ? p.weather : null,
    inside: typeof p.inside === 'string' && /^(climate|sensor)\.[\w]+$/.test(p.inside) ? p.inside : null,
    camCols: ['2', '3', '4'].includes(String(p.camCols)) ? String(p.camCols) : 'auto',
    roomTileSize: Object.fromEntries(Object.entries(p.roomTileSize && typeof p.roomTileSize === 'object' ? p.roomTileSize : {}).filter(([k, v]) => /^[\w~-]{1,80}$/.test(k) && ['compact', 'standard'].includes(v)).slice(0, 100)),   // 202: a Classic Home room's device tile size
    doorbell: cleanDoorbell(p.doorbell),   // item 178: off unless switched on (on for tablets set up since 4.0)   // Security's camera columns (3.1.2, GitHub #21)
    liveCameras: (list(p.liveCameras) || []).filter(id => /^camera\.\w+$/.test(id)).slice(0, 300),
    // A PTZ camera's saved positions by name, as UniFi Protect knows them (ptz.js); Home is always there.
    ptzPresets: cleanPresets(p.ptzPresets),
    // The alarm panel Security shows (arm/disarm). null: none. Off unless chosen in Settings, since many
    // installs have an alarm_control_panel that isn't a real alarm system.
    alarmPanel: typeof p.alarmPanel === 'string' && /^alarm_control_panel\.[\w]+$/.test(p.alarmPanel) ? p.alarmPanel : null,
    // Ask "Are you sure?" before unlocking, opening the garage, or arming or disarming the alarm. On unless switched off.
    protect: cleanProtect(p.protect),   // Protect This House (3.1.0): ids null = the house locks, garage doors and gates
    confirmSecurity: p.confirmSecurity !== false,
    mediaByRoom: p.mediaByRoom !== false,   // 3.2.0: on for new and existing displays alike (asked for)
    // The entity ID at the bottom of the press-and-hold menu (2.12.3). On unless switched off.
    showIds: p.showIds !== false,
    // Home's Around the house card (called Status before it took in the lights and music): shown unless switched off, and open unless collapsed. Two settings, so hiding the card keeps how it was left.
    statusCard: p.statusCard !== false,
    statusOpen: p.statusOpen !== false,
    statusAuto: p.statusAuto !== false,   // collapsed, it opens by itself for something new (attention.js)
    // Home's other cards collapse the same way. (houseOpen: the same lines inside the room card, on a fixed layout with no Home room.)
    agendaOpen: p.agendaOpen !== false,
    shortcutsOpen: p.shortcutsOpen !== false,
    houseOpen: p.houseOpen !== false,
    roomOpen: p.roomOpen !== false,   // item 226: Classic Home's room card folds too
    peopleOpen: p.peopleOpen !== false,
    energyOpen: p.energyOpen !== false,
    shadesOpen: p.shadesOpen !== false,
    mediaOpen: p.mediaOpen !== false,
    cameraOpen: p.cameraOpen !== false,
    sportsOpen: p.sportsOpen !== false,
    // The camera on Home (2.42.0): one of Home Assistant's cameras, or null for the first one Security shows.
    homeCamera: typeof p.homeCamera === 'string' && /^camera\.\w+$/.test(p.homeCamera) ? p.homeCamera : null,
    // Sports scores (2.42.0, src/core/sports.js): TeamTracker sensors left off Home, whether it shows every game or only
    // game days ('gameday': the card is gone the rest of the week), and the teams' logos (off: their colors and short names).
    sportsOff: (list(p.sportsOff) || []).filter(s => /^(sensor|wrestling_show)\.\w+$/.test(s)).slice(0, 60),
    // Cards for single wrestling shows (3.0.0, src/core/wrestling.js): the integration's show_key of each, such as wwe_raw.
    wrShows: [...new Set((list(p.wrShows) || []).filter(s => WR_SHOW_KEY.test(s)))].slice(0, 40),
    sportsWhen: p.sportsWhen === 'gameday' ? 'gameday' : 'always',
    sportsLogos: p.sportsLogos !== false,
    // Show TeamTracker's teams and Wrestling Tracker's promotions on this display (3.0.0): off for someone who doesn't follow them.
    sportsTeamTracker: p.sportsTeamTracker !== false,
    sportsWrestling: p.sportsWrestling !== false,
    // Announcements (3.0, src/core/announce.js): voice or text first, and the speakers last sent to, on this display.
    announceMode: p.announceMode === 'text' ? 'text' : 'voice',
    announceLast: cleanChoice(p.announceLast),
    // The voice typed messages are read in on this display (3.1.0), until changed here; null: HA-nnounce's own (the house voice).
    announceVoice: cleanVoice(p.announceVoice),
    announceClear: cleanAnnClear(p.announceClear),
    announceDefault: typeof p.announceDefault === 'string' && /^[\w-]{1,40}$/.test(p.announceDefault) ? p.announceDefault : null,
    // Climate on Phone and Mini: the modes and fan row under More, closed until opened (2.14.5).
    climateOpen: p.climateOpen === true,
    // Where Home's cards sit, for each kind of layout that was rearranged (see homelayout.js).
    homeLayout: normalizeHomeLayout(p.homeLayout, haIds),
    pageLayouts: normalizePageLayouts(p.pageLayouts),
    // The Home Assistant person this display belongs to (personalizes the greeting).
    person: typeof p.person === 'string' && /^person\.[\w]+$/.test(p.person) ? p.person : null,
    // The device it was last opened on (deviceMark in device.js), so the same phone at another address can find it again.
    seen: typeof p.seen === 'string' && p.seen.length <= 600 ? p.seen : null,
    // Calendars this display leaves out (Calendar page and Home's Up next). New calendars show until switched off.
    calendarsOff: (list(p.calendarsOff) || []).filter(s => /^calendar\.[\w]+$/.test(s)).slice(0, 100),
    calView: cleanCalView(p.calView),   // the Calendar page's Day, Week or Month (3.0.7); Month until chosen
    upNextDate: ['md', 'dm'].includes(p.upNextDate) ? p.upNextDate : 'off',   // GitHub #24: the date after the weekday in Up next
    // The Calendar page's to-dos and forecast (3.1.0, item 85), off for a display saved before them; calendars hidden by its chips.
    calExtras: cleanCalExtras(p.calExtras),
    calPageOff: cleanCalPageOff(p.calPageOff),
    saver: cleanSaver(p.saver, normalizeClock(p.clock)),   // which screen saver, and when (3.0.0): Night Clock (Clock Mode until then) unless chosen
    ticker: cleanTicker(p.ticker),
    feed: cleanFeed(p.feed, p.ticker),   // PG News Feed (5.0, item 230): on the first time, with the ticker's own calendars; after that the saved choice stands   // the calendar ticker along the bottom (3.0.0): off, or on with Up next's calendars or its own
    // Alerts this display ignores: `${type}|${deviceId}` (see health.js). Kept until restored, even while the issue is clear.
    ignored: (list(p.ignored) || []).filter(s => ISSUE_KEY.test(s)).slice(0, 500),
    layout: ['auto', 'wide', 'compact', 'mini', 'portrait', 'phone'].includes(p.layout) ? p.layout : 'auto',
    // Where the navigation sits: upright, in landscape and on a phone each keep their own side, so a display that turns doesn't lose one.
    dock: cleanDock(p.dock, d.dock),
    dockWide: cleanDock(p.dockWide, d.dockWide),
    dockPhone: cleanDock(p.dockPhone, d.dockPhone),
    dockPhoneWide: DOCKS.includes(p.dockPhoneWide) ? p.dockPhoneWide : null,
    // A phone's page buttons slide when they don't all fit (2.15.6, on for every display), or the first four stay put and the rest go under More.
    navScroll: p.navScroll !== false,
    // Home Assistant's sidebar hidden on this display (3.1.0, GitHub #18); off until switched on.
    hideSidebar: p.hideSidebar === true,
    pageOrder: cleanPageOrder(p.pageOrder, cleanHaPages(p.haPages).map(x => haPageKey(x.id))),
    // The page this display opens on and returns to. Kept while that page is switched off; startPage() says what applies.
    defaultPage: PAGES.some(([k]) => k === p.defaultPage) || cleanHaPages(p.haPages).some(x => haPageKey(x.id) === p.defaultPage) ? p.defaultPage : 'home',
    // An input_select or input_text an automation sets to a page's name, so this display opens it (punch list 54).
    pageHelper: typeof p.pageHelper === 'string' && /^input_(select|text)\.\w+$/.test(p.pageHelper) ? p.pageHelper : null,
    idleHome: IDLE_CHOICES.includes(+p.idleHome) ? +p.idleHome : DEFAULT_IDLE_HOME,
    popupClose: POPUP_CHOICES.includes(+p.popupClose) ? +p.popupClose : DEFAULT_POPUP_CLOSE,
    // Regional formats (units.js). 'auto' follows Home Assistant.
    unitTemp: TEMP_UNITS.includes(p.unitTemp) ? p.unitTemp : 'auto',
    timeFormat: TIME_FORMATS.includes(p.timeFormat) ? p.timeFormat : 'auto',
    timeZone: TIME_ZONES.includes(p.timeZone) ? p.timeZone : 'auto',   // 3.5.0, GitHub #38
    unitMeasure: MEASURES.includes(p.unitMeasure) ? p.unitMeasure : 'auto',
    tempStep: TEMP_STEPS.includes(p.tempStep) ? p.tempStep : 'auto',
    pgButton: cleanPgButton(p.pgButton, PAGES.map(([k]) => k)),   // the rail's PG button: Clock Mode, a page or a device (3.0.0)   // Temperature steps: 'auto' follows each thermostat
    locked: p.locked === true,   // Interface lock: controls work, rearranging doesn't. A guard against slips, not security, so it has no PIN.
    // The touch lesson was finished (or a display saved before there was one was already set up, so its people know their way around).
    learned: typeof p.learned === 'boolean' ? p.learned : !!(p.os || p.room || p.updatedAt > 0),
    // The theme (SKINS). Mode (saved as `theme`, its name since the first release) and accent belong to Flat and Studio, tint to Studio; another theme leaves them as they were.
    skin: SKINS.includes(p.skin) ? p.skin : 'flat',
    // Each theme's own settings (2.18: Christmas's lights and snow), kept when another theme is chosen (themefile.js THEME_OPTS).
    themeOpts: normalizeThemeOpts(p.themeOpts),
    // Theme schedule (2.16): rules of a date range and a theme, top wins, and an input_select that can name the theme (schedule.js). `skin` stays the display's own.
    themeSchedule: normalizeSchedule(p.themeSchedule, SKINS),
    // A theme picked while the schedule chose another (2.24.1): {over: the theme the schedule showed}. The pick shows until the schedule's own choice changes.
    themeHold: p.themeHold && SKINS.includes(p.themeHold.over) ? {over: p.themeHold.over} : null,
    // Birthdays (2.17): people to celebrate with the birthday overlay, and a calendar of birthdays (birthday.js). Empty until someone is added.
    birthdays: normalizeBirthdays(p.birthdays),
    theme: ['auto', 'dark', 'light'].includes(p.theme) ? p.theme : 'auto',
    accent: str(p.accent, d.accent),
    // Background tint for the flat theme: 'auto' follows the time of day, the rest are fixed colors (both modes).
    tint: TINTS.includes(p.tint) ? p.tint : 'auto',
    // Background motion: 'auto' moves unless the device asks for reduced motion or the display is too slow; 'on' always moves; 'off' holds the background still.
    motion: ['auto', 'on', 'off'].includes(p.motion) ? p.motion : 'auto',
    // Animations off: low-power mode for older or slower displays. Everything is static: no animation, transition or blur.
    // One Animation switch since 2.25.0. A display saved before then with Background motion off (no motionV) starts with Animation off,
    // the nearest to holding still; Background motion and the theme effects' own settings are kept but nothing reads them.
    animations: p.animations !== false && (p.motionV >= 1 || p.motion !== 'off'),
    motionV: 1,
    // Enhanced display effects (4.1.0): off is the lightweight mode for an older or slower display. It holds everything still, as Animation off
    // does, and keeps Tile effects to Calm, without changing either saved choice, so turning it back on brings them back. Each synced
    // device keeps its own (OWN_FIELDS), so one slow panel doesn't slow the others; an export carries it with the device's layout and motion.
    effects: p.effects !== false,
    // Performance mode (232, 5.0): Full effects, Balanced or Low power, and Rest when idle. Low power is `effects` off, so every display
    // keeps its look on update (on → Full effects, off → Low power) and a 4.x device turning effects back on reads as Full effects.
    // Rest when idle keeps its choice under Low power (hidden there, used again on leaving it); restOf() says what applies.
    perf: perfOf(p), rest: REST_CHOICES.includes(p.rest) ? p.rest : perfOf(p) === 'balanced' ? 10 : 0,
    // Light sliders and tiles fill in the accent color; the bulb's own color stays on its icon and color button.
    accentSliders: p.accentSliders === true,
    // Enhanced animations: an animated sky behind Home's Outside tile and the forecast (src/ui/wxsky.js). Off by default (2.14.4).
    // Enhanced weather animations: on by default since 2.15.7, and switched on once for displays saved before then (no fxV); after that, their choice stands.
    weatherFx: p.fxV >= 1 ? p.weatherFx === true : true,
    fxV: 1,
    // The update notice on Home (admins only): on unless switched off; `updateLater` is the version put off with Later.
    updateNotice: p.updateNotice !== false,
    updateLater: typeof p.updateLater === 'string' && /^v?\d+(\.\d+){0,3}([-+][\w.]+)?$/.test(p.updateLater) ? p.updateLater : null,
    // Flat's color: neutral (one accent, as before 2.14.1) or by kind (each page and kind of device has a hue of its own).
    flatColor: p.flatColor === 'kind' ? 'kind' : 'neutral',
    // Flat's own background photo (2.40.0): uploaded to Home Assistant, only its address kept. Null: Flat's plain background.
    flatPhoto: isUploadedPhoto(p.flatPhoto) ? p.flatPhoto : null,
    // Rooms page tiles: large (as before 2.14.1), short (about half as tall), or photos (rooms with a Home Assistant photo stay large and show it).
    roomTiles: ['large', 'short', 'photos'].includes(p.roomTiles) ? p.roomTiles : 'large',
    roomsGray: p.roomsGray === true,   // GitHub #26
    roomIcons: p.roomIcons === 'icons' ? 'icons' : 'text',   // item 145: the Rooms page tiles' line as words (default) or icons with counts
    photoNames: p.photoNames !== false,   // 3.7.5: room names on photo tiles, on this display (each room can still hide its own)
    // Room photo in the popup: on by default since 3.7.1, and turned on once for displays saved before (no roomsV); after that, their choice stands.
    roomPopPhoto: p.roomsV >= 1 ? p.roomPopPhoto === true : true,
    roomActivity: p.roomActivity !== false,   // item 122: on unless turned off
    airTips: p.airTips === true,
    clockWeather: p.clockWeather === true,   // 227: Classic Home's Time card carries the weather (off unless turned on)
    roomCamera: p.roomCamera !== false,
    annView: p.annView === 'rooms' ? 'rooms' : 'devices',   // 3.7.1: Announcements' speakers by device or by room   // item 124: the room popup's camera button, on unless turned off   // item 123: airing tips, off unless turned on
    findSeen: Number.isFinite(+p.findSeen) && +p.findSeen > 0 ? +p.findSeen : null,   // item 121: Find a Device's New devices, marked seen (seconds)   // item 120: the room's picture behind the room popup's heading
    // Device tiles (3.7.0, item 111): auto, large, small, smallphoto or photo; one saved before keeps its look (cleanDeviceTiles).
    // Round by default since 3.7.1 (small tiles, a device's photo in a circle): displays saved before (no roomsV) move to it once, unless on Photo.
    deviceTiles: (v => (p.roomsV >= 1 || v === 'photo' ? v : 'smallphoto'))(cleanDeviceTiles(p.deviceTiles, p.roomTiles)),
    roomsV: 1,
    photoLinkV: 1,   // 3.7.1: room photo choices linked (photoLinkPatch)
    tilePhotos: cleanTilePhotos(p.tilePhotos),   // shortcut tiles' photos on this display (3.7.0, item 110)
    roomsNoName: [...new Set((list(p.roomsNoName) || []).filter(s => typeof s === 'string' && s))].slice(0, 300),   // photo tiles shown without their name (3.7.0)
    // Item 147: an icon chosen on this display for a device, by entity id: one of PG Dash's line icons, or Home Assistant's (mdi:).
    icons: Object.fromEntries(Object.entries(p.icons && typeof p.icons === 'object' && !Array.isArray(p.icons) ? p.icons : {})
      .filter(([id, v]) => /^[a-z_]+\.[\w-]+$/.test(id) && typeof v === 'string' && /^([a-z][A-Za-z0-9]{1,20}|mdi:[a-z0-9-]{1,60})$/.test(v)).slice(0, 500)),
    roomsColor: [...new Set((list(p.roomsColor) || []).filter(s => typeof s === 'string' && s))].slice(0, 300),   // rooms kept in color with Gray when off (GitHub #42)
    // Tiles (3.0): Home's style, Classic until someone picks Tiles; its screens per class of size (tileset.js), kept while Classic shows.
    homeStyle: p.homeStyle === 'tiles' ? 'tiles' : 'classic',
    tiles: p.tiles && typeof p.tiles === 'object' && !Array.isArray(p.tiles) ? cleanTiles(p.tiles) : null,
    watch: Array.isArray(p.watch) ? [...new Set(p.watch.filter(x => typeof x === 'string' && /^[\w.-]{1,80}$/.test(x)))].slice(0, 40) : null,   // which appliances this display watches; null is all
    coversName: Object.hasOwn(COVER_NAMES, p.coversName) ? p.coversName : 'shades',
    coverSwipe: p.coverSwipe === 'updown' ? 'updown' : 'across',   // how a finger moves a shade's tile: left to right, or up and down
    carLow: [10, 15, 20, 25].includes(+p.carLow) ? +p.carLow : 15,   // Vehicles: fuel or battery under this percent shows red
    carHide: Array.isArray(p.carHide) ? [...new Set(p.carHide.filter(k => ['odometer', 'lock', 'climate', 'tires', 'updated'].includes(k)))] : [],   // Vehicles: stat tiles left off each card
    carFold: cleanCarFold(p.carFold),
    // Security's lists folded to their title on this display (issue 11).
    secFold: Array.isArray(p.secFold) ? [...new Set(p.secFold.filter(k => SEC_FOLDS.includes(k)))] : [],
    // Start for a car that starts through an action (3.0, punch list 62): the last length and temperature, by car.
    carStart: Object.fromEntries(Object.entries(p.carStart && typeof p.carStart === 'object' && !Array.isArray(p.carStart) ? p.carStart : {}).filter(([k, v]) => /^[\w-]{1,80}$/.test(k) && Number.isFinite(+v?.min) && Number.isFinite(+v?.temp)).slice(0, 20).map(([k, v]) => [k, {min: +v.min, temp: +v.temp}])),
    carCard: cleanCarCard(p.carCard),   // Vehicles: per car, standard parts moved to Details and readings added to the card   // Vehicles Details: rows moved behind, or out from behind, Show more and More controls
    mediaAdd: p.mediaAdd !== false,   // Home's "Add a speaker or TV" box, for a room with none; held, it can be hidden
    // All secure on Home's Around the house: a chip in the title line (2.15.8) or its own row, as before 2.15.8.
    allSecure: p.allSecure === 'row' ? 'row' : 'chip',
    // 217 (GitHub #73): the Alerts page's items shown beside All secure: none, smoke/CO/leak sensors' (the default, older displays too) or all.
    houseAlerts: ['off', 'all'].includes(p.houseAlerts) ? p.houseAlerts : 'safety',
    // Family (3.1.0): the chores list (null: the one called Chores; 'off': none here), who's acting on this display, and the coin's sounds.
    choresList: p.choresList === 'off' || /^todo\.\w+$/.test(p.choresList) ? p.choresList : null,
    choresMine: p.choresMine !== false,   // 146: on for every display, old ones too (you said 2026-12-27)
    familyWho: ['login', 'ask'].includes(p.familyWho) ? p.familyWho : 'auto',
    sounds: p.sounds !== false,
    ringAnyone: p.ringAnyone === true,
    // Clock Mode: screensaver, schedule, what it shows, its quick actions and burn-in reduction (see clock.js).
    clock: normalizeClock(p.clock),
    // Other devices synced with this display (Setup's Sync with another, item 50): each one's own device answers (cleanDevices).
    devices: cleanDevices(p.devices),
    // What this device is called (Setup's name step), e.g. Sam’s phone: each synced device has its own, so Settings can list them.
    usedAt: Number.isFinite(+p.usedAt) && +p.usedAt > 0 ? +p.usedAt : null,   // when this device last had it open (store.touch)
    // 225: when someone last tapped, typed or scrolled on this device (store.markUse); never the screensaver, an idle page or another display.
    interactedAt: Number.isFinite(+p.interactedAt) && +p.interactedAt > 0 ? +p.interactedAt : null,
    deviceName: typeof p.deviceName === 'string' && p.deviceName.trim() ? p.deviceName.trim().slice(0, 60) : null,
    updatedAt: Number.isFinite(+p.updatedAt) ? +p.updatedAt : 0,
  };
}

// ── Synced displays (punch list 50) ─────────────────────────────────────
// A display can be open on several devices: Setup's "Sync with another" links a browser to a display already set up, and from
// then on they share one profile in Home Assistant. Each linked browser has an entry in `profile.devices`, under its own random
// id (BROWSER_KEY), with what belongs to that device alone. The first device keeps its answers at the top of the profile.
/** A device of another kind (system, type or size) keeps these of its own; one of the same kind shares them with the display. */
export const KIND_FIELDS = ['os', 'deviceType', 'deviceSize', 'layout', 'dock', 'dockWide', 'dockPhone', 'dockPhoneWide'];
/** Always each device's own: where it was last opened (deviceMark), when (usedAt), whether it has had the Dashboard Tutorial, and its name (so each one is told apart). */
export const OWN_FIELDS = ['seen', 'usedAt', 'interactedAt', 'learned', 'deviceName', 'name', 'effects', 'perf', 'rest'];
const kindOf = p => `${p?.os}|${p?.deviceType}|${p?.deviceSize}`;
const pick = (p, keys) => Object.fromEntries(keys.filter(k => p && Object.hasOwn(p, k)).map(k => [k, p[k]]));
const BROWSER_ID = /^[\w-]{4,40}$/;

/** `devices` from storage: {browser: {at, gone?, …its own fields}}. `gone` is a device that stopped syncing, kept so a merge can't bring it back. */
function cleanDevices(v) {
  const out = {};
  if (!v || typeof v !== 'object' || Array.isArray(v)) return out;
  for (const [bid, e] of Object.entries(v).slice(0, 30)) {
    if (!BROWSER_ID.test(bid) || !e || typeof e !== 'object') continue;
    const at = Number.isFinite(+e.at) ? +e.at : 0;
    if (e.gone) { out[bid] = {at, gone: true}; continue; }
    const keys = [...KIND_FIELDS, ...OWN_FIELDS].filter(k => Object.hasOwn(e, k)), clean = normalizeProfile(pick(e, keys), 'x');
    out[bid] = {at, ...pick(clean, keys)};
    if (!Object.hasOwn(e, 'name') && clean.deviceName) out[bid].name = clean.deviceName;   // synced in 2.34.0, when only deviceName was its own
  }
  return out;
}
/** Both copies' devices, the newer entry of each. */
export function mergeDevices(a = {}, b = {}) {
  const out = {...a};
  for (const [k, e] of Object.entries(b || {})) if (!out[k] || +e.at > +out[k].at) out[k] = e;
  return out;
}
/** Is this browser one of the display's synced devices? */
export const syncEntry = (p, bid) => { const e = bid && p?.devices?.[bid]; return e && !e.gone ? e : null; };
/** The display as this browser sees it: the shared settings with its own device's on top. */
export function syncView(p, bid) {
  const e = syncEntry(p, bid);
  return e ? {...p, ...pick(e, [...KIND_FIELDS, ...OWN_FIELDS])} : p;
}
/**
 * What to keep for `view`, this browser's edit of a display, when `stored` is the display as last known. A synced device keeps
 * its own answers in its entry and leaves the first device's alone; a device of the same kind shares layout and the
 * navigation's place. When the first device changes its kind, the devices that shared it keep what they had.
 */
export function syncSplit(stored, view, bid, at) {
  const devices = mergeDevices(stored?.devices, view.devices), e = syncEntry({devices}, bid);
  if (!stored || !e) {
    if (stored && kindOf(stored) !== kindOf(view)) {
      for (const [k, d] of Object.entries(devices)) if (!d.gone && !Object.hasOwn(d, 'os')) devices[k] = {...d, ...pick(stored, KIND_FIELDS)};
    }
    // Performance mode (Enhanced display effects until 5.0) is each device's own: when the first device changes it, a synced device
    // that never chose keeps what it had.
    if (stored && (stored.effects !== false) !== (view.effects !== false)) {
      for (const [k, d] of Object.entries(devices)) if (!d.gone && !Object.hasOwn(d, 'effects')) devices[k] = {...d, effects: stored.effects !== false};
    }
    // (perf and rest only once a 5.0 display has written them: data last written by 4.x has neither, and nothing to keep.)
    const choice = {perf: x => (x?.perf === 'balanced' ? 'balanced' : 'full'), rest: x => (REST_CHOICES.includes(x?.rest) ? x.rest : 0)};
    for (const [f, of] of Object.entries(choice)) if (stored && Object.hasOwn(stored, f) && of(stored) !== of(view)) {
      for (const [k, d] of Object.entries(devices)) if (!d.gone && !Object.hasOwn(d, f)) devices[k] = {...d, [f]: of(stored)};
    }
    return {...view, devices};
  }
  const own = kindOf(view) !== kindOf(stored);
  devices[bid] = {at, ...pick(view, OWN_FIELDS), ...(own ? pick(view, KIND_FIELDS) : {})};
  return {...view, ...pick(stored, OWN_FIELDS), ...(own ? pick(stored, KIND_FIELDS) : {}), devices};
}
/** The other devices synced with a display, for Settings. */
export const syncedDevices = (p, bid) => Object.entries(p?.devices || {}).filter(([k, e]) => !e.gone && k !== bid).map(([k, e]) => ({id: k, ...e}));

/** Themes: 'flat' is the default, with its modes and accents; 'studio' (Flat before 2.12) adds a background that can move. The others bring their own colors and are always dark. */
export const SKINS = ['flat', 'studio', 'starship', 'synthwave', 'christmas', 'winter', 'spring', 'summer', 'fall', 'halloween', 'datarain', 'beach', 'lodge', 'chalet', 'hyperspace', 'command', 'kaiju', 'sakura'];
/** Themes that follow the display's Mode (auto, dark or light) and accent. Only Studio has a background (tint); the seasonal themes are Flat underneath. Beach House follows the Mode but keeps its own accent. */
export const MODE_SKINS = ['flat', 'studio', 'christmas', 'winter', 'spring', 'summer', 'fall', 'halloween', 'beach'];
/** Themes with something moving behind the cards, so Background motion applies to them. */
export const MOVING_SKINS = ['studio', 'synthwave', 'christmas', 'winter', 'spring', 'summer', 'fall', 'halloween', 'datarain', 'sakura', 'beach', 'lodge', 'chalet', 'hyperspace', 'command', 'kaiju'];
export const TINTS = ['auto', 'red', 'green', 'blue', 'purple', 'neutral'];

export function applyPreset(profile, key) {
  const p = PRESETS[key];
  if (!p) return profile;
  // 'home' saves an empty list: the Home room is always reachable, so a display moved to another room follows it.
  return {...profile, preset: key, services: [...p.services], rooms: p.rooms === 'all' ? 'all' : [], roomsOff: []};
}

/** Can this display open that room? The Home room is always reachable. */
export function canReachRoom(profile, roomId) {
  return roomId === profile.room || (Array.isArray(profile.rooms) ? profile.rooms.includes(roomId) : !profile.roomsOff?.includes(roomId));
}
export function hasService(profile, service) {
  const own = haPageOf(profile, service);
  return own ? !own.off : profile.services.includes(service);
}
/** A saved page order: every page once, with ones it doesn't know about last. Empty when it's the standard order. */
const PAGE_AFTER = {weather: 'climate'};
function cleanPageOrder(v, extra = []) {
  const all = PAGES.map(([k]) => k), own = [...new Set((Array.isArray(v) ? v : []).filter(k => all.includes(k) || extra.includes(k)))];
  const order = [...own, ...all.filter(k => !own.includes(k) && !PAGE_AFTER[k])];
  // Weather (3.1.0) was split from Climate, so an order saved before it gets it right after Climate rather than last.
  for (const [k, after] of Object.entries(PAGE_AFTER)) if (!own.includes(k)) order.splice(order.indexOf(after) + 1, 0, k);
  return order.join() === all.join() ? [] : order;
}
/** Every page, on or off, in this display's order. */
export function orderedPages(profile) {
  const order = profile.pageOrder || [], own = (profile.haPages || []).map(x => haPageKey(x.id));
  const keys = order.length ? order : PAGES.map(([k]) => k);
  return [...keys, ...own.filter(k => !keys.includes(k))].map(k => pageEntry(k, profile)).filter(Boolean);   // a page of cards not yet placed goes last
}
/** The full page order after the dock's icons were dragged: the dock's pages take the dock's new order, in the places dock pages held; the rest stay where they were. */
export function dockOrder(all, moved) {
  const q = [...moved];
  return all.map(k => (moved.includes(k) ? q.shift() : k));
}
/** The pages this display shows, in its order. Settings isn't one of them: it's always reachable, and always last. */
export function enabledPages(profile) { return orderedPages(profile).filter(([k]) => k === 'home' || hasService(profile, k)); }
/** The page to open at startup and return to: the chosen one while it's switched on, otherwise Home. */
/**
 * The page a value names on this display: a page's key (security) or its name here (Security, or Shades by its own name), any
 * case, and only a page this display has on. Anything else names none. For Follow a helper and `?page=` (punch list 54).
 */
export function namedPage(value, profile) {
  const v = String(value ?? '').trim().toLowerCase();
  if (!v) return null;
  return enabledPages(profile).find(([k, n]) => k === v || String(n).toLowerCase() === v || String(pageEntry(k, profile)?.[1] || '').toLowerCase() === v)?.[0] || null;
}

export function startPage(profile) {
  return enabledPages(profile).some(([k]) => k === profile.defaultPage) ? profile.defaultPage : 'home';
}
/** Shows or hides a service page on this display, keeping the standard page order. */
export function togglePage(profile, service, on) {
  if (!SERVICES.includes(service)) return profile.services;
  return SERVICES.filter(s => (s === service ? on : profile.services.includes(s)));
}

export const CAM_SC_MAX = 8;
const CAM_SC_ID = /^(light|switch|fan|cover|lock|scene|script)\.\w+$/;
function cleanCamShortcuts(v) {
  const out = {};
  for (const [cam, ids] of Object.entries(v && typeof v === 'object' && !Array.isArray(v) ? v : {}).slice(0, 100)) {
    const list = Array.isArray(ids) ? [...new Set(ids.filter(x => typeof x === 'string' && CAM_SC_ID.test(x)))].slice(0, CAM_SC_MAX) : [];
    if (/^camera\.\w+$/.test(cam) && list.length) out[cam] = list;
  }
  return out;
}

/** House-wide settings shared by every display: devices hidden from PG Dash. */
export function normalizeHousehold(h) {
  const hidden = Array.isArray(h?.hidden) ? [...new Set(h.hidden.filter(x => typeof x === 'string' && /^[a-z_]+\.[\w]+$/.test(x)))] : [];
  // Car photos uploaded in PG Dash (device → Home Assistant's image address), for when the car's integration has none.
  const carPhotos = cleanMap(h?.carPhotos, (d, url) => /^[\w-]+$/.test(d) && typeof url === 'string' && /^(\/api\/image\/serve\/[\w-]+\/\d+x\d+|https:\/\/\S+)$/.test(url));
  // Calendar colors chosen in Settings → Calendar (calendar → one of CAL_PALETTE); the others are given theirs in order.
  const calColors = cleanMap(h?.calColors, (id, c) => /^calendar\.\w+$/.test(id) && CAL_PALETTE.includes(c));
  // Watching (3.0): Got it, cleared on every display, with the cycle cleared (its finish time) so the next one still shows.
  const watchCleared = cleanWatchCleared(h?.watchCleared);
  // A camera popup's shortcuts (3.0), set by an admin for every display: camera → up to CAM_SC_MAX devices, scenes or scripts.
  const camShortcuts = cleanCamShortcuts(h?.camShortcuts);
  // Announcements' saved speaker sets (3.0), on every display.
  const announceSets = cleanSets(h?.announceSets);
  // Home Assistant alarms made in PG Dash (3.0, src/core/alarms.js): each is an automation too; this list is what every display shows.
  const alarms = cleanAlarms(h?.alarms);
  // Ring device (3.1.0): this login's phone to ring for a person, when they have more than one (person → notify service).
  const ringDevice = cleanMap(h?.ringDevice, (id, svc) => /^person\.\w+$/.test(id) && /^mobile_app_[a-z0-9_]+$/.test(svc));
  // A person's photo for a calendar (3.1.0, item 85): calendar → person, in place of its color dot.
  const calPeople = cleanMap(h?.calPeople, (id, who) => /^calendar\.\w+$/.test(id) && /^person\.\w+$/.test(who));
  // Shortcut tiles' photos an admin turned on for every display (3.7.0, item 110).
  const tilePhotos = cleanTilePhotos(h?.tilePhotos);
  // Media Favorites (5.1): music, shows and apps on the Media page's shelf, on every display of this login (mediafavs.js).
  const mediaFavs = cleanFavs(h?.mediaFavs);
  return {hidden, carPhotos, tilePhotos, mediaFavs, calColors, calPeople, watchCleared, camShortcuts, announceSets, alarms, ringDevice, updatedAt: Number.isFinite(+h?.updatedAt) ? +h.updatedAt : 0};
}

/** How many of today's settings a saved copy has. An older PG Dash writes a copy back without the ones it doesn't know. */
const fieldsIn = p => Object.keys(defaultProfile('')).filter(k => Object.hasOwn(p, k)).length;

/**
 * This display's profile with what an older PG Dash left out of it put back. Until 2.8, each version wrote every profile again with only the fields
 * it knew, so a display that loaded an older copy once (a cached page, two installs) lost its newer settings. `own` is the copy only this display writes.
 * The same edit: `own` is that edit, whole. A newer edit: it stands, and only the settings missing from it come from `own`, unless the display was reset.
 */
function recover(saved, own) {
  if (!own || typeof own !== 'object') return saved;
  if (!saved || !(+saved.updatedAt > +own.updatedAt)) return own;
  if (own.os && !saved.os) return saved;
  return {...own, ...saved, ...(own.clock && saved.clock ? {clock: {...own.clock, ...saved.clock}} : {})};
}

/** Newest edit of each profile wins, and of two copies of the same edit the more complete one; nothing is lost when one side is missing a display. */
export function mergeProfiles(a = {}, b = {}) {
  const out = {};
  for (const id of new Set([...Object.keys(a), ...Object.keys(b)])) {
    const x = a[id] ? normalizeProfile(a[id], id) : null, y = b[id] ? normalizeProfile(b[id], id) : null;
    out[id] = !x ? y : !y ? x : y.updatedAt > x.updatedAt || (y.updatedAt === x.updatedAt && fieldsIn(b[id]) > fieldsIn(a[id])) ? y : x;
    if (x && y) out[id] = {...out[id], devices: mergeDevices(x.devices, y.devices), usedAt: Math.max(+x.usedAt || 0, +y.usedAt || 0) || null, interactedAt: Math.max(+x.interactedAt || 0, +y.interactedAt || 0) || null};   // each synced device writes its own entry; touch() doesn't date the display   // each synced device writes its own entry
  }
  return out;
}

/**
 * @param {object} deps
 * @param {{sendMessagePromise:(msg:object)=>Promise<any>}|null} deps.connection  hass.connection
 * @param {Storage} [deps.local] localStorage
 * @param {() => number} [deps.now]
 */
/** This display's profile as this browser last kept it, read at once (no Home Assistant round trip), or null on a new device. */
export function cachedProfile(local = globalThis.localStorage) {
  try {
    const id = local?.getItem(DEVICE_KEY);
    if (!id) return null;
    const own = JSON.parse(local.getItem(OWN_KEY) || 'null'), mine = JSON.parse(local.getItem(LOCAL_KEY) || 'null')?.[id];
    const p = own?.id === id ? own : mine;
    return p && typeof p === 'object' ? syncView(normalizeProfile(p, id), local.getItem(BROWSER_KEY)) : null;
  } catch { return null; }
}

/**
 * The card's look before the first render, so the first paint is this display's theme and not the bare Studio styles underneath
 * (the shared CSS is Studio's). Same rules as `_render()`; with no profile it's Flat, which draws no background.
 */
export function startLook(p, {states, tz, names, prefersDark = true, now = new Date()} = {}) {
  const shown = p ? shownSkin(p, {now, tz, states, names}).skin : 'flat';
  return {
    skin: OVER_FLAT_SKINS.includes(shown) ? 'flat' : shown,
    theme: !MODE_SKINS.includes(shown) ? 'dark' : modeNow(p?.theme || 'auto', states, !!prefersDark),
    accent: p?.accent || 'blue', tint: p?.tint || 'auto', palette: p?.flatColor || 'neutral', phase: phaseOf(zHour(now)),
  };
}

export function createProfileStore({connection, local = globalThis.localStorage, now = () => Date.now()}) {
  let displays = {}, household = normalizeHousehold(null);
  const readJSON = key => { try { return JSON.parse(local?.getItem(key) || 'null'); } catch { return null; } };
  const readLocal = () => readJSON(LOCAL_KEY) || {};
  const ownId = () => { try { return local?.getItem(DEVICE_KEY) || null; } catch { return null; } };
  /** This browser's id among a display's synced devices, made the first time it's needed. */
  const browserId = () => {
    try {
      let b = local?.getItem(BROWSER_KEY);
      if (!b) { b = `b-${Math.random().toString(36).slice(2, 10)}${now().toString(36)}`; local?.setItem(BROWSER_KEY, b); }
      return b;
    } catch { return null; }
  };
  /** Keeps `view` (this browser's edit of a display) as its stored form. */
  const keep = view => { const p = normalizeProfile(syncSplit(displays[view.id], view, browserId(), now()), view.id); displays = {...displays, [p.id]: p}; return p; };
  /** Keeps this display's profile a second time. Called after every change to it, never before `load` has looked at the old copy. */
  const keepOwn = () => { const p = displays[ownId()]; try { if (p) local.setItem(OWN_KEY, JSON.stringify(p)); } catch { /* storage full or blocked */ } };
  const writeLocal = () => {
    keepOwn();
    try { local?.setItem(LOCAL_KEY, JSON.stringify(displays)); local?.setItem(HOUSE_KEY, JSON.stringify(household)); return !!local; } catch { return false; /* storage full or blocked */ }
  };
  const newer = (a, b) => (normalizeHousehold(b).updatedAt > normalizeHousehold(a).updatedAt ? normalizeHousehold(b) : normalizeHousehold(a));

  async function readRemote() {
    if (!connection) return null;
    try { const v = (await connection.sendMessagePromise({type: 'frontend/get_user_data', key: PROFILE_KEY}))?.value; return {displays: v?.displays || {}, household: v?.household || null}; }
    catch { return null; }
  }
  async function writeRemote() {
    if (!connection) return false;
    try { await connection.sendMessagePromise({type: 'frontend/set_user_data', key: PROFILE_KEY, value: {v: 1, displays, household}}); return true; }
    catch { return false; }
  }

  return {
    async load() {
      const remote = await readRemote();
      const mine = readLocal(), theirs = remote?.displays || {}, id = ownId(), own = readJSON(OWN_KEY);
      displays = mergeProfiles(mine, theirs);
      if (id && own?.id === id) {
        const newest = !mine[id] ? theirs[id] : !theirs[id] ? mine[id] : +theirs[id].updatedAt > +mine[id].updatedAt ? theirs[id] : mine[id];
        const merged = displays[id]?.devices;
        displays[id] = normalizeProfile(recover(newest, own), id);
        if (merged) displays[id] = normalizeProfile({...displays[id], devices: mergeDevices(displays[id].devices, merged)}, id);   // a device that synced since this one last saved stays
      }
      household = newer(readJSON(HOUSE_KEY), remote?.household);
      writeLocal();
      if (remote && (JSON.stringify(mergeProfiles(remote.displays, {})) !== JSON.stringify(displays)
        || JSON.stringify(normalizeHousehold(remote.household)) !== JSON.stringify(household))) await writeRemote();
      return displays;
    },
    all: () => displays,
    household: () => household,
    /** Hide or show a device on every display in the house. */
    async setHidden(entityId, hide) {
      const set = new Set(household.hidden);
      hide ? set.add(entityId) : set.delete(entityId);
      household = normalizeHousehold({...household, hidden: [...set], updatedAt: now()});
      writeLocal();
      return writeRemote();
    },
    /** A car's photo for every display, or null to go back to the integration's own. */
    async setCarPhoto(device, url) {
      const {[device]: _was, ...rest} = household.carPhotos || {};
      household = normalizeHousehold({...household, carPhotos: url ? {...rest, [device]: url} : rest, updatedAt: now()});
      writeLocal();
      return writeRemote();
    },
    /** A calendar's color for every display, or null for the automatic one. */
    /** Shortcut tiles' photos for every display (3.7.0, item 110): the whole map. */
    async setTilePhotos(map) {
      household = normalizeHousehold({...household, tilePhotos: map, updatedAt: now()});
      writeLocal();
      return writeRemote();
    },
    /** Media Favorites (5.1): the whole shelf, in order, on every display of this login. */
    async setMediaFavs(list) {
      household = normalizeHousehold({...household, mediaFavs: list, updatedAt: now()});
      writeLocal();
      return writeRemote();
    },
    /** Watching's Got it (3.0): clears one finished cycle on every display. */
    async setWatchCleared(patch) {
      household = normalizeHousehold({...household, ...patch, updatedAt: now()});
      writeLocal();
      return writeRemote();
    },
    /** The household's alarms (3.0): the whole list, after its automations were written. */
    async setRingDevice(person, service) {
      const {[person]: _was, ...rest} = household.ringDevice || {};
      household = normalizeHousehold({...household, ringDevice: service ? {...rest, [person]: service} : rest, updatedAt: now()});
      writeLocal();
      return writeRemote();
    },
    async setAlarms(list) {
      household = normalizeHousehold({...household, alarms: list, updatedAt: now()});
      writeLocal();
      return writeRemote();
    },
    /** Announcements' saved speaker sets for every display (3.0): the whole list. */
    async setAnnounceSets(list) {
      household = normalizeHousehold({...household, announceSets: list, updatedAt: now()});
      writeLocal();
      return writeRemote();
    },
    /** A camera popup's shortcuts for every display (3.0); an empty list clears them. */
    async setCamShortcuts(cam, ids) {
      household = normalizeHousehold({...household, camShortcuts: {...household.camShortcuts, [cam]: ids}, updatedAt: now()});
      writeLocal();
      return writeRemote();
    },
    async setCalColor(id, color) {
      const {[id]: _was, ...rest} = household.calColors || {};
      household = normalizeHousehold({...household, calColors: color ? {...rest, [id]: color} : rest, updatedAt: now()});
      writeLocal();
      return writeRemote();
    },
    async setCalPerson(id, who) {
      const {[id]: _was, ...rest} = household.calPeople || {};
      household = normalizeHousehold({...household, calPeople: who ? {...rest, [id]: who} : rest, updatedAt: now()});
      writeLocal();
      return writeRemote();
    },
    deviceId() { return local?.getItem(DEVICE_KEY) || null; },
    browserId,
    /** Is this browser synced with a display another device set up first? */
    linked() { return !!syncEntry(displays[ownId()], browserId()); },
    /**
     * Setup's Sync with another: this browser becomes one of the devices of display `id`, with its own device answers
     * (`device`: os, deviceType, deviceSize, seen). It has the Dashboard Tutorial again, unless `device.learned` (synced from Settings by a device that has had it). → false when there's no such display.
     */
    async link(id, device, before = null) {
      const remote = await readRemote();   // the chosen display as it is now, not an old copy this browser kept
      if (remote) displays = mergeProfiles(displays, remote.displays);
      const p = displays[id], bid = browserId();
      if (!p || !bid) return false;
      try { if (before) local?.setItem(BEFORE_SYNC_KEY, JSON.stringify(before)); else local?.removeItem(BEFORE_SYNC_KEY); } catch { /* storage full or blocked */ }
      const same = kindOf(device) === kindOf(p), d = defaultProfile('x');
      const entry = {at: now(), seen: device.seen ?? null, learned: !!device.learned, deviceName: device.deviceName || null, ...(device.deviceName ? {name: device.deviceName} : {}), ...(same ? {} : {...pick(d, KIND_FIELDS), ...pick(device, ['os', 'deviceType', 'deviceSize'])})};
      // Its settings and date stay as they are: devices merge entry by entry (mergeDevices), so a newer date isn't needed, and
      // one would let this copy win over changes it hasn't seen (punch list 51).
      displays = {...displays, [id]: normalizeProfile({...p, devices: {...p.devices, [bid]: entry}}, id)};
      this.bindDevice(id);
      writeLocal();
      await writeRemote();
      return true;
    },
    /**
     * Stops syncing this browser: it gets a display of its own, a copy of what it showed (or a new one when `fresh`), and the
     * shared display goes on without it. → the new profile.
     */
    async unlink({fresh = false, newId = `display-${now().toString(36)}`} = {}) {
      const remote = await readRemote();
      if (remote) displays = mergeProfiles(displays, remote.displays);
      const id = ownId(), p = displays[id], bid = browserId();
      if (!syncEntry(p, bid)) return null;
      const {devices: _d, ...view} = syncView(p, bid), before = fresh ? null : this.beforeSync();
      const mine = normalizeProfile(fresh ? {...defaultProfile(newId), updatedAt: now()} : {...(before || view), id: newId, devices: {}, updatedAt: now()}, newId);
      try { local?.removeItem(BEFORE_SYNC_KEY); } catch { /* blocked */ }
      displays = {...displays, [id]: normalizeProfile({...p, devices: {...p.devices, [bid]: {at: now(), gone: true}}}, id), [newId]: mine};
      this.bindDevice(newId);
      writeLocal();
      await writeRemote();
      return mine;
    },
    /**
     * Follows changes other devices save, so a display synced on two of them stays the same on both. `onChange(profile)` gets
     * this browser's view of its display when another device changed it. → a promise of the unsubscribe function, or null.
     */
    subscribe(onChange) {
      if (!connection?.subscribeMessage) return null;
      return connection.subscribeMessage(msg => {
        const v = msg?.value;
        if (!v?.displays) return;
        const id = ownId(), before = displays[id], house = JSON.stringify(household);
        displays = mergeProfiles(displays, v.displays);
        household = newer(household, v.household);
        writeLocal();
        // 4.1.0: a change to what every display shares (a camera's favorites, photos) shows here too, not only a change to this display.
        if (id && displays[id] && (JSON.stringify(displays[id]) !== JSON.stringify(before) || JSON.stringify(household) !== house)) onChange(syncView(displays[id], browserId()));
      }, {type: 'frontend/subscribe_user_data', key: PROFILE_KEY}).catch(() => null);   // an older Home Assistant: changes show on the next load
    },
    /**
     * Notes that this device has the display open, at most every 12 hours (`usedAt`, in its own entry when synced), so a display
     * nobody opens any more can be told apart. The display's date stays as it is, so this never wins over a real change.
     */
    async touch(at = now()) {
      const id = ownId(), p = displays[id], bid = browserId(), e = syncEntry(p, bid);
      if (!p || +(e ? e.usedAt : p.usedAt) > at - 12 * 3600e3) return false;
      displays = {...displays, [id]: normalizeProfile(e ? {...p, devices: {...p.devices, [bid]: {...e, at, usedAt: at}}} : {...p, usedAt: at}, id)};
      writeLocal();
      return writeRemote();
    },
    /**
     * 225: notes that someone used this device by hand at `at` (a tap, a key or the wheel), at most once an hour, for Manage
     * displays' *Last used*. Like touch(), it never dates the display, so it can't win over a real change.
     */
    async markUse(at = now()) {
      const id = ownId(), p = displays[id], bid = browserId(), e = syncEntry(p, bid);
      if (!p || !(+at > 0) || +(e ? e.interactedAt : p.interactedAt) > at - 3600e3) return false;
      displays = {...displays, [id]: normalizeProfile(e ? {...p, devices: {...p.devices, [bid]: {...e, at: Math.max(+e.at || 0, at), interactedAt: at}}} : {...p, interactedAt: at}, id)};
      writeLocal();
      return writeRemote();
    },
    /**
     * Deletes another display (Setup's list of displays to sync with). It stays behind as a blank profile dated now, with its
     * devices gone, so a copy kept on some other device can't bring it back; a device still on it starts setup again.
     */
    /**
     * Delete display `id` (a tombstone, so a stale copy can't bring it back). Manage displays (4.1.0) asks with `admin` and `unused`:
     * only an administrator, and only while no device is on it after the newest copy from Home Assistant is merged in, since another
     * device may have synced with it since the list was drawn. Setup's own clean-up passes neither.
     */
    async forget(id, {admin = null, unused = false} = {}) {
      if (admin === false) return false;
      const remote = await readRemote();
      if (remote) displays = mergeProfiles(displays, remote.displays);
      const p = displays[id];
      if (!p || id === ownId()) return false;
      if (unused && Object.values(p.devices || {}).some(e => e && !e.gone)) return false;
      const at = Math.max(now(), +p.updatedAt + 1), devices = Object.fromEntries(Object.keys(p.devices || {}).map(k => [k, {at, gone: true}]));
      displays = {...displays, [id]: normalizeProfile({...defaultProfile(id), name: 'Deleted display', devices, updatedAt: at}, id)};
      writeLocal();
      return writeRemote();
    },
    /** The settings this device had before it synced from Settings (link's `before`), for Stop syncing to bring back; or null. */
    beforeSync() { const v = readJSON(BEFORE_SYNC_KEY); return v && typeof v === 'object' && !Array.isArray(v) ? v : null; },
    bindDevice(id) { local?.setItem(DEVICE_KEY, id); },
    /** The profile for this device, creating and binding one on first run. */
    current(newId = () => `display-${now().toString(36)}`) {
      let id = this.deviceId();
      if (!id || !displays[id]) { id = id && !displays[id] ? id : newId(); displays[id] = {...defaultProfile(id), updatedAt: now()}; this.bindDevice(id); writeLocal(); }
      return syncView(displays[id], browserId());
    },
    async save(profile) {
      const p = keep({...profile, updatedAt: now()});
      writeLocal();
      return {profile: syncView(p, browserId()), synced: await writeRemote()};
    },
    /**
     * Replaces this display's whole profile (an import or a factory reset). It's dated now and keeps its id, so it wins over the
     * copies other displays hold of it; the other displays' own profiles are read again first and go back as they were.
     * When it can't be kept anywhere, nothing changes: {ok: false}.
     */
    async replace(profile) {
      const before = displays, remote = await readRemote();
      displays = mergeProfiles(displays, remote?.displays || {});
      // The devices synced with it stay synced; this browser's own answers stay in its entry.
      const p = keep({...profile, updatedAt: Math.max(now(), (displays[profile.id]?.updatedAt || 0) + 1)});
      const kept = writeLocal(), synced = await writeRemote();
      if (kept || synced) return {ok: true, profile: syncView(p, browserId()), synced};
      displays = before;
      return {ok: false, profile: before[p.id], synced: false};
    },
    /**
     * 4.1.0: one change on every display of this Home Assistant login (an administrator's *Every display signed in as …* in the Action
     * Menu). `fn(profile)` gets each display's stored profile and returns only the fields to change, or null to leave it as it is.
     * The newest copy from Home Assistant is merged in first, so what another display saved in the meantime stays; nothing else on any
     * display changes, and each changed one is dated now. Deleted displays are left alone. Other logins' displays are their own and
     * can't be reached from here. {changed, skipped, synced, fresh}: `fresh` is false when Home Assistant couldn't be read first.
     */
    async patchAll(fn) {
      const remote = await readRemote();
      if (remote) displays = mergeProfiles(displays, remote.displays);
      const at = now(), next = {...displays};
      let changed = 0, skipped = 0;
      for (const [id, p] of Object.entries(displays)) {
        if (!p || p.name === 'Deleted display') continue;
        const patch = fn(p);
        if (!patch) { skipped++; continue; }
        next[id] = normalizeProfile({...p, ...patch, updatedAt: Math.max(at, +p.updatedAt + 1)}, id);
        changed++;
      }
      if (!changed) return {changed, skipped, synced: true, fresh: !!remote};
      displays = next;
      writeLocal();
      return {changed, skipped, synced: await writeRemote(), fresh: !!remote};
    },
    /** Item 182: another display's name, from Manage displays. */
    async rename(id, name) {
      const p = displays[id];
      if (!p || !name) return false;
      keep({...p, name, updatedAt: Math.max(now(), +p.updatedAt + 1)});
      writeLocal();
      return writeRemote();
    },
    async remove(id) { const {[id]: _gone, ...rest} = displays; displays = rest; writeLocal(); return writeRemote(); },
  };
}

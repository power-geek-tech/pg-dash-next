// The device profile: which operating system a display runs, what kind of device it is and, for tablets, its model or
// size class (for computers, the class of its screen's resolution). Chosen in first-run setup, editable in Settings, and saved as three separate fields of the display's
// profile (`os`, `deviceType`, `deviceSize`). Pure functions: no DOM.
//
// Targeting a device later: use isDevice(profile, {os: 'ios', deviceType: 'tablet', deviceSize: 'ipad-mini'}) in code,
// or the card root's data-os / data-device / data-size attributes in styles.
//
// Where the size ranges come from: docs/DEVICE-SIZES.md.
import {defaultProfile, normalizeProfile, DEVICE_TYPES} from './profiles.js';

export const OS_NAMES = {ios: 'iOS / iPadOS', android: 'Android', computer: 'Computer'};
export const TYPE_NAMES = {phone: 'Phone', tablet: 'Tablet', desktop: 'Desktop or laptop'};

/**
 * Tablet sizes: `inches` is the representative diagonal and `ratio` the screen's shape (both only draw the icon). `note` names examples of
 * each class, from the makers' own specifications (docs/DEVICE-SIZES.md); setup and Settings → This Device → Model or size both show them.
 * They're examples of diagonal sizes, not a list of what's supported.
 */
const APPLE_SIZES = [
  {id: 'ipad-mini', label: 'iPad mini', range: 'About 8″', note: 'iPad mini (8.3″) and older iPad mini models', inches: 8.3, ratio: 1.5},
  {id: 'ipad', label: 'iPad', range: 'About 10–11″', note: 'iPad (A16), 11″ iPad Air, older standard iPads', inches: 10.9, ratio: 1.44},
  {id: 'ipad-pro-11', label: 'iPad Pro 11″', range: 'About 11″', note: '11″ iPad Pro, older 10.5″ iPad Pro', inches: 11, ratio: 1.45},
  {id: 'ipad-pro-13', label: 'iPad Pro 13″', range: 'About 13″', note: '12.9″ and 13″ iPad Pro, 13″ iPad Air', inches: 13, ratio: 1.33},
];
const CLASS_SIZES = [
  {id: 'mini', label: 'Mini', range: 'Under 7″', note: 'Echo Show 5 (5.5″)', inches: 5.5, ratio: 2},
  {id: 'small', label: 'Small', range: '7–9″', note: 'Fire 7, Fire HD 8, Echo Show 8, Lenovo Tab M8, Lenovo Smart Display 8, Galaxy Tab A9 (8.7″)', inches: 8, ratio: 1.6},
  {id: 'medium', label: 'Medium', range: '10–11″', note: 'Fire HD 10, Fire Max 11, Galaxy Tab A9+ (11″), Pixel Tablet (11″), Lenovo Tab M11, Lenovo Smart Display 10, Echo Show 10', inches: 10.1, ratio: 1.6},
  {id: 'large', label: 'Large', range: '12″ and up', note: 'Galaxy Tab S10+ (12.4″), Galaxy Tab S10 FE+ (13.1″), Galaxy Tab S11 Ultra (14.6″), Echo Show 15', inches: 13.5, ratio: 1.6},
];
/** The computer size class of a screen's own resolution [long, short] (item 199). */
export const pcSizeOf = ([a, b] = []) => (a * b ? PC_SIZES.filter(z => a * b >= z.px).pop().id : null);

/** Computer screens by native resolution: `px` is the fewest pixels in the class, so ultrawide and upright monitors land sensibly too. */
const PC_SIZES = [
  {id: 'pc-small', label: 'Small', range: 'Below 1080p', note: '1366 × 768, 1440 × 900, 1600 × 900', tag: 'HD', inches: 9, px: 0, laptop: true},
  {id: 'pc-medium', label: 'Medium', range: 'About 1080p', note: '1920 × 1080, 1920 × 1200', tag: '1080p', inches: 9.6, px: 1.9e6},
  {id: 'pc-large', label: 'Large', range: 'About 1440p (2K)', note: '2560 × 1440, 2560 × 1600, 3440 × 1440, most MacBooks', tag: '1440p', inches: 11.8, px: 3e6},
  {id: 'pc-4k', label: 'Extra large', range: '4K and up', note: '3840 × 2160, 5K, iMac', tag: '4K', inches: 14, px: 8e6},
];

export const typesFor = os => DEVICE_TYPES[os] || [];
export const sizesFor = os => ({ios: APPLE_SIZES, android: CLASS_SIZES, computer: PC_SIZES}[os] || []);
/** What Model or size says about the examples, in setup and Settings alike. */
export const SIZE_HELP = 'Choose the screen size closest to your display to help PG Dash select the appropriate layout. These are examples of diagonal screen sizes, not guarantees of support.';
export const sizeInfo = (os, id) => sizesFor(os).find(s => s.id === id) || null;

/** Is the size asked for this type? Phones don't need one. */
const isSized = type => type === 'tablet' || type === 'desktop';

/** Every question answered? Displays set up before 1.5 have no answers yet. */
export function hasDevice({os, deviceType, deviceSize}) {
  return !!os && !!deviceType && (!isSized(deviceType) || !!deviceSize);
}

/** Does this display match every field given? isDevice(p, {os: 'android', deviceSize: 'mini'}) */
export function isDevice(profile, want) {
  return Object.entries(want).every(([k, v]) => profile[k] === v);
}

/** The system this browser reports, only used as a hint in setup and in About. iPads report a Mac with a touchscreen. */
export function detectOs(ua = '', touchPoints = 0) {
  if (/iPhone|iPad|iPod/.test(ua) || (/Macintosh/.test(ua) && touchPoints > 1)) return 'ios';
  if (/Android/.test(ua)) return 'android';
  return /Windows|Macintosh|Linux|CrOS/.test(ua) ? 'computer' : null;
}

// Model names and codes (Android's Build.MODEL, or the codename a converted display reports) → size class. Amazon's own table
// for Fire and Alexa tablets; docs/DEVICE-SIZES.md has the sources. An unlisted model gets no suggestion.
const MODEL_SIZES = [
  [/\bEcho Show 5\b|\b(checkers|cronos)\b/i, 'mini'], [/\bEcho Show 8\b|\b(crown|athena)\b/i, 'small'],
  [/\bEcho Show 1[01]\b/i, 'medium'], [/\bEcho Show (15|21)\b/i, 'large'],
  [/\bKFARWI\b/, 'mini'],
  [/\b(KF(RAP|RAS|RA|ON|KA|DO|GI|ME|AS|SO|JW|QU|MU|AU|FO|SA|AP|TH)W[AI]|KFJW[AI]|KFTT|KFOT|ATROU?WI)\b/, 'small'],
  [/\b(KF(TU|SN|TR|TRP|MA|SU|TB)WI|ATTQUWI)\b/, 'medium'], [/\bATSPU?WI\b/, 'large'],
  [/\bSM-X11[05]/, 'small'], [/\bSM-X21[06]/, 'medium'], [/\bPixel Tablet\b/, 'medium'],
];
// iPads don't name their model, but each size has its own screen in points (short × long side). 768 × 1024 is left out: it's
// both the older iPad minis and the 9.7″ iPads.
const IPAD_SCREENS = {'744x1133': 'ipad-mini', '756x1158': 'ipad-mini', '810x1080': 'ipad', '820x1180': 'ipad', '834x1112': 'ipad-pro-11', '834x1194': 'ipad-pro-11',
  '834x1210': 'ipad-pro-11', '1024x1366': 'ipad-pro-13', '1032x1376': 'ipad-pro-13'};

// Resolutions screens are commonly sold with (docs/DEVICE-SIZES.md), to tell a zoomed page from a sharper screen.
const PC_SCREENS = [[1280, 720], [1280, 800], [1280, 1024], [1366, 768], [1440, 900], [1600, 900], [1680, 1050], [1920, 1080], [1920, 1200], [2560, 1080], [2256, 1504],
  [2560, 1440], [2560, 1600], [2880, 1800], [3000, 2000], [3440, 1440], [3200, 1800], [3200, 2000], [3840, 1080], [3840, 1600], [3840, 2160], [3840, 2400],
  [4480, 2520], [5120, 1440], [5120, 2160], [5120, 2880]];
const ZOOMS = [1, 1.1, 0.9, 1.25, 0.8, 0.75, 1.5, 0.67, 1.75, 2, 0.5];

/**
 * A computer screen's own resolution [long, short]: CSS pixels × pixel ratio, which undoes the system's display scaling. Chromium
 * also counts the page's zoom in the ratio, so a result that isn't a real resolution is tried again without each zoom step.
 */
export function screenPixels(width, height, ratio = 1) {
  const long = Math.round(Math.max(width, height) * ratio), short = Math.round(Math.min(width, height) * ratio);
  const near = (a, b) => Math.abs(a - b) <= b * 0.006;
  for (const z of ZOOMS) { const hit = PC_SCREENS.find(([a, b]) => near(long / z, a) && near(short / z, b)); if (hit) return [...hit]; }
  return [long, short];
}

/**
 * What this device looks like, for the "Detected" tags in setup: {os, deviceType, deviceSize}, each null when it can't be told.
 * Only ever a suggestion. A tablet's size comes from a recognized model, never from the pixel count: a browser's pixels don't give
 * inches (a 10.1″ display can report the same viewport as an 8″ one), and a wrong tag would be worse than none.
 * A computer is sized by resolution, which the browser does report.
 * @param {object} d  ua, touchPoints, width/height (screen, CSS px), ratio,
 *   landscape (the screen is wider than tall when unrotated), kiosk (running in Kiosk Satellite), model (any names the device gives)
 */
export function detectDevice({ua = '', touchPoints = 0, width = 0, height = 0, ratio = 1, landscape = false, kiosk = false, model = ''} = {}) {
  const os = detectOs(ua, touchPoints), short = Math.min(width, height), long = Math.max(width, height);
  if (os === 'ios') {
    if (/iPhone|iPod/.test(ua)) return {os, deviceType: 'phone', deviceSize: null};
    return {os, deviceType: 'tablet', deviceSize: IPAD_SCREENS[`${Math.round(short)}x${Math.round(long)}`] || null};
  }
  if (os === 'android') {
    const names = `${ua} ${model}`;
    let size = MODEL_SIZES.find(([re]) => re.test(names))?.[1] || null;
    // Google's smart display board: the 10.1″ Lenovo has 1920 × 1200 pixels, the 8″ one 1280 × 800.
    if (!size && /msm8x53_som/.test(names)) size = long * ratio > 1600 ? 'medium' : 'small';
    // Android browsers say "Mobile" on small screens, which includes small smart displays: those are landscape by nature or run a kiosk app.
    const phone = !size && !kiosk && !landscape && /\bMobile\b/.test(ua);
    return {os, deviceType: phone ? 'phone' : 'tablet', deviceSize: size};
  }
  if (os !== 'computer') return {os, deviceType: null, deviceSize: null};
  const [a, b] = screenPixels(width, height, ratio);
  return {os, deviceType: 'desktop', deviceSize: a * b ? PC_SIZES.filter(z => a * b >= z.px).pop().id : null};
}

// The most each computer size enlarges text and controls.
const MAX_SCALE = {'pc-large': 1.25, 'pc-4k': 1.75};

/**
 * How much to enlarge everything on a high-resolution computer screen (1 = not at all), in steps of 5%. The chosen size sets the
 * limit. The screen's own size in CSS pixels decides how much of it applies, so a display the system already enlarges (4K at
 * 150%, a MacBook) gets less or nothing, and resizing the window doesn't change the text. A small window is never enlarged
 * into a tighter layout than it would have had.
 * @param {object} profile  @param {{width: number, height: number}} area the card's  @param {{width: number, height: number}} scr the screen's
 */
export function uiScale({deviceType, deviceSize} = {}, area, scr, native = null) {
  // 199: the screen's own resolution decides, where the browser tells it (screenPixels): the size chosen in Settings is only
  // what PG Dash assumes when it can't, so choosing Small or Medium on a 4K screen no longer shrinks everything.
  const cls = deviceType === 'desktop' && native?.[0] * native?.[1] ? pcSizeOf(native) : deviceSize;
  const max = deviceType === 'desktop' && MAX_SCALE[cls];
  if (!max || !area || !(scr?.width > 0 && scr?.height > 0)) return 1;
  const long = o => Math.max(o.width, o.height), short = o => Math.min(o.width, o.height);
  const s = Math.min(max, long(scr) / 2048, short(scr) / 1152, long(area) / 1100, short(area) / 700);
  return Math.max(1, Math.floor(s * 20 + 1e-6) / 20);
}

/**
 * The default spacing for a device: 'tight' on physically small tablets and low-resolution computers (thinner margins, so the
 * controls get the room), 'roomy' on the largest tablets, otherwise 'standard'. Computers at 2K and 4K stay standard (item 199:
 * roomy on top of their larger text made them crowded). The real screen has the last word: roomy needs the space, and only the
 * layouts with room to spare vary at all. Worked out on every render and never saved, so changing the profile changes
 * nothing else the display has saved.
 */
export function densityFor({deviceType, deviceSize}, {name, width, height}) {
  if (!isSized(deviceType) || !['wide', 'compact', 'portrait'].includes(name)) return 'standard';
  if (['mini', 'small', 'ipad-mini', 'pc-small'].includes(deviceSize)) return 'tight';
  if (['large', 'ipad-pro-13'].includes(deviceSize) && name !== 'compact' && Math.min(width, height) >= 860 && Math.max(width, height) >= 1200) return 'roomy';
  return 'standard';
}

// ── the setup questions ─────────────────────────────────────────────────
// State: {edit, upgrade, quick, step, os, deviceType, deviceSize, room, preset, draft}. `room` is undefined until answered and '' for None.
// A new display ends with Quick Setup: a preset, then a review of `draft`, the profile it suggests (quick.js). `quick` is Quick Setup
// alone, from Settings: 'preset' (choose one, then review) or 'adjust' (review the display's devices as they are).
// `edit` changes the device from Settings (the Home room has its own setting there); `upgrade` is a display that already
// has settings of its own.

/** Has anything on this display been set up or customized? Only its own id, name and dates don't count. */
export function isConfigured(profile) {
  const bare = p => JSON.stringify({...normalizeProfile(p), id: '', name: '', updatedAt: 0});
  return bare(profile) !== bare(defaultProfile('x'));
}

/**
 * What tells this device apart at any address: its browser with the version numbers left out, and its screen. A browser keeps
 * what a site stores apart for each address, so a phone that opens Home Assistant at home and then away (a Nabu Casa or other
 * outside address) is a stranger to itself; Home Assistant keeps the profiles for its user, so this finds it again.
 */
export function deviceMark({ua = globalThis.navigator?.userAgent, scr = globalThis.screen, dpr = globalThis.devicePixelRatio} = {}) {
  if (!ua || !(scr?.width > 0)) return null;
  return `${String(ua).replace(/[\d._]+/g, '#').slice(0, 500)}|${scr.width}x${scr.height}@${+(dpr || 1).toFixed(2)}`;
}

/** The set-up displays opened before on what looks like this device, other than this one. Newest first. */
export function twinsOf(displays, id, mark) {
  if (!mark) return [];
  const seenOn = p => p.seen === mark || Object.values(p.devices || {}).some(e => !e.gone && e.seen === mark);   // or one of its synced devices
  return Object.values(displays || {}).filter(p => p && p.id !== id && seenOn(p) && hasDevice(p)).sort((a, b) => (b.updatedAt || 0) - (a.updatedAt || 0));
}

/** What a display is on, in a few words: "Android tablet", "iPhone", "Computer". */
export function deviceLabel(p) {
  if (p?.os === 'computer') return 'Computer';
  const type = p?.deviceType ? TYPE_NAMES[p.deviceType].toLowerCase() : '';
  return p?.os === 'ios' ? (p.deviceType === 'tablet' ? 'iPad' : p.deviceType === 'phone' ? 'iPhone' : 'iPhone or iPad') : p?.os ? `Android ${type}`.trim() : '';
}

/** "today", "yesterday", "3 days ago", "5 weeks ago", "8 months ago", or '' with no date. */
export function agoWords(at, now = Date.now()) {
  if (!(+at > 0)) return '';
  const days = Math.floor((now - at) / 864e5);
  return days < 1 ? 'today' : days < 2 ? 'yesterday' : days < 14 ? `${days} days ago` : days < 61 ? `${Math.round(days / 7)} weeks ago` : `${Math.round(days / 30.4)} months ago`;
}

/**
 * The displays a new one can sync with (Setup's first step): the set-up ones other than `id`, newest first, those that look like
 * this device (twinsOf) on top. A display this browser is already a synced device of (`bid`) isn't offered.
 * → [{id, name, words, room, at, used, twin}]: `room` is its Home room's id, `at` when it last changed and `used` when any of its
 * devices last had it open (null before 2.35.1), so an old copy can be told apart; `last` when it was last used by hand
 * (handUsed, 236), for the *Last used* words.
 */
export function syncChoices(displays, id, mark, bid = null) {
  const twins = new Set(twinsOf(displays, id, mark).map(p => p.id)), mine = p => !!bid && !!p.devices?.[bid] && !p.devices[bid].gone;
  return Object.values(displays || {}).filter(p => p && p.id !== id && hasDevice(p) && !mine(p))
    .sort((a, b) => twins.has(b.id) - twins.has(a.id) || (b.updatedAt || 0) - (a.updatedAt || 0)).slice(0, 12)
    .map(p => ({id: p.id, name: p.name, words: deviceLabel(p), room: p.room || null, at: +p.updatedAt || 0, used: Math.max(+p.usedAt || 0, ...Object.values(p.devices || {}).map(e => (!e.gone && +e.usedAt) || 0)) || null, last: handUsed(p), twin: twins.has(p.id)}));
}

/**
 * 225/236: when a display was last used by hand (a tap, a key, the wheel on one of its devices), or null if not recorded
 * yet. Gone devices count only with `gone` (a leftover's devices are all gone). Manage displays and Setup's lists agree.
 */
export function handUsed(p, gone = false) {
  return Math.max(+p?.interactedAt || 0, ...Object.values(p?.devices || {}).map(e => ((gone || !e.gone) && +e.interactedAt) || 0)) || null;
}

/**
 * Settings saved before for this device (issue 12): set-up displays it was seen on, other than `id`, that no other device
 * syncs with, so Sync with another can offer to delete them. → [{id, name, words, at, used, last}]
 */
export function leftovers(displays, id, mark) {
  return twinsOf(displays, id, mark).filter(p => Object.values(p.devices || {}).every(e => e.gone))
    .map(p => ({id: p.id, name: p.name, words: deviceLabel(p), at: +p.updatedAt || null, used: +p.usedAt || null, last: handUsed(p, true)}));
}
/** The leftovers Sync with another asks about: not the display it syncs with. */
export const leftoversFor = s => (s.mine || []).filter(o => o.id !== s.syncWith);

/** Starts setup, with what's already known filled in. `rooms` is the model's rooms; `phone` says the phone layout is showing. */
/**
 * Item 182: a setup link (`?display=<id>`) on a new browser: Sync with another, that display already chosen (`linked`, its name),
 * when it's one this login can sync with; a link to one that's gone is ignored and says so (`linkGone`).
 */
export function linkedSetup(s, id) {
  if (!id || !s || s.edit) return s;
  const o = (s.others || []).find(x => x.id === id);
  return o ? {...s, start: 'sync', syncWith: id, linked: o.name || 'Display'} : {...s, linkGone: true};
}

export function startSetup(profile, {rooms = {}, edit = false, phone = false, others = []} = {}) {
  const upgrade = !edit && isConfigured(profile);
  // A phone without a Home room already chose None; on any other display it's an open question.
  const room = profile.room && rooms[profile.room] ? profile.room : upgrade && phone && !profile.room ? '' : undefined;
  // `others` (syncChoices): with any, a new display is asked first whether it's new or synced with one of them (`start`, `syncWith`).
  const ask = !edit && !upgrade && others.length > 0;
  return {edit, upgrade, step: ask ? 'start' : !edit && !upgrade ? 'name' : 'os', others: ask ? others : [], start: ask ? null : 'new', syncWith: null, deviceName: profile.deviceName || '', os: profile.os, deviceType: profile.deviceType, deviceSize: profile.deviceSize, room, preset: null, draft: null,
    ...(!edit && !upgrade ? {photos: 'yes', tiles: 'small', photoNames: 'show'} : {})};   // 200: a new display starts with photos on, Round tiles, names shown
}
/** Quick Setup from Settings. Adjusting starts from the display's own settings; nothing is suggested over them. */
export function startQuick(profile, quick = 'preset') {
  return {edit: true, upgrade: false, quick, step: quick === 'adjust' ? 'review' : 'preset', preset: profile.preset, draft: null};
}

/** A new display's look (item 115): Flat's mode, asked after the room. Synced, upgraded and edited displays aren't asked. */
export const SETUP_LOOKS = ['auto', 'dark', 'light'];
export function setupSteps(s) {
  if (s.quick) return s.quick === 'adjust' ? ['review'] : ['preset', 'review'];
  const named = s.upgrade || (s.edit && s.start !== 'sync') ? [] : ['name'];   // a new display, or syncing from Settings, is named first
  const first = !s.others?.length ? named : s.edit ? [...named, 'syncWith'] : ['start', ...named, ...(s.start === 'sync' ? ['syncWith'] : [])], device = ['os', ...(typesFor(s.os).length === 1 ? [] : ['deviceType']), ...(isSized(s.deviceType) ? ['deviceSize'] : [])];   // from Settings (edit): straight to the list
  if (s.start === 'sync') return [...first, ...device, ...(leftoversFor(s).length ? ['leftover'] : [])];   // the rest is the display it syncs with
  // 3.7.5: then room photos, the size of device tiles, and (with photos) whether photos show the room's name.
  const photos = ['photos', 'tiles', ...(s.photos === 'yes' ? ['photoNames'] : [])];
  return [...first, ...device, ...(s.edit ? [] : ['room']), ...(s.edit || s.upgrade ? [] : ['look', ...photos, 'preset', 'review'])];
}
export const setupAnswered = (s, step) => (step === 'room' ? s.room !== undefined : step === 'review' ? !!s.draft : step === 'name' ? !!s.deviceName?.trim() : !!s[step]);
export const setupDone = s => setupSteps(s).every(step => setupAnswered(s, step));
export const setupIsLast = s => setupSteps(s).indexOf(s.step) === setupSteps(s).length - 1;

/** Moves one question forward or back; forward only once the current one is answered. */
export function setupMove(s, by) {
  const steps = setupSteps(s), i = steps.indexOf(s.step);
  if (by > 0 && !setupAnswered(s, s.step)) return s;
  return {...s, step: steps[Math.min(steps.length - 1, Math.max(0, i + by))]};
}

/** Answers the current question and moves on. Later answers that no longer fit are cleared, so they're asked again. */
export function setupPick(s, value) {
  if (s.step === 'review') return s;
  const next = {...s, [s.step]: value};
  if (['room', 'preset', 'deviceType', 'os'].includes(s.step) && value !== s[s.step]) next.draft = null;   // the suggestions depend on these
  if (s.step === 'photos' && value !== s.photos) { next.tiles = null; next.photoNames = null; }   // the next two questions read differently with photos
  if (s.quick) return setupMove(next, 1);
  const types = typesFor(next.os);
  if (!types.includes(next.deviceType)) next.deviceType = types.length === 1 ? types[0] : null;   // only one kind: not asked
  if (!isSized(next.deviceType) || !sizeInfo(next.os, next.deviceSize)) next.deviceSize = null;
  return setupMove(next, 1);
}

/** What finishing saves: only the answers. Everything else in the display's profile is left alone. */
export function setupPatch(s) {
  const deviceName = s.deviceName?.trim() || null, look = SETUP_LOOKS.includes(s.look) ? {theme: s.look} : {};
  return {os: s.os, deviceType: s.deviceType, deviceSize: s.deviceSize, ...(s.edit ? {} : {room: s.room || null, ...(deviceName ? {deviceName, name: deviceName} : {}), ...look})};
}

// Tiles (3.0): what a display saves for its Tiles Home, and the edits made to it. No DOM here.
// `profile.homeStyle` is 'classic' (every display until someone chooses Tiles) or 'tiles'. `profile.tiles` holds one arrangement per
// class of size (tileClass in tiles.js: s, m, l, xl), so a tablet that turns keeps its own while a synced 4K screen has its own.
import {tilesFit, tileGrid, tileClass, placeTiles, TILE_SCREENS_MAX} from './tiles.js';
import {isTilePhoto} from './tilephotos.js';

export const HOME_STYLES = ['classic', 'tiles'];
export const TILE_CLASSES = ['s', 'm', 'l', 'xl'];
export const TILE_SIZE_NAMES = {s: 'Small', w: 'Wide', l: 'Large'};
const TILE_SPACES = ['large', 'standard', 'compact'], TILE_DIMS = ['side', 'up', 'auto'], TILE_FX = ['full', 'calm', 'off'];
const TILE_ITEMS_MAX = 40;
/** The clock tile's looks (3.0, item 68): two digital and four analog (Bolt is the robot from Clock Mode). */
export const TILE_CLOCKS = ['digital', 'stacked', 'plain', 'numerals', 'minimal', 'character'];
/** A card's id on a screen: a Home card ('clock'), an entity ('light.desk'), a room ('area.kitchen', 'pg~s1'), a car ('car.<device>'), a team ('team:sensor.x'). */
const CARD_ID = /^[\w~:.-]{1,200}$/;

/** A tile's own place on its screen, [column, row] from 0 (GitHub #35), or null: then it takes the first free place. */
const cleanAt = a => (Array.isArray(a) && a.length === 2 && a.every(n => Number.isInteger(n) && n >= 0 && n < 9) ? [a[0], a[1]] : null);
/** A tile's own photo (GitHub #50): 'off', or a picture uploaded to Home Assistant; and where its crop centers, [x, y] in percent. */
const cleanPic = v => (v === 'off' || isTilePhoto(v) ? v : null);
const cleanFocus = a => (Array.isArray(a) && a.length === 2 && a.every(n => Number.isInteger(n) && n >= 0 && n <= 100) && !(a[0] === 50 && a[1] === 50) ? [a[0], a[1]] : null);
const cleanItem = x => (x && typeof x === 'object' && typeof x.card === 'string' && CARD_ID.test(x.card)
  ? ((at, photo, focus) => ({card: x.card, size: ['s', 'w', 'l'].includes(x.size) ? x.size : 's', ...(x.keep ? {keep: true} : {}), ...(x.noRead ? {noRead: true} : {}), ...(ROOM_TOPS.includes(x.line) ? {line: x.line} : {}), ...(typeof x.wx === 'boolean' ? {wx: x.wx} : {}), ...(CLOCK_BGS.includes(x.bg) ? {bg: x.bg} : {}), ...(CLOCK_INKS.includes(x.digits) ? {digits: x.digits} : {}), ...(at ? {at} : {}), ...(photo ? {photo} : {}), ...(focus ? {focus} : {})}))(cleanAt(x.at), cleanPic(x.photo), cleanFocus(x.focus)) : null);
const noAt = ({at, ...x}) => x;
/**
 * 218 (GitHub #76): a clock tile's own background and digits. Left out of the profile on their defaults, Sky and Automatic, so an update
 * changes nothing: 'night' is the night sky at any hour, 'plain' the other tiles' surface; 'white' or 'black' digits over either.
 */
export const CLOCK_BGS = ['night', 'plain'];
export const CLOCK_INKS = ['white', 'black'];
/**
 * 219 (GitHub #77): what a Room tile shows under its name. 'auto' (what needs attention, else the temperature), 'temp' (the
 * temperature and humidity, as before), 'status' (the status line, always) or 'off'. The tile's own choice; a tile that hid its
 * temperature (212's noRead) stays 'off'; else the display's (tiles.roomStatus, on for new displays) or the temperature, as before.
 */
export const ROOM_TOPS = ['auto', 'temp', 'status', 'off'];
export const roomTop = (t, it) => (ROOM_TOPS.includes(it?.line) ? it.line : it?.noRead ? 'off' : t?.roomStatus ? 'auto' : 'temp');
/** A Room card's id: a Home Assistant area or one of PG Dash's own spaces. */
const isRoomCard = id => id.startsWith('area.') || id.startsWith('pg~');
const fresh = card => (isRoomCard(card) ? {line: 'auto'} : {});   // 219: a Room tile added from now on starts on Automatic
/** 201: does this clock tile show the weather? Its own choice, else the display's (tiles.clockWx). */
export const clockWx = (t, it) => (typeof it?.wx === 'boolean' ? it.wx : !!t?.clockWx);

function cleanScreen(s, i) {
  if (!s || typeof s !== 'object') return null;
  const seen = new Set(), items = (Array.isArray(s.items) ? s.items : []).map(cleanItem).filter(x => x && !seen.has(x.card) && seen.add(x.card)).slice(0, TILE_ITEMS_MAX);
  const name = typeof s.name === 'string' && s.name.trim() ? s.name.trim().slice(0, 30) : i ? `Screen ${i + 1}` : 'Main';
  return {id: typeof s.id === 'string' && /^[\w-]{1,20}$/.test(s.id) ? s.id : `s${i + 1}`, name, items};
}

/** A saved set of screens, or null. Ids stay unique, so a tile's menu always finds its screen. */
function cleanSet(v) {
  if (!Array.isArray(v) || !v.length) return null;
  const ids = new Set(), out = [];
  for (const [i, s] of v.slice(0, TILE_SCREENS_MAX).entries()) {
    const c = cleanScreen(s, i);
    if (!c) continue;
    if (ids.has(c.id)) c.id = `s${Date.now().toString(36).slice(-4)}${i}`;
    ids.add(c.id); out.push(c);
  }
  return out.length ? out : null;
}

/**
 * `profile.tiles` as saved. `sets` has an arrangement only for the classes this display has been seen at, or arranged. `seen` lists the
 * card kinds the Add panel has shown here, so one that's new after an update says New until it's been seen. Unknown fields are kept, for
 * a newer PG Dash.
 */
export function cleanTiles(v) {
  const t = v && typeof v === 'object' && !Array.isArray(v) ? v : {};
  const sets = {};
  for (const k of TILE_CLASSES) { const s = cleanSet(t.sets?.[k]); if (s) sets[k] = s; }
  return {...t, v: 1, sets,
    space: TILE_SPACES.includes(t.space) ? t.space : 'standard',   // before the three sizes: 'auto' and 'more', both Standard now
    dim: TILE_DIMS.includes(t.dim) ? t.dim : 'side',
    fx: TILE_FX.includes(t.fx) ? t.fx : 'full',
    urgent: t.urgent !== false, finished: t.finished !== false,
    clock: TILE_CLOCKS.includes(t.clock) ? t.clock : 'digital', clockSec: t.clockSec === true, clockWx: t.clockWx === true, roomStatus: t.roomStatus === true,   // 201: the clock's weather unless a tile says otherwise (on for new displays)
   
    start: t.start === 'one' ? 'one' : 'three',
    // GitHub #46 (3.9.0): one arrangement for every size, or each size its own. Unset: one, unless sizes already have their own
    // (as before 3.9.0), so nothing a display shows changes.
    layouts: ['one', 'each'].includes(t.layouts) ? t.layouts : Object.keys(sets).length > 1 ? 'each' : 'one',
    indicator: ['dots', 'none'].includes(t.indicator) ? t.indicator : 'labels',   // under the screens (GitHub #36)
    roomPhoto: t.roomPhoto === 'photo' ? 'photo' : 'plain',   // GitHub #40 (3.7.0): room tiles show the area's picture
    seen: Array.isArray(t.seen) ? [...new Set(t.seen.filter(x => typeof x === 'string' && /^[\w-]{1,40}$/.test(x)))].slice(0, 100) : null};
}

/** Does this display draw Tiles now? Its choice, and room for it. One that's too small (split screen, a synced phone) draws Classic and keeps its Tiles. */
export const tilesOn = (p, layout) => p?.homeStyle === 'tiles' && !!layout && tilesFit(layout);

/**
 * The space the tiles really have, inside the page's padding and without the navigation (on any side) or the row of screen names.
 * Sizes are the layout's own (after a high-resolution computer's enlargement), as tileGrid() wants them.
 */
export function tileArea(layout, dock) {
  const flat = dock === 'top' || dock === 'bottom';
  return flat ? [layout.width - 24, layout.height - 174] : [layout.width - 112, layout.height - 78];
}

/** The grid for this display, and which saved arrangement it uses: always from the Large grid, so changing Tile size keeps the arrangement. */
export function tileLayout(layout, dock, space = 'standard') {
  const [w, h] = tileArea(layout, dock);
  return {grid: tileGrid(w, h, space), cls: tileClass(tileGrid(w, h, 'large').cells)};
}

/** The screens this class uses: its own, else the nearest smaller class's, else the nearest larger, else null (start from a starting point). */
export function screensFor(tiles, cls) {
  const sets = tiles?.sets || {}, i = TILE_CLASSES.indexOf(cls);
  if (tiles?.layouts === 'one') { const k = sets[cls] ? cls : TILE_CLASSES.find(c => sets[c]); return k ? sets[k] : null; }   // the one arrangement, saved at any size
  for (let j = i; j >= 0; j--) if (sets[TILE_CLASSES[j]]) return sets[TILE_CLASSES[j]];
  for (let j = i + 1; j < TILE_CLASSES.length; j++) if (sets[TILE_CLASSES[j]]) return sets[TILE_CLASSES[j]];
  return null;
}

/** The profile patch that saves `screens` as this class's own arrangement; with one layout for every size, as the only one. */
export const tilesPatch = (p, cls, screens) => { const t = cleanTiles(p.tiles); return {tiles: {...t, sets: t.layouts === 'one' ? {[cls]: screens} : {...t.sets, [cls]: screens}}}; };

/** The window sizes, by class, as Settings names them (GitHub #46). */
export const TILE_CLASS_NAMES = {s: 'Small', m: 'Medium', l: 'Large', xl: 'Extra large'};

/**
 * The screen with every tile at the place it's drawn in now (GitHub #35), so removing, adding or resizing one doesn't move the others.
 * A tile with no room keeps having none.
 */
export function pinScreen(sc, screen, grid) {
  const s = sc[screen];
  if (!s || !grid) return sc;
  const spots = placeTiles(s.items.map(x => [x.card, x.size, false, x.at]), grid);
  return sc.map((x, k) => (k !== screen ? x : {...x, items: x.items.map((it, j) => (spots[j] ? {...it, at: spots[j]} : it))}));
}

const newId = screens => { let n = screens.length + 1; while (screens.some(s => s.id === `s${n}`)) n++; return `s${n}`; };

/**
 * Edits to a set of screens. Each returns a new list and leaves the old one alone. `at` is {screen, i}: the screen's index and the
 * tile's place on it. Nothing here drops a card it doesn't know.
 */
export const TILE_EDITS = {
  /** `at` is the place chosen for it (a tap on an empty place in Add a card); one that replaces a tile takes that tile's place. */
  add: (sc, {screen, card, size, swap = null, keep = true, at = null}) => sc.map((s, i) => (i !== screen ? s : {...s, items: swap == null
    ? [...s.items.filter(x => x.card !== card), {card, size, ...fresh(card), ...(keep ? {keep: true} : {}), ...(at ? {at} : {})}]
    : s.items.map((x, j) => (j === swap ? {card, size, ...fresh(card), ...(keep ? {keep: true} : {}), ...(x.at ? {at: x.at} : {})} : x)).filter((x, j, a) => a.findIndex(y => y.card === x.card) === j)})),
  /** Tile `i` shows another card of its kind (Change camera, Change media player): same place, size and Always show. */
  change: (sc, {screen, i, card}) => sc.map((s, k) => (k !== screen || !s.items[i] || s.items.some(x => x.card === card) ? s : {...s, items: s.items.map((x, j) => (j === i ? {...x, card} : x))})),
  /** Tile `i`'s own photo (GitHub #50): undefined leaves it, null goes back to Default; `focus` [x, y] in percent, null centers it. */
  photo: (sc, {screen, i, photo, focus}) => sc.map((s, k) => (k !== screen ? s : {...s, items: s.items.map((x, j) => {
    if (j !== i) return x;
    const {photo: p0, focus: f0, ...y} = x, ph = photo === undefined ? p0 : cleanPic(photo), fo = focus === undefined ? f0 : cleanFocus(focus);
    return {...y, ...(ph ? {photo: ph} : {}), ...(fo && ph !== 'off' ? {focus: fo} : {})};
  })})),
  remove: (sc, {screen, i}) => sc.map((s, k) => (k !== screen ? s : {...s, items: s.items.filter((_, j) => j !== i)})),
  size: (sc, {screen, i, size}) => sc.map((s, k) => (k !== screen ? s : {...s, items: s.items.map((x, j) => (j === i ? {...x, size} : x))})),
  // 212 (GitHub #65): a Room tile without its temperature and humidity, when a thermostat tile sits beside it.
  wx: (sc, {screen, i, on}) => sc.map((s, k) => (k !== screen ? s : {...s, items: s.items.map((x, j) => (j !== i ? x : {...x, wx: !!on}))})),   // 201
  noRead: (sc, {screen, i, off}) => sc.map((s, k) => (k !== screen ? s : {...s, items: s.items.map((x, j) => (j !== i ? x : off ? {...x, noRead: true} : (({noRead: _, ...y}) => y)(x)))})),
  line: (sc, {screen, i, line}) => sc.map((s, k) => (k !== screen ? s : {...s, items: s.items.map((x, j) => (j !== i || !ROOM_TOPS.includes(line) ? x : (({noRead: _, ...y}) => ({...y, line}))(x)))})),   // 219
  // 218: 'sky' or 'auto' (or anything else) goes back to the default by leaving the field out
  bg: (sc, {screen, i, bg}) => sc.map((s, k) => (k !== screen ? s : {...s, items: s.items.map((x, j) => (j !== i ? x : (({bg: _, ...y}) => (CLOCK_BGS.includes(bg) ? {...y, bg} : y))(x)))})),
  digits: (sc, {screen, i, digits}) => sc.map((s, k) => (k !== screen ? s : {...s, items: s.items.map((x, j) => (j !== i ? x : (({digits: _, ...y}) => (CLOCK_INKS.includes(digits) ? {...y, digits} : y))(x)))})),
  keep: (sc, {screen, i, keep}) => sc.map((s, k) => (k !== screen ? s : {...s, items: s.items.map((x, j) => (j !== i ? x : keep ? {...x, keep: true} : (({keep: _, ...y}) => y)(x)))})),
  /**
   * Within the screen (`by` places, -1 earlier) or onto another screen's first free place (`to`). Earlier and Later go by the order the
   * tiles are drawn in, so with `grid` the screen's tiles are first put in reading order, then flow from the top without places of their own.
   */
  move: (sc, {screen, i, by = 0, to = null, grid = null}) => {
    const item = sc[screen]?.items[i];
    if (!item) return sc;
    if (to != null && to !== screen) return sc.map((s, k) => (k === screen ? {...s, items: s.items.filter((_, j) => j !== i)} : k === to ? {...s, items: [...s.items.filter(x => x.card !== item.card), noAt(item)]} : s));
    let items = [...sc[screen].items], from = i;
    if (grid) {
      const spots = placeTiles(items.map(x => [x.card, x.size, false, x.at]), grid), rank = a => (a ? a[1] * 100 + a[0] : 1e4);
      const order = items.map((x, k) => k).sort((a, b) => rank(spots[a]) - rank(spots[b]));
      from = order.indexOf(i); items = order.map(k => noAt(items[k]));
    }
    const j = Math.max(0, Math.min(items.length - 1, from + by)), [x] = items.splice(from, 1);
    items.splice(j, 0, x);
    return sc.map((s, k) => (k === screen ? {...s, items} : s));
  },
  /** The places a drag left every tile on the screen in (dropTile), by the tile's index; a null leaves that tile's place as it was. */
  places: (sc, {screen, spots}) => sc.map((s, k) => (k !== screen ? s : {...s, items: s.items.map((x, j) => (spots[j] ? {...x, at: spots[j]} : x))})),
  /** Puts tile `i` where tile `j` was (dragging while arranging). */
  place: (sc, {screen, i, j}) => {
    const items = [...sc[screen].items], [x] = items.splice(i, 1);
    items.splice(Math.max(0, Math.min(items.length, j)), 0, x);
    return sc.map((s, k) => (k === screen ? {...s, items} : s));
  },
  addScreen: (sc, {name = ''} = {}) => (sc.length >= TILE_SCREENS_MAX ? sc : [...sc, {id: newId(sc), name: String(name).trim().slice(0, 30) || `Screen ${sc.length + 1}`, items: []}]),
  removeScreen: (sc, {screen}) => (sc.length < 2 ? sc : sc.filter((_, k) => k !== screen)),
  renameScreen: (sc, {screen, name}) => sc.map((s, k) => (k === screen ? {...s, name: String(name || '').trim().slice(0, 30) || s.name} : s)),
  moveScreen: (sc, {screen, by}) => {
    const j = screen + by;
    if (j < 0 || j >= sc.length) return sc;
    const out = [...sc]; [out[screen], out[j]] = [out[j], out[screen]];
    return out;
  },
};

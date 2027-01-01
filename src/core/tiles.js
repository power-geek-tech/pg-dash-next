// Tiles, the optional second Home layout (3.0): how many cards a display has room for, how they pack, and where an alert goes.
// No DOM here. A tile is [card id, size, keep]: size 's' (1×1), 'w' (2×1) or 'l' (2×2); `keep` means nothing may cover it.

export const TILE_MIN_SIDE = 700, TILE_SCREENS_MAX = 5, TILE_GAP = 16;
/** What a small tile needs, at least, before another column or row is added: [width, height] in layout pixels. */
// Tile size (3.0): the room one tile wants. A 1280×800 tablet: Large 4×3, Standard 5×4, Compact 6×5.
const TILE_ROOM = {large: [262, 214], standard: [200, 160], compact: [180, 130]};
/** The narrowest small tile the content was drawn for. A landscape screen with less than this for four columns gets three. */
const TILE_NARROWEST = 236;

/** Is Tiles offered here? `width` and `height` are the layout's own (resolveLayout), after a high-resolution computer's enlargement. */
export function tilesFit({name, width, height}) { return name !== 'phone' && name !== 'mini' && Math.min(width, height) >= TILE_MIN_SIDE; }

/**
 * The grid for the space the tiles really have: `areaW` × `areaH`, inside the page's padding, without the navigation or the screen names.
 * A small tile stays about the same size on every display, so a bigger one holds more of them. `most` is two tiles for every three
 * places, since wide and large ones take two and four.
 */
export function tileGrid(areaW, areaH, space = 'standard') {
  const up = areaH > areaW, [tw, th] = TILE_ROOM[space] || TILE_ROOM.standard;
  const least = up || (areaW - 3 * TILE_GAP) / 4 < TILE_NARROWEST ? 3 : 4;
  const cols = Math.min(9, Math.max(least, Math.floor((areaW + TILE_GAP) / (tw + TILE_GAP))));
  const rows = Math.min(6, Math.max(up ? 4 : 3, Math.floor((areaH + TILE_GAP) / (th + TILE_GAP))));
  return {cols, rows, cells: cols * rows, most: Math.round(cols * rows * 2 / 3)};
}

/** Which saved arrangement a grid uses, so a display that turns keeps one and a much bigger one has its own. Always from the 'auto' grid. */
export const tileClass = cells => (cells <= 12 ? 's' : cells <= 18 ? 'm' : cells <= 28 ? 'l' : 'xl');

/** A size's columns and rows: small 1×1, wide 2×1, large 2×2. */
export const tileDims = z => [z === 's' ? 1 : 2, z === 'l' ? 2 : 1];

/**
 * Where each tile goes, as [column, row] from 0, or null where there's no room (GitHub #35). A tile with a place of its own (`at`, its
 * fourth field) keeps it while it's free and inside the grid; the rest take the first free place in reading order, as CSS grid's dense
 * flow did before tiles had places, so an arrangement saved without them looks as it did.
 */
export function placeTiles(tiles, {cols, rows}) {
  const full = new Set(), out = tiles.map(() => null);
  const free = (x, y, w, h) => {
    if (x < 0 || y < 0 || x + w > cols || y + h > rows) return false;
    for (let i = 0; i < w; i++) for (let j = 0; j < h; j++) if (full.has(`${x + i},${y + j}`)) return false;
    return true;
  };
  const take = (k, x, y, w, h) => { for (let i = 0; i < w; i++) for (let j = 0; j < h; j++) full.add(`${x + i},${y + j}`); out[k] = [x, y]; };
  tiles.forEach((t, k) => { const at = t[3], [w, h] = tileDims(t[1]); if (Array.isArray(at) && free(at[0], at[1], w, h)) take(k, at[0], at[1], w, h); });
  tiles.forEach((t, k) => {
    if (out[k]) return;
    const [w, h] = tileDims(t[1]);
    for (let y = 0; y + h <= rows && !out[k]; y++) for (let x = 0; x + w <= cols && !out[k]; x++) if (free(x, y, w, h)) take(k, x, y, w, h);
  });
  return out;
}

/**
 * Where tile `i` goes to cover the place `cell` ([x, y]) with every other tile where placeTiles() draws it: the spot nearest the cell
 * (the cell as its top left corner first) that's inside the grid and clear of the others; null when the cell is taken or none fits.
 */
export function tileMoveSpot(tiles, grid, i, [cx, cy]) {
  if (!tiles[i]) return null;
  const spots = placeTiles(tiles, grid), full = new Set(), [w, h] = tileDims(tiles[i][1]);
  spots.forEach((a, k) => { if (!a || k === i) return; const [ww, hh] = tileDims(tiles[k][1]); for (let x = 0; x < ww; x++) for (let y = 0; y < hh; y++) full.add(`${a[0] + x},${a[1] + y}`); });
  if (full.has(`${cx},${cy}`)) return null;
  for (let dy = 0; dy < h; dy++) for (let dx = 0; dx < w; dx++) {
    const x = cx - dx, y = cy - dy;
    if (x < 0 || y < 0 || x + w > grid.cols || y + h > grid.rows) continue;
    let ok = true;
    for (let a = 0; a < w && ok; a++) for (let b = 0; b < h && ok; b++) if (full.has(`${x + a},${y + b}`)) ok = false;
    if (ok) return [x, y];
  }
  return null;
}

/** Rows used once the tiles are placed (placeTiles), or 0 when one doesn't fit. */
export function packTiles(tiles, grid) {
  const spots = placeTiles(tiles, grid);
  if (spots.some(a => !a)) return 0;
  return spots.reduce((n, a, k) => Math.max(n, a[1] + tileDims(tiles[k][1])[1]), 0) || 1;
}

const isCam = id => id.startsWith('camera.');
/**
 * Could the card go on this screen, as one more tile (at `at`, if given) or in place of tile `swap` (taking its place)? Any free room
 * will do: there's no cap on how many tiles a screen holds (GitHub #35: "Main is full" beside empty cells).
 */
export function tileFits(tiles, id, size, grid, swap = null, at = null) {
  if (swap === null) {
    // a chosen place must be free with every other tile where it's drawn now, not taken by pushing them along
    const now = at ? placeTiles(tiles, grid) : [], pinned = at ? tiles.map((t, k) => [t[0], t[1], t[2], now[k] || t[3]]) : tiles;
    const all = [...pinned, [id, size, false, at]], spots = placeTiles(all, grid), mine = spots.at(-1);
    return spots.every(Boolean) && (!at || (mine[0] === at[0] && mine[1] === at[1]));
  }
  return packTiles(tiles.map((t, i) => (i === swap ? [id, size, false, t[3]] : t)), grid) > 0;
}
/** On a full screen, the tile to offer to replace: the last small one nobody chose to keep, never a camera; else the last it would fit. */
export function suggestSwap(tiles, id, size, grid) {
  if (tileFits(tiles, id, size, grid)) return null;
  const can = tiles.map((_, i) => i).filter(i => !tiles[i][2] && tileFits(tiles, id, size, grid, i));
  return can.filter(i => tiles[i][1] === 's' && !isCam(tiles[i][0])).at(-1) ?? can.at(-1) ?? null;
}

/**
 * Tile `i` dropped with its top-left corner at `at` (GitHub #35): it goes there, every tile it doesn't cover stays where it is, and each
 * one it covers takes the place it left if it fits there, else the nearest free place. Sizes never change. Null when one of them has
 * nowhere to go. Always worked out from the places before the drag began, so the same spot gives the same result. With `size`, tile `i`
 * becomes that size where it is (Size in its menu).
 */
export function dropTile(tiles, i, at, grid, size = null) {
  const {cols, rows} = grid, spots = placeTiles(tiles, grid), z = size || tiles[i][1], [w, h] = tileDims(z);
  const x = Math.max(0, Math.min(cols - w, at[0])), y = Math.max(0, Math.min(rows - h, at[1]));
  const over = (a, da, b, db) => a[0] < b[0] + db[0] && b[0] < a[0] + da[0] && a[1] < b[1] + db[1] && b[1] < a[1] + da[1];
  const out = tiles.map(() => null), moved = [];
  out[i] = [x, y];
  tiles.forEach((t, k) => { if (k === i) return; const s = spots[k]; if (s && !over(s, tileDims(t[1]), [x, y], [w, h])) out[k] = s; else moved.push(k); });
  for (const k of moved) {
    const d = tileDims(tiles[k][1]), from = spots[k] || [x, y];
    const fits = p => p[0] >= 0 && p[1] >= 0 && p[0] + d[0] <= cols && p[1] + d[1] <= rows && out.every((o, j) => !o || !over(p, d, o, tileDims(j === i ? z : tiles[j][1])));
    let best = spots[i] && fits(spots[i]) ? spots[i] : null;
    for (let cy = 0; cy < rows && !best; cy++) for (let cx = 0; cx < cols; cx++) {
      if (!fits([cx, cy])) continue;
      const far = Math.abs(cx - from[0]) + Math.abs(cy - from[1]);
      if (!best || far < best.far) best = Object.assign([cx, cy], {far});
    }
    if (!best) return null;
    out[k] = [best[0], best[1]];
  }
  return out;
}

/**
 * The first screen as it's drawn. `alerts` are card ids that want to come forward (an open door, a finished washer), most urgent first.
 * Each tile's `at` is where it's drawn (placeTiles), or null if it has no room. Each alert takes a free place, else the last small tile that isn't kept and isn't a camera, two at most. The rest are returned in `waiting`,
 * to show beside the screen names: a card someone chose is never covered, and an alert is never lost. Tiles that don't fit are drawn
 * smaller (`smaller(id, size)` gives the next size down, or null), never dropped. The saved arrangement isn't changed.
 */
export function shownTiles(tiles, alerts, grid, smaller) {
  const out = tiles.map(t => ({id: t[0], size: t[1], keep: !!t[2], came: false, at: t[3] || null})), pairs = () => out.map(t => [t.id, t.size, t.keep, t.at]), waiting = [];
  for (const id of alerts) {
    if (out.some(t => t.id === id)) continue;
    const tile = {id, size: 's', keep: false, came: true, at: null};
    if (packTiles([...pairs(), [id, 's']], grid)) { out.push(tile); continue; }
    const at = out.findLastIndex(t => !t.keep && !t.came && t.size === 's' && !isCam(t.id));
    if (at >= 0 && out.filter(t => t.came).length < 2) out[at] = {...tile, at: out[at].at}; else waiting.push(id);
  }
  while (!packTiles(pairs(), grid)) {
    const big = out.findLastIndex(t => t.size === 'l' && smaller(t.id, t.size)), at = big >= 0 ? big : out.findLastIndex(t => smaller(t.id, t.size));
    if (at < 0) break;
    out[at] = {...out[at], size: smaller(out[at].id, out[at].size)};
  }
  const spots = placeTiles(pairs(), grid);
  return {tiles: out.map((t, k) => ({...t, at: spots[k]})), waiting};
}

/** How the light tiles dim: sideways as everywhere else, up and down, or by itself: up and down once there are screens to swipe between. */
export const dimAxis = (choice, screens) => (choice === 'up' || (choice === 'auto' && screens > 1) ? 'up' : 'side');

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

/** Rows used when tiles are placed as CSS grid places them with `grid-auto-flow: dense`, or 0 when they don't fit. */
export function packTiles(tiles, {cols, rows}) {
  const full = new Set();
  let used = 0;
  for (const [, z] of tiles) {
    const w = z === 's' ? 1 : 2, h = z === 'l' ? 2 : 1;
    let at = null;
    for (let y = 0; y + h <= rows && !at; y++) for (let x = 0; x + w <= cols && !at; x++) {
      let free = true;
      for (let i = 0; i < w; i++) for (let j = 0; j < h; j++) if (full.has(`${x + i},${y + j}`)) free = false;
      if (free) at = [x, y];
    }
    if (!at) return 0;
    for (let i = 0; i < w; i++) for (let j = 0; j < h; j++) full.add(`${at[0] + i},${at[1] + j}`);
    used = Math.max(used, at[1] + h);
  }
  return used || 1;
}

const isCam = id => id.startsWith('camera.');
/** Could the card go on this screen, as one more tile or in place of tile `swap`? */
export function tileFits(tiles, id, size, grid, swap = null) {
  if (swap === null) return tiles.length < grid.most && packTiles([...tiles, [id, size]], grid) > 0;
  return packTiles(tiles.map((t, i) => (i === swap ? [id, size] : t)), grid) > 0;
}
/** On a full screen, the tile to offer to replace: the last small one nobody chose to keep, never a camera; else the last it would fit. */
export function suggestSwap(tiles, id, size, grid) {
  if (tileFits(tiles, id, size, grid)) return null;
  const can = tiles.map((_, i) => i).filter(i => !tiles[i][2] && tileFits(tiles, id, size, grid, i));
  return can.filter(i => tiles[i][1] === 's' && !isCam(tiles[i][0])).at(-1) ?? can.at(-1) ?? null;
}

/**
 * The first screen as it's drawn. `alerts` are card ids that want to come forward (an open door, a finished washer), most urgent first.
 * Each takes a free place, else the last small tile that isn't kept and isn't a camera, two at most. The rest are returned in `waiting`,
 * to show beside the screen names: a card someone chose is never covered, and an alert is never lost. Tiles that don't fit are drawn
 * smaller (`smaller(id, size)` gives the next size down, or null), never dropped. The saved arrangement isn't changed.
 */
export function shownTiles(tiles, alerts, grid, smaller) {
  const out = tiles.map(t => ({id: t[0], size: t[1], keep: !!t[2], came: false})), pairs = () => out.map(t => [t.id, t.size]), waiting = [];
  for (const id of alerts) {
    if (out.some(t => t.id === id)) continue;
    const tile = {id, size: 's', keep: false, came: true};
    if (out.length < grid.most && packTiles([...pairs(), [id, 's']], grid)) { out.push(tile); continue; }
    const at = out.findLastIndex(t => !t.keep && !t.came && t.size === 's' && !isCam(t.id));
    if (at >= 0 && out.filter(t => t.came).length < 2) out[at] = tile; else waiting.push(id);
  }
  while (!packTiles(pairs(), grid)) {
    const big = out.findLastIndex(t => t.size === 'l' && smaller(t.id, t.size)), at = big >= 0 ? big : out.findLastIndex(t => smaller(t.id, t.size));
    if (at < 0) break;
    out[at] = {...out[at], size: smaller(out[at].id, out[at].size)};
  }
  return {tiles: out, waiting};
}

/** How the light tiles dim: sideways as everywhere else, up and down, or by itself: up and down once there are screens to swipe between. */
export const dimAxis = (choice, screens) => (choice === 'up' || (choice === 'auto' && screens > 1) ? 'up' : 'side');

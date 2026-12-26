// Photos on shortcut and device tiles (3.7.0, items 110 and 111): a scene, script, automation or button tile on Tile Home, and a light,
// switch, fan or shade wherever it has a tile of its own, can show a photo, uploaded
// to Home Assistant (admins only: its image upload refuses anyone else). Only the picture's address is kept: on this display
// (profile `tilePhotos`, shared with displays synced to it) or, when an admin turns it on, for every display (household
// `tilePhotos`). This display's own photo wins over the household's.

/** The domains whose tiles take a photo: the shortcut tiles, and lights, switches, fans and shades (item 111). */
export const PHOTO_DOMAINS = ['scene', 'script', 'automation', 'input_button', 'light', 'switch', 'fan', 'cover'];
/** At most this many photos on one display, and as many for the household, so saves and syncs stay small (only addresses are kept). */
export const TILE_PHOTO_MAX = 100;

const ID = /^(scene|script|automation|input_button|light|switch|fan|cover)\.\w{1,120}$/;
const URL = /^\/api\/image\/serve\/[\w-]{1,64}\/512x512$/;

export const photoable = id => typeof id === 'string' && ID.test(id);
export const isTilePhoto = url => typeof url === 'string' && URL.test(url);

/** A saved map of entity → photo address, cleaned: only shortcut entities, only Home Assistant's own pictures, at most TILE_PHOTO_MAX. */
export function cleanTilePhotos(v) {
  const src = v && typeof v === 'object' && !Array.isArray(v) ? v : {};
  return Object.fromEntries(Object.entries(src).filter(([id, url]) => photoable(id) && isTilePhoto(url)).slice(0, TILE_PHOTO_MAX));
}

/** The photo a tile shows: {url, every} (every: it's the household's), or null. */
export function tilePhotoOf(own, house, id) {
  if (!photoable(id)) return null;
  if (isTilePhoto(own?.[id])) return {url: own[id], every: false};
  if (isTilePhoto(house?.[id])) return {url: house[id], every: true};
  return null;
}

/** `map` with `id`'s photo set to `url` (null removes it); null when a new one wouldn't fit. */
export function withTilePhoto(map, id, url) {
  const {[id]: _was, ...rest} = cleanTilePhotos(map);
  if (!url) return rest;
  if (!photoable(id) || !isTilePhoto(url) || Object.keys(rest).length >= TILE_PHOTO_MAX) return null;
  return {...rest, [id]: url};
}

/** The picture's address to load for `id`'s photo (Home Assistant's own, through `hassUrl`), or null; one that failed to load once is skipped. */
export function tilePhotoSrc(own, house, id, hassUrl = u => u) {
  const ph = tilePhotoOf(own, house, id), src = ph && hassUrl(ph.url);
  return src && !globalThis.pgDashBadPics?.has(src) ? src : null;
}

/**
 * Device tiles (item 111): how big a light's, switch's, fan's or shade's tile is in a room's panel, Classic Home's room card and Custom
 * Home rooms. Saved: auto, large, small, smallphoto (small, its photo round in place of the icon) or photo (large, its photo behind).
 */
export const DEVICE_TILES = ['auto', 'large', 'small', 'smallphoto', 'photo'];
/**
 * The saved choice, cleaned. A display from before 3.7.0 keeps what it had: small when its Rooms page tiles were Short (which made the
 * panel's tiles short), else large. New displays start on auto.
 */
export function cleanDeviceTiles(v, roomTiles) {
  return DEVICE_TILES.includes(v) ? v : roomTiles === 'short' ? 'small' : 'large';
}
/** What the tiles are on this screen: large, small, smallphoto or photo. Auto is small on phones and Mini, large elsewhere. */
export function deviceTileSize(p, layoutName) {
  const v = cleanDeviceTiles(p?.deviceTiles, p?.roomTiles);
  return v === 'auto' ? (layoutName === 'phone' || layoutName === 'mini' ? 'small' : 'large') : v;
}

// Photos on shortcut tiles (3.7.0, item 110): a scene, script, automation or button tile on Tile Home can show a photo, uploaded
// to Home Assistant (admins only: its image upload refuses anyone else). Only the picture's address is kept: on this display
// (profile `tilePhotos`, shared with displays synced to it) or, when an admin turns it on, for every display (household
// `tilePhotos`). This display's own photo wins over the household's.

/** The domains whose tiles take a photo: the shortcut tiles. */
export const PHOTO_DOMAINS = ['scene', 'script', 'automation', 'input_button'];
/** At most this many photos on one display, and as many for the household, so saves and syncs stay small. */
export const TILE_PHOTO_MAX = 40;

const ID = /^(scene|script|automation|input_button)\.\w{1,120}$/;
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

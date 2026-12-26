// The photo rows of a tile's hold menu (3.7.0): its own module so the press-and-hold menus (sheets.js) and Tile Home (tiles.js) share it.
import {icon} from './icons.js';
import {esc, menuSwitch} from './html.js';
import {tilePhotoOf, photoable} from '../core/tilephotos.js';

/**
 * A tile's photo rows (items 110 and 111: shortcuts, and lights, switches, fans and shades, from any of their hold menus): add or change (admins: Home Assistant takes uploads only from them), remove, and the admin's
 * *Show on every display*, which moves the photo between this display and the household. A photo set for every display shows here as
 * that, and only an admin can change it.
 */
export function photoRows(ctx, id) {
  if (!photoable(id)) return '';
  const ph = tilePhotoOf(ctx.p.tilePhotos, ctx.tilePhotos, id), st = ic => `<span class="st" style="background:var(--track)">${icon(ic)}</span>`;
  if (!ctx.admin) return ph ? `<div class="gn" aria-disabled="true">${st('camera')}Photo<span>${ph.every ? 'Set for every display by an administrator' : 'On this display · only an administrator can change it'}</span></div>`
    : `<div class="gn" aria-disabled="true">${st('camera')}Photo<span>Only an administrator can add photos</span></div>`;
  return `<label class="gn"><input type="file" accept="image/*" data-tile-photo="${esc(id)}" hidden>${st('upload')}${ph ? 'Change photo' : 'Add a photo'}<span>${ph ? (ph.every ? 'On every display' : 'On this display') : 'On this tile · on this display'}</span></label>
    ${ph ? `${menuSwitch('tile-photo-every', 'tablet', 'Show on every display', ph.every ? 'Every display shows this photo' : 'Only this display, and displays synced with it', ph.every, `data-id="${esc(id)}"`)}
    <button class="gn" data-act="tile-photo-off" data-id="${esc(id)}">${st('trash')}Remove photo<span>${ph.every ? 'From every display' : 'From this display'}</span></button>` : ''}`;
}

/**
 * The same photo controls as chips (3.7.1), for the light, fan and shade panels that open on a hold in a room: Add a photo or
 * Change photo, and with one, the admin's every-display switch and Remove. Admins only, as Home Assistant takes uploads only from them.
 */
export function photoChips(ctx, id) {
  if (!photoable(id) || !ctx.admin || ctx.p?.locked) return '';
  const ph = tilePhotoOf(ctx.p.tilePhotos, ctx.tilePhotos, id);
  return `<label class="chip ghost pic-chip"><input type="file" accept="image/*" data-tile-photo="${esc(id)}" hidden>${icon(ph ? 'camera' : 'upload')}${ph ? 'Change photo' : 'Add a photo'}</label>${ph ? `<button class="chip ghost" data-act="tile-photo-every" data-id="${esc(id)}" aria-pressed="${!!ph.every}">${icon(ph.every ? 'check' : 'tablet')}${ph.every ? 'On every display' : 'Show on every display'}</button><button class="chip ghost" data-act="tile-photo-off" data-id="${esc(id)}">${icon('trash')}Remove photo</button>` : ''}`;
}

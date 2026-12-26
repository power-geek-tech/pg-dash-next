// A room's or a tile's picture (GitHub #40, items 109 to 111 and 120), on its own so the popups can use it (sheets.js can't import tiles.js).
import {esc} from './html.js';

/**
 * A room's picture from its area settings, at a tile's size (GitHub #40, 3.7.0). Home Assistant's own pictures are asked for at
 * 512 × 512 (it keeps them a month, no sign-in); an outside link is used as it is. Anything else, none.
 */
export function roomPicUrl(pic) {
  if (typeof pic !== 'string' || !pic) return null;
  if (/^\/api\/image\/serve\/[\w-]+\//.test(pic)) return pic.replace(/\/original$/, '/512x512');
  return /^https?:\/\//i.test(pic) ? pic : null;
}

/**
 * The picture behind a room tile with Room tiles: Photo: drawn once, a fixed dark scrim over it for the text (no blend or filter, for
 * weak tablets; gray is the Rooms page's still grayscale). One that doesn't load removes itself and the tile is plain again; in the
 * room popup's heading (item 120) the heading loses `rs-ph` and looks as it does without a picture.
 */
export function roomPicLayer(ctx, R) {
  const url = R && !R.space ? roomPicUrl(R.picture) : null, src = url && (ctx.hassUrl ? ctx.hassUrl(url) : url);
  // A picture that failed once isn't asked for again on every redraw (until the page reloads; a new picture has a new address).
  if (!src || globalThis.pgDashBadPics?.has(src)) return '';
  return `<i class="tt-rph" aria-hidden="true"><img src="${esc(src)}" alt="" loading="lazy" decoding="async" onerror="(window.pgDashBadPics=window.pgDashBadPics||new Set).add(this.getAttribute('src'));var t=this.closest('.tt');if(t)t.classList.remove('tt-pic','tt-shot');var h=this.closest('.rs-ph');if(h)h.classList.remove('rs-ph');var g=this.closest('.gt,.sc');if(g)g.classList.remove('gt-pic','gt-gray','sc-pic','sc-r');this.parentNode.remove()"></i>`;
}


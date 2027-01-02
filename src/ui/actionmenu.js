// The Action Menu (4.1.0): what press and hold (or a right-click, or the keyboard's menu key) opens, in the approved redesign's shape.
// Only the shared parts live here: the header with its Favorites star, grouped rows (Controls, Device options, Organization, Behavior,
// More), switches, compact sliders and choices, list rows with a star of their own, and the color wheel. Each menu still says what
// its thing can do; this keeps them all looking and acting alike. Rows stay `.gn` buttons inside `.actions-list`, so the card's
// click handling, the tests and the older menus carry on as they are.
import {icon} from './icons.js';
import {esc} from './html.js';

/** The star's tooltip: exactly these words. */
export const favTip = on => (on ? 'Remove from Favorites' : 'Add to Favorites');

/**
 * The Favorites star: a button of its own that only adds or removes `id` (data-act="fav"), never runs anything. `scope` names the list:
 * 'home' (this display's Home Favorites) or 'cam:<camera>' (that camera's shared favorites). Gold and filled when on.
 */
export function favStar(id, on, name, {scope = 'home', cls = '', busy = false} = {}) {
  return `<button type="button" class="am-star${cls ? ` ${cls}` : ''}${on ? ' on' : ''}" data-act="fav" data-stay data-id="${esc(id)}" data-scope="${esc(scope)}" data-on="${on ? 1 : 0}" aria-pressed="${!!on}" aria-label="${esc(`${on ? 'Remove' : 'Add'} ${name} ${on ? 'from' : 'to'} Favorites`)}" data-tip="${favTip(on)}"${busy ? ' aria-busy="true"' : ''}>${icon('star')}</button>`;
}

const amClose = `<button class="iconbtn am-x" data-act="close-sheet" aria-label="Close" data-tip="Close">${icon('x')}</button>`;

/** The header: the thing's icon, its name, where it is and what it's doing, then its star (when it can be a favorite) and Close. */
export function amHead({ic, iconStyle = '', title, sub = '', star = ''}) {
  return `<div class="sheet-h am-head"><span class="iconbtn am-hero"${iconStyle ? ` style="${iconStyle}"` : ''}>${ic}</span><div class="am-id"><h2>${esc(title)}</h2>${sub ? `<span>${esc(sub)}</span>` : ''}</div><span class="end">${star}${amClose}</span></div>`;
}

/** A sub-page's header: Back is added by the sheet itself (it has `back`), then the page's name and whose it is. */
export function amSubHead(title, sub = '') {
  return `<div class="sheet-h am-head am-subhead"><div class="am-id"><h2>${esc(title)}</h2>${sub ? `<span>${esc(sub)}</span>` : ''}</div><span class="end">${amClose}</span></div>`;
}

/** A group: a small heading and one surface with thin lines between its rows. Empty rows, no group. */
export function amGroup(title, rows, cls = '') {
  return rows && rows.trim() ? `<div class="am-sec${cls ? ` ${cls}` : ''}">${title ? `<div class="sect-t am-gt">${esc(title)}</div>` : ''}<div class="actions-list am-grp">${rows}</div></div>` : '';
}

/**
 * A row. `chev` only when it opens another page; a direct action has none. `stay` keeps the menu open after it (a switch, a choice,
 * a star, an effect); without it a row that acts closes the menu, as it always has.
 */
export function amRow(act, ic, label, {sub = '', value = '', chev = false, stay = false, attrs = '', danger = false} = {}) {
  return `<button class="gn${danger ? ' danger' : ''}" data-act="${act}" ${attrs}${stay ? ' data-stay' : ''}><span class="st">${icon(ic)}</span><span class="am-l">${esc(label)}${sub ? `<small>${esc(sub)}</small>` : ''}</span>${value ? `<span class="am-v">${esc(value)}</span>` : ''}${chev ? `<span class="am-chev">${icon('chev')}</span>` : ''}</button>`;
}

/** An on/off setting, or a device's power: the whole row is the switch, and the menu stays open to show the change. */
export function amSwitch(act, ic, label, on, {sub = '', attrs = '', disabled = false} = {}) {
  return `<button class="gn gsw" data-act="${act}" ${attrs} role="switch" aria-checked="${!!on}" data-stay${disabled ? ' disabled' : ''}><span class="st">${icon(ic)}</span><span class="gsw-t"><b>${esc(label)}</b>${sub ? `<small>${esc(sub)}</small>` : ''}</span><span class="switch ${on ? 'on' : ''}"><i></i></span></button>`;
}

/**
 * A compact slider for a light's brightness, a fan's speed or a shade's position (data-vs: the card's own slider handling, drawn
 * sideways). It sends one command when the finger lifts, as the tile's slider does; the arrow keys step it.
 */
export function amSlider(id, label, pct, text, {tone = 'var(--glow)', step = 5, cls = ''} = {}) {
  const v = Math.max(0, Math.min(100, Math.round(pct)));
  return `<div class="gn am-ctl am-range${cls ? ` ${cls}` : ''}" data-vs="${esc(id)}" data-step="${step}" role="slider" tabindex="0" aria-label="${esc(label)}" aria-valuemin="0" aria-valuemax="100" aria-valuenow="${v}" aria-valuetext="${esc(text)}" style="--v:${v / 100};--tglow:${tone}"><div class="am-ch"><span>${esc(label)}</span><b class="val num">${esc(text)}</b></div><div class="am-track"><i></i></div></div>`;
}

/** A row of choices (a fan's modes, a shade's Open · Stop · Close): each button acts and the menu stays open. */
/**
 * A slider in real units (4.1.0): a light's white temperature in kelvin, a thermostat's setpoint in degrees. `unit` is kelvin or temp;
 * `w` is which setpoint (target, low or high). The card turns the position into a value between `min` and `max` in steps of `step`.
 */
export function amUnitSlider(id, label, {unit, value, min, max, step, text, w = '', tone = 'var(--glow)'}) {
  const v = max > min ? Math.min(1, Math.max(0, (value - min) / (max - min))) : 0;
  return `<div class="gn am-ctl am-range" data-vs="${esc(id)}" data-unit="${unit}" data-min="${min}" data-max="${max}" data-step="${step}"${w ? ` data-w="${w}"` : ''} role="slider" tabindex="0" aria-label="${esc(label)}" aria-valuemin="${min}" aria-valuemax="${max}" aria-valuenow="${value}" aria-valuetext="${esc(text)}" style="--v:${v.toFixed(4)};--tglow:${tone}">
    <div class="am-ch"><span>${esc(label)}</span><b class="val num">${esc(text)}</b></div><div class="am-track"><i></i></div></div>`;
}

export function amSeg(label, buttons) {
  if (!buttons.length) return '';
  return `<div class="gn am-ctl"><div class="am-ch"><span>${esc(label)}</span></div><div class="seg am-seg">${buttons.map(([act, attrs, text, on, off]) => `<button type="button" data-act="${act}" ${attrs} data-stay aria-pressed="${!!on}"${off ? ' disabled' : ''}>${esc(text)}</button>`).join('')}</div></div>`;
}

/**
 * A list row with a star of its own (an effect, a preset, a favorite): the name applies or runs it, the star only adds or removes it.
 * Two buttons side by side, never one inside the other. `hold` keeps the item's own menu (Rename, Apply now) on a long press.
 */
export function amFxRow({act, attrs = '', ic, name, sub = '', active = false, star = '', hold = '', stay = true}) {
  return `<div class="am-fx"><button type="button" class="am-fxapply${active ? ' on' : ''}" data-act="${act}" ${attrs}${stay ? ' data-stay' : ''}${hold ? ` data-hold="${esc(hold)}"` : ''} aria-pressed="${!!active}"><span class="st">${icon(ic)}</span><span class="am-l">${esc(name)}${sub ? `<small>${esc(sub)}</small>` : ''}</span>${active ? '<span class="am-act">Active</span>' : ''}</button>${star}</div>`;
}

/** A note under a group: what a part does, said once (no filler). */
export const amNote = text => `<p class="hint am-note">${text}</p>`;

/** The menu's foot: "Action Menu" small on the left, the entity ID (Show entity IDs) or the lock on the right. */
export function amFoot(right = '') {
  return `<div class="am-foot"><b>Action Menu</b>${right}</div>`;
}

/**
 * The color wheel: hue around, saturation out from the middle, as Home Assistant's own. A gradient, not a canvas, so it costs
 * nothing to draw on a slow tablet. Drag the marker (pointer capture) or use the Hue and Saturation sliders under it.
 */
export function amWheel(id, h, s) {
  const a = h * Math.PI / 180, r = Math.max(0, Math.min(100, s)) / 2;
  return `<div class="am-wheel" data-wheel="${esc(id)}" data-h="${h}" data-s="${s}" role="img" aria-label="Color wheel: hue ${h}°, saturation ${s}%"><i class="am-mark" style="left:${(50 + Math.cos(a) * r).toFixed(2)}%;top:${(50 + Math.sin(a) * r).toFixed(2)}%;background:hsl(${h},100%,${100 - s / 2}%)"></i></div>`;
}

/** The acts that open another page from a row in the older menus: those rows get the chevron; nothing that acts at once does. */
export const DRILL_ACTS = new Set(['rename', 'team-rename', 'ann-rename', 'car-row-rename', 'icon-open', 'place-open', 'set-open', 'color', 'light-sheet', 'fan-sheet',
  'contact-open', 'volume-from-open', 'browse', 'cam-open', 'cam-change', 'home-cam-open', 'home-change', 'tile-change', 'add-sc', 'show-hidden', 'open-room',
  'state-history', 'sensor-history', 'team-open', 'reading-rooms', 'hacard-copy-dash', 'hacard-copy-pick', 'hacard-edit', 'more', 'am-sub', 'player-open',
  'car-menu', 'car-card', 'tile-pic', 'tile-pic-focus', 'lesson-pick', 'ignored-open', 'ha-page', 'home-room-open', 'space-add', 'players-open', 'cam-sc-add', 'ptz-add']);

/** Puts the chevron on the older menus' rows that open another page (a `.gn` button whose act is one of DRILL_ACTS). */
export function amChevrons(html) {
  return html.replace(/(<button class="gn"[^>]*data-act="([\w-]+)"[^>]*>)([\s\S]*?)<\/button>/g, (all, open, act, inner) => (DRILL_ACTS.has(act) && !inner.includes('am-chev') ? `${open}${inner}<span class="am-chev">${icon('chev')}</span></button>` : all));
}

/**
 * 4.1.0: an older, specialized menu (a Home card, the PG button, a team, a car …) in the approved shape: its rows sorted into Controls,
 * Organization and More by what they do, each row's description under its label (a short one as its value), a chevron on rows that
 * open a page, and the Action Menu's foot. A list that holds anything but rows is left as it was; nothing is dropped or reordered
 * within a group.
 */
const AM_ORG = /^(home-arrange|hide-item|unhide-item|move|rename|[\w-]+-rename|icon-open|place-open|card-fold|fold|arrange|page-move|tile-[\w-]+)$/;
const AM_MORE = /^(set-open|more|find-id|ha-open|open-ha|related)$/;
export function amLegacy(html, right = '') {
  if (html.includes('am-head')) return amChevrons(html) + (html.includes('am-foot') ? '' : amFoot(right));
  // A row never runs past its own </button> (5.1.2): a list holding anything else, such as a segmented control, is left as it was
  // instead of the control being swallowed into the row before it and the rows after it falling out of the list.
  html = html.replace(/<div class="actions-list([^"]*)">((?:\s*<button class="gn[^"]*"[^>]*>(?:(?!<\/button>)[\s\S])*<\/button>)+)\s*<\/div>/g, (all, cls, body) => {
    const rows = body.match(/<button class="gn[^"]*"[^>]*>(?:(?!<\/button>)[\s\S])*<\/button>/g) || [];
    const groups = {Controls: [], Organization: [], More: []};
    for (const r of rows) {
      const act = (r.match(/data-act="([\w-]+)"/) || [])[1] || '';
      groups[AM_ORG.test(act) ? 'Organization' : AM_MORE.test(act) ? 'More' : 'Controls'].push(amTidyRow(r));
    }
    return Object.entries(groups).filter(([, g]) => g.length).map(([t, g]) => `<div class="am-sec"><div class="sect-t am-gt">${t}</div><div class="actions-list am-grp${cls}">${g.join('')}</div></div>`).join('');
  });
  return amChevrons(html) + amFoot(right);
}
/** `<span class="st">…</span>Label<span>Description</span>` → label with its description under it, or a short one as its value. */
function amTidyRow(r) {
  if (/gsw|am-l|gsw-t/.test(r)) return r;
  const m = r.match(/^(<button[^>]*>)(<span class="st"[^>]*>[\s\S]*?<\/span>)([^<]+)(?:<span>([^<]*)<\/span>)?<\/button>$/);
  if (!m) return r;
  const [, open, st, label, desc = ''] = m, d = desc.trim();
  return `${open}${st}<span class="am-l">${label.trim()}${d && d.length > 18 ? `<small>${d}</small>` : ''}</span>${d && d.length <= 18 ? `<span class="am-v">${d}</span>` : ''}</button>`;
}


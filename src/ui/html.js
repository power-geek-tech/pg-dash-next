// Small rendering helpers: escaping, entity icons, light colors, and a DOM morph so updates don't
// rebuild (and re-animate) the page — tiles under a finger stay the same element.
import {icon, guessIcon} from './icons.js';
import {displayPerson} from '../core/family.js';

export function esc(s) { return String(s ?? '').replace(/[&<>"']/g, c => ({'&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;'}[c])); }

/** HA's own icon when the entity has one set (mdi:…), otherwise a matching line icon. */
/** Home Assistant's icon element is there (always inside HA; not on a plain page such as the demo). */
const haIcons = () => typeof customElements === 'undefined' || !!customElements.get('ha-icon');

/**
 * An entity's icon: the one chosen on this display (item 147) first, whatever the tile prefers; one of Home Assistant's (mdi:) is
 * drawn by Home Assistant's own icon element, so no icon font is loaded, and outside Home Assistant falls back to PG Dash's guess.
 */
export function entityIcon(e, preferHa = true) {
  if (e?.pgIcon) return e.pgIcon.startsWith('mdi:') ? (haIcons() ? `<ha-icon icon="${esc(e.pgIcon)}"></ha-icon>` : icon(guessIcon(e))) : icon(e.pgIcon);
  if (preferHa && e?.icon && /^mdi:[\w-]+$/.test(e.icon) && haIcons()) return `<ha-icon icon="${esc(e.icon)}"></ha-icon>`;
  return icon(guessIcon(e || {}));
}

/** Approximate glow color "r,g,b" for a light's current color or white temperature. */
export function glowOf(e) {
  if (e?.rgb && !e.kelvin) return e.rgb.join(',');
  const k = e?.kelvin || 2700;
  if (k <= 2300) return '255,160,70';
  if (k <= 3000) return '255,183,98';
  if (k <= 4000) return '255,214,160';
  if (k <= 5000) return '255,236,214';
  return '214,230,255';
}

/** Hue (0–360) and saturation (0–100) → [r, g, b] at full brightness. */
export function hsToRgb(h, s) {
  const f = n => { const k = (n + h / 60) % 6; return Math.round(255 * (1 - (s / 100) * Math.max(0, Math.min(k, 4 - k, 1)))); };
  return [f(5), f(3), f(1)];
}
/** [r, g, b] → [hue, saturation], ignoring brightness. */
export function rgbToHs([r, g, b]) {
  const max = Math.max(r, g, b), min = Math.min(r, g, b), d = max - min;
  if (!max) return [0, 0];
  let h = 0;
  if (d) h = max === r ? ((g - b) / d) % 6 : max === g ? (b - r) / d + 2 : (r - g) / d + 4;
  return [Math.round((h * 60 + 360) % 360), Math.round((d / max) * 100)];
}

/** Sets (or with null, removes) one data attribute, only when it changes: setting the same value again still counts as a change for the browser's observers. */
export function setData(el, key, value) {
  if (value == null) { if (key in el.dataset) delete el.dataset[key]; }
  else if (el.dataset[key] !== String(value)) el.dataset[key] = value;
}

/** Replaces `parent`'s children with `html`, reusing existing nodes where the structure matches. */
export function morph(parent, html) {
  const tpl = document.createElement('template');
  tpl.innerHTML = html;
  patchChildren(parent, tpl.content);
}

function patchChildren(a, b) {
  const an = [...a.childNodes], bn = [...b.childNodes];
  for (let i = 0; i < bn.length; i++) {
    const x = an[i], y = bn[i];
    if (!x) a.appendChild(y);
    else if (x.nodeType !== y.nodeType || x.nodeName !== y.nodeName || (x.nodeType === 1 && (x.dataset.key !== y.dataset.key || (x.tagName === 'INPUT' && x.type !== y.type)))) a.replaceChild(y, x);   // an input never changes type in place (Chrome warns on a value of the old kind)
    else if (x.nodeType === 3 || x.nodeType === 8) { if (x.nodeValue !== y.nodeValue) x.nodeValue = y.nodeValue; }
    else patchElement(x, y);
  }
  for (let i = an.length - 1; i >= bn.length; i--) an[i].remove();
}

function patchElement(x, y) {
  for (const {name} of [...x.attributes]) if (!y.hasAttribute(name)) x.removeAttribute(name);
  for (const {name, value} of [...y.attributes]) if (x.getAttribute(name) !== value) x.setAttribute(name, value);
  if (x.tagName === 'INPUT' || x.tagName === 'SELECT') {
    if (x !== x.getRootNode().activeElement && 'value' in y && x.value !== y.value) x.value = y.value;
    if (x.tagName === 'SELECT') { patchChildren(x, y); x.value = [...y.options].find(o => o.selected)?.value ?? x.value; return; }
  }
  if (x.tagName === 'HA-ICON' || x.hasAttribute('data-keep')) return;   // data-keep: content mounted by script (a map)
  patchChildren(x, y);
}

/** The menu's last line: the Home Assistant entity ID (a room's area ID), small and faint. A tap copies it. */
export function menuIdLine(id) {
  const area = id.startsWith('area.'), real = area ? id.slice(5) : id;
  return `<button class="menu-id" data-act="copy-id" data-v="${esc(real)}" aria-label="Copy ${esc(real)}">${esc(area ? `area: ${real}` : real)}</button>`;
}

/** A list row's entity ID, faint at its right end (on its own line on small screens). Empty with Settings → Show entity IDs off. */
export function rowId(id, show = true) {
  return show && id ? `<small class="row-id">${esc(id)}</small>` : '';
}

/**
 * A press-and-hold menu's on/off setting: its name, what on means, and a switch that shows its state, like a row in
 * Settings. The whole row is the switch. Actions (Rename, Move, Hide, Turn on) stay plain rows.
 */
export function menuSwitch(act, ic, label, note, on, attrs = '') {
  return `<button class="gn gsw" data-act="${act}" ${attrs} role="switch" aria-checked="${on}"><span class="st" style="background:var(--track)">${icon(ic)}</span><span class="gsw-t"><b>${esc(label)}</b><small>${esc(note)}</small></span><span class="switch ${on ? 'on' : ''}"><i></i></span></button>`;
}
/** Item 146: in the hold menu of Home's chores card and tile, on a display set to a person, whether Home shows everyone's chores. */
export function choresMineSwitch(ctx) {
  const who = displayPerson(ctx), all = ctx.p.choresMine === false;
  return who ? menuSwitch('set', 'people', 'Show everyone’s chores', all ? 'Every person’s' : `Only ${who.short}’s and Anyone’s`, all, `data-k="choresMine" data-v="${all}"`) : '';
}

// Numbers the dock's buttons by where they sit (data-n, 0 to 5, then again), in the order they're drawn, so a theme can color by
// position (Command Center, 3.1.0): reordering pages never puts two of one color side by side. The PG logo isn't a navbtn, so it isn't counted.
export function numberDock(html) {
  let n = 0;
  return html.replace(/<button class="navbtn/g, () => `<button data-n="${n++ % 6}" class="navbtn`);
}

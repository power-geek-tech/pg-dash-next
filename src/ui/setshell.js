// The Settings shell (4.1.0, the approved settings redesign): how a section's markup is presented, never what it does.
// Each section still draws its cards, rows, switches and buttons with the same data-act / data-set attributes as before
// (SETTINGS_PAGES in settings.js), and search still reads that markup. When Settings shows a section, shellPage() turns it
// into grouped lists: a card's title moves above its group, a row's explanation goes behind a small ⓘ beside its name,
// and a row of choice buttons becomes a native select whose options carry the very same attributes, so choosing one
// runs the action its button ran (the change handler in src/index.js passes the option to _act()).
import {esc} from './html.js';

/** Markup to text, as search does. */
export const plainText = h => String(h ?? '').replace(/<[^>]*>/g, ' ').replace(/&amp;/g, '&').replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&quot;/g, '"').replace(/&#39;/g, "'").replace(/\s+/g, ' ').trim();
export const slugOf = s => plainText(s).toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '').slice(0, 48) || 'x';

const SHELL_ATTR_RE = /\s(data-[\w-]+|disabled)(?:="([^"]*)")?/g;
const SHELL_BTN_RE = /<button([^>]*)>([\s\S]*?)<\/button>/g;

/**
 * A row of choice buttons (`.seg`, one pressed) as a select. Each option keeps its button's data- attributes; the one pressed
 * is selected. A group whose buttons aren't all plain choices (no data-act, or none pressed) is left as it was.
 */
export function segSelect(group, label = '') {
  const opts = [...group.matchAll(SHELL_BTN_RE)].map(([, attrs, inner]) => ({attrs, text: plainText(inner), on: /aria-pressed="true"/.test(attrs), off: /\sdisabled(?=[\s>=]|$)/.test(attrs)}));
  if (opts.length < 2 || !opts.every(o => /data-act="/.test(o.attrs)) || !opts.some(o => o.on)) return null;
  const option = (o, i) => {
    const data = [...o.attrs.matchAll(SHELL_ATTR_RE)].filter(([, n]) => n !== 'disabled').map(([, n, v = '']) => ` ${n}="${v}"`).join('');
    return `<option value="${i}"${data}${o.on ? ' selected' : ''}${o.off ? ' disabled' : ''}>${esc(o.text)}</option>`;
  };
  return `<select class="field pgs-sel" data-seg${label ? ` aria-label="${esc(label)}"` : ''}>${opts.map(option).join('')}</select>`;
}

const SHELL_SEG_RE = /<div class="seg(?: [^"]*)?"[^>]*>((?:\s*<button[^>]*>[\s\S]*?<\/button>)+)\s*<\/div>/g;
/** Every plain choice row in a section, as selects; the label is the name of the row it's in. */
export function segsToSelects(html) {
  return html.replace(SHELL_SEG_RE, (all, inner, at, src) => {
    const before = src.slice(Math.max(0, at - 900), at), names = [...before.matchAll(/<b(?:\s[^>]*)?>([\s\S]*?)<\/b>/g)];
    return segSelect(inner, names.length ? plainText(names[names.length - 1][1]) : '') || all;
  });
}

/** The ⓘ beside a name: a button that shows or hides the note under it. `open`: the note shown now. */
export const infoBtn = (id, name, open) => `<button class="pgs-i" data-act="set-info" data-v="${esc(id)}" aria-expanded="${open === id}" aria-controls="pgsh-${esc(id)}" aria-label="About ${esc(name)}"><span aria-hidden="true">i</span></button>`;
export const infoNote = (id, note, open) => `<span class="pgs-help" id="pgsh-${esc(id)}" role="note"${open === id ? '' : ' hidden'}>${note}</span>`;

const SHELL_ROW_RE = /(<div class="set-row[^"]*"[^>]*>\s*<div>\s*<b(?: [^>]*)?>)([\s\S]*?)(<\/b>)\s*<span>([\s\S]*?)<\/span>(\s*<\/div>)(\s*<\/div>)?/g;
/**
 * A row's note. Beside a control it's an explanation, behind ⓘ; in a row with no control it's the row's value, shown on the
 * right as a reading. Ids are the section, the row's name and, for a name used twice, its count.
 */
export function infoNotes(html, sec, open, used = new Map()) {
  return html.replace(SHELL_ROW_RE, (all, head, name, bEnd, note, divEnd, bare) => {
    if (bare) return `${head.replace('<div class="set-row', '<div class="set-row pgs-read')}${name}${bEnd}${divEnd}<span class="pgs-val">${note}</span>${bare}`;
    const base = `${sec}:${slugOf(name)}`, n = (used.get(base) || 0) + 1;
    used.set(base, n);
    const id = n > 1 ? `${base}-${n}` : base;
    return `${head}${name}${bEnd}${infoBtn(id, name, open)}${infoNote(id, note, open)}${divEnd}`;
  });
}

const SHELL_CARD_RE = /<section class="card([^"]*)"([^>]*)>([\s\S]*?)<\/section>/g;
const SHELL_HEAD_RE = /^\s*<div class="card-h">\s*<h3>([\s\S]*?)<\/h3>([\s\S]*?)<\/div>/;
const SHELL_NOTE_RE = /^\s*<p class="(?:set-note|hint)">([\s\S]*?)<\/p>/;
/**
 * A card as a group: its title (and the few words and button beside it) above, the rest on one surface. A note that opens a card
 * is its explanation, behind ⓘ by the title; notes further down stay where they are, small, under what they're about.
 */
export function cardsToGroups(html, sec, open, used = new Map()) {
  return html.replace(SHELL_CARD_RE, (all, cls, attrs, body) => {
    const h = body.match(SHELL_HEAD_RE);
    let title = '', rest = body;
    if (h) {
      title = h[1];
      rest = body.slice(h[0].length);
      const extra = h[2].replace(/<span class="sub">([\s\S]*?)<\/span>/, '<span class="pgs-gsub">$1</span>').replace(/<span class="end">([\s\S]*?)<\/span>/, '<span class="pgs-gend">$1</span>');
      const nm = rest.match(SHELL_NOTE_RE);
      let info = '', help = '';
      if (nm) {
        const base = `${sec}:${slugOf(title)}:about`, n = (used.get(base) || 0) + 1;
        used.set(base, n);
        const id = n > 1 ? `${base}-${n}` : base;
        info = infoBtn(id, plainText(title), open); help = infoNote(id, nm[1], open);
        rest = rest.slice(nm[0].length);
      }
      title = `<div class="pgs-gh"><h3>${title}</h3>${info}${extra}</div>${help}`;
    }
    const empty = !plainText(rest.replace(/<(?:svg|select|input|button|img)[\s\S]*?>/g, 'x'));
    return `<section class="pgs-grp${cls}"${attrs}>${title}${empty ? '' : `<div class="card pgs-card">${rest}</div>`}</section>`;
  });
}

const SHELL_NAV_RE = /(<div class="pgs-nav has-i"[^>]*>[\s\S]*?<b>)([\s\S]*?)(<\/b>)<span class="pgs-navnote">([\s\S]*?)<\/span>/g;
/** A row that opens a page and has an explanation (subRow's `info`): the explanation goes behind ⓘ beside its name, as a setting's does. */
export function navNotes(html, sec, open, used = new Map()) {
  return html.replace(SHELL_NAV_RE, (all, head, name, bEnd, note) => {
    const base = `${sec}:${slugOf(name)}`, n = (used.get(base) || 0) + 1;
    used.set(base, n);
    const id = n > 1 ? `${base}-${n}` : base;
    return `${head}${name}${bEnd}${infoBtn(id, plainText(name), open)}${infoNote(id, note, open)}`;
  });
}

/** A section, as Settings shows it: groups, ⓘ notes and selects. `open`: the ⓘ open now. */
export function shellPage(html, sec, open = null) {
  const used = new Map();
  return navNotes(infoNotes(cardsToGroups(segsToSelects(html), sec, open, used), sec, open, used), sec, open, used);
}

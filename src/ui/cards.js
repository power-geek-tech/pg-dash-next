// What Home's cards share: holding one to move it, and collapsing one to its title.
import {icon} from './icons.js';
import {esc} from './html.js';
import {homeKind} from '../core/homelayout.js';

/** Each Home card's name and icon. The room card goes by its room where that's known (homeCardName in home.js). */
export const HOME_CARD_INFO = {clock: ['Clock', 'clock'], glance: ['Weather & climate', 'sun'], agenda: ['Up next', 'calendar'], people: ['Family', 'people'], room: ['Room devices', 'sofa'], status: ['Around the house', 'home'], energy: ['Energy', 'bolt'], shades: ['Shades', 'shade'], media: ['Speakers & TVs', 'music'], camera: ['Camera', 'camera'], sports: ['Sports', 'trophy'], sc: ['Shortcuts', 'grid'], hacards: ['Home Assistant cards', 'layout'], chores: ['Today’s chores', 'tasks'], todo: ['To-do list', 'tasks']};

/**
 * Home's own cards can be held by any part that isn't a control, for a menu with Move. Not where the layout is fixed
 * (short landscape screens), except Shortcuts, whose menu is also how more are added, and the room, whose menu changes the Home room; nor while something on Home is being arranged.
 */
export const cardHold = (ctx, id) => ((homeKind(ctx.layout?.name) || id === 'sc' || id === 'room') && !ctx.arrange ? ` data-hold="card.${id}"` : '');

/** What a collapsed card's number counts, in words. */
const needAttention = n => `${n} need${n === 1 ? 's' : ''} attention`;
/** The number beside a collapsed card's title. Open, or with nothing to count, it's there but hidden. */
export function foldCount(p, k, count, counted = needAttention) {
  const n = p[k] !== false ? 0 : count;
  return `<span class="fold-n num"${n ? ` aria-label="${counted(n)}"` : ' hidden'}>${n || ''}</span>`;
}

/** The chevron that collapses or expands a card on Home. `k` is the setting that remembers it. */
export function foldButton(p, k, title) {
  const open = p[k] !== false, label = `${open ? 'Collapse' : 'Expand'} ${title}`;
  return `<button class="fold" data-act="set" data-k="${k}" data-v="${!open}" data-key="fold-${k}" aria-expanded="${open}" aria-label="${label}" title="${label}">${icon(open ? 'up' : 'down')}</button>`;
}
/**
 * The title row of a card that collapses. Open or not, the markup up to the chevron has the same shape, so it stays the same
 * button and keeps the keyboard's focus. `count` is what a collapsed card still says, in the accent color (`counted` puts it in words); `keep` leaves `sub` there too.
 */
export function foldHead(p, k, title, {sub = '', count = 0, counted = needAttention, keep = false, extra = ''} = {}) {
  const open = p[k] !== false;   // extra: HTML after the sub, shown open or folded (Around the house's All secure)
  return `<div class="card-h st-h"><h3>${title}</h3>${foldCount(p, k, count, counted)}<span class="sub">${(open || keep) && sub ? esc(sub) : ''}</span>${extra}${foldButton(p, k, title)}</div>`;
}

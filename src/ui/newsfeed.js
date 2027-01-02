// PG News Feed's strip (5.0, item 230; what it says is core/newsfeed.js). It sits where the calendar ticker did, at the bottom of main,
// with room of its own, so it never covers the navigation or a control.
//
// The crawl: one track of cells, each made once per item and updated in place. One Web Animations API animation moves the track left
// at a steady speed with transform only (the compositor's work; Chrome 84+, so fine on WebView 111). When the first cell has left the
// screen it moves to the end of the track and the animation steps back by exactly its width, in the same task: nothing jumps, nothing
// restarts, and the only script is one timer per cell leaving the screen. New items come in just past the right edge; a removed one
// fades where it is and drops off when it leaves; a visible cell whose words change gets them when it leaves (the clock's fixed-width
// time changes in place). It stops while touched or hovered, under a popup, the screen saver or Clock Mode, when the page is hidden,
// and while the display rests. Reduced motion and Animations off show one item at a time instead (opacity only).
import {esc} from './html.js';
import {icon} from './icons.js';
import {FEED_SPEEDS} from '../core/newsfeed.js';

export const FEED_STEP_MS = 8000;
const DIST = 1e6;   // px the animation could travel; the track steps back as cells recycle, so it never gets far

const FEED_CAT_OF = {time: 'time', weather: 'weather', alert: 'alerts', safety: 'alerts', event: 'calendar', chore: 'chores', device: 'devices', live: 'sports', game: 'sports', rss: 'rss'};
export const feedCat = kind => FEED_CAT_OF[kind] || kind;
export const FEED_CAT_NAMES = {time: 'Time and date', weather: 'Weather', alerts: 'Alerts', calendar: 'Calendar', chores: 'Chores', devices: 'Devices', sports: 'Sports', rss: 'Headlines'};

/** One item's button (or link, for a headline): its icon, its lead in bold, then the rest. */
export function feedCellInner(x) {
  const t = x.tap || {}, label = [x.lead, x.text].filter(Boolean).join(': ');
  const attrs = `class="tk-ev tk-${esc(x.kind)}${x.tone ? ` tk-${x.tone}` : ''}" data-hold="feed:${esc(x.key)}"${x.color ? ` style="--c:${esc(x.color)}"` : ''}`;
  const body = `<span class="tk-ic">${icon(x.icon)}</span><b>${esc(x.lead)}</b>${x.text ? `<span>${esc(x.text)}</span>` : ''}`;
  if (t.href) return `<a ${attrs} href="${esc(t.href)}" target="_blank" rel="noopener noreferrer" aria-label="${esc(`${label}. Opens the article`)}">${body}</a>`;
  const data = t.act ? ` data-act="${esc(t.act)}"${t.id ? ` data-id="${esc(t.id)}"` : ''}${t.v ? ` data-v="${esc(t.v)}"` : ''}${t.uid ? ` data-uid="${esc(t.uid)}"` : ''}` : '';
  return `<button ${attrs}${data} aria-label="${esc(label)}">${body}</button>`;
}
const PG = '<i class="tk-pg" aria-hidden="true">PG</i>';

/**
 * The strip's controller: one per dashboard, on `#ticker-root`. `update(items, opts)` after each render (cheap when nothing changed);
 * `destroy()` when the card leaves the page. opts: {mode: 'scroll' | 'step', speed: 'slow' | 'normal' | 'fast'}.
 */
export class NewsCrawl {
  constructor(root, pg) {
    this.root = root; this.pg = pg; this.mode = null; this.sig = ''; this.items = []; this.touch = false;
    this._env = () => this._sync();
    this._mo = typeof MutationObserver === 'function' ? new MutationObserver(this._env) : null;
    this._mo?.observe(pg, {attributes: true, attributeFilter: ['data-motion', 'data-sheet', 'data-clock']});
    document.addEventListener('visibilitychange', this._env);
    const down = ev => { if (ev.pointerType !== 'mouse') { this.touch = true; clearTimeout(this._up); this._sync(); } };
    const up = ev => { if (ev.pointerType !== 'mouse') { clearTimeout(this._up); this._up = setTimeout(() => { this.touch = false; this._sync(); }, 700); } };   // a tap's popup opens before it moves on
    const over = on => ev => { if (ev.pointerType === 'mouse') { this.hover = on; this._sync(); } };
    this._ls = [['pointerdown', down], ['pointerup', up], ['pointercancel', up], ['pointerenter', over(true)], ['pointerleave', over(false)]];
    for (const [t, f] of this._ls) root.addEventListener(t, f);
  }

  destroy() {
    this._mo?.disconnect();
    document.removeEventListener('visibilitychange', this._env);
    for (const [t, f] of this._ls) this.root.removeEventListener(t, f);
    this._stop();
    clearTimeout(this._up);
    this.root.textContent = '';
    this.mode = null;
  }

  _stop() { clearTimeout(this._t); clearInterval(this._step); this._t = this._step = null; this.anim?.cancel(); this.anim = null; }

  /** The strip's items now. Returns whether it shows anything. */
  update(items, {mode = 'scroll', speed = 'normal'} = {}) {
    const px = FEED_SPEEDS[speed] || FEED_SPEEDS.normal;
    const sig = items.map(x => `${x.key}\u0001${feedCellInner(x)}`).join('\u0002');
    if (!items.length) { if (this.mode) { this._stop(); this.root.textContent = ''; this.mode = null; this.sig = ''; } return false; }
    if (mode !== this.mode) { this._build(items, mode, px); return true; }
    if (px !== this.speed) this._setSpeed(px);
    if (sig === this.sig) return true;
    this.sig = sig;
    if (mode === 'step') { this.items = items; this._showStep(false); return true; }
    this._apply(items);
    return true;
  }

  _build(items, mode, px) {
    this._stop();
    this.mode = mode; this.speed = px; this.items = items;
    this.sig = items.map(x => `${x.key}\u0001${feedCellInner(x)}`).join('\u0002');
    if (mode === 'step') {
      this.root.innerHTML = '<div class="tk" data-mode="step" role="region" aria-label="News"><div class="tk-one"></div><small class="tk-n"></small></div>';
      this.at = 0;
      this._showStep(true);
      this._step = setInterval(() => { if (!this._paused()) { this.at++; this._showStep(true); } }, FEED_STEP_MS);
      return;
    }
    this.root.innerHTML = '<div class="tk" data-mode="scroll" role="region" aria-label="News"><div class="tk-run"></div></div>';
    this.strip = this.root.firstElementChild; this.run = this.strip.firstElementChild;
    for (const x of items) this.run.appendChild(this._cell(x, false));
    this._fill();
    this.anim = this.run.animate([{transform: 'translateX(0px)'}, {transform: `translateX(-${DIST}px)`}], {duration: DIST / px * 1000, iterations: Infinity});
    this._sync();
  }

  // ── step mode: one item at a time ──

  _showStep(fade) {
    const n = this.items.length, one = this.root.querySelector('.tk-one'), cnt = this.root.querySelector('.tk-n');
    if (!one) return;
    if (this._stepKey) { const i = this.items.findIndex(x => x.key === this._stepKey); if (i >= 0 && !fade) this.at = i; }   // the same item stays while it's there
    const x = this.items[((this.at % n) + n) % n];
    this._stepKey = x.key;
    const html = feedCellInner(x);
    if (one._html !== html) { one._html = html; one.innerHTML = html; if (fade) { one.classList.remove('tk-in'); void one.offsetWidth; one.classList.add('tk-in'); } }
    cnt.textContent = n > 1 ? `${(((this.at % n) + n) % n) + 1}/${n}` : '';
  }

  // ── scroll mode ──

  _cell(x, copy) {
    const c = document.createElement('div');
    c.className = 'tk-cell'; c.dataset.k = x.key; c._html = feedCellInner(x); c._kind = x.kind;
    c.innerHTML = c._html + PG;
    if (copy) { c._copy = true; c.setAttribute('aria-hidden', 'true'); c.firstElementChild.tabIndex = -1; }
    return c;
  }

  _scale() { const w = this.run.offsetWidth; return w ? this.run.getBoundingClientRect().width / w || 1 : 1; }
  _width(el, k = this._scale()) { return el.getBoundingClientRect().width / k; }
  _visible(el, box) { const r = el.getBoundingClientRect(); return r.right > box.left && r.left < box.right; }

  /** Enough cells to cover the strip and one more item, repeating the items (hidden from screen readers) when there are few. */
  _fill() {
    const k = this._scale(), strip = this.strip.getBoundingClientRect().width / k;
    let most = 0;
    for (const c of this.run.children) most = Math.max(most, this._width(c, k));
    this._need = strip + most + 40;
    let total = this.run.offsetWidth, i = 0, guard = 0;
    const real = this.items;
    while (total < this._need && real.length && guard++ < 200) {
      const c = this._cell(real[i++ % real.length], true);
      this.run.appendChild(c);
      total += this._width(c, k);
    }
  }

  /** The new items against the cells there now: update in place, add past the right edge, fade out what's gone. */
  _apply(items) {
    const want = new Map(items.map(x => [x.key, x])), box = this.strip.getBoundingClientRect();
    let lastSeen = null;
    for (const c of [...this.run.children]) {
      // A cell left of the screen that hasn't recycled yet counts as seen: taking it out now would pull the whole track left.
      const seen = this._visible(c, box) || (!lastSeen && c.getBoundingClientRect().right <= box.left);
      if (seen) lastSeen = c;
      const x = want.get(c.dataset.k);
      if (!x) { if (seen) c.classList.add('tk-gone'), c._gone = true; else c.remove(); continue; }
      c._gone = false; c.classList.remove('tk-gone');
      const html = feedCellInner(x);
      if (html === c._html) { c._pending = null; continue; }
      if (!seen || x.kind === 'time') { c._html = html; c._pending = null; c.firstElementChild.outerHTML = html; if (c._copy) c.firstElementChild.tabIndex = -1; }
      else c._pending = html;
    }
    const have = new Set([...this.run.children].map(c => c.dataset.k));
    let at = lastSeen?.nextSibling || null;
    for (const x of items) if (!have.has(x.key)) { this.run.insertBefore(this._cell(x, false), at); }
    this.items = items;
    if (!this.run.children.length) return this._build(items, 'scroll', this.speed);
    this._fill();
    this._schedule();
  }

  _setSpeed(px) {
    if (this.anim) { const pos = (this.anim.currentTime || 0) / 1000 * this.speed; this.anim.effect.updateTiming({duration: DIST / px * 1000}); this.anim.currentTime = pos / px * 1000; }
    this.speed = px;
    this._schedule();
  }

  /** Held still: touched, hovered, hidden, under a popup or Clock Mode; the crawl also while the display rests (stepping is its own stillness). */
  _paused() { const pg = this.pg; return this.touch || this.hover || document.hidden || (this.mode === 'scroll' && pg.dataset.motion !== 'on') || pg.hasAttribute('data-sheet') || pg.hasAttribute('data-clock'); }

  _sync() {
    if (this.mode !== 'scroll' || !this.anim) return;
    if (this._paused()) { if (this.anim.playState === 'running') this.anim.pause(); clearTimeout(this._t); this._t = null; }
    else { if (this.anim.playState !== 'running') this.anim.play(); this._schedule(); }
  }

  /** One timer: when the first cell will have left the screen. */
  _schedule() {
    clearTimeout(this._t); this._t = null;
    if (!this.anim || this.anim.playState !== 'running' || !this.run.firstElementChild) return;
    const w = this._width(this.run.firstElementChild), pos = (this.anim.currentTime || 0) / 1000 * this.speed;
    this._t = setTimeout(() => this._recycle(), Math.max(16, (w - pos) / this.speed * 1000 + 20));
  }

  _recycle() {
    this._t = null;
    const head = this.run.firstElementChild;
    if (!head || !this.anim) return;
    const k = this._scale(), w = this._width(head, k), pos = (this.anim.currentTime || 0) / 1000 * this.speed;
    if (pos < w) return this._schedule();   // a timer that came early
    if (head._gone || (head._copy && this.run.offsetWidth - w >= this._need)) head.remove();
    else {
      if (head._pending) { head._html = head._pending; head._pending = null; head.firstElementChild.outerHTML = head._html; if (head._copy) head.firstElementChild.tabIndex = -1; }
      this.run.appendChild(head);
    }
    this.anim.currentTime = (pos - w) / this.speed * 1000;   // the same task as the move: the rest of the track stays exactly where it was
    if (this.run.offsetWidth < this._need) this._fill();
    this._schedule();
  }
}

/** Holding an item: Remove from dashboard (what that means depends on the item), and hiding its whole kind. A safety alarm can only leave by its own sensor (257). */
export function feedItemSheet(ctx, key) {
  const x = (ctx.feedItems || []).find(i => i.key === key);
  if (!x) return '';
  const cat = feedCat(x.kind), row = (act, ic, label, sub, v) => `<button class="gn" data-act="${act}" data-v="${esc(v)}"><span class="st" style="background:var(--track)">${icon(ic)}</span>${esc(label)}<span>${esc(sub)}</span></button>`;
  const head = `<div class="sheet-h"><span class="iconbtn" style="background:rgba(var(--glow),.16);color:var(--accent)">${icon(x.icon)}</span><div><h2>${esc(x.lead)}</h2><span>${esc(x.text || FEED_CAT_NAMES[cat])}</span></div>
    <span class="end"><button class="iconbtn" data-act="close-sheet" aria-label="Close">${icon('x')}</button></span></div>`;
  if (x.kind === 'safety') return `${head}<div class="actions-list">${row('feed-remove', 'eyeoff', 'Remove this sensor’s alarms', 'From the News Feed on this display only · Home, Security and Alerts still show them', x.hold[0])}</div><p class="hint" style="padding:4px 18px 16px">Every other smoke, carbon monoxide, gas and leak alarm still shows. Settings → Layout &amp; Pages → News Feed → Removed brings it back.</p>`;
  const [one, every] = x.hold || [];
  const what = {alert: 'This device’s alerts', device: 'This device', event: 'This event', chore: 'This chore, every day', live: 'This team', game: 'This team', rss: 'This headline'}[x.kind];
  const rows = [
    one ? row('feed-remove', 'eyeoff', 'Remove from dashboard', `${what} · nothing changes in Home Assistant`, one) : '',
    x.kind === 'event' && every ? row('feed-remove', 'repeat', 'Remove every time it repeats', 'The whole repeating event · nothing changes in Home Assistant', every) : '',
    x.kind === 'rss' && every ? row('feed-remove', 'eyeoff', 'Remove this feed', 'Every headline from it', every) : '',
    row('feed-cat-off', 'eyeoff', one ? `Hide all ${FEED_CAT_NAMES[cat].toLowerCase()}` : 'Remove from dashboard', `${FEED_CAT_NAMES[cat]} leave the News Feed on this display`, cat),
  ].join('');
  return `${head}<div class="actions-list">${rows}</div><p class="hint" style="padding:4px 18px 16px">Settings → Layout &amp; Pages → News Feed brings it back.</p>`;
}

export const FEED_CSS = `
#ticker-root:empty{display:none}
.pg[data-ticker] main{display:flex;flex-direction:column}
.pg[data-ticker] #view{flex:1 1 0;min-height:0;height:auto}
#ticker-root{flex:none;min-width:0;contain:inline-size;position:relative;z-index:4;margin-top:10px;transform:translate(var(--tk-dx,0),var(--tk-dy,0));transition:transform 2s var(--ease)}
.pg[data-clock] #ticker-root,.pg[data-setup] #ticker-root{display:none}
.tk{height:40px;display:flex;align-items:center;gap:10px;overflow:hidden;border-radius:20px;padding:0 6px;background:color-mix(in srgb,var(--glass-solid) 70%,transparent);border:1px solid var(--stroke);
  -webkit-mask-image:linear-gradient(90deg,transparent,#000 24px,#000 calc(100% - 24px),transparent);mask-image:linear-gradient(90deg,transparent,#000 24px,#000 calc(100% - 24px),transparent)}
.tk[data-mode=step]{-webkit-mask-image:none;mask-image:none;padding:0 14px 0 6px}
.tk-run{display:flex;flex:none;will-change:transform}
.tk-cell{display:flex;align-items:center;flex:none;transition:opacity .6s}
.tk-cell.tk-gone{opacity:0}
.tk-ev{display:flex;align-items:center;gap:7px;min-width:0;height:32px;padding:0 10px;border:0;border-radius:16px;background:none;font:inherit;font-size:14px;color:var(--ink2);white-space:nowrap;cursor:pointer;text-decoration:none;-webkit-touch-callout:none}
.tk-ev b{font-weight:650;color:var(--ink)}
.tk-ev span:not(.tk-ic){overflow:hidden;text-overflow:ellipsis;max-width:44ch}
.tk-ic{display:flex;flex:none;color:var(--c,var(--ink3))}.tk-ic .i{width:16px;height:16px}
.tk-event .tk-ic,.tk-weather .tk-ic,.tk-live .tk-ic{color:var(--c,var(--accent))}
.tk-warn .tk-ic{color:var(--warn)}.tk-bad .tk-ic,.tk-bad b{color:var(--bad)}
.tk-time b{font-variant-numeric:tabular-nums;min-width:8.2ch;text-align:right}
/* The PG button's own mark (demo-styles .logo b): PG Dash's logo colors, as Settings' mark, in every theme. */
.tk-pg{flex:none;display:grid;place-items:center;box-sizing:border-box;width:26px;height:26px;margin:0 6px;border:1.6px solid #ffb340;border-radius:5px;background:#151a22;color:#ffb340;font-size:12.5px;font-weight:700;font-style:normal;line-height:1;letter-spacing:.02em}
.tk-one{flex:1;min-width:0;display:flex}
.tk-one.tk-in{animation:tkin .6s var(--ease) both}
.tk-one .tk-ev{max-width:100%}.tk-one .tk-ev span:not(.tk-ic){max-width:none}
@keyframes tkin{from{opacity:0}to{opacity:1}}
.pg:not([data-motion=on]) .tk-one{animation:none}
.pg:not([data-motion=on]) .tk-cell{transition:none}
.tk-n{margin-left:auto;font-size:12px;color:var(--ink3);font-variant-numeric:tabular-nums;flex:none}
/* an upright display with its bar floating at the bottom: the strip sits just above the bar, and the page needs less room under it */
.pg[data-ticker]:is([data-layout=portrait],[data-layout=phone]):not([data-dock=top]):not([data-dock=left]):not([data-dock=right]) #ticker-root{margin-bottom:var(--tk-bar,92px)}
.pg[data-ticker]:is([data-layout=portrait],[data-layout=phone]):not([data-dock=top]):not([data-dock=left]):not([data-dock=right]) #view>.view{padding-bottom:16px}
.pg[data-ticker][data-layout=portrait]:not([data-dock=top]):not([data-dock=left]):not([data-dock=right]) #ticker-root{--tk-bar:100px}
.pg[data-ticker]:is([data-layout=portrait],[data-layout=phone]):is([data-dock=top],[data-dock=left],[data-dock=right]) #ticker-root{margin-bottom:14px}
`;

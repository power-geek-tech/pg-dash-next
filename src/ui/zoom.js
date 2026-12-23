// Popups grow out of whatever was tapped or held, and shrink back into it when they close (a tap outside or ✕ alike).
// Only transform and opacity move. With Animation off, or a device that asks for reduced motion, popups just appear, and a phone keeps
// its sheet from the bottom. A popup nothing on the page opened (an automation, a reminder) keeps the plain fade.
const ZOOM_EASE = 'cubic-bezier(.2,.9,.25,1)', ZOOM_FRESH_MS = 1500;
export const ZOOM_IN_MS = 380, ZOOM_OUT_MS = 260;
/** What a popup can grow from, smallest first: the thing pressed itself, not the whole column around it. */
const ZOOM_FROM = '.tile,.gt,.rc,.cam,.car,[data-hold],[data-act],[data-tile],.card';

/** Remembers what was pressed: call it on every pointerdown and on a click from the keyboard. Presses inside an open popup don't count. */
export function zoomPress(st, target, now = Date.now()) {
  const el = target?.closest?.(ZOOM_FROM);
  if (!el || el.closest('#sheet-root')) return;
  st.el = el; st.at = now; st.key = el.dataset?.key || el.closest('[data-key]')?.dataset.key || null;
}

/** The transform that lays a box `to` over a box `from` (both {x, y, width, height}), for a popup centered by translate(-50%,-50%). */
export function zoomTransform(from, to) {
  const dx = from.x + from.width / 2 - (to.x + to.width / 2), dy = from.y + from.height / 2 - (to.y + to.height / 2);
  const s = v => Math.max(0.05, Math.round(v * 1e4) / 1e4), px = v => Math.round(v * 10) / 10;
  return `translate(-50%,-50%) translate(${px(dx)}px,${px(dy)}px) scale(${s(from.width / to.width)},${s(from.height / to.height)})`;
}

const zoomBox = el => { const r = el?.isConnected ? el.getBoundingClientRect() : null; return r && r.width > 1 && r.height > 1 ? r : null; };

/** Whether popups zoom here: motion on, and not a phone (its popups rise from the bottom, and swipe away). */
export function zoomsHere(motion, layout) { return motion === 'on' && layout !== 'phone'; }

/** A popup has just been added: grow it out of what was pressed a moment ago. */
export function zoomOpen(st, sheet, now = Date.now()) {
  const from = now - (st.at || 0) < ZOOM_FRESH_MS ? zoomBox(st.el) : null;
  st.from = from ? st.el : null;
  if (!from || !sheet.animate) return false;
  sheet.style.animation = 'none';   // in place of the plain pop
  const to = sheet.getBoundingClientRect();
  sheet.animate([{transform: zoomTransform(from, to), opacity: 0}, {opacity: 1, offset: 0.35}, {transform: 'translate(-50%,-50%)', opacity: 1}], {duration: ZOOM_IN_MS, easing: ZOOM_EASE});
  return true;
}

/**
 * The popup is closing: its picture shrinks back into where it came from while the page underneath is already in use. `root` is emptied
 * at once, so nothing that asks "is a popup open?" has to wait; what's left on screen can't be tapped, focused or read out.
 */
export function zoomClose(st, root, find = () => null) {
  const sheet = root.querySelector('.sheet'), scrim = root.querySelector('.scrim'), el = st.from?.isConnected ? st.from : st.from && find(st.key), to = zoomBox(el);
  st.from = null;
  if (!sheet?.animate || !to) return false;
  const box = sheet.getBoundingClientRect(), ghost = root.cloneNode(false), top = sheet.scrollTop;
  ghost.setAttribute('aria-hidden', 'true'); ghost.inert = true; ghost.style.pointerEvents = 'none'; ghost.dataset.ghost = '';
  for (const old of root.parentNode.querySelectorAll('[data-ghost]')) old.remove();
  ghost.append(...root.childNodes);
  root.after(ghost);
  sheet.scrollTop = top; sheet.style.animation = 'none';
  if (scrim) { scrim.removeAttribute('data-act'); scrim.style.animation = 'none'; scrim.animate([{opacity: 1}, {opacity: 0}], {duration: ZOOM_OUT_MS, fill: 'forwards'}); }
  const a = sheet.animate([{transform: 'translate(-50%,-50%)', opacity: 1}, {opacity: 1, offset: 0.4}, {transform: zoomTransform(to, box), opacity: 0}], {duration: ZOOM_OUT_MS, easing: ZOOM_EASE, fill: 'forwards'});
  const done = () => ghost.remove();
  a.onfinish = done; a.oncancel = done; setTimeout(done, ZOOM_OUT_MS + 200);
  return true;
}

// The screen's backlight while Clock Mode is open, through Kiosk Satellite (browsers and the Companion app offer pages no
// such control). Setting it also changes Kiosk Satellite's saved default brightness, so the display's own level is kept on
// the device until it has been put back: a reload or a crash while dimmed is repaired the next time the dashboard loads.

/** The lowest level that still shows a picture. 0 keeps the screen on too, but looks switched off on some displays. */
export const LOWEST_LIGHT = 0.01;
/** A tap at night brings the light up to at most this; by day, to the display's own level. */
export const NIGHT_TAP_LIGHT = 0.25;
const LIGHT_KEY = 'pg-dash:brightness-before-clock';

/** The level for 'low' (the clock), 'night' (tapped in the dark) or 'full' (tapped by day), never above the display's own. */
export function lightLevel(want, own) {
  return want === 'low' ? Math.min(own, LOWEST_LIGHT) : want === 'night' ? Math.min(own, NIGHT_TAP_LIGHT) : own;
}

/**
 * @param {object} deps
 * @param {() => object|undefined} deps.kiosk  window.kioskSatellite
 * @param {() => boolean} deps.saverActive  is Kiosk Satellite's own screensaver showing? It reports its own level meanwhile.
 */
export function createBacklight({kiosk, saverActive = () => false, local = globalThis.localStorage, wait = ms => new Promise(r => setTimeout(r, ms))}) {
  let want = null, now, busy = false, last = Promise.resolve();
  const saved = () => { try { const v = parseFloat(local?.getItem(LIGHT_KEY)); return v > 0 && v <= 1 ? v : null; } catch { return null; } };
  const keep = v => { try { if (v === null) local?.removeItem(LIGHT_KEY); else local?.setItem(LIGHT_KEY, String(v)); return saved() === v; } catch { return false; } };

  /** The display's own level. Straight after Kiosk Satellite's screensaver, once its level has been handed back and settled. */
  async function ownLevel(ks) {
    let v = await ks.getBrightness();
    if (!saverActive()) return v;
    const saver = v;
    for (let i = 0; i < 40 && saverActive(); i++) await wait(100);
    for (let i = 0, last = null; i < 14; i++) {
      v = await ks.getBrightness();
      if (v !== saver && v === last) break;
      last = v;
      await wait(120);
    }
    return v;
  }

  /** Works until the latest request is met. `busy` clears in the same step as the loop's last check, so no request is missed in between. */
  async function run() {
    busy = true;
    try {
      const ks = kiosk();
      if (!ks?.setBrightness || !ks.getBrightness) return;
      while (want !== now) {
        const next = want;
        let own = saved();
        if (next === null) {
          if (own !== null) { await ks.setBrightness(own); keep(null); }
        } else {
          if (own === null) {
            own = await ownLevel(ks);
            if (want === null) { now = null; continue; }   // closed meanwhile: nothing was changed
            if (!(own > 0) || !keep(own)) return;   // unknown, or it couldn't be remembered: leave the light alone
          }
          await ks.setBrightness(lightLevel(next, own));
        }
        now = next;
      }
    } catch { /* the next request tries again */ } finally { busy = false; }
  }

  return {
    /** 'low', 'night', 'full', or null to hand the light back. The latest request wins. */
    set(next) {
      want = next;
      if (!busy) last = run();
      return last;
    },
    /** The page is going away: hand the light back at once. It stays remembered, in case this doesn't get through. */
    leave() { const own = saved(); if (own !== null) { want = null; now = undefined; try { kiosk()?.setBrightness?.(own)?.catch?.(() => {}); } catch { /* repaired on the next load */ } } },
  };
}

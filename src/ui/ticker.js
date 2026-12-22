// The calendar ticker's strip (3.0.0; logic in core/ticker.js). It sits at the bottom of main, under the page, so it takes space of its own
// and never covers the navigation or a control. It scrolls with transform only, or steps one event at a time (opacity only).
import {esc} from './html.js';
import {timeText} from '../core/time.js';
import {tickerDay, tickerIndex} from '../core/ticker.js';

/** "Today 3:00 PM", "Tomorrow", "Now". */
export function tickerWhen(e, now, use24) {
  const day = tickerDay(e, now);
  return e.allDay || day === 'Now' ? day : `${day} ${timeText(e.start, use24)}`;
}

const tkItem = (e, now, use24) => `<button class="tk-ev" data-act="cal-event" data-v="${esc(e.key)}" style="--c:${esc(e.color || 'var(--accent)')}" aria-label="${esc(`${tickerWhen(e, now, use24)}, ${e.title}`)}"><i class="tk-dot"></i><b>${esc(tickerWhen(e, now, use24))}</b><span>${esc(e.title)}</span></button>`;

/** The strip: '' when there's nothing coming up. `scroll` false steps through the events instead. */
export function tickerHtml(events, {now = new Date(), use24 = false, scroll = true} = {}) {
  if (!events.length) return '';
  if (!scroll || events.length === 1) {
    const i = tickerIndex(events.length, now), e = events[i];
    return `<div class="tk" data-mode="step" role="region" aria-label="Coming up"><div class="tk-one" data-i="${i}">${tkItem(e, now, use24)}</div>${events.length > 1 ? `<small class="tk-n">${i + 1}/${events.length}</small>` : ''}</div>`;
  }
  const row = events.map(e => tkItem(e, now, use24)).join('<i class="tk-sep" aria-hidden="true"></i>');
  // Drawn twice: moving by half its width loops it with no gap. The copy is hidden from screen readers.
  return `<div class="tk" data-mode="scroll" role="region" aria-label="Coming up"><div class="tk-run"><div class="tk-set">${row}<i class="tk-sep"></i></div><div class="tk-set" aria-hidden="true" inert>${row}<i class="tk-sep"></i></div></div></div>`;
}

export const TICKER_CSS = `
#ticker-root:empty{display:none}
.pg[data-ticker] main{display:flex;flex-direction:column}
.pg[data-ticker] #view{flex:1 1 0;min-height:0;height:auto}
#ticker-root{flex:none;min-width:0;contain:inline-size;position:relative;z-index:4;margin-top:10px;transform:translate(var(--tk-dx,0),var(--tk-dy,0));transition:transform 2s var(--ease)}
.pg[data-clock] #ticker-root,.pg[data-setup] #ticker-root{display:none}
.tk{height:40px;display:flex;align-items:center;gap:10px;overflow:hidden;border-radius:20px;padding:0 6px;background:color-mix(in srgb,var(--glass-solid) 70%,transparent);border:1px solid var(--stroke);
  -webkit-mask-image:linear-gradient(90deg,transparent,#000 24px,#000 calc(100% - 24px),transparent);mask-image:linear-gradient(90deg,transparent,#000 24px,#000 calc(100% - 24px),transparent)}
.tk[data-mode=step]{-webkit-mask-image:none;mask-image:none;padding:0 14px 0 6px}
.tk-run{display:flex;flex:none;will-change:transform;animation:tkrun var(--tk-dur,60s) linear infinite}
.tk-set{display:flex;align-items:center;flex:none}
@keyframes tkrun{to{transform:translateX(-50%)}}
.pg:not([data-motion=on]) .tk-run,.pg[data-sheet] .tk-run{animation-play-state:paused}
.tk-ev{display:flex;align-items:center;gap:8px;min-width:0;height:32px;padding:0 10px;border:0;border-radius:16px;background:none;font:inherit;font-size:14px;color:var(--ink2);white-space:nowrap;cursor:pointer}
.tk-ev b{font-weight:650;color:var(--ink)}
.tk-ev span{overflow:hidden;text-overflow:ellipsis;max-width:34ch}
.tk-dot{width:8px;height:8px;border-radius:50%;background:var(--c);flex:none}
.tk-sep{width:4px;height:4px;border-radius:50%;background:var(--ink3);opacity:.6;flex:none;margin:0 8px}
.tk-one{flex:1;min-width:0;display:flex;animation:tkin .6s var(--ease) both}
.tk-one .tk-ev{max-width:100%}.tk-one .tk-ev span{max-width:none}
@keyframes tkin{from{opacity:0}to{opacity:1}}
.pg:not([data-motion=on]) .tk-one{animation:none}
.tk-n{margin-left:auto;font-size:12px;color:var(--ink3);font-variant-numeric:tabular-nums;flex:none}
/* an upright display with its bar floating at the bottom: the strip sits just above the bar, and the page needs less room under it */
.pg[data-ticker]:is([data-layout=portrait],[data-layout=phone]):not([data-dock=top]):not([data-dock=left]):not([data-dock=right]) #ticker-root{margin-bottom:var(--tk-bar,92px)}
.pg[data-ticker]:is([data-layout=portrait],[data-layout=phone]):not([data-dock=top]):not([data-dock=left]):not([data-dock=right]) #view>.view{padding-bottom:16px}
.pg[data-ticker][data-layout=portrait]:not([data-dock=top]):not([data-dock=left]):not([data-dock=right]) #ticker-root{--tk-bar:100px}
.pg[data-ticker]:is([data-layout=portrait],[data-layout=phone]):is([data-dock=top],[data-dock=left],[data-dock=right]) #ticker-root{margin-bottom:14px}
.pg[data-layout=mini] .tk{height:32px}.pg[data-layout=mini] .tk-ev{height:26px;font-size:12.5px}.pg[data-layout=mini] #ticker-root{margin-top:6px}
`;

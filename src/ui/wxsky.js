// Enhanced animations (Settings → Climate & Weather, profile `weatherFx`): a moving sky behind Home's Outside tile and the top of the
// forecast. This is its markup and styles; skyscape.js paints it on a canvas, and index.js (_syncSkies) says when it may move. The idea
// comes from cielo-weather-card (MIT); none of its code is used. The sky follows the same state as the icon and label beside it, and the
// forecast's night rule (sun.sun), so it never says something the text doesn't.
// It moves only with data-motion=on, holds still under an open panel (on Home) and in Clock Mode, and every frame is a finished
// still picture, so lite, still, off and static show the same sky without motion.
import {skyColorsOf} from './skyscape.js';
import {zHour} from '../core/zone.js';

/** The sky drawn for a Home Assistant condition: one of sun, clear, part, cloud, fog, rain, pour, storm, stormrain, snow, sleet, hail, wind, plain. */
export function skyKind(cond, night = false) {
  const k = {sunny: 'sun', 'clear-night': 'clear', partlycloudy: 'part', cloudy: 'cloud', fog: 'fog', rainy: 'rain', pouring: 'pour', lightning: 'storm',
    'lightning-rainy': 'stormrain', snowy: 'snow', 'snowy-rainy': 'sleet', hail: 'hail', windy: 'wind', 'windy-variant': 'wind'}[cond] || 'plain';
  return k === 'sun' && night ? 'clear' : k;
}

/** Night for the sky: sun.sun below the horizon, or without it, before 7 or from 19 (as the forecast decides). */
export const skyNight = (states, now = new Date()) => { const sun = states?.['sun.sun']; return sun ? sun.state === 'below_horizon' : zHour(now) < 7 || zHour(now) >= 19; };

/** The sky's HTML, the first child of the tile or the forecast's top. data-keep: its canvas is mounted by script, so a redraw leaves it alone. */
export function skyScene(cond, night = false) {
  return `<div class="wxsky" data-sky="${skyKind(cond, night)}"${night ? ' data-night' : ''} data-key="wxsky" data-keep aria-hidden="true"></div>`;
}

const skyFill = (kind, night) => { const [a, b, c] = skyColorsOf(kind, night); return `linear-gradient(180deg,${a},${b} 55%,${c})`; };
const SKY_FILLS = ['sun', 'clear', 'part', 'cloud', 'wind', 'rain', 'pour', 'sleet', 'hail', 'storm', 'stormrain', 'snow', 'fog', 'plain']
  .map(k => `.wxsky[data-sky=${k}]{background:${skyFill(k, false)}}\n.wxsky[data-sky=${k}][data-night]{background:${skyFill(k, true)}}`).join('\n');

// The tile or forecast that holds a sky: .gt.out on Home, .wxbig in the forecast. Its own content sits above the sky, white in every theme.
const HOST = ':is(.gt.out,.wxbig):has(>.wxsky)';
export const WXSKY_CSS = `
${HOST}{position:relative;isolation:isolate;overflow:hidden;--ink:#fff;--ink2:rgba(255,255,255,.9);color:#fff}
${HOST}>:not(.wxsky){position:relative;z-index:1;text-shadow:0 0 2px rgba(6,16,36,.45),0 1px 5px rgba(6,16,36,.6)}
.gt.out:has(>.wxsky) .gl{color:var(--ink)}
.gt.out:has(>.wxsky) .gi{visibility:hidden}   /* the sky draws the condition; the label still names it */
.pg[data-layout=mini] .gt.out:has(>.wxsky) .gi{display:none}   /* Mini centers the two lines; a hidden icon would push the temperature aside */
.hero.hero-sky{position:relative;isolation:isolate;overflow:hidden}.hero.hero-sky>:not(.wxsky,.bd-photos){position:relative;z-index:1}
/* 227: Classic's Time card with the weather: its words white over the sky in every theme, as the Outside tile's are; its chips keep their own colors */
.hero.hero-sky :is(.clock,.clock small,.greet,.date,.hero-wx){color:#fff;text-shadow:0 0 2px rgba(6,16,36,.45),0 1px 5px rgba(6,16,36,.6)}
.hero-wx{flex:none;display:grid;grid-template-columns:auto auto;align-items:center;justify-items:end;gap:0 6px;padding:6px 8px;margin:-6px -8px -6px 0;border:0;border-radius:12px;background:rgba(6,16,36,.18);color:#fff;font:inherit;text-align:right;cursor:pointer}
.hero-wx svg.i{width:26px;height:26px;stroke-width:1.5;filter:drop-shadow(0 1px 4px rgba(6,16,36,.5))}
.hero-wx>b{font-size:24px;font-weight:500;line-height:1}
.hero-wxd{grid-column:1/-1;display:flex;flex-direction:column;align-items:flex-end;font-size:12px;line-height:1.35;white-space:nowrap}.hero-wxd>b{font-weight:600}.hero-wxd small{font-size:12px;opacity:.9}
.wxbig:has(>.wxsky) .wic svg.i{color:#fff;filter:drop-shadow(0 1px 4px rgba(6,16,36,.5))}
.wxsky{position:absolute;inset:0;z-index:0;overflow:hidden;border-radius:inherit;pointer-events:none;contain:strict}
${SKY_FILLS}
.wx-cv{position:absolute;inset:0;width:100%;height:100%;display:block;opacity:0}   /* the plain colors above show until its clouds are made */
.wx-cv[data-ready]{opacity:1}
.pg[data-motion=on] .wx-cv{transition:opacity .7s ease-out}
`;

// Enhanced animations (Settings → Climate & Weather, profile `weatherFx`): an animated sky behind Home's Outside tile and the top
// of the forecast. Drawn only with CSS: a few elements per condition that move or fade (transform and opacity), no canvas,
// images or WebGL. The idea comes from cielo-weather-card (MIT); none of its code is used. The sky follows the same state as the
// icon and label beside it, and the forecast's night rule (sun.sun), so it never says something the text doesn't.
// It moves only with data-motion=on, holds still under an open panel (on Home) and in Clock Mode, and every frame is a finished
// still picture, so lite, still, off and static show the same sky without motion.

/** The sky drawn for a Home Assistant condition: one of sun, clear, part, cloud, fog, rain, pour, storm, stormrain, snow, sleet, hail, wind, plain. */
export function skyKind(cond, night = false) {
  const k = {sunny: 'sun', 'clear-night': 'clear', partlycloudy: 'part', cloudy: 'cloud', fog: 'fog', rainy: 'rain', pouring: 'pour', lightning: 'storm',
    'lightning-rainy': 'stormrain', snowy: 'snow', 'snowy-rainy': 'sleet', hail: 'hail', windy: 'wind', 'windy-variant': 'wind'}[cond] || 'plain';
  return k === 'sun' && night ? 'clear' : k;
}

/** Night for the sky: sun.sun below the horizon, or without it, before 7 or from 19 (as the forecast decides). */
export const skyNight = (states, now) => { const sun = states?.['sun.sun']; return sun ? sun.state === 'below_horizon' : now.getHours() < 7 || now.getHours() >= 19; };

// --x is where the cloud sits when nothing moves: the same spot its drift (-100px to 260px) starts from, so a still sky matches a paused one.
const skyCloud = (top, w, a, d, dl) => `<i class="wx-cl" style="top:${top}%;width:${w}px;--a:${a};--d:${d}s;--dl:${dl}s;--x:${Math.round(-100 + 360 * (-dl / d))}px"></i>`;
const SKY_PARTS = {
  sun: '<i class="wx-rays"></i><i class="wx-sun"></i>',
  clear: '<i class="wx-stars"></i><i class="wx-stars b"></i><i class="wx-moon"></i>',
  cloud: skyCloud(10, 90, .5, 44, -5) + skyCloud(40, 70, .4, 58, -25) + skyCloud(68, 80, .35, 50, -40),
  fog: '<i class="wx-fog" style="top:30%;--d:20s"></i><i class="wx-fog" style="top:55%;--d:28s"></i><i class="wx-fog" style="top:78%;--d:24s"></i>',
  rain: skyCloud(6, 90, .45, 44, -5) + skyCloud(28, 70, .35, 58, -25) + '<i class="wx-rain"></i><i class="wx-rain b"></i>',
  pour: skyCloud(6, 100, .5, 40, -5) + skyCloud(30, 80, .4, 50, -25) + '<i class="wx-rain"></i><i class="wx-rain b"></i>',
  storm: '<i class="wx-flash"></i>' + skyCloud(6, 100, .5, 40, -5) + skyCloud(34, 80, .4, 50, -25),
  stormrain: '<i class="wx-flash"></i>' + skyCloud(6, 100, .45, 40, -5) + '<i class="wx-rain"></i>',
  snow: skyCloud(8, 80, .45, 50, -5) + '<i class="wx-snow"></i><i class="wx-snow b"></i>',
  sleet: skyCloud(8, 80, .45, 50, -5) + '<i class="wx-rain b"></i><i class="wx-snow"></i>',
  hail: skyCloud(8, 90, .5, 44, -5) + '<i class="wx-snow hail"></i><i class="wx-rain b"></i>',
  wind: skyCloud(14, 70, .4, 14, -3) + skyCloud(50, 56, .32, 18, -11) + skyCloud(76, 64, .28, 16, -7),
  plain: '',
};

/** The sky's HTML, the first child of the tile or the forecast's top. Partly cloudy at night keeps its clouds under a moon. */
export function skyScene(cond, night = false) {
  const kind = skyKind(cond, night);
  const parts = kind === 'part' ? (night ? '<i class="wx-moon"></i>' : SKY_PARTS.sun) + skyCloud(22, 70, .6, 38, -10) + skyCloud(60, 54, .45, 52, -30) : SKY_PARTS[kind];
  return `<div class="wxsky" data-sky="${kind}"${night ? ' data-night' : ''} aria-hidden="true"><i class="wx-bg"></i>${parts}</div>`;
}

// The tile or forecast that holds a sky: .gt.out on Home, .wxbig in the forecast. Its own content sits above the sky.
const HOST = ':is(.gt.out,.wxbig):has(>.wxsky)';
export const WXSKY_CSS = `
${HOST}{position:relative;isolation:isolate;overflow:hidden}
${HOST}>:not(.wxsky){position:relative;z-index:1}
${HOST}>:not(.wxsky){text-shadow:0 1px 3px rgba(0,0,0,.5)}   /* the text stays readable over a cloud or the sun */
.pg[data-theme=light] ${HOST}>:not(.wxsky){text-shadow:0 0 3px rgba(255,255,255,.85),0 0 1px rgba(255,255,255,.9)}
.gt.out:has(>.wxsky) .gl{color:var(--ink)}   /* the small label is full ink over the sky, or a passing cloud hides it */
.gt.out:has(>.wxsky) .gi{visibility:hidden}   /* the sky draws the condition; the label still names it */
.wxsky{position:absolute;inset:0;z-index:0;overflow:hidden;border-radius:inherit;pointer-events:none;contain:strict}
.wxsky>i{position:absolute;display:block;will-change:transform}   /* each moving part on its own layer: moved, never repainted */
.wx-bg{inset:0}
.wxsky[data-sky=sun] .wx-bg{background:linear-gradient(170deg,rgba(90,170,255,.45),rgba(255,200,110,.18) 80%)}
.wxsky[data-sky=part] .wx-bg{background:linear-gradient(170deg,rgba(100,160,230,.4),rgba(200,210,230,.12))}
.wxsky:is([data-sky=cloud],[data-sky=wind],[data-sky=plain]) .wx-bg{background:linear-gradient(170deg,rgba(140,150,170,.4),rgba(90,100,120,.15))}
.wxsky:is([data-sky=rain],[data-sky=pour],[data-sky=sleet],[data-sky=hail]) .wx-bg{background:linear-gradient(170deg,rgba(70,90,130,.55),rgba(40,55,85,.2))}
.wxsky:is([data-sky=storm],[data-sky=stormrain]) .wx-bg{background:linear-gradient(170deg,rgba(60,55,100,.6),rgba(30,30,60,.25))}
.wxsky[data-sky=snow] .wx-bg{background:linear-gradient(170deg,rgba(170,190,220,.4),rgba(220,230,245,.12))}
.wxsky[data-sky=fog] .wx-bg{background:linear-gradient(170deg,rgba(160,165,175,.4),rgba(120,125,135,.2))}
.wxsky:is([data-sky=clear],[data-night]) .wx-bg{background:linear-gradient(170deg,rgba(20,30,80,.7),rgba(60,40,110,.25))}
.wx-sun{right:-46px;top:-46px;width:120px;height:120px;border-radius:50%;background:radial-gradient(circle,rgba(255,226,120,.95) 0 22%,rgba(255,200,80,.35) 34%,transparent 66%);animation:wxPulse 6s ease-in-out infinite alternate}
.wx-rays{right:-90px;top:-90px;width:240px;height:240px;border-radius:50%;background:repeating-conic-gradient(rgba(255,220,130,.16) 0 6deg,transparent 6deg 22deg);-webkit-mask:radial-gradient(circle,#000 20%,transparent 70%);mask:radial-gradient(circle,#000 20%,transparent 70%);animation:wxSpin 60s linear infinite}
.wx-moon{right:16px;top:12px;width:32px;height:32px;border-radius:50%;box-shadow:inset -9px 3px 0 0 rgba(240,240,255,.9);filter:drop-shadow(0 0 8px rgba(200,210,255,.5))}
.wx-stars{inset:0;background-image:radial-gradient(1.2px 1.2px at 12% 20%,#fff,transparent),radial-gradient(1px 1px at 30% 60%,#fff,transparent),radial-gradient(1.4px 1.4px at 55% 25%,#fff,transparent),radial-gradient(1px 1px at 70% 75%,#fff,transparent),radial-gradient(1.2px 1.2px at 85% 45%,#fff,transparent),radial-gradient(1px 1px at 20% 85%,#fff,transparent),radial-gradient(1px 1px at 45% 45%,#fff,transparent);animation:wxTwinkle 4s ease-in-out infinite alternate}
.wx-stars.b{transform:translate(17px,11px) scaleX(-1);animation-delay:-2s}
.wx-cl{left:0;height:28px;border-radius:28px;background:rgba(255,255,255,calc(var(--a,.55) * .75));animation:wxDrift var(--d,40s) linear infinite;animation-delay:var(--dl,0s)}
.wx-cl::before,.wx-cl::after{content:"";position:absolute;background:inherit;border-radius:50%}
.wx-cl::before{width:44%;height:150%;left:14%;bottom:20%}
.wx-cl::after{width:36%;height:120%;left:46%;bottom:30%}
.wxsky:not([data-sky=part]) .wx-cl{background:rgba(190,198,215,calc(var(--a,.5) * .75))}
.wx-rain{inset:-60px 0 0;background:repeating-linear-gradient(105deg,transparent 0 13px,rgba(190,215,255,.45) 13px 14px,transparent 14px 31px);-webkit-mask:repeating-linear-gradient(180deg,#000 0 14px,transparent 14px 30px);mask:repeating-linear-gradient(180deg,#000 0 14px,transparent 14px 30px);animation:wxFall .7s linear infinite}
.wx-rain.b{animation-duration:1.05s;opacity:.55;background-position:9px 0}
.wxsky[data-sky=pour] .wx-rain{animation-duration:.45s}
.wx-snow{inset:-60px 0 0;background-image:radial-gradient(2px 2px at 10% 10%,#fff,transparent),radial-gradient(2.4px 2.4px at 35% 40%,#fff,transparent),radial-gradient(1.8px 1.8px at 60% 15%,#fff,transparent),radial-gradient(2.2px 2.2px at 82% 50%,#fff,transparent),radial-gradient(2px 2px at 25% 75%,#fff,transparent),radial-gradient(1.6px 1.6px at 70% 85%,#fff,transparent);background-size:100% 60px;animation:wxSnow 6s linear infinite}
.wx-snow.b{animation-duration:9s;opacity:.6;background-size:100% 45px;left:13px}
.wx-snow.hail{animation-duration:1.4s}
.wx-flash{inset:0;background:rgba(220,220,255,.5);opacity:0;animation:wxFlash 7s infinite}
.wx-fog{left:-50%;width:200%;height:22px;border-radius:20px;background:linear-gradient(90deg,transparent,rgba(230,232,238,.35),transparent 45%,rgba(230,232,238,.3) 70%,transparent);filter:blur(4px);animation:wxFog var(--d,24s) ease-in-out infinite alternate}
.pg[data-theme=light] .wx-snow{filter:drop-shadow(0 0 1px rgba(60,90,140,.9))}
.pg[data-theme=light] .wxsky:is([data-sky=clear],[data-night]) .wx-bg{background:linear-gradient(170deg,rgba(60,80,160,.35),rgba(140,120,200,.12))}
.pg[data-theme=light] .wx-stars{filter:brightness(.4) drop-shadow(0 0 1px #446)}
.pg[data-theme=light] .wx-moon{box-shadow:inset -9px 3px 0 0 rgba(90,100,170,.85)}
@keyframes wxSpin{to{transform:rotate(360deg)}}
@keyframes wxPulse{to{transform:scale(1.08)}}
@keyframes wxTwinkle{to{opacity:.35}}
@keyframes wxDrift{from{transform:translateX(-100px)}to{transform:translateX(260px)}}
@keyframes wxFall{to{transform:translate(-8px,30px)}}
@keyframes wxSnow{to{transform:translateY(60px)}}
@keyframes wxFlash{0%,88%,92%,100%{opacity:0}89%,91%{opacity:1}90%{opacity:.2}}
@keyframes wxFog{to{transform:translateX(18%)}}
.pg:not([data-motion=on]) .wxsky *,.pg[data-clock] .wxsky *,.pg[data-sheet] .gt .wxsky *{animation-play-state:paused!important}
:is(.pg[data-motion=off],.pg[data-motion=static]) .wxsky *{animation:none!important}
:is(.pg[data-motion=off],.pg[data-motion=static]) .wx-flash{opacity:0}
:is(.pg[data-motion=off],.pg[data-motion=static]) .wx-cl{transform:translateX(var(--x))}
.pg[data-motion=static] .wx-fog{filter:none}
`;

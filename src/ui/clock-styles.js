// Clock Mode's screen: black, with warm, dim text. Sizes come from --cw and --ch (1% of the dashboard's width and
// height, set by index.js) rather than container units, so older WebViews size it the same way.
export const CLOCK_CSS = `
.logo{cursor:pointer;flex:none;padding:0;transition:transform .3s var(--spring)}
.logo:active{transform:scale(.92)}
[data-layout=mini] .logo{display:grid;width:38px;height:38px;border-radius:13px;margin-bottom:4px}
/* In a bar the mark stands on its own, like the tabs beside it: no bubble round a square, which looked like a badge in a hole. */
[data-bar] .rail .logo{display:grid;width:44px;height:44px;margin:0 4px 0 2px;align-self:center;border-radius:14px;background:none;border-color:transparent;box-shadow:none}
[data-bar] .rail .logo:active{background:var(--tile-press)}
/* The dashboard stays as it was underneath, but isn't drawn (or reachable) while the clock covers it. */
.pg[data-clock] :is(.ambient,.th-front,.app,#sheet-root,#arrange-root){visibility:hidden}
.pg[data-clock] .blob{animation-play-state:paused}
.clockm{position:absolute;inset:0;z-index:58;display:flex;flex-direction:column;overflow:hidden;background:#000;color:#ff9f5a;--ck-hi:.9;--ck-lo:.74;cursor:pointer;animation:fade .6s both;-webkit-user-select:none;user-select:none;touch-action:manipulation}
.clockm.dim{--ck-hi:.58;--ck-lo:.5}   /* at night and during the schedule, where the backlight itself can't be lowered */
.clockm.dim.reveal{--ck-hi:.9;--ck-lo:.74}
.ck-time,.ck-sub,.ck-events{transition:opacity .4s}
/* Your own photo (issue 2): one still picture under the text (z-index -1 in .clockm's stacking context), a little darker than
   it is, and darker still at night. The blurred look is made once on a small canvas (index.js), never a CSS filter. Every word
   gets a dark halo, a soft shadow that hugs the letters rather than a box, so the photo still shows between them. */
.ck-photo{position:absolute;inset:-6px;z-index:-1;background:var(--ck-photo) center/cover no-repeat;opacity:.82;transition:opacity .6s}
.clockm:not([data-photo]) .ck-photo{display:none}
.clockm.dim .ck-photo{opacity:.42}
.clockm.dim.reveal .ck-photo{opacity:.82}
.clockm[data-photo]{--ck-hi:1;--ck-lo:.94}
.clockm.dim[data-photo]{--ck-hi:.72;--ck-lo:.64}
.clockm.dim.reveal[data-photo]{--ck-hi:1;--ck-lo:.94}
.clockm[data-photo] .ck-time{text-shadow:0 0 .012em rgba(0,0,0,.75),0 0 .05em rgba(0,0,0,.55),0 0 .14em rgba(0,0,0,.4)}
.clockm[data-photo] :is(.ck-sub,.ck-events,.ck-tm,.ck-bday,.ck-hint){text-shadow:0 0 2px rgba(0,0,0,.9),0 0 6px rgba(0,0,0,.8),0 0 14px rgba(0,0,0,.6),0 0 30px rgba(0,0,0,.4)}
.clockm[data-photo] :is(.ck-sub,.ck-events,.ck-tm) svg.i{filter:drop-shadow(0 0 2px rgba(0,0,0,.9)) drop-shadow(0 0 8px rgba(0,0,0,.6))}
.clockm[data-photo] .ck-tm{background:rgba(0,0,0,.28)}
.ck-stage{flex:1;min-height:0;display:grid;place-items:center;padding:0 14px}
.ck-block{max-width:90%;text-align:center;transition:transform 4s ease-in-out;opacity:var(--ck-op,1)}
/* Position (3.0, GitHub #2): the stage's grid places the block in one of nine spots; text lines up with the side it's on. */
.clockm[data-pos]:not([data-pos="c"]) .ck-stage{padding:calc(var(--ch) * 4) calc(var(--cw) * 5)}
.clockm:is([data-pos="tl"],[data-pos="tc"],[data-pos="tr"]) .ck-stage{align-items:start}
.clockm:is([data-pos="bl"],[data-pos="bc"],[data-pos="br"]) .ck-stage{align-items:end}
.clockm:is([data-pos="tl"],[data-pos="ml"],[data-pos="bl"]) .ck-stage{justify-items:start}
.clockm:is([data-pos="tr"],[data-pos="mr"],[data-pos="br"]) .ck-stage{justify-items:end}
.clockm:is([data-pos="tl"],[data-pos="ml"],[data-pos="bl"]) .ck-block{text-align:left}
.clockm:is([data-pos="tl"],[data-pos="ml"],[data-pos="bl"]) :is(.ck-sub,.ck-timers){justify-content:flex-start}
.clockm:is([data-pos="tr"],[data-pos="mr"],[data-pos="br"]) .ck-block{text-align:right}
.clockm:is([data-pos="tr"],[data-pos="mr"],[data-pos="br"]) :is(.ck-sub,.ck-timers){justify-content:flex-end}
.ck-pos{display:grid;grid-template-columns:repeat(3,36px);gap:6px}
.ck-pos button{height:28px;border-radius:8px;border:1px solid var(--line);background:var(--track);display:grid;place-items:center;cursor:pointer;padding:0}
.ck-pos button i{width:8px;height:8px;border-radius:50%;background:var(--ink3)}
.ck-pos button[aria-pressed="true"]{background:rgba(var(--glow),.2);border-color:var(--accent)}
.ck-pos button[aria-pressed="true"] i{background:var(--accent)}
.ck-time{font-size:calc(min(300px,calc(var(--ch) * 38),calc(var(--cw) * 33)) * var(--ck-scale,1));font-weight:200;letter-spacing:-.055em;line-height:1;opacity:var(--ck-hi)}
/* The faces (3.0, item 67). Big: heavy numerals as large as the screen allows, side by side or (tall screens) stacked. */
.ck-big{display:flex;justify-content:center;align-items:baseline;font-size:calc(min(calc(var(--ch) * 62),calc(var(--cw) * 34)) * var(--ck-scale,1));font-weight:700;letter-spacing:-.01em;line-height:.88;opacity:var(--ck-hi)}
.ck-big i{font-style:normal;margin:0 .02em;transform:translateY(-.06em)}
.ck-big.tall{flex-direction:column;align-items:center;font-size:calc(min(calc(var(--ch) * 38),calc(var(--cw) * 76)) * var(--ck-scale,1))}
.clockm:is([data-pos="tl"],[data-pos="ml"],[data-pos="bl"]) .ck-big{justify-content:flex-start}
.clockm:is([data-pos="tr"],[data-pos="mr"],[data-pos="br"]) .ck-big{justify-content:flex-end}
.clockm:is([data-pos="tl"],[data-pos="ml"],[data-pos="bl"]) .ck-big.tall{align-items:flex-start}
.clockm:is([data-pos="tr"],[data-pos="mr"],[data-pos="br"]) .ck-big.tall{align-items:flex-end}
.clockm[data-photo] .ck-big{text-shadow:0 0 .012em rgba(0,0,0,.75),0 0 .05em rgba(0,0,0,.55),0 0 .14em rgba(0,0,0,.4)}
/* Analog and Character: the dial (ui/analog.js) in the clock's color; the hands turn by SVG transform once a minute. */
.ck-dial{display:inline-block;width:calc(min(520px,calc(var(--ch) * 52),calc(var(--cw) * 60)) * var(--ck-scale,1));aspect-ratio:1;opacity:var(--ck-hi)}
.ck-dial .an{display:block;width:100%;height:100%;overflow:visible}
.ck-dial .an-ring,.ck-dial .an-dots{opacity:.35}
.ck-dial .an-character .an-ticks{opacity:.55}
.an-bolt{opacity:.62}   /* Bolt a little fainter than his arms, so the time reads first */
.clockm[data-photo] .ck-dial .an:not(:has(.an-sec)){filter:drop-shadow(0 0 3px rgba(0,0,0,.8))}   /* not under a sweeping hand, which would redraw the shadow every frame */
.an-sec>g{transform-box:view-box;transform-origin:100px 100px;animation:an-sweep 60s linear infinite}
@keyframes an-sweep{to{transform:rotate(360deg)}}
.pg:not([data-motion=on]) .an-sec{display:none}
.ck-timers{display:flex;flex-wrap:wrap;justify-content:center;gap:8px 12px;margin-top:calc(var(--ch) * 1.4)}
.ck-tm{display:flex;align-items:center;gap:8px;padding:6px 14px;border-radius:999px;border:1px solid rgba(255,255,255,.18);font-size:clamp(14px,calc(var(--ch) * 2.4),22px);font-weight:550}
.ck-tm svg.i{width:1.1em;height:1.1em}.ck-tm b{font-weight:650}.ck-tm.paused{opacity:.6}
.ck-sub{display:flex;flex-wrap:wrap;justify-content:center;align-items:center;gap:6px 26px;margin-top:calc(var(--ch) * 1.6);font-size:clamp(15px,calc(var(--ch) * 2.9),26px);font-weight:500;opacity:var(--ck-lo)}
.ck-sub span{display:flex;align-items:center;gap:8px}
.ck-sub b{font-weight:600}
.ck-sub svg.i{width:1.15em;height:1.15em}
.ck-events{display:inline-grid;gap:8px;max-width:100%;margin-top:calc(var(--ch) * 3.6);font-size:clamp(14px,calc(var(--ch) * 2.5),22px);text-align:left;opacity:var(--ck-lo)}
.ck-events>div{display:flex;gap:16px;align-items:baseline;min-width:0}
.ck-events>div>.num{flex:none;min-width:7.2em;text-align:right;font-weight:500}
.ck-events .cal-dot{flex:none;align-self:center;width:.5em;height:.5em;margin-right:-6px;border-radius:50%;background:var(--c);opacity:.75}
.ck-events .cal-tag{flex:none;max-width:9em;font-size:.78em;font-weight:500;opacity:.8;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.ck-events b{min-width:0;font-weight:600;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.ck-ctl{flex:none;display:flex;flex-wrap:wrap;justify-content:center;gap:12px;padding:10px 20px max(28px,env(safe-area-inset-bottom,0px));visibility:hidden;opacity:0;transition:opacity .4s,visibility 0s .4s}
.clockm.reveal .ck-ctl{visibility:visible;opacity:1;transition:opacity .25s}
.ck-ctl button{display:flex;align-items:center;gap:9px;max-width:240px;height:54px;padding:0 22px;border-radius:27px;border:1px solid rgba(255,159,90,.22);background:#1a0d05;color:#ff9f5a;font-size:15px;font-weight:600}
.ck-ctl button span{min-width:0;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.ck-ctl button svg.i{flex:none;width:20px;height:20px}
.ck-ctl button.on{background:#4a2509;border-color:rgba(255,159,90,.6)}
.ck-ctl button:active{background:#3a1d08}
.ck-ctl button:disabled{opacity:.4}
.ck-ctl .ck-exit{background:#ff9f5a;border-color:transparent;color:#1a0d05}
.ck-ctl .ck-exit:active{background:#e08745}
.ck-hint{flex-basis:100%;text-align:center;font-size:13px;color:#ff9f5a;opacity:.7}
.pg[data-layout=mini] .ck-ctl{flex-wrap:nowrap;gap:8px;padding:4px 10px 10px;position:relative}
/* Tap anywhere to close: on Mini the hint sits just above the buttons, so they keep the whole row and their names */
.pg[data-layout=mini] .ck-ctl .ck-hint{position:absolute;left:10px;right:10px;bottom:100%;font-size:12px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;pointer-events:none}
.pg[data-layout=mini] .ck-ctl button{height:44px;padding:0 14px;font-size:13.5px;min-width:0;flex:0 1 auto}
.pg[data-layout=mini] .ck-ctl .ck-exit{flex:none}
.pg[data-layout=mini] .ck-events{gap:4px}
.pg[data-layout=mini] .ck-events>div{gap:10px}
.pg[data-layout=mini] .ck-events .cal-dot{margin-right:-3px}
.pg[data-clock] .toast{background:#1a0d05;color:#ff9f5a;border-color:rgba(255,159,90,.3);box-shadow:none}
.pg[data-clock] .toast svg.i{color:#ff9f5a}
.pg[data-clock] #toasts{top:22px;bottom:auto}
.ck-times{gap:12px 20px}
.set-row.ck-times>.ck-when{flex:1;min-width:140px;display:flex;align-items:center;gap:10px}
.ck-when .field{flex:1;min-width:0}
`;

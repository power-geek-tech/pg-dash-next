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
.ck-stage{flex:1;min-height:0;display:grid;place-items:center;padding:0 14px}
.ck-block{max-width:90%;text-align:center;transition:transform 4s ease-in-out}
.ck-time{font-size:min(300px,calc(var(--ch) * 38),calc(var(--cw) * 33));font-weight:200;letter-spacing:-.055em;line-height:1;opacity:var(--ck-hi)}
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
.pg[data-layout=mini] .ck-ctl{flex-wrap:nowrap;gap:8px;padding:4px 10px 10px}
.pg[data-layout=mini] .ck-ctl button{height:44px;padding:0 14px;font-size:13.5px;min-width:0}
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

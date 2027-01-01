// Tiles (3.0): the grid, a tile's anatomy and what each kind adds. Every tile is also a `.card`, so each theme's own card surface, shape
// and frame apply; these rules add only sizes and the few colors that say what's true (--warn, --good, --heat, --cool, --accent and the
// lights'). Movement is transform and opacity only, in boxes no bigger than what they light, and stops for every data-motion but on,
// under a popup and with Tile effects on Calm or Off.
const TH = '.tiles-home', TT = `:is(.tiles-home,.tt-pv) .tt`, MOVE = '.pg[data-motion=on]:not([data-sheet]):not([data-clock])';
export const TILE_CSS = `
${TH}{display:flex;flex-direction:column;height:100%;min-height:0;position:relative}
/* Portrait's page grows with its content and pads its bottom for the bar; Tiles fills the screen instead, inside that padding, so the
   screen pills sit above the bar, not under it (3.0.0). */
.pg[data-layout=portrait] #view>${TH}{height:100%}
${TH} .tt-pages{flex:1;min-height:0;display:flex;overflow-x:auto;overflow-y:hidden;scroll-snap-type:x mandatory;scrollbar-width:none;overscroll-behavior-x:contain}
${TH} .tt-pages::-webkit-scrollbar{display:none}
${TH} .tt-page{flex:none;width:100%;align-self:stretch;scroll-snap-align:start;scroll-snap-stop:always;display:grid;gap:16px;padding:2px;grid-auto-flow:dense;grid-template-columns:repeat(var(--cols),minmax(0,1fr));grid-template-rows:repeat(var(--rows),minmax(0,1fr));position:relative}
${TH} .tt-ghost{border-radius:var(--r-lg);box-shadow:inset 0 0 0 2.5px var(--accent);background:color-mix(in srgb,var(--accent) 14%,transparent);pointer-events:none;z-index:1}
${TH} .tt-ghost.no{box-shadow:inset 0 0 0 2.5px var(--warn);background:color-mix(in srgb,var(--warn) 14%,transparent)}
${TH} .tt-none{grid-column:1/-1;grid-row:1/-1;display:grid;place-items:center;color:var(--ink2);font-size:22px;pointer-events:none}
${TH} .tt-tabs{flex:none;display:flex;justify-content:center;align-items:center;gap:6px;height:58px;padding-top:6px}
${TH} .tt-tabs button{height:46px;padding:0 20px;border-radius:23px;background:color-mix(in srgb,var(--glass-solid) 88%,transparent);color:var(--ink);font-size:18px;font-weight:500}
${TH} .tt-tabs [aria-current]{background:var(--ink);color:var(--glass-solid)}
/* Arranging (GitHub #49): the screens' names sit above the arranging bar, so a tile can be dropped on one */
.pg[data-arranging] ${TH}{padding-bottom:62px}${TH} .tt-tabs .tt-tab-new{width:46px;padding:0;display:grid;place-items:center;border:2px dashed var(--line,rgba(127,127,127,.4));background:none}${TH} .tt-tabs .tt-tab-new svg{width:20px;height:20px}${TH} .tt-tabs.dots .tt-tab-new{height:22px;width:30px;border-width:1.5px}${TH} .tt-tabs.dots .tt-tab-new svg{width:12px;height:12px}${TH} .tt-tabs .drop{outline:3px solid var(--accent);outline-offset:2px;background:color-mix(in srgb,var(--accent) 30%,var(--glass-solid))}
${TH} .tt-tabs.dots{height:22px;padding-top:2px;gap:0}${TH} .tt-tabs.dots.tall{height:58px;padding-top:6px}${TH} .tt-tabs.dots [role=tab]{height:22px;width:30px;padding:0;background:none;display:grid;place-items:center}
${TH} .tt-tabs.dots [role=tab] i{width:9px;height:9px;border-radius:50%;background:var(--ink2);opacity:.45}${TH} .tt-tabs.dots [aria-current] i{background:var(--ink);opacity:1}
${TH} .tt-tabs:not(.dots) button i{display:none}
${TH} .tt-tabs .tt-wait{display:flex;align-items:center;gap:9px;margin-right:10px;background:color-mix(in srgb,var(--warn) 18%,var(--glass-solid));box-shadow:inset 0 0 0 1.5px var(--warn)}
${TH} .tt-tabs .tt-wait svg.i{width:22px;height:22px;color:var(--warn)}
${TH} .tt-tabs .tt-wait.ok{background:color-mix(in srgb,var(--good) 18%,var(--glass-solid));box-shadow:inset 0 0 0 1.5px var(--good)}${TH} .tt-tabs .tt-wait.ok svg.i{color:var(--good)}

/* a tile */
${TT}{position:relative;overflow:hidden;padding:22px;margin:0;min-width:0;min-height:0;display:flex;flex-direction:column;justify-content:space-between;cursor:pointer;text-align:left;-webkit-tap-highlight-color:transparent;touch-action:pan-x pan-y;user-select:none;-webkit-user-select:none;animation:none}
/* No :active here: a hold sinks the tile with PG Dash's own press (_sink), and :active as well made it dip, jump back and dip again. */
${TT} :is(img,video){-webkit-user-drag:none;-webkit-touch-callout:none}${TT}{-webkit-touch-callout:none}
/* A live camera's player sits under a clear layer, so a finger always lands on the tile: Android's own long press on a video, or the player's, would end the hold. */
${TT}.tt-cam .cam-stream::after{content:'';position:absolute;inset:0;pointer-events:auto}
${TT}:focus-visible{outline:3px solid var(--accent);outline-offset:2px}
${TT}.tt-w{grid-column:span 2}${TT}.tt-l{grid-column:span 2;grid-row:span 2}
${TT}>*{position:relative}
${TT} .tt-hd{display:flex;align-items:center;gap:10px;font-size:20px;font-weight:600;color:var(--ink2);min-width:0}
${TT} .tt-hd svg.i{width:26px;height:26px;flex:none}
${TT} .tt-hd>span{white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
${TT} .tt-v{font-size:66px;line-height:1;font-weight:600;letter-spacing:-.045em}
${TT} .tt-v small{font-size:26px;letter-spacing:-.01em;color:var(--ink2);margin-left:6px;font-weight:500}
${TT} .tt-n{font-size:26px;font-weight:650;line-height:1.15;letter-spacing:-.02em;display:-webkit-box;-webkit-line-clamp:2;-webkit-box-orient:vertical;overflow:hidden}
${TT} .tt-n small{font-size:19px;font-weight:500;color:var(--ink2)}
${TT} .tt-s{font-size:19px;color:var(--ink2);line-height:1.3;margin-top:4px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
${TT} .tt-clip{white-space:nowrap;overflow:hidden;text-overflow:ellipsis;display:block}
${TT} .tt-two{font-size:22px;font-weight:650;line-height:1.15;display:-webkit-box;-webkit-line-clamp:2;-webkit-box-orient:vertical;overflow:hidden}
${TT} .tt-row{display:flex;align-items:center;gap:14px;justify-content:space-between}
${TT} .tt-bot{align-items:flex-end}${TT} .tt-grow{flex:1;min-width:0}
${TT} .tt-ic{width:58px;height:58px;border-radius:29px;background:var(--track);display:grid;place-items:center;flex:none}
${TT} .tt-ic svg.i,${TT} .tt-ic ha-icon{width:30px;height:30px;--mdc-icon-size:30px}
${TT} .tt-rnd{width:64px;height:64px;border-radius:32px;background:var(--track);display:grid;place-items:center;flex:none;color:var(--ink)}
${TT} .tt-rnd svg.i{width:28px;height:28px}${TT} .tt-rnd.on{background:var(--ink);color:var(--glass-solid)}
${TT} .tt-pill,${TT} .tt-chips .tt-pill{display:inline-flex;align-items:center;gap:10px;height:52px;padding:0 22px;border-radius:26px;background:var(--track);color:var(--ink);font-size:19px;font-weight:600;white-space:nowrap}
${TT} .tt-pill svg.i{width:24px;height:24px}
${TT} .tt-pills,${TT} .tt-chips{display:flex;flex-wrap:wrap;gap:10px;margin-top:12px;overflow:hidden;max-height:114px}
${TT}.tt-room .tt-pill.on{background:color-mix(in srgb,var(--accent) 34%,var(--track))}${TT}.tt-room.tt-l.tt-ctl .tt-chips{max-height:238px}${TT}.tt-room .tt-pill{max-width:100%;min-width:0;flex:none}${TT}.tt-room .tt-pt{overflow:hidden;text-overflow:ellipsis}${TT}.tt-room.tt-w .tt-chips{max-height:52px}   /* GitHub #19: Large holds four rows of the room's devices */
/* 219 (GitHub #77): a Room tile's status line, in the temperature's place: Security's colors, lighter on a photo. */
${TT} .tt-stl{display:flex;align-items:center;column-gap:12px;row-gap:2px;min-width:0;width:100%;max-width:100%;box-sizing:border-box;min-height:40px;padding:0;margin:0;border:0;background:none;color:var(--ink);font:inherit;font-size:24px;font-weight:650;line-height:1.2;text-align:left;cursor:pointer}
${TT} .tt-sti{display:inline-flex;align-items:center;gap:7px;min-width:0;max-width:100%}${TT} .tt-sti svg.i{width:1.05em;height:1.05em;flex:none}
${TT} .tt-sti b{font:inherit;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;min-width:0}${TT} .tt-stm{font-style:normal;font-weight:550;color:var(--ink2);flex:none}
${TT} .tt-sti.bad{color:var(--bad)}${TT} .tt-sti.warn{color:var(--warn)}${TT} .tt-stl.ok{color:var(--ink2);font-weight:550;cursor:default}
${TT}.tt-pic .tt-sti.bad{color:#ff8a80}${TT}.tt-pic .tt-sti.warn{color:#ffd180}${TT}.tt-pic .tt-sti:is(.bad,.warn){background:rgba(0,0,0,.55);border-radius:9px;padding:1px 9px 1px 7px;margin-left:-7px;text-shadow:none}
${TT}.tt-l .tt-stl{flex-direction:column;align-items:flex-start}${TT}.tt-s .tt-stl{font-size:20px}
${TT} .tt-rr .tt-pill{height:40px;padding:0 16px;gap:8px;font-size:17px;max-width:100%;min-width:0;flex:none}${TT} .tt-rr .tt-pt{overflow:hidden;text-overflow:ellipsis}${TT} .tt-rr{max-height:90px}${TT}.tt-w .tt-rr{max-height:40px}${TT} .tt-rrl{display:grid;gap:8px;margin-top:14px;max-height:190px;overflow:hidden}${TT} .tt-rrl>span{display:flex;align-items:center;gap:10px;font-size:20px;color:var(--ink2);padding:8px 0;border-top:1px solid var(--track);min-width:0}${TT} .tt-rrl .tt-pt{flex:1;min-width:0;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}${TT} .tt-rrl b{color:var(--ink);font-weight:700;white-space:nowrap}   /* Room climate (item 109): readings, not buttons, so smaller */
${TT} .tt-do{margin-left:auto;flex:none;width:38px;height:38px;border-radius:19px;display:flex;align-items:center;justify-content:center;gap:3px;background:var(--track);color:var(--ink)}
${TT} .tt-do svg.i{width:22px;height:22px}${TT} .tt-do.heat{background:var(--heat);color:#fff}${TT} .tt-do.cool{background:var(--cool);color:#fff}${TT} .tt-do.armed{background:rgba(0,0,0,.35);color:#fff;box-shadow:inset 0 0 0 2px var(--accent)}${TT} .tt-do.armed.heat{box-shadow:inset 0 0 0 2px var(--heat);color:var(--heat)}${TT} .tt-do.armed.cool{box-shadow:inset 0 0 0 2px var(--cool);color:var(--cool)}
${TT} .tt-do b{width:4px;height:17px;border-radius:2px;background:currentColor;transform:scaleY(.4);transform-origin:50% 100%}${TT} .tt-do b:nth-child(2){transform:scaleY(1)}${TT} .tt-do b:nth-child(3){transform:scaleY(.65)}
${TT} .tt-dot{display:inline-block;width:12px;height:12px;border-radius:6px;background:var(--bad);margin-right:8px;vertical-align:1px}
${TT} .tt-bg{position:absolute;inset:0;pointer-events:none;display:block;overflow:hidden}
/* GitHub #40 (3.7.0): Room tiles: Photo. The area's picture under a fixed scrim (no blend, no filter but the still gray), white text over it */
${TT}>.tt-rph{position:absolute;inset:0;pointer-events:none;display:block;overflow:hidden;border-radius:inherit;background:#2a2d33}
${TT}>.tt-rph img{position:absolute;inset:0;width:100%;height:100%;object-fit:cover;display:block}
${TT}>.tt-rph::after{content:"";position:absolute;inset:0;background:linear-gradient(180deg,rgba(0,0,0,.5) 0,rgba(0,0,0,.12) 34%,rgba(0,0,0,.2) 55%,rgba(0,0,0,.78) 100%)}
${TT}.tt-s.tt-pic>.tt-rph::after{background:rgba(0,0,0,.5)}
${TT}.tt-gray>.tt-rph img{filter:grayscale(1) brightness(.8)}
${TT}.tt-pic{--ink:#fff;--ink2:rgba(255,255,255,.82);--track:rgba(255,255,255,.2);--glass-solid:#30333a;color:#fff;border-color:transparent;text-shadow:0 1px 5px rgba(0,0,0,.55)}
${TT}.tt-shot .tt-bgic{display:none}
${TT}.tt-pic .tt-pill{background:rgba(20,22,26,.62);color:#fff;text-shadow:none}
/* the clock */
${TT}.clk .tt-clock{font-size:148px;font-weight:600;letter-spacing:-.06em;line-height:.95}
${TT}.clk .tt-clock small{font-size:36px;letter-spacing:0;color:var(--ink2);font-weight:500;margin-left:12px}
${TT}.clk.tt-s .tt-clock{font-size:64px}${TT}.clk.tt-s .tt-clock small{font-size:22px;margin-left:6px}${TT}.clk.tt-w .tt-clock{font-size:96px}
${TT}.clk .tt-sec{font-size:.42em;letter-spacing:-.02em;color:var(--ink2);font-weight:500;margin-left:.08em}
${TT}.clk .tt-stack{display:flex;flex-direction:column;font-size:120px;line-height:.86}${TT}.clk.tt-s .tt-stack{font-size:50px}${TT}.clk.tt-w .tt-stack{font-size:56px}
${TT}.clk .tt-stack small{font-size:28px}${TT}.clk.tt-s .tt-stack small{font-size:16px;margin-left:4px}
${TT}.clk.tt-w.tt-stk{flex-direction:row;align-items:center;justify-content:flex-start;gap:24px}${TT}.clk.tt-w.tt-stk .tt-stack{flex:none}
${TT}.clk.tt-w.tt-dw{flex-direction:row;align-items:center;justify-content:flex-start;gap:20px}${TT}.clk.tt-w.tt-dw .tt-clock{flex:none;font-size:clamp(52px,7.2vw,84px);white-space:nowrap}${TT}.clk.tt-w.tt-dw .tt-clock small{font-size:22px;margin-left:6px}
${TT}.clk .tt-dial{flex:1 1 0;min-height:0;display:flex;color:var(--ink)}${TT}.clk.tt-s .tt-dial{justify-content:center}
${TT}.clk .tt-dial .an{height:100%;width:auto;max-width:100%;aspect-ratio:1;display:block;overflow:visible}
${TT}.clk .an-ring,${TT}.clk .an-dots{opacity:.3}${TT}.clk .an-character .an-ticks{opacity:.5}
${TT}.clk.tt-l.tt-an .tt-dial{margin-bottom:12px}
${TT}.clk.tt-w.tt-an{flex-direction:row;justify-content:flex-start;gap:22px}${TT}.clk.tt-w .tt-dial{flex:none;height:100%}
${TT}.clk .tt-clk-side{display:flex;flex-direction:column;justify-content:center;gap:8px;min-width:0;flex:1;overflow:hidden}${TT}.clk .tt-clk-side .tt-s{white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.pg[data-sheet] .tt .an-sec{visibility:hidden}
${TT} .tt-greet{font-size:32px;font-weight:650;letter-spacing:-.02em;line-height:1.15}
${TT}.clk .alarm-row,${TT}.clk .nalarm{font-size:17px}
/* The clock tile is the sky outside (3.7.0, item 108): a fixed gradient per phase, the sun or a crescent moon on its arc, a glow along
   the horizon at dawn and dusk, stars at night. Painted once a minute; only the twinkling stars' opacity moves. The tile's own ink follows. */
${TT} .tt-sky{border-radius:inherit}
${TT} .tt-sky.day{background:linear-gradient(180deg,#3b8de0 0%,#68aeec 52%,#b4daf6 100%)}
${TT} .tt-sky.dawn{background:linear-gradient(180deg,#26326e 0%,#6a5596 42%,#d9837f 78%,#ffc38c 100%)}
${TT} .tt-sky.dusk{background:linear-gradient(180deg,#191f52 0%,#53377a 42%,#c25c68 78%,#f0a05c 100%)}
${TT} .tt-sky.night{background:linear-gradient(180deg,#040920 0%,#0b1434 58%,#16234a 100%)}
${TT} .tt-sky s{position:absolute;inset:0;display:block;text-decoration:none}${TT} .tt-sky:is(.dawn,.dusk) s{opacity:.35}
${TT} .tt-sky u{position:absolute;left:calc(var(--hx) - 60%);bottom:-34%;width:120%;height:62%;border-radius:50%;background:radial-gradient(closest-side,rgba(255,206,140,.55),transparent);display:block}
${TT} .tt-sky.day u{background:radial-gradient(closest-side,rgba(255,255,255,.4),transparent)}${TT} .tt-sky.night u{background:radial-gradient(closest-side,rgba(110,130,220,.22),transparent)}
${TT} .tt-sky b{position:absolute;left:var(--x);top:var(--y);width:30px;height:30px;margin:-15px;border-radius:50%}
${TT} .tt-sky b.sun{background:radial-gradient(circle,#fff6c8 0 38%,#ffd75e 62%,#ffc23d);box-shadow:0 0 34px 12px rgba(255,214,110,.55)}
${TT} .tt-sky:is(.dawn,.dusk) b.sun{background:radial-gradient(circle,#ffe6b0 0 38%,#ffa85c);box-shadow:0 0 34px 14px rgba(255,150,90,.5)}
${TT} .tt-sky b.moon{box-shadow:inset -9px -4px 0 0 #e8ecff,0 0 26px 2px rgba(170,190,255,.28)}
${TT}.clk[class*=sky-]{--ink:#fff;--ink2:rgba(255,255,255,.78);--track:rgba(8,12,36,.36);--glass-solid:#0d1638;color:var(--ink)}
${TT}.clk.sky-day{--ink:#0a1a2e;--ink2:rgba(10,26,46,.7);--track:rgba(255,255,255,.42);--glass-solid:#e6f2fc}
/* lights, fans, shades: the level fills the tile in the bulb's color (or the accent) */
${TT} .fill{position:absolute;inset:0;background:rgba(var(--c),.34);transform-origin:0 50%;transform:scaleX(var(--v));transition:transform .25s;pointer-events:none}
.pg[data-sliders=accent] ${TT} .fill{background:color-mix(in srgb,var(--accent) 34%,transparent)}
.pg[data-theme=light] ${TT} .fill{background:rgba(var(--c),.42)}
${TH}[data-dim=up] .tt:is(.tt-lt,.tt-fan,.tt-shade) .fill{transform-origin:50% 100%;transform:scaleY(var(--v))}
/* A slide on a light, fan or shade adjusts it and never turns the page; swiping screens starts anywhere else. */
${TH}[data-dim=side] .tt:is(.tt-lt,.tt-fan,.tt-shade,.tt-pl.canvol):not(.onoff,.unavail){touch-action:pan-y}${TH}[data-dim=up] .tt:is(.tt-lt,.tt-fan,.tt-shade,.tt-pl.canvol):not(.onoff,.unavail){touch-action:pan-x}
/* A speaker's volume, while a slide turns it and a moment after: it fills like a light's tile, then fades. */
${TT}>.tt-vol{position:absolute;inset:0;pointer-events:none;opacity:0;transition:opacity .6s .15s;display:grid;place-items:center}
${TT}>.tt-vol i{position:absolute;inset:0;background:rgba(255,255,255,.2);transform-origin:0 50%;transform:scaleX(var(--vol))}
${TH}[data-dim=up] .tt>.tt-vol i{transform-origin:50% 100%;transform:scaleY(var(--vol))}
${TT}>.tt-vol b{position:relative;font-size:44px;font-weight:800;letter-spacing:-.02em;color:#fff;text-shadow:0 2px 14px rgba(0,0,0,.5)}${TT}>.tt-vol.step i{display:none}
${TT}.tt-s>.tt-vol b{font-size:30px}
:is(${TT}.tt-voling,${TT}:has(>.tt-vol.on))>.tt-vol{opacity:1;transition:opacity .1s}
:is(${TT}.tt-voling,${TT}:has(>.tt-vol.on))>:not(.tt-vol,canvas){opacity:.25;transition:opacity .1s}${TT}.tt-pl>:not(.tt-vol,canvas){transition:opacity .6s .15s}
/* The clock's coming alarms, in the space between the time and the greeting. */
${TT} .tt-alarms{display:grid;gap:6px;align-self:start}
${TT} .tt-al{display:flex;align-items:center;gap:10px;min-width:0;padding:0;background:none;border:0;color:inherit;font:inherit;text-align:left;cursor:pointer}
${TT} .tt-al svg.i{width:20px;height:20px;flex:none;color:var(--accent)}${TT} .tt-al b{font-size:19px;font-weight:700;white-space:nowrap}${TT} .tt-al span{font-size:15px;color:var(--ink2);white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
${TT} .tt-al.none{cursor:default;color:var(--ink3)}${TT} .tt-al.none svg.i{color:var(--ink3)}
${TT}.dragging .fill{transition:none}
/* A device's photo (item 111): its level is a bar at the foot, so the tint doesn't cover the picture. */
.pg ${TT}.tt-pic>.fill{inset:auto 0 0 0;height:6px;background:rgb(var(--c))}
.pg ${TH}[data-dim=up] .tt.tt-pic>.fill{inset:auto 0 0 0;transform-origin:0 50%;transform:scaleX(var(--v))}
${TT}.tt-lt.on{border-color:rgba(var(--c),.6)}${TT}.tt-lt.on .tt-ic{background:rgb(var(--c));color:#1b1b1d}
${TH}:not([data-tfx=off]) .tt.tt-lt.on .tt-ic{box-shadow:0 0 calc(var(--v)*44px) calc(var(--v)*8px) rgba(var(--c),.62)}
${TT} .pct{font-size:30px;font-weight:650;letter-spacing:-.03em}
${TT}.tt-fan.on .tt-ic,${TT}.tt-shade.on .tt-ic,${TT}.tt-plain.on .tt-ic{background:var(--accent);color:#fff}
${TT}.unavail{opacity:.6}${TT}.tt-sensor.on .tt-hd svg{color:var(--accent)}
/* a helper: its value; a wide number or counter has − and + */
${TT} .tt-hd ha-icon{--mdc-icon-size:26px;flex:none}${TT} .tt-steps{display:flex;gap:10px;flex:none}${TT}.tt-hlp .tt-clip{max-width:100%}
.tt-hstep{display:flex;align-items:center;justify-content:center;gap:28px;margin:10px 0 22px}.tt-hstep .tt-v{font-size:64px;font-weight:650;min-width:3ch;text-align:center}.tt-hstep .tt-v small{font-size:24px;margin-left:4px;color:var(--ink2)}
.tt-hstep .iconbtn{width:64px;height:64px}.tt-hstep .iconbtn svg.i{width:30px;height:30px}.tt-hstep [disabled],.tt-steps [disabled]{opacity:.35}
.tt-hval{font-size:30px;font-weight:600;margin:8px 0 22px;overflow-wrap:anywhere}
/* a scene or script: its own icon, large and faint, behind its name */
${TT} .tt-bgic{position:absolute!important;pointer-events:none;right:-6%;bottom:-10%;width:72%;height:auto;aspect-ratio:1;opacity:.16;color:var(--ink);display:grid;place-items:center}
${TT}.tt-w .tt-bgic{width:42%}${TT}.arted .tt-plic{color:#fff;opacity:.1}${TT}.tt-l .tt-plic{width:58%;bottom:-6%}${TT} .tt-bgic :is(svg,ha-icon){width:100%;height:100%;--mdc-icon-size:100%}
${TT}.tt-act .tt-ic{background:var(--track)}${TT}.tt-act.on .tt-ic{background:var(--accent);color:#fff}${TT}.tt-act.on .tt-bgic{color:var(--accent);opacity:.24}
${TT} .tt-bulbs{position:absolute!important;right:22px;bottom:26px;display:grid;grid-template-columns:repeat(4,12px);gap:9px}
${TT} .tt-bulbs i{width:12px;height:12px;border-radius:6px;background:var(--track)}${TT} .tt-bulbs .on{background:rgb(var(--c));box-shadow:0 0 12px 1px rgba(var(--c),.8)}
/* weather */
${TT}.tt-sky{background:#3f6ea6;color:#fff;border-color:transparent;text-shadow:0 1px 6px rgba(10,30,60,.55)}
${TT}.tt-sky :is(.tt-hd,.tt-s,small){color:#fff}
${TT}.tt-sky .wxsky{position:absolute;inset:0;border-radius:inherit}
${TT}.clk.sky-wx{background:#3f6ea6;color:#fff;border-color:transparent;text-shadow:0 1px 6px rgba(10,30,60,.55);--ink:#fff;--ink2:rgba(255,255,255,.82)}
${TT}.clk.sky-wx .wxsky{position:absolute;inset:0;border-radius:inherit}
/* 218: the clock tile's own digits, over any background */
${TT}.clk.tt-ink-white{--ink:#fff;--ink2:rgba(255,255,255,.78);color:var(--ink)}${TT}.clk.tt-ink-black{--ink:#0a1a2e;--ink2:rgba(10,26,46,.7);color:var(--ink);text-shadow:none}
${TT}.clk.sky-day.tt-ink-white{--track:rgba(8,12,36,.36);--glass-solid:#0d1638}${TT}.clk[class*=sky-]:not(.sky-day).tt-ink-black{--track:rgba(255,255,255,.42);--glass-solid:#e6f2fc}
${TT}.clk .tt-clk-wx{position:absolute;top:12px;right:14px;z-index:1;display:flex;align-items:center;gap:6px;font-size:22px}
${TT}.clk .tt-clk-wx svg.i{width:26px;height:26px}${TT}.clk .tt-clk-wx small{font-size:13px;color:var(--ink2);margin-left:4px}
${TT}.clk.tt-s .tt-clk-wx{top:8px;right:10px;font-size:16px}${TT}.clk.tt-s .tt-clk-wx svg.i{width:20px;height:20px}
${TT} .tt-split{display:flex;align-items:flex-end;justify-content:space-between;gap:16px}
${TT} .tt-hours{display:grid;grid-template-columns:repeat(var(--n),minmax(44px,1fr));gap:8px;text-align:center;font-size:16px}
${TT} .tt-hours span{display:grid;justify-items:center;gap:4px}${TT} .tt-hours svg.i{width:26px;height:26px}${TT} .tt-hours b{font-size:19px}
/* heating and cooling: only while the system runs (hvacActivity), never for the chosen mode */
${TT}:is(.tt-heat,.tt-cool){background:linear-gradient(155deg,color-mix(in srgb,var(--k) 62%,var(--glass-solid)),color-mix(in srgb,var(--k) 26%,var(--glass-solid)))!important;border-color:color-mix(in srgb,var(--k) 60%,transparent)}
${TT}.tt-heat{--k:var(--heat)}
${TT}.tt-armed{--k:var(--accent);background:linear-gradient(155deg,color-mix(in srgb,var(--k) 30%,var(--glass-solid)),color-mix(in srgb,var(--k) 8%,var(--glass-solid)))!important;border-color:color-mix(in srgb,var(--k) 38%,transparent)}
${TT}.tt-arm-heat{--k:var(--heat)}${TT}.tt-arm-cool{--k:var(--cool)}${TT}.tt-cool{--k:var(--cool)}${TT}:is(.tt-heat,.tt-cool) :is(.tt-hd,.tt-s){color:var(--ink)}
${TT} .tt-breath{background:radial-gradient(80% 70% at 50% 108%,color-mix(in srgb,var(--k) 75%,transparent),transparent);opacity:.6}${TT}.tt-cool .tt-breath{background:radial-gradient(80% 70% at 50% -8%,color-mix(in srgb,var(--k) 75%,transparent),transparent)}
/* players: a dim copy of what's playing behind the small tile */
${TT}.arted{background:#0a0c10!important;color:#fff;border-color:rgba(255,255,255,.12)}
/* A playing speaker's tile: its cover enlarged and soft behind everything (paintBlurs draws it, tiny, with the shade for the words). */
${TT}>canvas.tt-blur{position:absolute;inset:-8%;width:116%;height:116%;pointer-events:none;object-fit:cover}
${TT}.arted.paused>canvas.tt-blur{opacity:.5}
${TT}.arted :is(.tt-hd,.tt-n,.tt-two){color:#fff}${TT}.arted .tt-do{background:rgba(255,255,255,.2);color:#fff}${TT}.arted .tt-rnd.on{background:#fff;color:#141417}
${TT} .tt-art{width:104px;height:104px;border-radius:16px;background:var(--track) center/cover;flex:none}
${TT}.tt-l .tt-art{width:180px;height:180px}
/* cameras */
${TT}.tt-cam{padding:0;background:#222!important;color:#fff;border-color:transparent}
${TT}.tt-cam .nofeed{position:absolute;inset:0;display:grid;place-items:center;color:rgba(255,255,255,.3)}${TT}.tt-cam .nofeed svg.i{width:44px;height:44px}
${TT}.tt-cam :is(.feed,.cam-stream){position:absolute;inset:0;width:100%;height:100%;object-fit:cover}${TT}.tt-cam .cam-stream>*{width:100%;height:100%}
${TT} .tt-lv{position:absolute!important;left:18px;top:18px;padding:5px 13px;border-radius:15px;background:rgba(0,0,0,.55);font-size:16px;font-weight:600;z-index:1}
${TT} .tt-cap{position:absolute!important;left:0;right:0;bottom:0;padding:40px 22px 18px;background:linear-gradient(transparent,rgba(0,0,0,.72));font-weight:600;font-size:21px}
/* doors, locks, alerts and things that are done */
${TT}.tt-warn{background:color-mix(in srgb,var(--warn) 16%,var(--glass-solid))!important;border-color:var(--warn)}${TT}.tt-warn .tt-hd,${TT}.tt-warn .tt-hd svg.i{color:var(--warn)}
${TT}.tt-bad{background:color-mix(in srgb,var(--bad) 18%,var(--glass-solid))!important;border-color:var(--bad)}${TT}.tt-bad .tt-hd{color:var(--bad)}
${TT}.tt-done{background:color-mix(in srgb,var(--good) 16%,var(--glass-solid))!important;border-color:var(--good)}${TT}.tt-done .tt-hd,${TT}.tt-done .tt-hd svg.i{color:var(--good)}
${TT}.tt-safe .tt-hd svg.i{color:var(--good)}
${TT} .tt-shield{background:radial-gradient(circle at 100% 0,color-mix(in srgb,var(--good) 26%,transparent),transparent 58%)}
${TT} .tt-gdoor{top:auto;height:58%;opacity:.5}${TT} .tt-gdoor b{position:absolute;inset:0;background:repeating-linear-gradient(color-mix(in srgb,var(--ink) 9%,var(--glass-solid)) 0 24px,color-mix(in srgb,var(--ink) 22%,var(--glass-solid)) 24px 26px)}${TT} .tt-gdoor.up b{transform:translateY(-86%)}
${TT}.tt-attn .tt-hd svg.i{color:var(--warn)}
${TT} .tt-lines{display:grid;gap:8px}${TT} .tt-li{display:flex;align-items:center;gap:12px;font-size:19px;font-weight:600;min-width:0}${TT} .tt-li span{white-space:nowrap;overflow:hidden;text-overflow:ellipsis}${TT} .tt-li svg.i{width:22px;height:22px;flex:none;color:var(--ink2)}${TT} .tt-li.warn svg.i{color:var(--warn)}${TT} .tt-li.bad svg.i{color:var(--bad)}${TT} .tt-li.good svg.i{color:var(--good)}
/* rooms, family, calendar, to-dos, sports, cars */
${TT} .tt-glow{opacity:.9}
${TT} .tt-av{display:block;padding:0;border:0;background:none;border-radius:50%;flex:none;cursor:pointer}${TT} .tt-fw{display:flex;gap:12px;margin-top:auto;min-width:0}${TT} .tt-fwp{flex:1;min-width:0;display:flex;flex-direction:column;align-items:center;text-align:center;gap:4px}${TT} .tt-fwp .av{width:64px;height:64px}${TT} .tt-fwp b{font-size:15px;max-width:100%;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}${TT} .tt-fwp span{font-size:12.5px;color:var(--ink2);max-width:100%;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}${TT}.tt-fam-w{display:flex;flex-direction:column}
${TT} .tt-fam{display:flex;margin-bottom:6px}${TT} .tt-fam .av{width:56px;height:56px;margin-right:-8px}${TT} .tt-bot .av{width:56px;height:56px;flex:none}
/* As many events as fit (3.1.0): one that doesn't fit wraps into a second column, outside the tile, so no row shows cut in half. */
${TT} .tt-evs{display:flex;flex-direction:column;flex-wrap:wrap;align-content:flex-start;row-gap:12px;column-gap:60px;flex:1;min-height:0;overflow:hidden}${TT} .tt-ev{display:flex;gap:14px;align-items:center;font-size:21px;font-weight:600;min-width:0;width:100%}${TT} .tt-ev::before{content:"";width:5px;height:34px;border-radius:3px;background:var(--c);flex:none}
${TT} .tt-ev span{white-space:nowrap;overflow:hidden;text-overflow:ellipsis}${TT} .tt-ev em{margin-left:auto;font-style:normal;font-weight:500;color:var(--ink2);white-space:nowrap;font-size:19px}
/* Small: the when under the title, so it's never lost (3.1.0). */
${TT}.tt-s .tt-evs{row-gap:10px}${TT}.tt-s .tt-ev{display:grid;grid-template-columns:5px minmax(0,1fr);column-gap:12px;row-gap:1px;font-size:19px}${TT}.tt-s .tt-ev::before{grid-row:span 2;height:auto;align-self:stretch}
${TT}.tt-s .tt-ev em{margin:0;font-size:15px}
${TT}.tt-w .tt-evs{row-gap:8px}${TT}.tt-w .tt-ev::before{height:28px}
/* Up next: the events start under the heading, as a list reads, not at the bottom with the top half empty (3.0.0). */
${TT}.tt-ag{justify-content:flex-start}${TT}.tt-ag .tt-evs{margin-top:16px}${TT}.tt-s.tt-ag .tt-evs{margin-top:12px}
${TT} .tt-wash{background:linear-gradient(100deg,color-mix(in srgb,var(--c) 22%,transparent),transparent 58%)}
/* GitHub #59: the month fills the tile under its title. Rows share the height; a day's circle (--d) grows with the room a row or a
   column has, measured on the grid (a size container), so the tile no longer draws a small grid at the bottom with empty space above. */
${TT} .tt-month{flex:1 1 auto;min-height:0;margin-top:12px;container-type:size;display:grid;grid-template-columns:repeat(7,minmax(0,1fr));grid-template-rows:auto;grid-auto-rows:minmax(0,1fr);gap:2px 6px;text-align:center}
${TT} .tt-month>*{--d:clamp(26px,min(calc((100cqh - 34px) / 6 - 17px),calc(100cqw / 7 - 8px)),64px)}
${TT} .tt-month em{font-style:normal;color:var(--ink2);font-size:clamp(15px,calc(var(--d) * .4),24px);padding-bottom:4px}${TT} .tt-month i{font-style:normal;min-height:0;display:flex;flex-direction:column;align-items:center;justify-content:center}
${TT} .tt-month i b{display:grid;place-items:center;width:var(--d);height:var(--d);flex:none;border-radius:50%;font-size:calc(var(--d) * .48);font-weight:600}${TT} .tt-month .td b{background:var(--accent);color:#fff}${TT} .tt-month u{display:flex;justify-content:center;gap:4px;text-decoration:none;height:clamp(7px,calc(var(--d) * .2),12px);margin-top:2px;flex:none}${TT} .tt-month s{width:clamp(7px,calc(var(--d) * .2),12px);height:clamp(7px,calc(var(--d) * .2),12px);border-radius:50%}
${TT} .tt-tasks{display:grid;gap:10px}${TT} .tt-tk{display:flex;align-items:center;gap:14px;font-size:21px;font-weight:600;text-align:left;color:var(--ink);min-width:0}${TT} .tt-tk span{white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
${TT}.tt-chores .tt-tk em{margin-left:auto;font-style:normal;font-size:14px;font-weight:600;color:var(--ink3);flex:none}${TT}.tt-chores .tt-tk.done{opacity:.55}${TT}.tt-chores .tt-tk.done span{text-decoration:line-through}${TT}.tt-chores .tt-tk.done i{background:var(--good,#2fb36b);border-color:transparent;color:#fff}${TT} .tt-badge{margin-left:auto;font-size:13px;color:var(--ink3)}${TT}.tt-chores .tt-tasks{gap:8px;margin-top:10px}${TT}.tt-chores .tt-tk{font-size:17px}
${TT} .tt-cws{display:grid;gap:8px;margin-top:10px}${TT} .tt-cw{display:flex;align-items:center;gap:10px;font-size:16px;min-width:0}${TT} .tt-cw .av{width:32px;height:32px;font-size:12px;flex:none}${TT} .tt-cw span{flex:1;min-width:0;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}${TT} .tt-cw em{font-style:normal;color:var(--ink3);font-size:14px;flex:none}${TT} .tt-cw.home b{color:var(--good,#2fb36b)}
${TT} .tt-qa-f{display:flex;gap:8px;margin:12px 0 8px}${TT} .tt-qa-f .field{flex:1;min-width:0}${TT} .tt-qa-last{white-space:nowrap;overflow:hidden;text-overflow:ellipsis}${TT}.tt-msg .tt-chips{margin-top:10px}${TT}:is(.tt-msg,.tt-fam-l) .tt-pill.on{background:var(--accent);color:#fff}
${TT} .tt-fl{display:grid;gap:8px;margin-top:10px}${TT} .tt-fp{display:flex;align-items:center;gap:10px;min-width:0}${TT} .tt-fp .av{width:40px;height:40px;font-size:14px;flex:none}${TT} .tt-fp b{display:block;font-size:16px}${TT} .tt-fp span{display:block;font-size:13px;color:var(--ink2);white-space:nowrap;overflow:hidden;text-overflow:ellipsis}${TT} .tt-fp .tt-pill{flex:none}${TT} .tt-fp .tt-pill .ring-spin{width:14px;height:14px}
${TT}.tt-today .tt-evs{margin-top:10px}
${TT} .tt-find-b{width:48px;height:48px;border-radius:24px;display:grid;place-items:center;background:var(--accent);color:#fff;flex:none}${TT}.tt-find.on .tt-find-b{background:var(--bad,#e5484d)}${TT}.tt-find.on{box-shadow:inset 0 0 0 2px var(--accent)}${TT} .tt-find-b .ring-spin{width:20px;height:20px}
${TT} .tt-tk i{width:30px;height:30px;border-radius:15px;border:2px solid var(--ink3);display:grid;place-items:center;color:transparent;flex:none}${TT} .tt-tk svg.i{width:18px;height:18px}
${TT} .tt-score{display:flex;align-items:center;justify-content:space-between;gap:6px}${TT} .tt-score>b{font-size:38px;letter-spacing:-.04em;line-height:1}${TT} .tt-score>b.dim{color:var(--ink2)}${TT} .tt-vs{color:var(--ink2);font-size:20px}
/* a sports tile's crests (3.7.0): a logo, or the short name on a disc in the team's color; the logos large and faint behind, else the sport's icon */
${TT} .tt-logo{width:42px;height:42px;flex:none;border-radius:50%;display:grid;place-items:center;background:var(--c,var(--track));box-shadow:inset 0 0 0 1px rgba(255,255,255,.14)}
${TT} .tt-logo b{font-size:12px;font-weight:800;letter-spacing:.02em;color:#fff;text-shadow:0 1px 2px rgba(0,0,0,.45)}
${TT} .tt-logo.has-logo{background:none;box-shadow:none;border-radius:0}${TT} .tt-logo.has-logo b{display:none}${TT} .tt-logo img{width:100%;height:100%;object-fit:contain}
${TT}.tt-l .tt-logo{width:76px;height:76px}${TT}.tt-l .tt-logo b{font-size:19px}${TT}.tt-l .tt-score>b{font-size:64px}
${TT} .tt-crest{position:absolute!important;inset:0;pointer-events:none;overflow:hidden}
${TT} .tt-crest img{position:absolute;top:6%;height:80%;width:62%;object-fit:contain;opacity:.2}
${TT} .tt-crest .g0{left:-14%;object-position:left center}${TT} .tt-crest .g1{right:-14%;object-position:right center}${TT} .tt-crest.one img{left:auto;right:-6%;top:12%;height:60%;width:96%;object-position:right center;opacity:.24}
${TT} .tt-crest:has(img)~.tt-spic{display:none}${TT} .tt-spic{top:14%;bottom:auto;right:-8%;width:56%;opacity:.13}${TT}.tt-w .tt-spic{width:30%;top:-12%}
${TT}.tt-game{background:linear-gradient(105deg,color-mix(in srgb,var(--ta) 46%,var(--glass-solid)) 0 46%,color-mix(in srgb,var(--tb) 44%,var(--glass-solid)) 54% 100%)!important;border-color:color-mix(in srgb,var(--ta) 50%,transparent)}
${TT}.tt-show{background:linear-gradient(155deg,color-mix(in srgb,var(--ta) 58%,var(--glass-solid)),color-mix(in srgb,var(--ta) 22%,var(--glass-solid)))!important;border-color:color-mix(in srgb,var(--ta) 60%,transparent)}
${TT}:is(.tt-game,.tt-show) :is(.tt-hd,.tt-s){color:var(--ink)}
${TT}.tt-s .tt-carpic.faint{inset:0!important;width:auto!important;opacity:.34;display:grid;place-items:center;padding-top:30px}${TT}.tt-s .tt-carpic.faint :is(svg,img){position:static;translate:none;max-width:none;width:88%;height:auto;max-height:70%;object-fit:contain;border-radius:8px}
${TH}[data-space=standard] .tt{zoom:.8}${TH}[data-space=compact] .tt{zoom:.66}
#sheet-root .sheet:has(.tt-tstat){max-width:600px}#sheet-root .sheet:has(.tt-carpop){max-width:720px}
#sheet-root .tt-carpop>.card{margin:0;box-shadow:none;background:none;border:0;padding:0}#sheet-root .tt-carh{margin-bottom:-44px;position:relative;z-index:1}
${TT} .tt-teams{background:linear-gradient(105deg,color-mix(in srgb,var(--ta) 42%,transparent) 0 46%,color-mix(in srgb,var(--tb) 40%,transparent) 54% 100%)}
${TT} .tt-carpic{position:absolute!important;pointer-events:none;right:14px;top:58px;width:200px}${TT} .tt-carpic :is(svg,img){display:block;width:100%;height:auto;border-radius:12px}
${TT}.tt-l .tt-carpic{position:relative!important;width:min(300px,62%);margin:-8px auto 0;right:auto;top:auto}
${TT} .tt-bar{height:12px;border-radius:6px;background:var(--track);overflow:hidden;margin-bottom:10px}${TT} .tt-bar i{display:block;height:100%;width:var(--p);background:var(--accent);border-radius:6px}
${TT} .tt-charge b{position:absolute;inset:0;width:var(--p);background:linear-gradient(90deg,color-mix(in srgb,var(--good) 14%,transparent),color-mix(in srgb,var(--good) 38%,transparent))}
${TT} .tt-wave b{position:absolute;left:0;right:0;bottom:0;height:var(--p);background:color-mix(in srgb,var(--accent) 22%,transparent)}
${TT}.tt-ann{display:flex;flex-direction:column}${TT} .tt-ann-g{display:flex;flex-wrap:wrap;gap:8px;margin:12px 0 10px;overflow:hidden;align-content:flex-start;flex:1;min-height:0}${TT} .tt-ann-g .chip{font-size:14.5px;min-height:40px;padding:0 14px;gap:7px}${TT} .btn.tt-ann-go{margin-top:auto;align-self:stretch;justify-content:center;font-size:16px;min-height:48px;gap:8px}${TT}.tt-ann-s .tt-s{margin-top:4px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
${TT} .tt-scg{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:10px;margin-top:12px}${TT}.tt-l .tt-scg{grid-template-columns:repeat(2,minmax(0,1fr))}${TT} .tt-scg .sc{min-height:0;height:62px;flex-direction:row;align-items:center;justify-content:flex-start;gap:10px;text-align:left}${TT} .tt-scg .sc>.ic{flex:none}${TT} .tt-scg .sc>span:not(.ic){flex:1 1 auto;min-width:0;min-height:1.2em;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
${TT} .tt-chart{position:absolute!important;left:0;right:0;bottom:0;width:100%;height:58%;opacity:.5}${TT}.tt-en.ax{padding-bottom:44px}${TT} .tt-enax{position:absolute!important;left:22px;right:22px;bottom:10px;display:flex;justify-content:space-between;gap:10px;font-size:16px;font-weight:600;color:var(--ink2);white-space:nowrap;overflow:hidden}${TT} .tt-chart .a{fill:color-mix(in srgb,var(--accent) 22%,transparent)}${TT} .tt-chart .l{fill:none;stroke:var(--accent);stroke-width:2;vector-effect:non-scaling-stroke}
${TT}.tt-gone{display:grid;place-items:center;border:2px dashed var(--stroke);background:none!important}
${TT}.wiggle{cursor:grab;animation:wig-s .32s ease-in-out infinite alternate}${TT}.wiggle:nth-child(2n){animation-delay:-.16s}${TT} .rm{position:absolute!important;z-index:2;top:8px;left:8px;width:30px;height:30px;border-radius:15px;background:var(--bad);color:#fff;display:grid;place-items:center}
${TT}.born{animation:ttborn 1.3s ease-out}@keyframes ttborn{0%{box-shadow:0 0 0 0 var(--accent)}35%{box-shadow:0 0 0 7px var(--accent)}100%{box-shadow:0 0 0 22px transparent}}
/* movement: Full only, Animation on, nothing open on top */
${MOVE} ${TH}[data-tfx=full] .tt .tt-do b{animation:tteq .9s ease-in-out infinite alternate}${MOVE} ${TH}[data-tfx=full] .tt .tt-do b:nth-child(2){animation-duration:.7s}${MOVE} ${TH}[data-tfx=full] .tt .tt-do b:nth-child(3){animation-duration:1.1s}@keyframes tteq{from{transform:scaleY(.3)}to{transform:scaleY(1)}}
${MOVE} ${TH}[data-tfx=full] .tt.tt-fan.on .tt-ic svg.i{animation:ttfan calc(2.4s / var(--spd)) linear infinite}@keyframes ttfan{to{transform:rotate(360deg)}}
${MOVE} ${TH}[data-tfx=full] .tt .tt-breath{animation:ttbreath 3.4s ease-in-out infinite alternate}@keyframes ttbreath{from{opacity:.25}to{opacity:.85}}
${MOVE} ${TH}[data-tfx=full] .tt.arted:not(.paused)>canvas.tt-blur{animation:ttken 22s ease-in-out infinite alternate}@keyframes ttken{to{transform:scale(1.16)}}
${MOVE} ${TH}[data-tfx=full] .tt .tt-sky .tw{will-change:opacity;animation:ttblink 2.8s ease-in-out infinite alternate}${MOVE} ${TH}[data-tfx=full] .tt .tt-dot{animation:ttblink 1.6s ease-in-out infinite alternate}@keyframes ttblink{to{opacity:.3}}
${MOVE} ${TH}[data-tfx=full] .tt.tt-run .tt-wave b{animation:ttrise 4s ease-in-out infinite alternate}@keyframes ttrise{from{transform:translateY(6%)}to{transform:none}}
.pg:not([data-motion=on]) ${TT}.born{animation:none}
@media (prefers-reduced-motion:reduce){${TT},${TT} *,${TT}::before{animation:none!important;transition:none!important}}
/* the blue circle under a finger holding empty space: kept exactly as approved */
.tt-spot{position:absolute;z-index:40;width:96px;height:96px;margin:-48px 0 0 -48px;border-radius:48px;display:grid;place-items:center;background:var(--accent);color:#fff;pointer-events:none;animation:ttspot .5s ease-out both}
.tt-spot svg.i{width:44px;height:44px}@keyframes ttspot{from{transform:scale(.2);opacity:0}}
/* popups Tiles adds */
#sheet-root .tt-kinds{display:grid;grid-template-columns:repeat(4,minmax(0,1fr));gap:12px}
.pg:is([data-layout=portrait],[data-layout=compact]) #sheet-root .tt-kinds{grid-template-columns:repeat(2,minmax(0,1fr))}
#sheet-root .tt-kinds button{background:var(--tile);border-radius:24px;padding:20px 18px;text-align:left;display:flex;flex-direction:column;min-height:150px;color:var(--ink)}
#sheet-root .tt-kinds .ic{color:var(--accent);margin-bottom:auto}#sheet-root .tt-kinds .ic svg.i{width:30px;height:30px}
#sheet-root .tt-kinds b{font-size:19px;line-height:1.2;margin-top:14px}#sheet-root .tt-kinds small{font-size:15px;color:var(--ink2);margin-top:3px}
#sheet-root .tt-kinds .new{box-shadow:inset 0 0 0 2px var(--accent)}
#sheet-root .tt-q{width:100%;margin-bottom:16px}
#sheet-root .pick.on{opacity:.5}
#sheet-root .tt-addp{display:grid;grid-template-columns:minmax(0,420px) minmax(0,1fr);gap:28px;align-items:start}
.pg[data-layout=portrait] #sheet-root .tt-addp{grid-template-columns:minmax(0,1fr)}
#sheet-root .tt-pv{aspect-ratio:calc(var(--pw) * 1.3) / var(--ph);max-height:360px;width:calc(var(--pw) * 50%);margin:0 auto;border-radius:28px;display:grid}
#sheet-root .tt-pv .tt{height:100%;width:100%}
#sheet-root .tt-pv{--cols:2}
#sheet-root .tt-addp .seg{flex-wrap:wrap}
.tt-mini{display:grid;gap:6px;padding:10px;margin:12px 0;border-radius:20px;background:var(--track);grid-auto-flow:dense;grid-template-columns:repeat(var(--n),minmax(0,1fr));grid-template-rows:repeat(var(--r),44px);max-width:420px}
.tt-mini .tt-mini-free{border-radius:12px;box-shadow:inset 0 0 0 1.5px color-mix(in srgb,var(--ink2) 35%,transparent);background:none;padding:0;min-height:0}
.tt-mini button.tt-mini-free{cursor:pointer}.tt-mini .new{pointer-events:none}
.tt-mini i{border-radius:12px;background:var(--glass-solid);display:grid;place-items:center;color:var(--ink2)}.tt-mini svg.i{width:20px;height:20px}
.tt-mini .tt-mini-w,.tt-mini .tt-mini-l{grid-column:span 2}.tt-mini .tt-mini-l{grid-row:span 2}.tt-mini .me{background:var(--accent);color:#fff}
#sheet-root .tt-list{display:grid;gap:8px}
#sheet-root .tt-li2{display:flex;align-items:center;gap:16px;width:100%;padding:12px 16px;border-radius:20px;background:var(--tile);text-align:left;color:var(--ink);min-height:68px;cursor:pointer}
#sheet-root .tt-li2>div{flex:1;min-width:0}#sheet-root .tt-li2 b{display:block;font-size:18px}#sheet-root .tt-li2 small{display:block;color:var(--ink2);font-size:15px}
#sheet-root .tt-li2.warn{box-shadow:inset 0 0 0 1.5px var(--warn)}#sheet-root .tt-li2 .st{display:grid;place-items:center;width:40px;height:40px;border-radius:20px;background:var(--track)}
#sheet-root .tt-evbar{display:block;width:5px;height:30px;border-radius:3px;background:var(--c)}
#sheet-root .tt-li2 .av{width:48px;height:48px;flex:none}
#sheet-root .tt-chart{display:block;width:100%;height:160px}#sheet-root .tt-chart .a{fill:color-mix(in srgb,var(--accent) 22%,transparent)}#sheet-root .tt-chart .l{fill:none;stroke:var(--accent);stroke-width:2;vector-effect:non-scaling-stroke}
#sheet-root .tt-boxes{display:grid;grid-template-columns:repeat(auto-fit,minmax(140px,1fr));gap:12px;margin:16px 0}#sheet-root .tt-box{background:var(--tile);border-radius:20px;padding:16px 18px;display:grid;gap:4px}#sheet-root .tt-box b{font-size:26px}#sheet-root .tt-box small{color:var(--ink2)}
#sheet-root .tt-scg{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:10px}
#sheet-root .tt-tstat .card{background:none;border:0;box-shadow:none;padding:0}
#sheet-root .tt-grp{margin-top:22px}
.tt-scrs{display:grid;gap:14px;margin-top:8px}.tt-scr{background:var(--tile);border-radius:20px;padding:14px}
.tt-scr-h{display:flex;gap:8px;align-items:center}.tt-scr-h .field{flex:1}
.tt-scr-list{display:grid;gap:6px;margin:8px 0}.tt-scr-li{display:flex;gap:8px;align-items:center}.tt-scr-li b{flex:1;min-width:0;font-weight:600;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}.tt-scr-li small{color:var(--warn);font-weight:500}
.tt-scr-li .seg button{height:34px;padding:0 10px;font-size:14px}
/* A tile's framing (GitHub #50): its picture with nine spots to tap; the chosen one is a ring */
#sheet-root .tt-frame-row{flex-wrap:wrap}#sheet-root .tt-frame-row .gsw-t small{display:block;font-size:12px;font-weight:500;color:var(--ink3)}
#sheet-root .tt-frame{position:relative;flex:none;width:200px;height:112px;margin-left:auto;border-radius:12px;overflow:hidden;background:#2a2d33}
#sheet-root .tt-frame img{position:absolute;inset:0;width:100%;height:100%;object-fit:cover}
#sheet-root .tt-frame button{position:absolute;width:30px;height:30px;margin:-15px 0 0 -15px;border-radius:50%;background:rgba(0,0,0,.25);box-shadow:inset 0 0 0 2px rgba(255,255,255,.55)}
#sheet-root .tt-frame button[aria-pressed=true]{background:color-mix(in srgb,var(--accent) 55%,transparent);box-shadow:inset 0 0 0 3px #fff}
`;

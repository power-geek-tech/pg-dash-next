// The screen savers' looks (3.0, item 71): Bitten Fruit, Data Broker and Pixel Saver, inside Night Clock's layer (.clockm). Sizes come
// from --cw and --ch (1% of the screen's width and height), as Night Clock's do. Movement is transform and opacity only, on a few plain
// layers, and only with .pg[data-motion=on]; without it each is a finished still picture. No blend modes and no filters.
const sv_ON = '.pg[data-motion=on]', SV = '.clockm[data-saver]';
export const SAVER_CSS = `
.sv-bg{position:absolute;inset:0;z-index:-1;overflow:hidden;pointer-events:none}
.clockm:not([data-saver]) .sv-bg,.clockm[data-saver=clock] .sv-bg{display:none}
${SV}:not([data-saver=clock]){background:#000;color:#fff;--ck-hi:1;--ck-lo:.9}
${SV}:not([data-saver=clock]) .ck-block{max-width:94%}
${SV}:not([data-saver=clock]) .ck-ctl button{background:rgba(0,0,0,.42);border-color:rgba(255,255,255,.3);color:#fff}
${SV}:not([data-saver=clock]) .ck-ctl button.on{background:rgba(255,255,255,.22);border-color:rgba(255,255,255,.6)}
${SV}:not([data-saver=clock]) .ck-ctl .ck-exit{background:#fff;color:#111;border-color:transparent}
${SV}:not([data-saver=clock]) .ck-hint{color:#fff;text-shadow:0 1px 3px rgba(0,0,0,.6)}
${SV}:not([data-saver=clock]) .ck-tm{border-color:rgba(255,255,255,.35);background:rgba(0,0,0,.25)}

/* Bitten Fruit: three soft fields of color on a deep ground, a vignette, and thin type. */
.fr-bg,.db-bg,.px-bg{position:absolute;inset:0;overflow:hidden}
.fr-bg{background:var(--fr0)}
.fr-bg i{position:absolute;display:block;border-radius:50%;will-change:transform}
.fr-a{width:120vmax;height:120vmax;left:-38vmax;top:-52vmax;background:radial-gradient(closest-side,var(--fr1),transparent);opacity:.75}
.fr-b{width:120vmax;height:120vmax;right:-46vmax;bottom:-60vmax;background:radial-gradient(closest-side,var(--fr2),transparent);opacity:.8}
.fr-c{width:100vmax;height:100vmax;left:30vmax;top:-30vmax;background:radial-gradient(closest-side,var(--fr3),transparent);opacity:.6}
.fr-v{inset:0;border-radius:0!important;background:radial-gradient(ellipse at 50% 40%,transparent 40%,rgba(0,0,0,.42))}
${sv_ON} .fr-a{animation:fr-a 70s ease-in-out infinite alternate}
${sv_ON} .fr-b{animation:fr-b 90s ease-in-out infinite alternate}
${sv_ON} .fr-c{animation:fr-c 110s ease-in-out infinite alternate}
@keyframes fr-a{to{transform:translate(18vmax,14vmax) scale(1.12)}}
@keyframes fr-b{to{transform:translate(-20vmax,-10vmax) scale(.9)}}
@keyframes fr-c{to{transform:translate(-26vmax,8vmax) scale(1.18)}}
.fr{display:flex;flex-direction:column;align-items:center;color:#fff}
/* Every saver's block follows its Position: lined up with the side it's on (Night Clock's grid in clock-styles places it). */
.clockm[data-saver]:is([data-pos=tl],[data-pos=ml],[data-pos=bl]) :is(.fr,.px){align-items:flex-start}
.clockm[data-saver]:is([data-pos=tr],[data-pos=mr],[data-pos=br]) :is(.fr,.px){align-items:flex-end}
.clockm[data-saver]:is([data-pos=tl],[data-pos=ml],[data-pos=bl]) :is(.fr-line,.ck-timers){justify-content:flex-start}
.clockm[data-saver]:is([data-pos=tr],[data-pos=mr],[data-pos=br]) :is(.fr-line,.ck-timers){justify-content:flex-end}
.clockm[data-saver]:is([data-pos=tl],[data-pos=ml],[data-pos=bl]) .db{justify-content:flex-start}
.clockm[data-saver]:is([data-pos=tr],[data-pos=mr],[data-pos=br]) .db{justify-content:flex-end}
.fr-date{font-size:clamp(16px,calc(var(--ch) * 3.4),34px);font-weight:500;letter-spacing:.01em;opacity:.86;margin-left:.12em}
.fr-time{font-size:calc(min(calc(var(--ch) * 30),calc(var(--cw) * 22)) * var(--ck-scale,1));font-weight:200;letter-spacing:-.045em;line-height:.95;margin:.02em 0 .06em -.04em}
.fr-time small{font-size:.2em;font-weight:400;letter-spacing:.02em;margin-left:.3em;opacity:.8}
/* Now playing (5.1.2): a plain line per chosen player that's playing, under any saver's face, in its own colors */
.clockm .sv-np{display:flex;flex-direction:column;gap:6px;margin-top:calc(var(--ch) * 2);font-size:clamp(14px,calc(var(--ch) * 2.5),22px);font-weight:500;opacity:.88;line-height:1.3}
.clockm .sv-np-row{display:flex;align-items:center;gap:10px;min-width:0;max-width:min(86vw,720px)}
.clockm .sv-np-row svg.i{width:1.1em;height:1.1em;flex:none;opacity:.8}
.clockm .sv-np-t{min-width:0;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.clockm .sv-np-t b{font-weight:650}
.clockm .sv-np-t small{font-size:.8em;opacity:.75;margin-left:.6em}
.clockm:not(:is([data-pos=tl],[data-pos=ml],[data-pos=bl],[data-pos=tr],[data-pos=mr],[data-pos=br])) .sv-np{align-items:center}
.clockm:is([data-pos=tr],[data-pos=mr],[data-pos=br]) .sv-np{align-items:flex-end}
.clockm:is([data-photo],[data-saver=pixel]) .sv-np{text-shadow:0 0 2px rgba(0,0,0,.9),0 0 6px rgba(0,0,0,.8),0 0 14px rgba(0,0,0,.6)}
.fr-line{display:flex;flex-wrap:wrap;gap:8px 28px;font-size:clamp(14px,calc(var(--ch) * 2.6),24px);font-weight:500;opacity:.86;margin-left:.12em}
.fr-line span{display:flex;align-items:center;gap:8px;white-space:nowrap;max-width:min(86vw,560px);overflow:hidden;text-overflow:ellipsis}
.fr-line svg.i{width:1.1em;height:1.1em;flex:none}
.clockm[data-saver=fruit] .ck-stage{padding:calc(var(--ch) * 7) calc(var(--cw) * 6)}

/* Data Broker: a deep ground, one big four-petal shape turning very slowly in a corner, and heavy rounded numbers. */
.db-bg{background:var(--db0)}
.db-fl{position:absolute;width:86vmax;height:86vmax;right:-30vmax;bottom:-36vmax;fill:var(--dbt);opacity:.55;will-change:transform}
.db-dot{position:absolute;width:34vmax;height:34vmax;left:-12vmax;top:-14vmax;border-radius:50%;background:var(--dbs);opacity:.9}
${sv_ON} .db-fl{animation:db-turn 240s linear infinite}
@keyframes db-turn{to{transform:rotate(360deg)}}
.db{display:flex;flex-wrap:wrap;justify-content:center;align-items:center;gap:calc(var(--ch) * 3) calc(var(--cw) * 5);color:var(--dbb)}
.db.tall{flex-direction:column;gap:calc(var(--ch) * 4)}
.db-time{display:flex;flex-direction:column;align-items:flex-end;font-size:calc(min(calc(var(--ch) * 34),calc(var(--cw) * 24)) * var(--ck-scale,1));font-weight:800;line-height:.84;letter-spacing:-.03em}
.db.tall .db-time{align-items:center;font-size:calc(min(calc(var(--ch) * 22),calc(var(--cw) * 42)) * var(--ck-scale,1))}
.db-h{color:var(--dba)}.db-m{color:var(--dbb)}
.db-time small{font-size:.16em;font-weight:700;letter-spacing:.06em;margin-top:.3em;color:var(--dba);opacity:.85}
.db-side{display:grid;grid-template-columns:auto auto;gap:calc(min(var(--ch),var(--cw)) * 2.4);align-items:center;justify-items:start;font-size:clamp(14px,calc(min(var(--ch),var(--cw)) * 2.8),28px)}
.db.tall .db-side{justify-items:center}
.db-badge{position:relative;width:8.4em;height:8.4em;display:grid;place-items:center;color:var(--dbon)}
.db-badge svg{position:absolute;inset:0;width:100%;height:100%;fill:var(--dbc);will-change:transform}
${sv_ON} .db-badge svg{animation:db-turn 90s linear infinite}
.db-badge span{position:relative;display:flex;flex-direction:column;align-items:center;gap:.1em}
.db-badge svg.i{position:static;width:1.9em;height:1.9em;fill:none;animation:none}
.db-badge b{font-size:2.3em;font-weight:800;line-height:1;letter-spacing:-.02em}
.db-pill{display:flex;flex-direction:column;align-items:center;justify-content:center;width:5.2em;height:8.4em;border-radius:2.6em;background:var(--dbs);color:var(--dbb);font-weight:600}
.db-pill b{font-size:2.6em;font-weight:800;line-height:1.05;color:var(--dba)}
.db-pill span{font-size:.92em;opacity:.85;text-transform:uppercase;letter-spacing:.08em}
.db-card{grid-column:1/-1;max-width:min(17em,44vw);padding:.9em 1.3em;border-radius:1.6em;background:var(--dbs);display:flex;flex-direction:column;gap:.2em}
.db.tall .db-card{max-width:80vw}
.db-card small{font-size:.86em;font-weight:600;color:var(--dba);text-transform:uppercase;letter-spacing:.06em}
.db-card b{font-size:1.25em;font-weight:700;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;max-width:100%}
.db-alarm{display:flex;align-items:center;gap:.5em;padding:.6em 1.1em;border-radius:999px;background:var(--dba);color:var(--db0);font-weight:700}
.db-alarm svg.i{width:1.2em;height:1.2em}
.db .ck-timers{flex-basis:100%}

/* Pixel Saver: a 192 × 108 scene scaled up with crisp edges, a pixel-font clock and a boxed line of text, like an old game's. */
.px-bg{background:#22305c}
.px-bg svg{position:absolute;inset:0;width:100%;height:100%;image-rendering:pixelated}
.px-cl{transform:translateX(-60px)}
.px-cl.c0{transform:translateX(30px)}.px-cl.c1{transform:translateX(120px)}.px-cl.c2{transform:translateX(170px)}
${sv_ON} .px-cl{animation:px-drift 260s linear infinite}
${sv_ON} .px-cl.c0{animation-delay:-90s}${sv_ON} .px-cl.c1{animation-duration:340s;animation-delay:-200s}${sv_ON} .px-cl.c2{animation-duration:200s;animation-delay:-150s}
@keyframes px-drift{from{transform:translateX(-60px)}to{transform:translateX(200px)}}
.px-smoke path{opacity:.8}
${sv_ON} .px-smoke path{animation:px-smoke 6s steps(6) infinite}${sv_ON} .px-smoke .s2{animation-delay:-3s}
@keyframes px-smoke{0%{transform:translate(0,0);opacity:.85}100%{transform:translate(2px,-8px);opacity:0}}
${sv_ON} .px-st{animation:px-tw 5s steps(2) infinite}${sv_ON} .px-st.b{animation-duration:7s;animation-delay:-2s}
@keyframes px-tw{50%{opacity:.35}}
.clockm[data-saver=pixel] .ck-stage{padding:calc(var(--ch) * 6) 14px}
.px{display:flex;flex-direction:column;align-items:center;gap:calc(var(--ch) * 2.6)}
.px-time{display:flex;align-items:flex-end;gap:calc(var(--ch) * 1.6)}
.px-txt{display:block;height:calc(min(calc(var(--ch) * 15),calc(var(--cw) * 18)) * var(--ck-scale,1));width:auto;overflow:visible}
.px-txt.ampm{height:calc(min(calc(var(--ch) * 6),calc(var(--cw) * 5.6)) * var(--ck-scale,1))}
.px-time.big .sh{opacity:.85}.px-time.big .px-txt{height:calc(min(calc(var(--ch) * 30),calc(var(--cw) * 22)) * var(--ck-scale,1))}.px-time.big .px-txt.ampm{height:calc(min(calc(var(--ch) * 10),calc(var(--cw) * 7)) * var(--ck-scale,1))}
.px-txt path{fill:#fff}.px-txt .sh{fill:#1d2d5a;opacity:.45}
.px[data-phase=night] .px-txt path{fill:#ffe39a}.px[data-phase=night] .px-txt .sh{fill:#05081a}
.px:is([data-phase=dawn],[data-phase=dusk]) .px-txt .sh{fill:#3a2350}
.px-box{display:flex;flex-direction:column;align-items:flex-start;gap:6px;max-width:min(88vw,720px);padding:12px 20px;background:#1c2248;color:#f4f1e6;
  box-shadow:0 -4px 0 0 #f4f1e6,0 4px 0 0 #f4f1e6,-4px 0 0 0 #f4f1e6,4px 0 0 0 #f4f1e6,0 -8px 0 0 #1c2248,0 8px 0 0 #1c2248,-8px 0 0 0 #1c2248,8px 0 0 0 #1c2248;
  margin:8px;font-size:clamp(13px,calc(var(--ch) * 2.4),22px);font-weight:700;letter-spacing:.03em;text-transform:uppercase;text-align:left}
.px-box b{color:#ffe39a;font-weight:800}
.px-box span{display:flex;align-items:center;gap:10px;white-space:nowrap;max-width:100%;overflow:hidden;text-overflow:ellipsis}
.px-box svg.i{width:1.15em;height:1.15em;flex:none}

/* The faces in each saver's style (Settings → its Options → Clock face). Big: heavy numbers as large as the screen allows. Analog and
   Character: Night Clock's dial (ui/analog.js), drawn in currentColor, on the saver's own ground. */
.fr-big{font-size:calc(min(calc(var(--ch) * 50),calc(var(--cw) * 30)) * var(--ck-scale,1));font-weight:300;letter-spacing:-.05em;line-height:.9}
.fr-big small,.db-big small{font-size:.16em;font-weight:500;letter-spacing:.02em;margin-left:.3em;opacity:.8}
.sv-dial{width:calc(min(calc(var(--ch) * 46),calc(var(--cw) * 40)) * var(--ck-scale,1));aspect-ratio:1;margin:.6em 0}
.sv-dial .an{display:block;width:100%;height:100%;overflow:visible}
.fr-dial .an-ring,.fr-dial .an-dots{opacity:.4}.fr-dial .an-ticks{opacity:.8}
.db-face{flex:none;width:calc(min(calc(var(--ch) * 54),calc(var(--cw) * 36)) * var(--ck-scale,1));aspect-ratio:1;border-radius:50%;background:var(--dbs);display:grid;place-items:center;color:var(--dbb)}
.db-face .sv-dial{width:84%;margin:0}.db-face .an-h{color:var(--dba)}.db-face .an-ring{opacity:0}.db-face .an-dots{opacity:.5}
.db-big{display:flex;align-items:baseline;gap:.14em;font-size:calc(min(calc(var(--ch) * 44),calc(var(--cw) * 26)) * var(--ck-scale,1));font-weight:800;line-height:.9;letter-spacing:-.03em}
.db-side.row{display:flex;grid-template-columns:none}
.px-face{width:calc(min(calc(var(--ch) * 30),calc(var(--cw) * 30)) * var(--ck-scale,1));aspect-ratio:1}
.px-dial{display:block;width:100%;height:100%;image-rendering:pixelated}
.px-dial .pd-b{fill:#1c2248}.px-dial .pd-r{fill:#f4f1e6}.px-dial .pd-m{fill:#ffffff}.px-dial .pd-h{fill:#ffe39a}

/* Custom: your photo through Night Clock's photo layer, or a wash of the accent; a shade so white text reads on any photo. */
.cu-bg{position:absolute;inset:0;overflow:hidden}
.cu-wash{position:absolute;inset:0;background:radial-gradient(ellipse at 18% 20%,color-mix(in srgb,var(--cua) 45%,transparent),transparent 62%),radial-gradient(ellipse at 90% 100%,color-mix(in srgb,var(--cua) 28%,transparent),transparent 60%),#0b0d12}
.cu-shade{position:absolute;inset:0;background:linear-gradient(180deg,rgba(0,0,0,.18),transparent 30%,transparent 55%,rgba(0,0,0,.5))}
.clockm[data-saver=custom] .ck-photo{z-index:-2}   /* under the shade, which sits in .sv-bg */
.clockm[data-saver=custom] .ck-photo{opacity:1}
.cu-ink .fr-date,.cu-ink .fr-line svg.i,.cu-ink small{color:var(--cua)}
.cu-ink .an-m,.cu-ink .an-sec{color:var(--cua)}
.sv-exp{display:inline-block;margin-left:6px;padding:1px 7px;border-radius:99px;font-size:11px;font-weight:650;vertical-align:2px;background:rgba(255,176,32,.16);color:#f5a524}
.ck-video{position:absolute;inset:0;width:100%;height:100%;object-fit:cover;z-index:-2;pointer-events:none;opacity:.9;transition:opacity .6s}   /* Custom's video (GitHub #2): over the photo, under the shade */
.clockm:not([data-video]) .ck-video{display:none}
.clockm.dim .ck-video{opacity:.42}.clockm.dim.reveal .ck-video{opacity:.9}
.clockm[data-video]{--ck-hi:1;--ck-lo:.94}
.clockm[data-saver=custom][data-video] .cu-ink{text-shadow:0 0 2px rgba(0,0,0,.7),0 0 10px rgba(0,0,0,.5),0 0 28px rgba(0,0,0,.35)}
.clockm[data-saver=custom][data-photo] .cu-ink{text-shadow:0 0 2px rgba(0,0,0,.7),0 0 10px rgba(0,0,0,.5),0 0 28px rgba(0,0,0,.35)}
.clockm[data-saver=custom] .ck-stage{padding:calc(var(--ch) * 7) calc(var(--cw) * 6)}

/* Settings: the savers as cards with a small still preview. */
.sv-picks{display:grid;grid-template-columns:repeat(auto-fill,minmax(150px,1fr));gap:12px;padding:4px 0 8px}
.sv-pick{display:flex;flex-direction:column;gap:6px;padding:8px 8px 12px;border-radius:16px;border:1.5px solid var(--line);background:var(--track);color:var(--ink);text-align:left;cursor:pointer}
.sv-pick[aria-pressed=true]{border-color:var(--accent);background:rgba(var(--glow),.14)}
.sv-pick b{font-size:15px;padding:0 4px}.sv-pick small{font-size:12.5px;color:var(--ink2);padding:0 4px;line-height:1.3}
.sv-thumb{height:78px;border-radius:10px;overflow:hidden;position:relative}
.sv-thumb.clock{background:#000;color:#ff9f5a;display:grid;place-items:center;font-size:30px;font-weight:200;letter-spacing:-.04em}
.sv-thumb.fruit{background:radial-gradient(circle at 15% 10%,#ff8f6b,transparent 60%),radial-gradient(circle at 90% 100%,#cf5a92,transparent 60%),radial-gradient(circle at 60% 60%,#6a4fd0,transparent 55%),#1c1426;color:#fff;display:flex;align-items:flex-end;padding:8px 10px;font-size:28px;font-weight:200}
.sv-thumb.broker{background:#0d1520;display:flex;align-items:center;justify-content:center;gap:10px;font-size:26px;font-weight:800;line-height:.85}
.sv-thumb.broker span{display:flex;flex-direction:column;color:#a9c8ff}.sv-thumb.broker span i{font-style:normal;color:#dbe6ff}
.sv-thumb.broker em{width:38px;height:38px;border-radius:50%;background:#ffb4a2}
.sv-thumb.pixel{background:linear-gradient(#4fa7ea,#b8e0f7 62%,#5ea85a 62%,#4f9c3e 80%,#8b5d3b 80%)}
.sv-thumb.pixel{display:flex;justify-content:center;padding-top:8px}.sv-thumb.pixel b{font:800 22px/1 ui-monospace,monospace;color:#fff;text-shadow:2px 2px 0 #1d2d5a;letter-spacing:.06em}
.sv-prev{margin-left:auto}
.sv-thumb.none{background:repeating-linear-gradient(135deg,var(--track),var(--track) 8px,transparent 8px,transparent 16px);border:1.5px dashed var(--line)}
.sv-thumb.custom{background:linear-gradient(135deg,#3b5875,#c98b6a 60%,#2b2230);display:flex;align-items:flex-end;padding:8px 10px}
.sv-thumb.custom b{font-size:28px;font-weight:300;color:#fff;text-shadow:0 1px 6px rgba(0,0,0,.5)}
.set-title:has(.sv-prev),.set-h:has(.sv-prev){display:flex;align-items:center;gap:12px}
.set-title .sv-prev{font-size:14px;letter-spacing:0}
.sv-swatches{display:flex;gap:10px;flex-wrap:wrap}
.sv-swatches button{width:34px;height:34px;border-radius:50%;border:2px solid transparent;background:none;padding:3px;cursor:pointer}
.sv-swatches button i{display:block;width:100%;height:100%;border-radius:50%;background:var(--sw);box-shadow:inset 0 0 0 1px rgba(0,0,0,.25)}
.sv-swatches button[aria-pressed=true]{border-color:var(--accent)}
.sv-rule{display:flex;flex-wrap:wrap;align-items:center;gap:10px 12px}
.sv-rule .field{min-width:0}.sv-rule>select.field{flex:1 1 150px}
.sv-rule .ck-when{flex:1;min-width:130px;display:flex;align-items:center;gap:8px}
.sv-rule .ck-when .field{flex:1}
`;

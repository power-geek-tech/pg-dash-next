// The Synthwave theme (Settings → Appearance → Theme): neon at dusk. Dark glass cards edged in cyan over the scene synthwave-scene.js
// draws, chrome titles, and pink for what's on or chosen. Like the other themes it only repaints: sizes and layouts are the shared
// ones. Glows are plain shadows, drawn once; nothing is blurred. The grid is the only thing that moves.
const WAVE = '.pg[data-skin=synthwave]';

export const SYNTHWAVE_CSS = `
${WAVE}{
  --sw-cyan:#4fe9f5;--sw-pink:#ff4fa5;--sw-edge:rgba(5,217,232,.42);--sw-panel:#1b0a38;
  --r-xl:20px;--r-lg:16px;--r-md:14px;--r-sm:11px;
  --ink:#fdf0ff;--ink2:#dcc3f2;--ink3:#b596d6;
  --glass:rgba(24,6,52,.91);--glass-hi:#ff4fa5;--glass-solid:var(--sw-panel);
  --stroke:rgba(181,150,214,.26);--stroke-hi:rgba(5,217,232,.5);
  --sheen:0 0 0 transparent;--shadow:0 0 14px rgba(5,217,232,.2);
  --tile:rgba(190,140,255,.11);--tile-press:rgba(190,140,255,.22);--track:rgba(190,140,255,.19);
  --accent:#ff4fa5;--accent-ink:#1d0024;--glow:255,79,165;
  --good:#5df2b0;--warn:#ffd05c;--bad:#ff5c6c;--cool:#4fc8ff;--heat:#ff9558;
  --scrim:rgba(10,0,28,.78);
  --amb-base:#12002b;
}
${WAVE} .ambient{inset:0}
${WAVE} .scene{position:absolute;left:0;top:0;width:100%;height:100%;display:block}
${WAVE} .scene.grid{top:auto;bottom:0;height:auto}
${WAVE} :is(.blob,.grain,.bigplayer .bg){display:none}
${WAVE} :is(.scrim,.sheet,.toast,.live){backdrop-filter:none;-webkit-backdrop-filter:none}
${WAVE}[data-motion] .scrim{background:var(--scrim)}

/* ── titles: chrome letters for pages, cyan for cards ── */
${WAVE} :is(.page-h h1,.set-title,.ph-greet,.setup h1,.room-h h2,.sheet-h h2,.bigplayer h2,.sec-hero h2){font-weight:800;font-style:italic;text-transform:uppercase;letter-spacing:.01em;padding-right:.12em;background:linear-gradient(180deg,#fff 8%,#ffe0f5 44%,#ff7fcb 56%,#c48bff 96%);-webkit-background-clip:text;background-clip:text;color:transparent}
${WAVE} .ph-greet{--gw:.72}
${WAVE} :is(.card-h h3,.floor-h h2,.hs-room h3){color:var(--sw-cyan);font-weight:700;letter-spacing:.02em}
${WAVE} :is(.sect-t,.eyebrow,.hm-h,.rt-floor,.day h4){color:var(--sw-pink)}
${WAVE} .clock{color:var(--sw-cyan);font-weight:300;text-shadow:0 0 18px rgba(5,217,232,.55)}
${WAVE} .clock small{text-shadow:none}
/* text straight on the scene gets a dark halo */
${WAVE} :is(.page-h .sub,.syncnote,.floor-h,.ph-hi>span,.navbtn){text-shadow:0 0 6px #12002b,0 1px 2px #12002b}
${WAVE} .syncnote,${WAVE} .floor-h span{color:var(--ink2)}

/* ── cards and panels: dark glass in a neon edge ── */
${WAVE} .card,${WAVE} .rc{border-color:var(--sw-edge)}
${WAVE} .rc{background:var(--glass);box-shadow:none}
${WAVE} .rc.lit{border-color:rgba(var(--glow),.75);box-shadow:0 0 12px rgba(var(--glow),.3)}
${WAVE} .rc.lit::before{opacity:.5}
${WAVE} .card.roomcard{border-color:rgba(var(--glow),.6);box-shadow:0 0 16px rgba(var(--glow),.26)}
${WAVE} .card.tstat.running-heat{border-color:var(--heat);box-shadow:0 0 16px rgba(255,149,88,.35)}
${WAVE} .card.tstat.running-cool{border-color:var(--cool);box-shadow:0 0 16px rgba(79,200,255,.35)}
${WAVE} #sheet-root .sheet{background:var(--sw-panel);border:1.5px solid var(--sw-cyan);border-radius:22px;box-shadow:0 0 30px rgba(var(--glow),.4)}
${WAVE}[data-layout=phone] #sheet-root .sheet{border-radius:24px 24px 0 0;border-bottom:0}
${WAVE} .arrange-bar{border-color:var(--sw-cyan);box-shadow:0 0 18px rgba(5,217,232,.35)}

/* ── navigation: its own dark strip, so the horizon and grid don't run through the labels ── */
${WAVE} .rail{background:rgba(18,0,43,.82);box-shadow:1px 0 0 rgba(5,217,232,.28)}
${WAVE}[data-dock=right] .rail{box-shadow:-1px 0 0 rgba(5,217,232,.28)}
${WAVE} .navbtn{color:var(--ink2)}
${WAVE} .navbtn[aria-current=page]{color:#fff}
${WAVE} .navbtn[aria-current=page] .pill{background:var(--accent);color:var(--accent-ink);box-shadow:0 0 16px rgba(var(--glow),.65)}
${WAVE} .navbtn.bell.alerting{color:#ff8d98}
${WAVE} .navbtn.bell.alerting .pill{background:rgba(255,92,108,.24);color:#ff8d98}
${WAVE} .navbtn.bell.alerting[aria-current=page] .pill{background:var(--bad);color:#1d0024}
${WAVE} .navbtn .dot{box-shadow:0 0 0 2px #12002b}
${WAVE} .logo{background:var(--sw-panel);border-color:var(--sw-cyan);color:var(--sw-cyan);box-shadow:0 0 12px rgba(5,217,232,.35)}
${WAVE} .tk-pg{color:var(--sw-cyan)}
${WAVE}[data-bar] .rail{background:var(--sw-panel);border-color:var(--sw-cyan);box-shadow:0 0 16px rgba(5,217,232,.3)}

/* ── buttons: cyan outlines; pink and lit when on or chosen ── */
${WAVE} :is(.chip,.btn,.iconbtn){border-color:var(--sw-edge);background:rgba(5,217,232,.1)}
${WAVE} :is(.chip,.btn,.iconbtn):active{background:rgba(5,217,232,.28)}
${WAVE} :is(.chip.accent,.chip.on,.chip.tog.on,.chip[aria-pressed=true],.btn.primary,.rscenes .chip.on,.kids .chip.on){background:var(--sw-pink);border-color:transparent;color:var(--accent-ink);box-shadow:0 0 14px rgba(var(--glow),.5);--accent:#1d0024;--ink:#1d0024;--ink2:#3d0a38;--ink3:#3d0a38}
${WAVE} .hs-pick[aria-pressed=true] svg.i{color:inherit}
${WAVE} .btn.danger{background:rgba(255,92,108,.18);border-color:var(--bad);color:#ff8d98}
${WAVE} .hero-alert.chip{border-color:var(--warn)}
${WAVE} .playbtn{background:var(--accent);color:var(--accent-ink);box-shadow:0 0 16px rgba(var(--glow),.55)}
${WAVE} .seg button[aria-pressed=true]{background:var(--accent);color:var(--accent-ink);box-shadow:0 0 10px rgba(var(--glow),.45)}
${WAVE} .switch.on{box-shadow:0 0 12px rgba(var(--glow),.5)}
${WAVE} .month button.today{box-shadow:0 0 12px rgba(var(--glow),.55)}

/* ── devices and shortcuts: what's on glows in its own color ── */
${WAVE} .tile.on{border-color:rgba(var(--tglow,var(--glow)),.85);box-shadow:0 0 12px rgba(var(--tglow,var(--glow)),.35)}
${WAVE} .tile .fill{background:linear-gradient(90deg,rgba(var(--tglow,var(--glow)),.2),rgba(var(--tglow,var(--glow)),.5))}
${WAVE} .tile.on .ic{color:#1d0024}
${WAVE} .tile.on small{color:var(--ink)}
${WAVE} .sc.on{background:rgba(var(--glow),.26);border-color:var(--accent);box-shadow:0 0 12px rgba(var(--glow),.4)}
${WAVE} .hslider i{background:linear-gradient(90deg,#b06bff,var(--accent));opacity:1}
${WAVE} :is(.np .vrow,.player .vrow,.gpick .vrow,.scrub) .hslider::after{background:#fff;box-shadow:0 0 8px var(--accent)}
${WAVE} .prog i{background:var(--sw-cyan)}
${WAVE} .shield{box-shadow:none}
${WAVE} .art{box-shadow:none}
${WAVE} .av i{border-color:#1b0a38}
${WAVE} .dial .big{color:#fff;text-shadow:0 0 16px rgba(5,217,232,.5)}
${WAVE} .toast{background:var(--sw-panel);border-color:var(--accent);box-shadow:0 0 18px rgba(var(--glow),.45)}

/* ── Clock Mode: black, no scene. The time in pink neon over a thin horizon, which moves with it ── */
${WAVE} .clockm{color:#f0b6dd}
${WAVE} .ck-time{color:var(--sw-pink);font-weight:300;text-shadow:0 0 .12em rgba(255,79,165,.5)}
${WAVE} .ck-sub::before{content:"";flex:0 0 100%;height:3px;margin-bottom:10px;border-radius:2px;background:linear-gradient(90deg,transparent,#ff4fa5 30%,#ff9558 50%,#ff4fa5 70%,transparent)}
${WAVE} .ck-ctl button{border-color:rgba(255,79,165,.5);background:#24082c;color:#ffb3d9}
${WAVE} .ck-ctl button.on{background:#5c1546;border-color:#ff4fa5}
${WAVE} .ck-ctl button:active{background:#47103a}
${WAVE} .ck-ctl .ck-exit{background:#ff4fa5;color:#1d0024}
${WAVE}[data-clock] .toast{background:#24082c;color:#ffb3d9;border-color:rgba(255,79,165,.5);box-shadow:none}
${WAVE}[data-clock] .toast svg.i{color:#ff4fa5}
`;

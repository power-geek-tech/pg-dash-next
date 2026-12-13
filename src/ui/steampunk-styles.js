// The Steampunk theme (Settings → Appearance → Theme): brass, leather and walnut by gaslight. Riveted leather cards in brass frames,
// polished brass for what's on or chosen, lamps behind portholes, and gears turning slowly behind it all. Like the other themes it
// only repaints: sizes and layouts are the shared ones. The gears are Flat's three wallpaper elements with a drawing in place of a
// color, stopped by the same settings: Background motion, Animations, reduced motion, and open panels.
// The serif is the device's own; nothing is downloaded or blurred.
const STEAM = '.pg[data-skin=steampunk]';

/**
 * A gear as an SVG data address, with a tooth pointing right. Gears drawn with the same size per tooth mesh: a gear of `n`
 * teeth is n + 2 units across, and two of them turn together with their centers (n1 + n2) / 2 units apart.
 */
export function gearImage(n, spokes) {
  const pt = (r, a) => `${(r * Math.cos(a)).toFixed(2)} ${(r * Math.sin(a)).toFixed(2)}`, step = 2 * Math.PI / n, R = n / 2;
  const teeth = Array.from({length: n}, (_, i) => [[R - .95, -.31], [R + .8, -.17], [R + .8, .17], [R - .95, .31]].map(([r, a]) => pt(r, (i + a) * step))).flat();
  const hub = Math.max(1, R * .26), rim = R - 2.1, gap = .13;
  const holes = Array.from({length: spokes}, (_, i) => { const a0 = i * 2 * Math.PI / spokes, a1 = (i + 1) * 2 * Math.PI / spokes, gi = gap * R / hub * .5, go = gap * .6;
    return `M${pt(hub + .5, a0 + gi)}A${(hub + .5).toFixed(2)} ${(hub + .5).toFixed(2)} 0 0 1 ${pt(hub + .5, a1 - gi)}L${pt(rim, a1 - go)}A${rim.toFixed(2)} ${rim.toFixed(2)} 0 0 0 ${pt(rim, a0 + go)}Z`; }).join('');
  const eye = (hub * .5).toFixed(2), half = R + 1;
  const svg = `<svg xmlns='http://www.w3.org/2000/svg' viewBox='${-half} ${-half} ${2 * half} ${2 * half}'><path fill='#c9a13b' fill-opacity='.13' stroke='#d9b356' stroke-opacity='.42' stroke-width='.12' fill-rule='evenodd' d='M${teeth.join('L')}Z${holes}M${eye} 0A${eye} ${eye} 0 1 0 -${eye} 0A${eye} ${eye} 0 1 0 ${eye} 0Z'/></svg>`;
  return `url("data:image/svg+xml,${svg.replace(/</g, '%3C').replace(/>/g, '%3E').replace(/#/g, '%23')}")`;
}

const rivet = (x, y) => `radial-gradient(circle,#f6dd94 0,#b48c32 1.6px,#5d4310 2.8px,rgba(93,67,16,0) 3.6px) ${x} 5px ${y} 5px/9px 9px no-repeat`;
const RIVETS = [['left', 'top'], ['right', 'top'], ['left', 'bottom'], ['right', 'bottom']].map(([x, y]) => rivet(x, y)).join(',');
const BRASS_ON = ':is(.chip.accent,.chip.on,.chip.tog.on,.chip[aria-pressed=true],.btn.primary,.rscenes .chip.on,.kids .chip.on)';

export const STEAMPUNK_CSS = `
${STEAM}{
  --sp-serif:Georgia,"Noto Serif","Droid Serif",serif;
  --sp-brass:linear-gradient(180deg,#f6df9a 0%,#d6b04c 32%,#a88029 70%,#c9a244 100%);
  --sp-leather:linear-gradient(160deg,rgba(62,41,26,.9),rgba(34,22,13,.92));--sp-panel:#2a1b11;--sp-edge:#a9853a;
  --r-xl:14px;--r-lg:11px;--r-md:9px;--r-sm:7px;
  --ink:#f5e8ca;--ink2:#d6c19a;--ink3:#b39b70;
  --glass:rgba(40,26,16,.92);--glass-hi:#d6b04c;--glass-solid:var(--sp-panel);
  --stroke:rgba(201,161,59,.3);--stroke-hi:rgba(217,179,86,.6);
  --sheen:inset 0 0 0 1px #2a1a0c;--shadow:0 5px 14px rgba(0,0,0,.45);
  --tile:rgba(14,8,4,.42);--tile-press:rgba(217,179,86,.2);--track:rgba(217,179,86,.18);
  --accent:#eab04d;--accent-ink:#2b1a08;--glow:234,176,77;
  --good:#a9cc7f;--warn:#f5c04f;--bad:#f07a58;--cool:#9ccbd9;--heat:#f39a55;
  --scrim:rgba(12,7,3,.78);
  --amb-base:#22150c;
  font-variant-numeric:lining-nums;
}
${STEAM} :is(.scrim,.sheet,.toast,.live){backdrop-filter:none;-webkit-backdrop-filter:none}
${STEAM}[data-motion] .scrim{background:var(--scrim)}

/* ── walnut, and three gears: a large one at the top right, and two that mesh at the bottom left ── */
${STEAM} .ambient{inset:0}
${STEAM} .ambient .base{background:repeating-linear-gradient(93deg,rgba(0,0,0,.13) 0 2px,transparent 2px 11px),repeating-linear-gradient(87deg,rgba(255,220,160,.035) 0 1px,transparent 1px 17px),linear-gradient(150deg,#4a2f1c,#2c1b10 55%,#1a100a)}
${STEAM} :is(.grain,.bigplayer .bg){display:none}
${STEAM} .blob{border-radius:0;filter:none;opacity:1;mix-blend-mode:normal;background:none center/100% 100% no-repeat;transition:none;animation:gear 240s linear infinite}
${STEAM} .b1{width:546px;height:546px;left:auto;right:-200px;top:-220px;background-image:${gearImage(24, 6)}}
${STEAM} .b2{width:378px;height:378px;left:-140px;right:auto;top:auto;bottom:-150px;background-image:${gearImage(16, 5)};animation-duration:160s}
${STEAM} .b3{width:252px;height:252px;left:116px;bottom:106px;background-image:${gearImage(10, 4)};transform:rotate(9deg);animation:gear-back 100s linear infinite}
/* the shared rules that stop the wallpaper, again: the animations above would otherwise win over them */
${STEAM}:is([data-motion=still],[data-motion=off],[data-motion=static]) .blob{animation:none}
${STEAM}:is([data-motion=lite],[data-sheet],[data-clock]) .blob{animation-play-state:paused}
@keyframes gear{to{transform:rotate(360deg)}}
@keyframes gear-back{from{transform:rotate(9deg)}to{transform:rotate(-351deg)}}

/* ── type: the device's serif for titles, names and figures ── */
${STEAM} :is(.page-h h1,.set-title,.card-h h3,.room-h h2,.floor-h h2,.sheet-h h2,.sec-hero h2,.bigplayer h2,.hs-room h3,.ph-hi h1,.setup h1,.clock,.greet,.logo b,.ck-time,.dial .big,.wxbig .wt){font-family:var(--sp-serif)}
${STEAM} :is(.page-h h1,.set-title,.card-h h3,.room-h h2,.floor-h h2,.sheet-h h2,.sec-hero h2,.bigplayer h2,.hs-room h3,.ph-hi h1,.setup h1){color:#f3d68a;font-weight:600;letter-spacing:0;text-shadow:0 1px 0 #1a0f06}
${STEAM} .card-h h3{font-size:16px}
${STEAM} .clock{color:#f3d68a;font-weight:400;letter-spacing:-.03em;text-shadow:0 2px 0 #1a0f06}
${STEAM} :is(.sect-t,.eyebrow,.hm-h,.rt-floor,.day h4){color:#d9b356}

/* ── cards and panels: leather in a brass frame, riveted at the corners ── */
${STEAM} .card{background:${RIVETS},var(--sp-leather);border:2px solid var(--sp-edge)}
${STEAM} .card.tstat.running-heat{border-color:var(--heat);box-shadow:0 0 14px rgba(243,154,85,.35)}
${STEAM} .card.tstat.running-cool{border-color:var(--cool);box-shadow:0 0 14px rgba(156,203,217,.35)}
${STEAM} #sheet-root .sheet{background:${RIVETS},var(--sp-panel);border:3px solid #c9a244;border-radius:16px;box-shadow:inset 0 0 0 1px #1a0f06,0 20px 50px rgba(0,0,0,.6)}
${STEAM}[data-layout=phone] #sheet-root .sheet{border-radius:20px 20px 0 0;border-bottom:0}
${STEAM} .arrange-bar{border:2px solid #c9a244;border-radius:14px}
${STEAM} .rc{background:var(--sp-leather);border:1.5px solid rgba(169,133,58,.65);box-shadow:none}
${STEAM} .rc.lit{border-color:#e9c66a}

/* text straight on the gears gets a dark halo */
${STEAM} :is(.page-h .sub,.syncnote,.floor-h span,.ph-hi span){color:var(--ink2);text-shadow:0 0 5px #22150c,0 0 3px #22150c,0 1px 2px #22150c}

/* ── navigation: its own strip of dark leather, so the gears don't run through the labels ── */
${STEAM} .rail{background:rgba(26,16,10,.8);box-shadow:1px 0 0 rgba(169,133,58,.5)}
${STEAM} .navbtn{color:#cdb27a}
${STEAM} .navbtn .pill{border-radius:10px}
${STEAM} .navbtn[aria-current=page]{color:#f8e6b4}
${STEAM} .navbtn[aria-current=page] .pill{background:var(--sp-brass);color:#2b1a08;box-shadow:0 0 12px rgba(var(--glow),.4)}
${STEAM} .navbtn.bell.alerting{color:#ff9d80}
${STEAM} .navbtn.bell.alerting .pill{background:rgba(190,60,30,.4);color:#ffb39c}
${STEAM} .navbtn .dot{box-shadow:0 0 0 2px #22150c}
${STEAM} .logo{border-radius:50%;background:radial-gradient(circle,#2a1b10 0 56%,#5e4410 58%,#f3d68a 66%,#b08a2c 82%,#5e4410 100%);border:0;color:#f3d68a;box-shadow:none}
${STEAM} .logo b{border:0;font-size:13px}
${STEAM}[data-layout=portrait] .rail .logo{background:radial-gradient(circle,#2a1b10 0 56%,#5e4410 58%,#f3d68a 66%,#b08a2c 82%,#5e4410 100%)}
${STEAM}:is([data-layout=portrait],[data-layout=phone]) .rail{background:var(--sp-panel);border:2px solid var(--sp-edge);border-radius:16px}

/* ── buttons: dark plates in brass; polished brass when on or chosen ── */
${STEAM} :is(.chip,.btn){border-radius:9px;background:#2a1b10;border:1.5px solid var(--sp-edge);color:#eed49a}
${STEAM} .iconbtn{background:#2a1b10;border:1.5px solid var(--sp-edge);color:#eed49a}
${STEAM} :is(.chip,.btn,.iconbtn):active{background:#4a3118}
${STEAM} ${BRASS_ON}{background:var(--sp-brass);border-color:#6e5214;color:#2b1a08;box-shadow:0 0 10px rgba(var(--glow),.35);--accent:#2b1a08;--ink:#2b1a08;--ink2:#4a3010;--ink3:#4a3010}
${STEAM} .hs-pick[aria-pressed=true] svg.i{color:inherit}
${STEAM} .btn.danger{background:#5a2414;border-color:#c4593a;color:#ffd0bf}
${STEAM} .hero-alert.chip{color:var(--warn)}
${STEAM} .ph-bell{background:#5a2414;border-color:#c4593a;color:#ffd0bf}
${STEAM} .playbtn{background:var(--sp-brass);color:#2b1a08;border:1.5px solid #6e5214}
${STEAM} .seg{border-radius:11px;background:#140c06;box-shadow:inset 0 0 0 1px #6e5620}
${STEAM} .seg button{border-radius:8px}
${STEAM} .seg button[aria-pressed=true]{background:var(--sp-brass);color:#2b1a08;box-shadow:none}
${STEAM} .switch{background:#140c06;border-color:#6e5620}
${STEAM} .switch.on{background:#8a6420;border-color:#d9b356}
${STEAM} .switch i{background:var(--sp-brass)}
${STEAM} .vmic.mic-on{background:#2f3a1c;border-color:var(--good);color:var(--good)}
${STEAM} .vmic.mic-off{background:#5a2414;border-color:#c4593a;color:#ffb39c}

/* ── devices and shortcuts: each a lamp behind a porthole ── */
${STEAM} :is(.tile,.sc){border:1.5px solid rgba(169,133,58,.5)}
${STEAM} :is(.tile,.sc,.rc) .ic,${STEAM} .rc .ric{background:radial-gradient(circle at 40% 35%,#3d2b1c,#150d07);box-shadow:inset 0 0 0 2px #8f702c;color:#dcc08a}
${STEAM} .tile.on{border-color:#e9c66a}
${STEAM} .tile .fill{background:linear-gradient(90deg,rgba(var(--tglow,var(--glow)),.16),rgba(var(--tglow,var(--glow)),.42))}
${STEAM} .tile.on .ic{background:radial-gradient(circle,#fff3cf 0,rgb(var(--tglow,var(--glow))) 85%);box-shadow:inset 0 0 0 2px #e9c66a,0 0 12px rgba(var(--tglow,var(--glow)),.5);color:#2b1a08}
${STEAM} .tile.on small{color:var(--ink)}
${STEAM} .tile.on .cbtn{background:#2a1b10;color:#eed49a}
${STEAM} .sc.on{background:rgba(var(--glow),.24);border-color:#e9c66a}
${STEAM} .sc.on .ic,${STEAM} .rc.lit .ric{background:var(--sp-brass);box-shadow:none;color:#2b1a08}
${STEAM} .sc.add{border-style:dashed}
${STEAM} :is(.hslider,.vslider){background:#140c06;box-shadow:inset 0 0 0 1px #6e5620}
${STEAM} .hslider i{background:var(--sp-brass);opacity:1}
${STEAM} :is(.np .vrow,.player .vrow,.gpick .vrow,.scrub) .hslider{background:none;box-shadow:none}
${STEAM} :is(.np .vrow,.player .vrow,.gpick .vrow,.scrub) .hslider::after{background:#f0cf7c}
${STEAM} .prog i{background:#e2bd62}
${STEAM} .field{background-color:#1a100a}
${STEAM} :is(.shield,.art){box-shadow:none}
${STEAM} .av i{border-color:#2a1b11}
${STEAM} .month button.today{background:var(--sp-brass)}
/* the thermostat's dial: a gauge, ticked all along, with brass knobs */
${STEAM} .dial path{stroke-linecap:butt;stroke-dasharray:3 2.2}
${STEAM} .dial circle[r="13"]{fill:#e2bd62}
${STEAM} .dial .big{color:#f8e6b4}
${STEAM} .toast{background:#efe0bb;border:2px solid var(--sp-edge);border-radius:12px;color:#2b1a08}
${STEAM} .toast svg.i{color:#7a4e10}
${STEAM} .toast button{background:#3a2616;color:#f3d68a;border-radius:8px}
${STEAM}[data-layout=phone] .card{border-radius:14px;padding:15px}
/* small screens: no room for rivets beside the text */
${STEAM}:is([data-layout=mini],[data-layout=compact]) .card{background:var(--sp-leather);border-width:1.5px}

/* ── Clock Mode: black, with the time in brass over an engraved rule, which moves with it ── */
${STEAM} .clockm{color:#dcb978}
${STEAM} .ck-time{color:#e9bf62;font-weight:400;letter-spacing:-.03em}
${STEAM} .ck-sub::before{content:"";flex:0 0 100%;height:5px;margin-bottom:10px;border-top:2px solid #b08a2c;border-bottom:1px solid #6e5214}
${STEAM} .ck-ctl button{border-radius:11px;border:1.5px solid #8f702c;background:#20140b;color:#eed49a}
${STEAM} .ck-ctl button.on{background:#5a4014;border-color:#e9c66a}
${STEAM} .ck-ctl button:active{background:#4a3118}
${STEAM} .ck-ctl .ck-exit{background:var(--sp-brass);border-color:#6e5214;color:#2b1a08}
${STEAM}[data-clock] .toast{background:#20140b;color:#eed49a;border-color:#8f702c;box-shadow:none}
${STEAM}[data-clock] .toast svg.i{color:#e9bf62}
`;

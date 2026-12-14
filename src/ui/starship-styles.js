// The Starship theme (Settings → Appearance → Theme): the consoles of a television starship. Flat blocks of orange, lilac and
// blue on black, cards held in an elbow of color, a column of colored navigation blocks, and condensed capitals for titles and buttons.
// It only repaints: sizes, layouts and controls stay the shared ones, and most of it is the shared variables with new values.
// Nothing here is animated, blurred or downloaded (the condensed font is the device's own), so it's lighter to draw than Flat.
// Every rule starts with .pg[data-skin=starship], so the Flat theme is untouched. It has one mode, dark: index.js sets data-theme.
const SHIP = '.pg[data-skin=starship]';

export const STARSHIP_CSS = `
${SHIP}{
  --font:"Roboto Condensed","sans-serif-condensed","Avenir Next Condensed","HelveticaNeue-CondensedBold","Open Sans Condensed","Arial Narrow",Roboto,system-ui,sans-serif;
  --lc-orange:#ff9900;--lc-peach:#ffcc99;--lc-lilac:#cc99cc;--lc-blue:#9999cc;--lc-red:#ff6655;--lc-dim:#3d3d55;
  --r-xl:28px;--r-lg:8px;--r-md:6px;--r-sm:5px;
  --ink:#ffe3c7;--ink2:#c6c6e6;--ink3:#9c9ccb;
  --glass:#000;--glass-hi:#ff9900;--glass-solid:#101018;
  --stroke:#2b2b3d;--stroke-hi:#5c5c85;--sheen:0 0 0 transparent;--shadow:0 0 0 transparent;
  --tile:#181822;--tile-press:#2b2b3d;--track:#2b2b3d;
  --accent:#ff9900;--accent-ink:#000;--glow:255,153,0;
  --good:#8fd6a0;--warn:#ffcc66;--bad:#ff6655;--cool:#99ccff;--heat:#ff9966;
  --scrim:rgba(0,0,0,.82);
  --amb-base:#000;
  letter-spacing:.01em;
}
/* nothing behind the cards, so there's no wallpaper to draw */
${SHIP} :is(.blob,.grain,.bigplayer .bg){display:none}
${SHIP} :is(.scrim,.sheet,.toast,.live){backdrop-filter:none;-webkit-backdrop-filter:none}
${SHIP}[data-motion] .scrim{background:var(--scrim)}

/* ── capitals: titles, labels and buttons. Names of things, status lines and explanations keep their case, to stay easy to read ── */
${SHIP} :is(.page-h h1,.set-title,.card-h h3,.room-h h2,.floor-h h2,.sheet-h h2,.sec-hero h2,.bigplayer h2,.hs-room h3,.ph-hi h1,.setup h1,.navbtn,.chip,.btn,.seg button,.sect-t,.eyebrow,.hm-h,.greet,.arrange-bar b){text-transform:uppercase;letter-spacing:.03em}
${SHIP} :is(.page-h h1,.set-title,.card-h h3,.room-h h2,.floor-h h2,.sheet-h h2,.sec-hero h2,.bigplayer h2,.hs-room h3,.ph-hi h1,.setup h1){color:var(--lc-orange);font-weight:700}
${SHIP} :is(.sect-t,.eyebrow,.hm-h,.rt-floor,.day h4){color:var(--lc-lilac)}
${SHIP} .clock{color:var(--lc-peach);font-weight:400;letter-spacing:-.02em}
/* beside a page's title, a bar of colors with round ends */
${SHIP} .page-h{align-items:center}
${SHIP} .page-h::after{content:"";order:1;flex:1 1 40px;min-width:40px;height:14px;border-radius:7px;background:linear-gradient(90deg,var(--lc-lilac) 0 24%,#000 24% 25%,var(--lc-orange) 25% 60%,#000 60% 61%,var(--lc-blue) 61% 86%,#000 86% 87%,var(--lc-peach) 87%)}
${SHIP} .page-h .sub{padding-bottom:0}
${SHIP} .page-h :is(.end,.syncnote){order:2;margin-left:0}

/* ── cards and panels: an elbow of color round the top left ── */
${SHIP} .card{border:0 solid var(--lc-lilac);border-top-width:7px;border-left-width:12px;border-radius:26px 0 0 6px}
${SHIP} :is(.col,.pcol,.grid,.set-col,.climate,.media,.security,.cal,.tasks,.phone-home)>.card:nth-child(3n+2){border-color:var(--lc-blue)}
${SHIP} :is(.col,.pcol,.grid,.set-col,.climate,.media,.security,.cal,.tasks,.phone-home)>.card:nth-child(3n){border-color:var(--lc-peach)}
${SHIP} .card.roomcard{border-color:var(--lc-orange)}
/* a thermostat's elbow says what the equipment is doing */
${SHIP} .card.tstat{border-color:var(--lc-blue)}
${SHIP} .card.tstat.running-heat{border-color:var(--heat);background-image:none}
${SHIP} .card.tstat.running-cool{border-color:var(--cool);background-image:none}
${SHIP} #sheet-root .sheet{background:#000;border:0 solid var(--lc-lilac);border-top-width:8px;border-left-width:16px;border-radius:32px 0 0 8px;box-shadow:0 0 0 1px var(--stroke)}
${SHIP} .arrange-bar{background:#000;border:2px solid var(--lc-orange)}

/* ── navigation: a column (or, upright, a row) of colored blocks ── */
${SHIP} .rail{gap:4px}
${SHIP} .navbtn{width:78px;border-radius:4px;background:var(--lc-blue);color:#000;font-weight:700;letter-spacing:.02em}
${SHIP} .navbtn:nth-child(odd){background:var(--lc-lilac)}
${SHIP} .navbtn .pill,${SHIP} .navbtn[aria-current=page] .pill,${SHIP} .navbtn.bell.alerting .pill{background:none;color:#000}
${SHIP} .navbtn[aria-current=page]{background:var(--lc-orange);color:#000}
${SHIP} .navbtn.bell.alerting{background:var(--lc-red);color:#000}
${SHIP} .navbtn.bell.alerting[aria-current=page]{box-shadow:inset 0 0 0 4px var(--lc-orange)}
${SHIP} .navbtn .dot{background:#c1121f;box-shadow:0 0 0 2px #000}
${SHIP} .logo,${SHIP} .rail .logo{width:78px;border:0;border-radius:26px 4px 4px 4px;margin-bottom:0;background:var(--lc-peach);color:#000;box-shadow:none}
${SHIP} .rail .navbtn:last-child{border-radius:4px 4px 4px 26px}
${SHIP} .rail .spacer{width:78px;border-radius:4px;background:var(--lc-dim)}
${SHIP}:is([data-layout=compact],[data-layout=mini]) :is(.navbtn,.logo,.rail .spacer){width:58px}
${SHIP}:is([data-layout=compact],[data-layout=mini]) .navbtn{padding:2px 0}
${SHIP}[data-layout=mini] .navbtn{flex:none}
${SHIP}[data-bar] .rail{gap:4px;padding:6px 0 0;background:#000;border:0;border-radius:0;box-shadow:0 0 0 8px #000,0 48px 0 8px #000}   /* black to the screen's edge, so the page doesn't show past the bar */
${SHIP}[data-dock=top][data-bar] .rail{box-shadow:0 0 0 8px #000,0 -48px 0 8px #000}
${SHIP}:is([data-layout=wide],[data-layout=compact],[data-layout=mini])[data-bar] .rail{padding:0;box-shadow:none}   /* a row of its own: nothing shows past it */
${SHIP}:is([data-layout=wide],[data-layout=compact],[data-layout=mini])[data-bar] .navbtn{max-width:none}
${SHIP}[data-dock=right] .rail .logo{border-radius:4px 26px 4px 4px}
${SHIP}[data-dock=right] .rail .navbtn:last-child{border-radius:4px 4px 26px 4px}
${SHIP}[data-layout=phone]:not([data-bar]) .navbtn{width:60px}
${SHIP}[data-bar] .navbtn{width:auto;letter-spacing:0}
${SHIP}[data-layout=portrait][data-bar] .navbtn{font-size:10.5px}
${SHIP}[data-layout=portrait][data-bar] .navbtn:last-child{padding-right:5px}
${SHIP}[data-bar] .rail>:first-child{border-radius:26px 4px 4px 26px}
${SHIP}[data-bar] .rail>.navbtn:last-child{border-radius:4px 26px 26px 4px}
${SHIP}[data-bar] .rail .logo{width:58px;height:auto;align-self:stretch;margin:0}

/* ── buttons: pills of flat color, orange when on or chosen ── */
${SHIP} :is(.chip,.btn){background:var(--lc-blue);border-color:transparent;color:#000;font-weight:700;--ink:#000;--ink2:#000;--ink3:#26263a;--accent:#000}
${SHIP} :is(.chip.accent,.chip.on,.chip.tog.on,.chip[aria-pressed=true],.btn.primary,.rscenes .chip.on,.kids .chip.on){background:var(--lc-orange);border-color:transparent;color:#000}
${SHIP} :is(.chip.tog,.hs-pick,.fx .chip,.setup .pickrooms .chip):not(.on):not([aria-pressed=true]){background:var(--track);color:#ffe3c7;--ink:#ffe3c7;--ink2:#c6c6e6;--ink3:#9c9ccb}
${SHIP} .hs-pick[aria-pressed=true] svg.i,${SHIP} .chip span{color:inherit}
${SHIP} .sheet-h .chip span{font:inherit}
${SHIP} .btn.danger{background:var(--lc-red);color:#000}
${SHIP} .hero-alert.chip{background:var(--warn);color:#000}
${SHIP} .iconbtn{border-color:transparent;background:var(--track);color:var(--lc-peach)}
${SHIP} .iconbtn:active{background:var(--lc-orange);color:#000}
${SHIP} .sheet-h .end .iconbtn{width:56px;border-radius:22px;background:var(--lc-red);color:#000}
${SHIP} .playbtn{background:var(--lc-orange);color:#000}
${SHIP} .seg{background:none;padding:0;gap:3px}
${SHIP} .seg button{border-radius:4px;background:var(--track);color:var(--ink2);font-weight:700}
${SHIP} .seg button:first-child{border-top-left-radius:17px;border-bottom-left-radius:17px}
${SHIP} .seg button:last-child{border-top-right-radius:17px;border-bottom-right-radius:17px}
${SHIP} .seg button[aria-pressed=true]{background:var(--lc-orange);color:#000;box-shadow:none}
${SHIP} .switch{background:var(--lc-dim);border-color:transparent}
${SHIP} .switch.on{background:var(--lc-orange)}
${SHIP} .switch i{background:var(--lc-peach);box-shadow:none}
${SHIP} .switch.on i{background:#000}
${SHIP} .vmic.mic-on{background:var(--good);border-color:transparent;color:#000}
${SHIP} .vmic.mic-off{background:var(--lc-red);border-color:transparent;color:#000}

/* ── devices and shortcuts: a colored cap on the left; what's on is lit ── */
${SHIP} :is(.tile,.sc,.rc){border:0;border-left:9px solid var(--lc-dim);border-radius:16px 4px 4px 16px;box-shadow:none}
${SHIP} :is(.tile,.sc,.rc) b{color:var(--ink)}
${SHIP} .rc{background:var(--tile)}
${SHIP} .rc.lit{border-left-color:var(--lc-orange)}
${SHIP} .rc.lit::before{display:none}
${SHIP} .rc.lit .ric{background:var(--lc-orange);color:#000}
${SHIP} .tile.on{border-left-color:rgb(var(--tglow,var(--glow)))}
${SHIP} .tile .fill{background:rgba(var(--tglow,var(--glow)),.36)}
${SHIP} .tile.on .ic{background:var(--lc-peach);color:#000}   /* not the light's own color: black on deep blue can't be read */
${SHIP} .tile.on small{color:var(--ink)}
${SHIP} .tile.on .cbtn{background:#000;color:var(--ink)}
${SHIP} .sc{border-left-color:var(--lc-blue)}
${SHIP} .sc:nth-child(3n+2){border-left-color:var(--lc-lilac)}
${SHIP} .sc:nth-child(3n){border-left-color:var(--lc-peach)}
${SHIP} .sc.on{background:var(--lc-orange);border-left-color:var(--lc-peach);color:#000}
${SHIP} .sc.on small{color:#000}
${SHIP} .sc.on .ic{background:#000;color:var(--lc-orange)}
${SHIP} .sc.add{border:1.5px dashed var(--stroke-hi)}
${SHIP} :is(.alert,.lockrow,.gn,.player,.pick,.bitem,.ph-row,.alarm,.cstrip,.np,.sp,.day .ev){border-color:transparent}
${SHIP} :is(.alert,.lockrow,.hs-row){border-left:6px solid var(--lc-dim)}
${SHIP} .alert.warn{border-left-color:var(--warn)}${SHIP} .alert.bad{border-left-color:var(--bad)}${SHIP} .alert.ok{border-left-color:var(--good)}
${SHIP} .lockrow.ok{border-left-color:var(--good)}${SHIP} .lockrow.bad{border-left-color:var(--warn)}
${SHIP} .lockrow.opening.open{border-left-color:var(--warn)}${SHIP} .lockrow.opening.open.bad{border-left-color:var(--bad)}
${SHIP} :is(.player.sel,.player.picked,.pick.sel){border-color:var(--lc-orange);background:#33220a}
${SHIP} :is(.hslider,.vslider){border:0;background:var(--track)}
${SHIP} .hslider i{background:var(--lc-orange);opacity:1}
${SHIP} :is(.np .vrow,.player .vrow,.gpick .vrow,.scrub) .hslider{background:none}
${SHIP} :is(.np .vrow,.player .vrow,.gpick .vrow,.scrub) .hslider::after{background:var(--lc-peach);box-shadow:none}
${SHIP} .vslider{border-radius:16px 4px 4px 16px}
${SHIP} .vslider i{background:rgb(var(--tglow,var(--glow)))}
${SHIP} .shield{box-shadow:none}
${SHIP} .av i{border-color:#000}
${SHIP}[data-layout=wide] .people{--min:32px;--gap-av:6px}
${SHIP} .art{box-shadow:none}
${SHIP} .month button{border-radius:6px}
/* the thermostat's dial: a ring of blocks */
${SHIP} .dial path{stroke-linecap:butt;stroke-dasharray:10 2.4}
${SHIP} .dial circle[r="13"]{fill:#000}

/* ── toasts ── */
${SHIP} .toast{background:var(--lc-orange);border-color:transparent;color:#000;font-weight:700;box-shadow:0 0 0 4px #000}
${SHIP} .toast svg.i{color:#000}
${SHIP} .toast button{background:#000;color:var(--lc-orange)}

/* ── phones: the same, with slimmer elbows; panels still rise from the bottom edge ── */
${SHIP}[data-layout=phone] .card{border-top-width:6px;border-left-width:9px;border-radius:22px 0 0 6px;padding-left:13px}
${SHIP}[data-layout=phone] #sheet-root .sheet{border-left-width:10px;border-radius:28px 0 0 0}
${SHIP}[data-layout=phone] .ltabs button{padding:0 9px}
${SHIP}[data-layout=mini] .card{border-top-width:4px;border-left-width:8px;border-radius:16px 0 0 4px;padding-left:10px}

/* ── Clock Mode: still black and warm. Color is kept to the time and one thin bar, which moves with it ── */
${SHIP} .clockm{color:var(--lc-peach)}
${SHIP} .ck-time{color:var(--lc-orange);font-weight:400;letter-spacing:-.02em}
${SHIP} .ck-sub::before{content:"";flex:0 0 100%;height:8px;margin-bottom:8px;border-radius:4px;background:linear-gradient(90deg,var(--lc-lilac) 0 24%,#000 24% 25%,var(--lc-orange) 25% 64%,#000 64% 65%,var(--lc-peach) 65%)}
${SHIP} .ck-sub{text-transform:uppercase;letter-spacing:.04em}
${SHIP} .ck-ctl button{border-color:transparent;background:var(--lc-lilac);color:#000;font-weight:700;text-transform:uppercase}
${SHIP} .ck-ctl button.on{background:var(--lc-peach)}
${SHIP} .ck-ctl button:active{background:var(--lc-orange)}
${SHIP} .ck-ctl .ck-exit{background:var(--lc-orange);color:#000}
${SHIP}[data-clock] .toast{background:var(--lc-orange);color:#000}
${SHIP}[data-clock] .toast svg.i{color:#000}
`;

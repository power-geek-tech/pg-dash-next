// The Flat theme, the default (Settings → Appearance → Theme), drawn from the d3motion-pro design system: neutral surfaces with
// no tint, one accent (blue unless the display picks another), white for the main buttons, digits that never change width,
// concentric corners, and spring motion. It repaints the shared styles, which on their own are the Studio theme (frosted glass
// over a moving wallpaper); sizes and layouts stay the shared ones. It follows the display's Mode (auto, dark or light) and accent,
// and has no wallpaper, so Background and Background motion are Studio's alone. Nothing here is blurred, downloaded or animated on
// its own; the springs only change how the shared transitions move, so every data-motion mode still stills them.
// Every rule starts with .pg[data-skin=flat], so Studio and the other themes are untouched.
const F = '.pg[data-skin=flat]';

// The skill's from-rest spring (spring(p): about 12% overshoot, no jerk on the first frame) and its critically damped soft(p),
// sampled into CSS linear() curves. Older engines (Chrome before 113, Safari before 17.2) keep the shared cubic-bezier curves.
const SPRING = 'linear(0,0.075,0.252,0.468,0.678,0.855,0.986,1.07,1.113,1.124,1.113,1.09,1.063,1.037,1.015,0.999,0.989,0.983,0.982,0.984,0.987,0.99,0.994,0.996,0.998,1,1,1,1)';
const SOFT = 'linear(0,0.072,0.22,0.38,0.526,0.647,0.743,0.816,0.87,0.91,0.939,0.96,0.974,0.985,0.992,0.997,1)';

export const FLAT_CSS = `
/* Your own background photo (Settings → Theme → Flat): one still picture behind the cards, dimmed a little so they stay easy to read. */
${F}[data-photo] .ambient{inset:0}
${F}[data-photo] .ambient .base{background:linear-gradient(rgba(0,0,0,.35),rgba(0,0,0,.35)),var(--photo) center/cover no-repeat var(--amb-base)}
${F}[data-photo][data-theme=light] .ambient .base{background:linear-gradient(rgba(255,255,255,.3),rgba(255,255,255,.3)),var(--photo) center/cover no-repeat var(--amb-base)}
${F}[data-photo] .ambient :is(.blob,.grain){display:none}
${F}{
  --font:"Inter","Plus Jakarta Sans",-apple-system,"SF Pro Text","Segoe UI",Roboto,system-ui,sans-serif;
  --r-xl:32px;--r-lg:12px;--r-md:12px;--r-sm:8px;   /* concentric: a 32px card with 20px of padding holds 12px tiles */
  --ink:#f4f4f5;--ink2:#9095a2;--ink3:#6b7080;
  --glass:#141417;--glass-hi:#1c1c20;--glass-solid:#1c1c20;
  --stroke:rgba(255,255,255,.08);--stroke-hi:rgba(255,255,255,.14);
  --sheen:inset 0 1px 0 rgba(255,255,255,.04);--shadow:0 0 0 transparent;
  --tile:#1c1c20;--tile-press:#26262b;--track:rgba(255,255,255,.07);
  --accent:#3b82f6;--accent-ink:#fff;--glow:59,130,246;   /* blue, until an accent below says otherwise */
  --good:#22c55e;--warn:#f59e0b;--bad:#ef4444;--cool:#38bdf8;--heat:#f97316;
  --scrim:rgba(0,0,0,.62);
  --amb-base:#09090b;
  --lit:245,158,11;   /* lights keep a warm color of their own: the one other accent, used only for what's lit */
  font-feature-settings:"cv11" 1,"tnum" 1;font-variant-numeric:tabular-nums;   /* every number keeps its width as it changes */
}
${F}[data-theme=light]{
  --ink:#141416;--ink2:#5c5c58;--ink3:#8b8b87;
  --glass:#fff;--glass-hi:#fff;--glass-solid:#fff;
  --stroke:rgba(0,0,0,.07);--stroke-hi:rgba(0,0,0,.12);
  --sheen:0 0 0 transparent;--shadow:0 1px 2px rgba(0,0,0,.04),0 8px 24px -4px rgba(0,0,0,.06);
  --tile:#f7f7f5;--tile-press:#eeeeea;--track:rgba(0,0,0,.06);
  --accent:#2563eb;--accent-ink:#fff;--glow:37,99,235;
  --good:#16a34a;--warn:#d97706;--bad:#dc2626;--cool:#0284c7;--heat:#ea580c;
  --scrim:rgba(20,20,22,.28);
  --amb-base:#efefec;
  --lit:217,119,6;
}
/* ── a seasonal theme: the cards and tiles let the season show through (snow, leaves, petals); popups stay solid ── */
${F}[data-season]{--glass:rgba(20,20,23,.72);--tile:rgba(40,40,46,.55);--tile-press:rgba(52,52,60,.7)}
${F}[data-season][data-theme=light]{--glass:rgba(255,255,255,.72);--tile:rgba(247,247,245,.6);--tile-press:rgba(238,238,234,.82)}
${F}[data-season][data-theme] #sheet-root .sheet{background:#141417}
${F}[data-season][data-theme=light] #sheet-root .sheet{background:#fff}
/* ── accents: the same six names as Studio, tuned for neutral surfaces. Dark mode gets the bright version, light mode the deep one ── */
${F}[data-accent=blue]{--accent:#3b82f6;--accent-ink:#fff;--glow:59,130,246}
${F}[data-accent=sky]{--accent:#38bdf8;--accent-ink:#04263a;--glow:56,189,248}
${F}[data-accent=mint]{--accent:#34d399;--accent-ink:#052e1f;--glow:52,211,153}
${F}[data-accent=iris]{--accent:#818cf8;--accent-ink:#11143a;--glow:129,140,248}
${F}[data-accent=coral]{--accent:#fb7185;--accent-ink:#3b0710;--glow:251,113,133}
${F}[data-accent=amber]{--accent:#f59e0b;--accent-ink:#1f1300;--glow:245,158,11}
${F}[data-theme=light][data-accent=blue]{--accent:#2563eb;--accent-ink:#fff;--glow:37,99,235}
${F}[data-theme=light][data-accent=sky]{--accent:#0284c7;--accent-ink:#fff;--glow:2,132,199}
${F}[data-theme=light][data-accent=mint]{--accent:#059669;--accent-ink:#fff;--glow:5,150,105}
${F}[data-theme=light][data-accent=iris]{--accent:#4f46e5;--accent-ink:#fff;--glow:79,70,229}
${F}[data-theme=light][data-accent=coral]{--accent:#e11d48;--accent-ink:#fff;--glow:225,29,72}
${F}[data-theme=light][data-accent=amber]{--accent:#d97706;--accent-ink:#fff;--glow:217,119,6}
@supports (transition-timing-function:linear(0,1)){${F}{--spring:${SPRING};--ease:${SOFT}}}

/* ── no wallpaper and no frosted glass: flat surfaces, lighter to draw than Studio ── */
${F} :is(.blob,.grain){display:none}
${F} :is(*,*::before,*::after){backdrop-filter:none;-webkit-backdrop-filter:none}
${F}[data-motion] .scrim{background:var(--scrim)}
${F}[data-theme] #sheet-root .sheet{background:var(--glass);border-color:var(--stroke-hi);box-shadow:0 40px 100px -30px rgba(0,0,0,.7)}
${F}[data-theme=light] #sheet-root .sheet{box-shadow:0 40px 100px -30px rgba(0,0,0,.25)}
${F} .toast{background:var(--glass-solid);border-color:var(--stroke-hi);color:var(--ink)}${F} .toast button{background:var(--track);color:var(--ink)}   /* the theme's own ink: on a light Flat (and every theme on it) the toast is light too, and white text vanished (3.7.5) */
${F}:not([data-bar]) .logo{background:var(--glass);border-color:var(--stroke)}
${F}[data-bar] .rail{background:var(--glass-solid);border-color:var(--stroke-hi)}
${F} .navbtn .dot{box-shadow:0 0 0 2px var(--amb-base)}

/* ── type: tight, heavier headings; section labels as small outlined tags ── */
${F} .page-h h1{font-weight:700;letter-spacing:-.03em}
${F} :is(.room-h h2,.floor-h h2,.sheet-h h2,.set-title,.bigplayer h2,.sec-hero h2){font-weight:700;letter-spacing:-.025em}
${F} :is(.card-h h3,.hs-room h3){font-weight:650;letter-spacing:-.01em}
${F} .clock{font-weight:600;letter-spacing:-.055em}
${F} .greet{font-weight:650;letter-spacing:-.02em}
${F} .dial .big{font-weight:600;letter-spacing:-.045em}
${F} .ck-time{font-weight:600;letter-spacing:-.05em}
${F} .eyebrow{display:flex;width:max-content;max-width:100%;align-self:flex-start;align-items:center;height:20px;padding:0 9px;margin-bottom:7px;border:1px solid var(--stroke-hi);border-radius:999px;font-size:10px;font-weight:650;letter-spacing:.08em;color:var(--ink2)}
${F} .np .src{color:var(--ink2);font-size:10px;letter-spacing:.08em;text-transform:uppercase}

/* ── concentric corners inside rows and tiles ── */
${F} :is(.alert,.sc,.cstrip,.allgood,.alarm,.set-link,.page-row,.hcard,.lock-on,.lockrow) .ic{border-radius:var(--r-sm)}
${F} .art{border-radius:var(--r-sm);box-shadow:none}
${F} .art::after{display:none}
${F}:is([data-layout=mini],[data-layout=phone]){--r-xl:22px;--r-lg:10px;--r-md:10px;--r-sm:7px}
${F}[data-layout=mini] .card{border-radius:var(--r-xl)}
${F}[data-layout=mini] .tile{border-radius:var(--r-lg)}

/* ── color discipline: white (ink) for the main buttons, the accent only for what's chosen or in progress ── */
${F} :is(.chip.accent,.btn.primary,.playbtn){background:var(--ink);color:var(--amb-base);border-color:transparent}
${F} .navbtn[aria-current=page] .pill{background:var(--tile);box-shadow:inset 0 0 0 1px var(--stroke-hi);color:var(--accent)}
${F} .navbtn.bell.alerting[aria-current=page] .pill{background:rgba(239,68,68,.16);color:var(--bad)}   /* red while something needs attention, on its own page too */
${F} .seg{background:var(--track)}
${F} .seg button[aria-pressed=true]{background:var(--glass-solid);color:var(--ink);box-shadow:inset 0 0 0 1px var(--stroke-hi)}
${F}[data-theme=light] .seg button[aria-pressed=true]{background:#fff;box-shadow:0 1px 2px rgba(0,0,0,.08),inset 0 0 0 1px var(--stroke)}
${F} :is(.rscenes,.kids) .chip.on{background:rgba(var(--glow),.12);border-color:rgba(var(--glow),.45);color:var(--accent)}
${F} .hslider i{background:var(--accent);opacity:1}
${F} .prog i{background:var(--accent)}
${F} .sc.on{background:rgba(var(--glow),.1);border-color:rgba(var(--glow),.42)}
${F} .sc.on .ic{background:var(--accent);color:var(--accent-ink)}
/* what's lit is warm, not blue; and a soft glow in a corner becomes a plain colored edge */
${F} .rc.lit::before{display:none}
${F} .rc.lit{border-color:rgba(var(--lit),.4)}
${F} :is(.rc.lit .ric,.ph-row.lit .ic,.lon-t.on:not(.son-t) .ic){background:rgba(var(--lit),.16);color:rgb(var(--lit))}
${F} .sc.on.lit{background:rgba(var(--lit),.1);border-color:rgba(var(--lit),.42)}
${F} .sc.on.lit .ic{background:rgb(var(--lit));color:#1f1300}
${F}[data-theme=light] .sc.on.lit .ic{color:#fff}
${F} .chip.lit{color:rgb(var(--lit));border-color:rgba(var(--lit),.5);background:rgba(var(--lit),.12)}
/* weather and a running thermostat: no tinted wash, the color stays in the icon, the label and the edge */
${F} .gt{background:var(--tile)}
${F} .tstat:is(.running-heat,.running-cool){background-image:none}
${F} .tstat.running-heat{border-color:rgba(249,115,22,.45)}
${F} .tstat.running-cool{border-color:rgba(56,189,248,.45)}
/* people: a flat color, not a glossy gradient */
${F} .av .ph{background:var(--c) center/cover no-repeat}
${F} .av i{border-color:var(--glass)}

/* ── lights: the light's own color stays the one accent of its tile, as a quiet level rather than a gradient ── */
${F} .tile .fill{background:rgba(var(--tglow,var(--glow)),.26);transition:transform .6s var(--spring),opacity .3s}
${F} .tile.dragging .fill{transition:none}   /* the finger leads with no lag; letting go settles with one small overshoot */
${F} .tile.on{border-color:rgba(var(--tglow,var(--glow)),.5)}
${F}[data-theme=dark] .tile.on small{color:var(--ink2)}
${F}[data-theme=light] .tile.on{color:var(--ink)}
${F}[data-theme=light] .tile.on small{color:var(--ink2)}
${F}[data-theme=light] .tile .fill{background:rgba(var(--tglow,var(--glow)),.3)}
${F} .vslider i{background:rgba(var(--tglow,var(--glow)),.9)}

/* ── Color: By kind (Settings → Appearance → Color, off unless chosen). One hue per page and kind of device, only on icons, the
   current page's pill and thin edges, never as a wash, so surfaces stay flat. Proposal and screenshots: docs/roadmap/flat-color ── */
${F}[data-palette=kind]{--k-home:59,130,246;--k-rooms:245,158,11;--k-climate:249,115,22;--k-weather:56,189,248;--k-media:167,139,250;--k-security:34,197,94;--k-calendar:236,72,153;--k-tasks:20,184,166;--k-alerts:239,68,68;--k-settings:148,163,184;--k-fan:45,212,191;--k-switch:56,189,248;--k-scene:192,132,252;--k-script:129,140,248}
${F}[data-palette=kind][data-theme=light]{--k-home:37,99,235;--k-rooms:217,119,6;--k-climate:234,88,12;--k-weather:2,132,199;--k-media:124,58,237;--k-security:22,163,74;--k-calendar:219,39,119;--k-tasks:13,148,136;--k-fan:13,148,136;--k-switch:2,132,199;--k-scene:147,51,234;--k-script:79,70,229}
${F}[data-palette=kind] .navbtn[data-v=home]{--k:var(--k-home)}${F}[data-palette=kind] .navbtn[data-v=rooms]{--k:var(--k-rooms)}${F}[data-palette=kind] .navbtn[data-v=climate]{--k:var(--k-climate)}${F}[data-palette=kind] .navbtn[data-v=weather]{--k:var(--k-weather)}${F}[data-palette=kind] .navbtn[data-v=media]{--k:var(--k-media)}${F}[data-palette=kind] .navbtn[data-v=security]{--k:var(--k-security)}${F}[data-palette=kind] .navbtn[data-v=calendar]{--k:var(--k-calendar)}${F}[data-palette=kind] .navbtn[data-v=tasks]{--k:var(--k-tasks)}${F}[data-palette=kind] .navbtn[data-v=settings]{--k:var(--k-settings)}
${F}[data-palette=kind] .navbtn[data-v] .pill{color:rgb(var(--k,var(--k-settings)))}
${F}[data-palette=kind] .navbtn[data-v][aria-current=page] .pill{background:rgba(var(--k),.16);box-shadow:inset 0 0 0 1px rgba(var(--k),.4);color:rgb(var(--k))}
${F}[data-palette=kind] .sc[data-id^="scene."] .ic{background:rgba(var(--k-scene),.15);color:rgb(var(--k-scene))}
${F}[data-palette=kind] .sc[data-id^="script."] .ic{background:rgba(var(--k-script),.15);color:rgb(var(--k-script))}
${F}[data-palette=kind] .sc[data-id^="input_boolean."] .ic,${F}[data-palette=kind] .sc[data-id^="switch."] .ic{background:rgba(var(--k-switch),.15);color:rgb(var(--k-switch))}
${F}[data-palette=kind] .sc[data-id^="light."]:not(.on) .ic{background:rgba(var(--lit),.12);color:rgb(var(--lit))}
${F}[data-palette=kind] .tile.fan.on{border-color:rgba(var(--k-fan),.5)}${F}[data-palette=kind] .tile.fan.on .fill{background:rgba(var(--k-fan),.22)}${F}[data-palette=kind] .tile.fan .ic{color:rgb(var(--k-fan))}
${F}[data-palette=kind] .tile.sw.on{border-color:rgba(var(--k-switch),.5)}${F}[data-palette=kind] .tile.sw.on .fill{background:rgba(var(--k-switch),.22)}${F}[data-palette=kind] .tile.sw .ic{color:rgb(var(--k-switch))}
${F}[data-palette=kind] .np{border-color:rgba(var(--k-media),.35)}${F}[data-palette=kind] .np .src{color:rgb(var(--k-media))}${F}[data-palette=kind] .np .eq i{background:rgb(var(--k-media))}
${F}[data-palette=kind] .lockrow.ok .ic{background:rgba(var(--k-security),.14)}
${F}[data-palette=kind] .rc .ric{color:rgb(var(--k-rooms))}
${F}[data-palette=kind] .card-h h3,${F}[data-palette=kind] .floor-h h2{display:flex;align-items:center;gap:8px}
${F}[data-palette=kind] .floor-h h2::before{content:"";width:8px;height:8px;border-radius:3px;background:rgb(var(--k-rooms))}

/* ── springs on the shared presses: pressing sinks, letting go settles back with one small overshoot ── */
${F} :is(.tile,.sc,.rc,.chip,.btn,.iconbtn,.playbtn){transition-duration:.45s}
${F} .switch i{transition:transform .5s var(--spring)}
${F} .navbtn .pill{transition:background .35s var(--ease),box-shadow .35s var(--ease),transform .45s var(--spring)}
`;

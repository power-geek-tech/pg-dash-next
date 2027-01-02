// The base visual design (glass panels, tiles, type and color tokens), scoped to the card's .pg root.
// PG Dash additions on top of it live in styles.js; the phone layout's in phone-styles.js.
export const DEMO_CSS = `:host{display:block}
.pg{position:relative;width:100%;height:var(--pg-h,100vh);overflow:hidden;isolation:isolate}

/* ───────────────────────── Tokens ───────────────────────── */
.pg{
  --font:"Inter","SF Pro Display",-apple-system,"Google Sans Flex",Roboto,system-ui,sans-serif;
  --r-xl:30px;--r-lg:24px;--r-md:18px;--r-sm:13px;
  --ease:cubic-bezier(.2,.8,.2,1);--spring:cubic-bezier(.34,1.45,.5,1);
  --gap:14px;
}
.pg[data-theme=dark]{
  color-scheme:dark;
  --ink:#f5f6f8;--ink2:#b9bfca;--ink3:#7d8594;
  --glass:rgba(28,31,40,.52);--glass-hi:rgba(255,255,255,.075);--glass-solid:#1c1f28;
  --stroke:rgba(255,255,255,.085);--stroke-hi:rgba(255,255,255,.16);
  --sheen:inset 0 1px 0 rgba(255,255,255,.07);
  --shadow:0 18px 50px -24px rgba(0,0,0,.7);
  --tile:rgba(255,255,255,.055);--tile-press:rgba(255,255,255,.1);
  --track:rgba(255,255,255,.08);
  --good:#5be3a0;--warn:#ffc35c;--bad:#ff7b72;--cool:#6fb8ff;--heat:#ff9b5c;
  --scrim:rgba(5,7,12,.55);
}
.pg[data-theme=light]{
  color-scheme:light;
  --ink:#14161c;--ink2:#4c5260;--ink3:#868c99;
  --glass:rgba(255,255,255,.58);--glass-hi:rgba(255,255,255,.8);--glass-solid:#f6f6f8;
  --stroke:rgba(20,22,30,.07);--stroke-hi:rgba(20,22,30,.12);
  --sheen:inset 0 1px 0 rgba(255,255,255,.9);
  --shadow:0 18px 44px -26px rgba(40,44,70,.35);
  --tile:rgba(255,255,255,.55);--tile-press:rgba(255,255,255,.85);
  --track:rgba(20,22,30,.07);
  --good:#0f9d63;--warn:#c27a00;--bad:#d93a2f;--cool:#1d7fe0;--heat:#e0621a;
  --scrim:rgba(30,34,50,.25);
}
.pg[data-accent=amber]{--accent:#ffb340;--accent-ink:#2a1a00;--glow:255,179,64}
.pg[data-accent=coral]{--accent:#ff7a59;--accent-ink:#2b0d05;--glow:255,122,89}
.pg[data-accent=iris]{--accent:#9b8cff;--accent-ink:#130c3a;--glow:155,140,255}
.pg[data-accent=mint]{--accent:#3fe0b0;--accent-ink:#00281c;--glow:63,224,176}
.pg[data-accent=sky]{--accent:#5cb8ff;--accent-ink:#00213b;--glow:92,184,255}
.pg[data-accent=blue]{--accent:#6b9bff;--accent-ink:#06183d;--glow:107,155,255}
.pg[data-theme=light][data-accent=amber]{--accent:#f59e0b}
.pg[data-theme=light][data-accent=mint]{--accent:#10b981}
.pg[data-theme=light][data-accent=blue]{--accent:#2f6bff}

/* ───────────────────────── Base ───────────────────────── */
*{box-sizing:border-box;-webkit-tap-highlight-color:transparent}
.pg{font-family:var(--font);color:var(--ink);background:#0b0d12;font-feature-settings:"cv11","ss01","tnum" 0;-webkit-font-smoothing:antialiased;user-select:none;-webkit-user-select:none;transition:background .6s}
.pg[data-theme=light]{background:#e9e7f0}
button{font:inherit;color:inherit;background:none;border:0;padding:0;cursor:pointer}
svg.i{width:22px;height:22px;fill:none;stroke:currentColor;stroke-width:1.75;stroke-linecap:round;stroke-linejoin:round;flex:none}
.num{font-variant-numeric:tabular-nums}

/* ───────────────────────── Ambient wallpaper ───────────────────────── */
.ambient{position:absolute;inset:-10%;z-index:-1;overflow:hidden;transition:filter 1.2s}
.ambient .base{position:absolute;inset:0;background:var(--amb-base);transition:background 1.5s}
.blob{position:absolute;border-radius:50%;opacity:.75;animation:drift 38s var(--ease) infinite alternate;transition:background 1.5s}
.pg[data-theme=light] .blob{opacity:.55}
.b1{width:calc(60vmax + 360px);height:calc(60vmax + 360px);left:calc(-12vmax - 180px);top:calc(-18vmax - 180px);background:radial-gradient(closest-side,var(--amb1) 36%,color-mix(in srgb,var(--amb1) 84%,transparent) 52%,color-mix(in srgb,var(--amb1) 50%,transparent) 68%,color-mix(in srgb,var(--amb1) 16%,transparent) 84%,transparent)}
.b2{width:calc(52vmax + 360px);height:calc(52vmax + 360px);right:calc(-14vmax - 180px);top:calc(8vmax - 180px);background:radial-gradient(closest-side,var(--amb2) 30%,color-mix(in srgb,var(--amb2) 84%,transparent) 48%,color-mix(in srgb,var(--amb2) 50%,transparent) 65%,color-mix(in srgb,var(--amb2) 16%,transparent) 82%,transparent);animation-duration:46s;animation-delay:-12s}
.b3{width:calc(44vmax + 360px);height:calc(44vmax + 360px);left:calc(28vmax - 180px);bottom:calc(-24vmax - 180px);background:radial-gradient(closest-side,var(--amb3) 22%,color-mix(in srgb,var(--amb3) 84%,transparent) 42%,color-mix(in srgb,var(--amb3) 50%,transparent) 61%,color-mix(in srgb,var(--amb3) 16%,transparent) 80%,transparent);animation-duration:52s;animation-delay:-20s}
.grain{position:absolute;inset:0;opacity:.06;background-image:url("data:image/svg+xml;utf8,<svg xmlns='http://www.w3.org/2000/svg' width='160' height='160'><filter id='n'><feTurbulence baseFrequency='.85' numOctaves='2' stitchTiles='stitch'/></filter><rect width='100%' height='100%' filter='url(%23n)'/></svg>")}
@keyframes drift{0%{transform:translate(0,0) scale(1)}50%{transform:translate(4vmax,3vmax) scale(1.08)}100%{transform:translate(-3vmax,5vmax) scale(.95)}}
.pg[data-phase=night]{--amb-base:#07080f;--amb1:#1b1f4d;--amb2:#3a1d4a;--amb3:#0d2c3d}
.pg[data-phase=dawn]{--amb-base:#0f0d16;--amb1:#5a2c4a;--amb2:#a2552f;--amb3:#26365e}
.pg[data-phase=day]{--amb-base:#0c1118;--amb1:#1d3e63;--amb2:#24534f;--amb3:#3b3566}
.pg[data-phase=dusk]{--amb-base:#0d0b14;--amb1:#4b2457;--amb2:#8a3b2c;--amb3:#1f2b55}
.pg[data-theme=light][data-phase=night]{--amb-base:#dfe0ee;--amb1:#b8bdf0;--amb2:#dcc0e8;--amb3:#b9dbe6}
.pg[data-theme=light][data-phase=dawn]{--amb-base:#f1e9ee;--amb1:#f6c4c9;--amb2:#ffd9a8;--amb3:#c9d3f2}
.pg[data-theme=light][data-phase=day]{--amb-base:#eaf0f6;--amb1:#bcd9f7;--amb2:#c7ecdf;--amb3:#dad4fb}
.pg[data-theme=light][data-phase=dusk]{--amb-base:#f0e8f0;--amb1:#e5c3ee;--amb2:#ffcfb5;--amb3:#c8d0f4}
.pg[data-wall=solid] .blob{display:none}

/* ───────────────────────── Shell ───────────────────────── */
.app{position:absolute;inset:0;display:grid;grid-template-columns:92px 1fr}
.rail{display:flex;flex-direction:column;align-items:center;gap:6px;padding:18px 0 16px;position:relative;z-index:5}
.logo{width:46px;height:46px;border-radius:15px;display:grid;place-items:center;margin-bottom:14px;background:var(--glass);border:1px solid var(--stroke);box-shadow:var(--sheen);backdrop-filter:blur(30px) saturate(1.6);-webkit-backdrop-filter:blur(30px) saturate(1.6)}
/* The PG mark in PG Dash's own logo colors, as Settings' (.pgs-brand) and the website's icon: every theme. */
.logo b{font-size:12.5px;font-weight:700;letter-spacing:.02em;border:1.6px solid #ffb340;border-radius:5px;background:#151a22;color:#ffb340;width:26px;height:26px;display:grid;place-items:center}
.navbtn{position:relative;width:72px;padding:9px 0 7px;border-radius:20px;display:grid;justify-items:center;gap:4px;color:var(--ink3);font-size:11px;font-weight:550;letter-spacing:.01em;transition:color .25s}
.navbtn .pill{width:56px;height:32px;border-radius:16px;display:grid;place-items:center;transition:background .35s var(--ease),transform .35s var(--spring)}
.navbtn:active .pill{transform:scale(.9)}
.navbtn[aria-current=page]{color:var(--ink)}
.navbtn[aria-current=page] .pill{background:rgba(var(--glow),.2);color:var(--accent)}
.navbtn .dot{position:absolute;top:8px;right:14px;width:8px;height:8px;border-radius:50%;background:var(--bad);box-shadow:0 0 0 2px #0b0d12}
.rail .spacer{flex:1}
main{position:relative;padding:18px 20px 18px 4px;min-height:0;overflow:hidden}
#view{height:100%}
.view{height:100%;animation:viewin .45s var(--ease) both}
@keyframes viewin{from{opacity:0;transform:translateY(10px) scale(.995)}to{opacity:1;transform:none}}
.scroll{height:100%;overflow-y:auto;overflow-x:hidden;scrollbar-width:none;padding-bottom:20px;-webkit-mask-image:linear-gradient(#000 calc(100% - 30px),transparent)}
.scroll::-webkit-scrollbar{display:none}

/* Surfaces */
.card{position:relative;background:var(--glass);border:1px solid var(--stroke);border-radius:var(--r-xl);box-shadow:var(--sheen),var(--shadow);backdrop-filter:blur(34px) saturate(1.7);-webkit-backdrop-filter:blur(34px) saturate(1.7);padding:20px;min-height:0}
.card-h{display:flex;align-items:center;gap:10px;margin-bottom:14px}
.card-h h3{margin:0;font-size:15px;font-weight:600;letter-spacing:-.005em}
.card-h .sub{color:var(--ink3);font-size:13px;font-weight:500}
.card-h .end{margin-left:auto;display:flex;gap:8px;align-items:center}
.eyebrow{font-size:11.5px;font-weight:600;letter-spacing:.09em;text-transform:uppercase;color:var(--ink3)}
.chip{display:inline-flex;align-items:center;gap:7px;height:34px;padding:0 14px;border-radius:17px;background:var(--tile);border:1px solid var(--stroke);font-size:13px;font-weight:550;white-space:nowrap;transition:transform .3s var(--spring),background .2s}
.chip:active{transform:scale(.95)}
.chip svg.i{width:17px;height:17px}
.chip.accent{background:var(--accent);color:var(--accent-ink);border-color:transparent}
.chip.ghost{background:transparent}
.iconbtn{width:44px;height:44px;border-radius:50%;display:grid;place-items:center;background:var(--tile);border:1px solid var(--stroke);transition:transform .3s var(--spring),background .2s}
.iconbtn:active{transform:scale(.9);background:var(--tile-press)}
.iconbtn.sm{width:36px;height:36px}.iconbtn.sm svg.i{width:18px;height:18px}
.page-h{display:flex;align-items:flex-end;gap:16px;margin:4px 4px 16px}
.page-h h1{margin:0;font-size:34px;font-weight:650;letter-spacing:-.03em;line-height:1}
.page-h .sub{color:var(--ink2);font-size:15px;font-weight:500;padding-bottom:3px}
.page-h .end{margin-left:auto;display:flex;gap:8px}
.seg{display:inline-flex;padding:4px;border-radius:16px;background:var(--track);gap:2px}
.seg button{height:34px;padding:0 15px;border-radius:12px;font-size:13px;font-weight:600;color:var(--ink2);display:flex;align-items:center;gap:6px;transition:background .3s var(--ease),color .2s}
.seg button svg.i{width:16px;height:16px}
.seg button[aria-pressed=true]{background:var(--glass-hi);color:var(--ink);box-shadow:0 2px 10px -4px rgba(0,0,0,.4)}
.pg[data-theme=light] .seg button[aria-pressed=true]{background:#fff}

/* ───────────────────────── Home ───────────────────────── */
.home{display:grid;height:100%;grid-template-columns:minmax(300px,.95fr) minmax(420px,1.5fr) minmax(300px,1fr);gap:var(--gap)}
.col{display:flex;flex-direction:column;gap:var(--gap);min-height:0}
.hero{padding:22px 22px 18px}
.clock{font-size:86px;font-weight:300;letter-spacing:-.05em;line-height:.9;display:flex;align-items:baseline;gap:8px}
.clock small{font-size:20px;font-weight:500;letter-spacing:0;color:var(--ink2)}
.greet{margin-top:10px;font-size:19px;font-weight:600;letter-spacing:-.01em}
.date{color:var(--ink2);font-size:14px;font-weight:500;margin-top:3px}
.alarm{display:flex;align-items:center;gap:12px;padding:12px 14px;margin-top:12px;border-radius:var(--r-md);background:var(--tile);border:1px solid var(--stroke)}
.alarm .ic{width:36px;height:36px;border-radius:12px;display:grid;place-items:center;background:rgba(var(--glow),.16);color:var(--accent)}
.alarm b{display:block;font-size:15px;font-weight:600}
.alarm span{font-size:12.5px;color:var(--ink2)}

.people{display:flex;gap:8px}
.av{--c:#888;position:relative;width:44px;height:44px;border-radius:50%;display:grid;place-items:center;font-size:15px;font-weight:650;color:#fff;background:linear-gradient(140deg,var(--c),color-mix(in srgb,var(--c) 55%,#000));box-shadow:0 0 0 2.5px var(--good)}
.av.away{box-shadow:0 0 0 2px var(--stroke-hi);filter:saturate(.25) brightness(.7)}
.av i{position:absolute;bottom:-1px;right:-1px;width:14px;height:14px;border-radius:50%;background:var(--good);border:2.5px solid #14161e}
.av.away i{background:var(--ink3)}
.agenda{display:flex;flex-direction:column;gap:2px;overflow:hidden}
.ev{display:grid;grid-template-columns:4px minmax(0,1fr) auto;gap:12px;align-items:center;padding:9px 4px}
.ev .bar{width:4px;align-self:stretch;border-radius:3px;background:var(--c)}
.ev b{font-size:14.5px;font-weight:600;display:block;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.ev span{font-size:12.5px;color:var(--ink2)}
.ev .when{font-size:12.5px;color:var(--ink2);text-align:right;white-space:nowrap;font-weight:550}
.ev .when.now{color:var(--accent)}

/* Room panel */
.roomcard{display:flex;flex-direction:column;flex:1}
.room-h{display:flex;align-items:center;gap:12px;margin-bottom:16px}
.room-h h2{margin:0;font-size:22px;font-weight:650;letter-spacing:-.02em}
.room-h .meta{display:flex;gap:14px;color:var(--ink2);font-size:13.5px;font-weight:550;margin-top:3px}
.room-h .meta span{display:inline-flex;align-items:center;gap:4px}
.room-h .meta svg.i{width:15px;height:15px}
.room-h .end{margin-left:auto;display:flex;gap:8px}
.tiles{display:grid;grid-template-columns:repeat(2,1fr);gap:12px}
.roomcard .tiles{grid-auto-rows:minmax(118px,138px)}
.rscenes{display:flex;gap:8px;margin-top:auto;padding-top:14px;flex-wrap:wrap}
.rscenes .chip{height:40px;padding:0 16px;border-radius:20px}
.rscenes .chip.on{background:rgba(var(--glow),.2);border-color:rgba(var(--glow),.5);color:var(--accent)}
.tiles.three{grid-template-columns:repeat(3,1fr)}

/* Device tile — the tile IS the slider */
.tile{--v:0;position:relative;overflow:hidden;min-height:118px;border-radius:var(--r-lg);background:var(--tile);border:1px solid var(--stroke);padding:16px;display:flex;flex-direction:column;justify-content:space-between;text-align:left;touch-action:pan-y;transition:transform .35s var(--spring),border-color .3s,background .3s;isolation:isolate}
.tile .fill{position:absolute;inset:0;z-index:-1;transform-origin:left;transform:scaleX(var(--v));background:linear-gradient(90deg,rgba(var(--tglow,var(--glow)),.55),rgba(var(--tglow,var(--glow)),.85));opacity:0;transition:transform .45s var(--ease),opacity .3s}
.tile.on .fill{opacity:1}
.tile.dragging .fill{transition:none}
/* Device tile photos (3.7.0, item 111): Photo puts it behind a large tile under a fixed dark scrim (no blend, for weak tablets), gray
   while off, its level a bar at the foot; Small with photos shows it round in place of the icon. A picture that fails removes itself. */
.tile>.tph{position:absolute;inset:0;z-index:-1;overflow:hidden;border-radius:inherit;background:#2a2d33;pointer-events:none}
.tile>.tph img,.tile .ic>.tph-r img{position:absolute;inset:0;width:100%;height:100%;object-fit:cover;display:block}
.tile>.tph::after{content:"";position:absolute;inset:0;background:linear-gradient(180deg,rgba(0,0,0,.42) 0,rgba(0,0,0,.08) 38%,rgba(0,0,0,.24) 60%,rgba(0,0,0,.8) 100%)}
.tile.ph-off>.tph img,.tile.ph-r:not(.on) .ic>.tph-r img{filter:grayscale(1) brightness(.8)}
.pg .tile.ph,.pg .tile.ph.on{color:#fff!important;border-color:transparent;text-shadow:0 1px 5px rgba(0,0,0,.55)}
.pg .tile.ph small,.pg .tile.ph .pct{color:rgba(255,255,255,.86)!important}
.pg .tile.ph .ic{background:rgba(20,22,26,.55);color:#fff}
.pg .tile.ph.on .ic{background:rgba(255,255,255,.92);color:rgb(var(--tglow,var(--glow)));text-shadow:none}
.pg .tile.ph>.fill{inset:auto 0 0 0;height:5px;z-index:0;background:rgb(var(--tglow,var(--glow)))!important}
.tile .ic:has(>.tph-r){position:relative}
.tile .ic>.tph-r{position:absolute;inset:0;border-radius:50%;overflow:hidden;background:var(--track)}
.tile.ph-r.on .ic>.tph-r{box-shadow:0 0 0 2px rgb(var(--tglow,var(--glow)))}
.tile .top{display:flex;align-items:center;justify-content:space-between}
.tile .ic{width:42px;height:42px;border-radius:50%;display:grid;place-items:center;background:var(--track);transition:background .3s,color .3s}
.tile.on .ic{background:rgba(255,255,255,.92);color:rgb(var(--tglow,var(--glow)))}
.tile .pct{font-size:22px;font-weight:600;letter-spacing:-.02em;opacity:0;transition:opacity .3s}
.tile.on .pct{opacity:1}
.tile b{display:block;font-size:15px;font-weight:600;letter-spacing:-.005em;margin-top:12px}
.tile small{display:block;font-size:12.5px;font-weight:550;color:var(--ink2);margin-top:2px}
.pg[data-theme=dark] .tile.on small{color:rgba(255,255,255,.82)}
.pg[data-theme=light] .tile.on{color:#1d1406}
.pg[data-theme=light] .tile.on small{color:rgba(29,20,6,.7)}
.tile.on{border-color:rgba(var(--tglow,var(--glow)),.5)}
.tile.fan .pct{font-size:15px;font-weight:650}
.tile.fan.on .ic svg{animation:spin calc(2.4s / var(--spd,1)) linear infinite}
@keyframes spin{to{transform:rotate(360deg)}}
.tile.compact{min-height:86px;flex-direction:row;align-items:center;justify-content:flex-start;gap:12px}
.tile.compact b{margin:0}
.tile.compact .top{display:contents}
.tile.compact .pct{margin-left:auto;font-size:17px}
.tile.unavail,.sc.unavail{opacity:.42}
.sc small{display:block;font-size:11.5px;font-weight:550;color:var(--ink3)}
.kids{display:flex;gap:8px;flex-wrap:wrap}
.kids .chip{height:42px;padding:0 16px}
.kids .chip.on{background:rgba(var(--glow),.2);border-color:rgba(var(--glow),.5);color:var(--accent)}

/* Climate strip */
.cstrip{display:flex;align-items:center;gap:12px;margin-top:12px;padding:10px 10px 10px 12px;border-radius:var(--r-lg);background:var(--tile);border:1px solid var(--stroke)}
.cstrip .ic{width:40px;height:40px;border-radius:13px;display:grid;place-items:center;background:var(--track)}
.cstrip b{font-size:15px;font-weight:600;display:block}
.cstrip span{font-size:12.5px;color:var(--ink2)}
.cstrip .end{margin-left:auto;display:flex;align-items:center;gap:6px}
/* Now playing: the compact player, drawn as the Media page's Active players row (5.2) */
.np{display:grid;grid-template-columns:48px minmax(0,1fr) auto;gap:0 12px;align-items:center;margin-top:2px;padding:11px;border-radius:15px;border:1px solid transparent}
.np:hover{background:color-mix(in srgb,var(--ink) 3%,transparent)}
.np .art{width:48px;height:48px;border-radius:10px;box-shadow:none;background-color:color-mix(in srgb,var(--ink) 10%,transparent);color:var(--ink3)}
.np .art.ph svg.i{width:22px;height:22px}
.np .art::after{display:none}
.np-info{display:flex;flex-direction:column}
.np-info b{font-size:14px;font-weight:700;color:var(--ink);white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.np-info .np-desc{font-size:12px;color:var(--ink2);margin-top:5px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.np-info .mx-st{margin-top:4px}
.np .ctl{display:flex;gap:6px;align-items:center}
.np .np-b{width:34px;height:34px;border:1px solid color-mix(in srgb,var(--ink) 13%,transparent);background:color-mix(in srgb,var(--ink) 4%,transparent);border-radius:50%;display:grid;place-items:center;padding:0;flex:none}
.np .np-b:disabled{opacity:.35;pointer-events:none}
.np .np-b svg.i{width:15px;height:15px}
.np :is(.art,.np-info)[data-act]{cursor:pointer}
.np .np-foot{grid-column:2/-1;display:flex;align-items:center;gap:9px;min-width:0;min-height:30px;margin-top:6px;color:var(--ink2);font-size:11px}
.np .np-foot .mx-vol{max-width:none;flex:1}
.np .np-foot .hslider.mx-range{max-width:260px}
.art{width:76px;height:76px;border-radius:16px;background:var(--art);box-shadow:0 10px 30px -12px var(--artglow,#000);position:relative;overflow:hidden}
.art::after{content:"";position:absolute;inset:0;background:radial-gradient(circle at 30% 25%,rgba(255,255,255,.35),transparent 55%)}
.prog{height:4px;border-radius:2px;background:var(--track);margin-top:9px;overflow:hidden}
.prog i{display:block;height:100%;width:var(--p);background:var(--ink);border-radius:2px;transition:width 1s linear}
.sheet .sheet-player{position:relative;isolation:isolate;min-height:0;padding:18px;border-radius:var(--r-lg);background:var(--tile)}
.pg .sheet .sheet-player>.eyebrow{display:none!important}
.playbtn{width:52px;height:52px;border-radius:50%;display:grid;place-items:center;background:var(--ink);color:var(--glass-solid);transition:transform .3s var(--spring)}
.playbtn:active{transform:scale(.9)}
.playbtn svg.i{width:22px;height:22px;stroke:none}

/* Status / attention */
.status{display:flex;flex-direction:column;gap:8px}
.alert{display:flex;align-items:center;gap:12px;padding:10px 10px 10px 12px;border-radius:var(--r-md);background:var(--tile);border:1px solid var(--stroke);animation:viewin .4s var(--ease) both}
.alert .ic{width:36px;height:36px;border-radius:12px;display:grid;place-items:center;flex:none}
.alert .ic svg.i{width:19px;height:19px}
.alert.warn .ic{background:color-mix(in srgb,var(--warn) 18%,transparent);color:var(--warn)}
.alert.bad .ic{background:color-mix(in srgb,var(--bad) 18%,transparent);color:var(--bad)}
.alert.ok .ic{background:color-mix(in srgb,var(--good) 18%,transparent);color:var(--good)}
.alert b{font-size:14px;font-weight:600;display:block}
.alert span{font-size:12.5px;color:var(--ink2)}
.alert .chip{margin-left:auto;height:32px}
.allgood{display:flex;align-items:center;gap:12px;padding:6px 2px}
.allgood .ic{width:40px;height:40px;border-radius:14px;display:grid;place-items:center;background:color-mix(in srgb,var(--good) 18%,transparent);color:var(--good)}

/* Shortcuts */
.shortcuts{display:grid;grid-template-columns:repeat(2,1fr);gap:9px}
.sc{display:flex;flex-direction:column;align-items:flex-start;justify-content:space-between;gap:8px;min-height:84px;padding:11px 12px;line-height:1.2;border-radius:var(--r-md);background:var(--tile);border:1px solid var(--stroke);font-size:14px;font-weight:600;text-align:left;transition:transform .35s var(--spring),background .3s,color .3s;position:relative;overflow:hidden}
.sc .ic{width:38px;height:38px;border-radius:12px;display:grid;place-items:center;background:var(--track);flex:none;transition:background .3s,color .3s}
.sc .ic svg.i{width:19px;height:19px}
/* 3.7.1: a shortcut's photo on Classic Home, as Device tiles show them: round in place of the icon, or behind the button */
.pg .sc.sc-r .ic{position:relative;overflow:hidden;border-radius:50%!important}   /* round in every theme */
.sc .scph-r,.sc>.scph{position:absolute;inset:0;overflow:hidden;border-radius:inherit;pointer-events:none;background:#2a2d33}
.sc .scph-r img,.sc>.scph img{position:absolute;inset:0;width:100%;height:100%;object-fit:cover;display:block}
.sc.sc-r.on .ic{box-shadow:0 0 0 2px rgb(var(--glow))}
.sc.sc-pic{isolation:isolate;color:#fff;text-shadow:0 1px 4px rgba(0,0,0,.6)}
.sc.sc-pic>.scph{z-index:-1}
.sc.sc-pic>.scph::after{content:"";position:absolute;inset:0;background:linear-gradient(180deg,rgba(0,0,0,.35),rgba(0,0,0,.72))}
.sc.sc-pic .ic{background:rgba(0,0,0,.35);color:#fff}
.sc.sc-pic.on{border-color:rgba(var(--glow),.8)}
/* 3.7.1: Classic Home's Inside tile with its room's picture (Settings → Home Page → Room photos) */
.gt.gt-pic{position:relative;isolation:isolate;overflow:hidden;color:#fff;--ink:#fff;--ink2:rgba(255,255,255,.86);text-shadow:0 1px 5px rgba(0,0,0,.6);background:#2a2d33}
.gt.gt-pic>.tt-rph{position:absolute;inset:0;z-index:-1;overflow:hidden;border-radius:inherit;pointer-events:none;display:block}
.gt.gt-pic>.tt-rph img{position:absolute;inset:0;width:100%;height:100%;object-fit:cover;display:block}
.gt.gt-pic>.tt-rph::after{content:"";position:absolute;inset:0;background:linear-gradient(180deg,rgba(0,0,0,.5),rgba(0,0,0,.2) 45%,rgba(0,0,0,.72))}
.gt.gt-pic .gi>span{margin:-3px -3px -3px 0;padding:3px;border-radius:99px;background:rgba(0,0,0,.42);text-shadow:none}   /* a thermostat's heat/cool icon on a room photo: a small dark circle (a pill for heat/cool) */
.gt.gt-gray>.tt-rph img{filter:grayscale(1) brightness(.8)}
.sc.on{background:rgba(var(--glow),.22);border-color:rgba(var(--glow),.45)}
.sc.on .ic{background:var(--accent);color:var(--accent-ink)}
.sc.run::after{content:"";position:absolute;inset:0;background:linear-gradient(90deg,transparent,rgba(var(--glow),.35),transparent);animation:sweep 1s var(--ease)}
@keyframes sweep{from{transform:translateX(-100%)}to{transform:translateX(100%)}}
.sc>span:last-child{display:-webkit-box;-webkit-line-clamp:2;-webkit-box-orient:vertical;overflow:hidden}
.sc .ic{width:34px;height:34px;border-radius:11px}

/* ───────────────────────── Rooms ───────────────────────── */
.floor{margin:6px 4px 22px}
.floor-h{display:flex;align-items:baseline;gap:12px;margin:0 4px 12px}
.floor-h h2{margin:0;font-size:19px;font-weight:650;letter-spacing:-.015em}
.floor-h span{color:var(--ink3);font-size:13px;font-weight:550}
.rooms{display:grid;grid-template-columns:repeat(auto-fill,minmax(232px,1fr));gap:12px}
.rc{position:relative;padding:16px;min-height:132px;border-radius:var(--r-lg);text-align:left;display:flex;flex-direction:column;background:var(--glass);border:1px solid var(--stroke);box-shadow:var(--sheen);backdrop-filter:blur(30px) saturate(1.6);-webkit-backdrop-filter:blur(30px) saturate(1.6);transition:transform .35s var(--spring);overflow:hidden}
.rc.lit::before{content:"";position:absolute;width:180px;height:180px;right:-60px;top:-70px;border-radius:50%;background:radial-gradient(rgba(var(--glow),.42),transparent 65%);pointer-events:none}
.rc .row{display:flex;align-items:center;justify-content:space-between}
.rc .ric{width:40px;height:40px;border-radius:13px;display:grid;place-items:center;background:var(--track)}
.rc.lit .ric{background:rgba(var(--glow),.22);color:var(--accent)}
.rc b{font-size:16px;font-weight:650;margin-top:auto;padding-top:12px;letter-spacing:-.01em}
.rc small{font-size:12.5px;color:var(--ink2);font-weight:550;margin-top:2px}
.rc .temp{font-size:14px;font-weight:600;color:var(--ink2)}
.rc .qt{width:36px;height:36px}
/* Mini: a room is one short row (icon, name and what's on, temperature), so more rooms fit. Item 3's short tiles can build on this. */
.pg[data-layout=mini] .rooms{grid-template-columns:repeat(auto-fill,minmax(200px,1fr));gap:10px}
.pg[data-layout=mini] .rc{display:grid;grid-template-columns:auto minmax(0,1fr) auto;grid-template-areas:"ic b t" "ic s t";column-gap:12px;row-gap:2px;align-items:center;align-content:center;min-height:68px;padding:10px 14px}
.pg[data-layout=mini] .rc .row{display:contents}
.pg[data-layout=mini] .rc .ric{grid-area:ic}
.pg[data-layout=mini] .rc .temp{grid-area:t}
.pg[data-layout=mini] .rc b{grid-area:b;margin:0;padding:0;font-size:15px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.pg[data-layout=mini] .rc small{grid-area:s;margin:0;font-size:12px;line-height:1.3}
.pg[data-tiny] .rc{min-height:60px;padding:8px 12px;column-gap:10px}
.pg[data-tiny] .rc .ric{width:36px;height:36px;border-radius:12px}
/* Room tiles (Settings → Rooms): short is one row, as on Mini; rows are half a large tile, and a photo tile spans two of them, so a floor stays a clean rectangle. */
.rooms:is([data-tiles=short],[data-tiles=photos]){grid-auto-rows:minmax(60px,auto)}
.rc.short{display:grid;grid-template-columns:auto minmax(0,1fr) auto;grid-template-areas:"ic b t" "ic s t";column-gap:12px;row-gap:2px;align-items:center;align-content:center;min-height:60px;padding:8px 14px}
.rc.short .row{display:contents}.rc.short .ric{grid-area:ic;width:38px;height:38px;border-radius:12px}.rc.short .temp{grid-area:t}
.rc.short b{grid-area:b;margin:0;padding:0;font-size:15px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.rc.short small{grid-area:s;margin:0;font-size:12px;line-height:1.3}
.rc.photo{grid-row:span 2;color:#fff;isolation:isolate}
.rc.photo .rc-ph{position:absolute;inset:0;z-index:-1;background:#333 center/cover no-repeat}
.rooms[data-gray] .rc.photo.unlit .rc-ph{filter:grayscale(1) brightness(.8)}
.rc.photo .rc-ph::after{content:"";position:absolute;inset:0;background:linear-gradient(180deg,rgba(0,0,0,.3),rgba(0,0,0,0) 40%,rgba(0,0,0,.72))}
.rc.photo.lit::before{display:none}
.pg .rooms .rc.photo .ric{background:rgba(0,0,0,.45);color:#fff;box-shadow:none;backdrop-filter:blur(8px);-webkit-backdrop-filter:blur(8px)}.pg .rooms .rc.photo.lit .ric{background:var(--accent);color:#fff}
.rc.photo .temp{margin-left:auto}
.rc.photo :is(.temp,small,b){color:#fff;text-shadow:0 1px 3px rgba(0,0,0,.6)}
.rc.photo .rc-open.bad{color:#ff8a80}.rc.photo .rc-open.warn{color:#ffd180}
.pg[data-layout=mini] .rc.photo{display:flex;align-items:stretch;min-height:0;padding:12px 14px}
.pg[data-layout=mini] .rc.photo .row{display:flex}.pg[data-layout=mini] .rc.photo b{margin-top:auto;padding-top:6px}
/* Item 139: with its name hidden, a photo tile keeps what's on (the room line) at the bottom of the picture, where the name would have pushed it. */
.rc.photo>.row+.rc-line{margin-top:auto}

/* ───────────────────────── Climate ───────────────────────── */
.climate{display:grid;grid-template-columns:1fr 1fr 320px;gap:var(--gap);height:calc(100% - 58px)}
.tstat{display:flex;flex-direction:column;align-items:center}
.tstat .dial{width:min(330px,100%);margin:auto}
.tstat .modes{margin-top:14px}
.tstat .card-h{align-self:stretch}
.dial{position:relative;width:min(300px,100%);aspect-ratio:1;margin:4px auto 0}
.dial svg{width:100%;height:100%;overflow:visible}
.dial .center{position:absolute;inset:0;display:grid;place-content:center;text-align:center}
.dial .big{font-size:58px;font-weight:300;letter-spacing:-.04em;line-height:1}
.dial .lbl{font-size:13px;color:var(--ink2);font-weight:550;margin-top:6px}
.dial .act{font-size:12px;font-weight:650;letter-spacing:.08em;text-transform:uppercase;margin-bottom:6px}
.setpts{display:flex;gap:10px;margin-top:6px;width:100%}
.sp{flex:1;display:flex;align-items:center;justify-content:space-between;padding:8px;border-radius:var(--r-md);background:var(--tile);border:1px solid var(--stroke)}
.sp div{text-align:center}
.sp b{font-size:22px;font-weight:600;letter-spacing:-.02em;display:block}
.sp span{font-size:11.5px;font-weight:600;letter-spacing:.06em;text-transform:uppercase}
.sp.heat span{color:var(--heat)}.sp.cool span{color:var(--cool)}
.modes{margin-top:12px}
.roomtemps{display:flex;flex-direction:column;gap:4px}
.rt{display:grid;grid-template-columns:1fr 70px 52px;align-items:center;gap:10px;padding:7px 2px;font-size:14px;font-weight:550}
.rt .bar{height:6px;border-radius:3px;background:var(--track);position:relative}
.rt .bar i{position:absolute;top:-2px;width:10px;height:10px;border-radius:50%;left:var(--x);background:var(--c);transform:translateX(-50%);box-shadow:0 0 10px var(--c)}
.rt b{text-align:right;font-weight:600}
.rt small{color:var(--ink3);font-size:12px;display:block}
.rt.off{color:var(--ink3)}.rt.off .bar{opacity:.5}
.rt-group{display:flex;flex-direction:column;gap:4px}
.rt[data-move]{padding-left:30px;grid-template-columns:1fr 70px 44px}.rt[data-move] .rm{top:50%;left:0;margin-top:-12px}
.rt-floor{font-size:11.5px;font-weight:650;letter-spacing:.08em;text-transform:uppercase;color:var(--ink3);padding:12px 2px 2px}
.rt-floor:first-child{padding-top:0}
/* Thermostat running: a faint wash of the heat or cool color over the card's usual background. */
.tstat.running-heat{background-image:linear-gradient(color-mix(in srgb,var(--heat) 13%,transparent),color-mix(in srgb,var(--heat) 7%,transparent));border-color:color-mix(in srgb,var(--heat) 30%,var(--stroke))}
.tstat.running-cool{background-image:linear-gradient(color-mix(in srgb,var(--cool) 13%,transparent),color-mix(in srgb,var(--cool) 7%,transparent));border-color:color-mix(in srgb,var(--cool) 30%,var(--stroke))}

/* ───────────────────────── Media ───────────────────────── */
.media{display:grid;grid-template-columns:1.35fr 1fr;gap:var(--gap);height:calc(100% - 58px)}
.bigplayer .scrub{margin-top:auto}
.bigplayer{display:flex;flex-direction:column;overflow:hidden}
.bigplayer .bg{position:absolute;inset:0;border-radius:inherit;background:var(--art);opacity:.35;filter:blur(60px) saturate(1.4);z-index:-1;transform:scale(1.3)}
.bigplayer .art{width:230px;height:230px;border-radius:28px;flex:none}
.bp-top{display:flex;gap:26px;align-items:flex-end;margin-top:14px}
.bp-top .meta{padding-bottom:6px;min-width:0}
.groups{display:flex;gap:8px;flex-wrap:wrap;margin-top:16px}
.bigplayer h2{margin:0;font-size:26px;font-weight:650;letter-spacing:-.02em}
.bigplayer .artist{color:var(--ink2);font-size:16px;font-weight:550;margin-top:4px}
.scrub{display:grid;grid-template-columns:auto 1fr auto;gap:12px;align-items:center;margin-top:20px;font-size:12px;color:var(--ink2);font-weight:550}
.scrub .prog{margin:0;height:6px;border-radius:3px}
.transport{display:flex;align-items:center;justify-content:center;gap:22px;margin-top:14px}
.transport .playbtn{width:66px;height:66px}
.transport .playbtn svg.i{width:26px;height:26px}
.vol{display:flex;align-items:center;gap:12px;margin-top:auto;padding-top:14px}
.hslider{--v:.5;position:relative;flex:1;height:40px;border-radius:20px;background:var(--track);overflow:hidden;touch-action:none;cursor:pointer}
.hslider i{position:absolute;inset:0;transform-origin:left;transform:scaleX(var(--v));background:var(--ink);opacity:.9;border-radius:20px}
.hslider.dragging i{transition:none}
.players{display:flex;flex-direction:column;gap:10px}
.player{display:grid;grid-template-columns:52px 1fr auto;gap:12px;align-items:center;padding:10px;border-radius:var(--r-md);background:var(--tile);border:1px solid var(--stroke);text-align:left;transition:transform .35s var(--spring)}
.player.sel{border-color:rgba(var(--glow),.55);background:rgba(var(--glow),.12)}
.player .art{width:52px;height:52px;border-radius:12px}
.player .art.off{background:var(--track)!important;box-shadow:none;display:grid;place-items:center;color:var(--ink3)}
.player .art.off::after{display:none}
.player b{font-size:14.5px;font-weight:600;display:block}
.player>div span{font-size:12.5px;color:var(--ink2);display:block;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
/* the equalizer beside what's playing: still bars unless the display moves, no popup is open and Clock Mode isn't up (228); only drawn while playing.
   The bars hop between three heights rather than gliding: a glide made the screen redraw every frame (about 12–15 % of a core at 2×), a hop only a few times a second */
.eq,.np .src .eq{display:inline-flex;gap:2px;align-items:flex-end;height:14px;margin-right:4px}
.eq i{width:3px;height:14px;background:var(--accent);border-radius:1px;transform-origin:50% 100%;transform:scaleY(.55)}
.eq i:nth-child(2){transform:scaleY(.9)}.eq i:nth-child(3){transform:scaleY(.4)}
.pg[data-motion=on]:not([data-sheet]):not([data-clock]) .eq i{animation:eq .9s steps(3,jump-none) infinite}
.pg[data-motion=on]:not([data-sheet]):not([data-clock]) .eq i:nth-child(2){animation-delay:-.3s}.pg[data-motion=on]:not([data-sheet]):not([data-clock]) .eq i:nth-child(3){animation-delay:-.6s}
@keyframes eq{0%,100%{transform:scaleY(.29)}50%{transform:scaleY(1)}}

/* ───────────────────────── Security ───────────────────────── */
.security{display:grid;grid-template-columns:1.55fr 1fr;gap:var(--gap);height:calc(100% - 58px)}
.security.onlycams{grid-template-columns:minmax(0,1fr)}   /* every list hidden: the cameras have the page (3.1.0) */
.cams{display:grid;grid-template-columns:repeat(2,1fr);grid-template-rows:1.4fr 1fr;gap:10px;height:100%}
.cam{position:relative;border-radius:var(--r-lg);overflow:hidden;background:#111 center/cover;border:1px solid var(--stroke);text-align:left}
.cam:first-child{grid-column:span 2}
.cam .feed{position:absolute;inset:0;background:center/cover;animation:camzoom 30s ease-in-out infinite alternate}
@keyframes camzoom{to{transform:scale(1.06) translate(-1%,1%)}}
.cam::after{content:"";position:absolute;inset:0;background:linear-gradient(transparent 55%,rgba(0,0,0,.65))}
.cam .lbl{position:absolute;left:14px;bottom:12px;z-index:2;color:#fff;font-weight:600;font-size:14.5px}
.cam .lbl small{display:block;font-size:12px;font-weight:500;opacity:.75}
.live{position:absolute;top:12px;left:12px;z-index:2;display:flex;align-items:center;gap:6px;height:24px;padding:0 10px;border-radius:12px;background:rgba(0,0,0,.45);backdrop-filter:blur(10px);-webkit-backdrop-filter:blur(10px);color:#fff;font-size:11px;font-weight:700;letter-spacing:.08em}
.live i{width:7px;height:7px;border-radius:50%;background:#ff4d4d;animation:blink 1.6s infinite}
@keyframes blink{50%{opacity:.25}}
.cam .ts{position:absolute;top:13px;right:14px;z-index:2;color:#fff;font-size:12px;font-weight:600;opacity:.85;font-variant-numeric:tabular-nums}
.sec-hero{display:flex;align-items:center;gap:16px;margin-bottom:16px}
.shield{width:64px;height:64px;border-radius:22px;display:grid;place-items:center}
.shield svg.i{width:32px;height:32px}
.shield.ok{background:color-mix(in srgb,var(--good) 18%,transparent);color:var(--good);box-shadow:0 0 40px -6px color-mix(in srgb,var(--good) 50%,transparent)}
.shield.warn{background:color-mix(in srgb,var(--warn) 18%,transparent);color:var(--warn);box-shadow:0 0 40px -6px color-mix(in srgb,var(--warn) 50%,transparent)}
.sec-hero h2{margin:0;font-size:22px;font-weight:650;letter-spacing:-.02em}
.sec-hero span{color:var(--ink2);font-size:14px;font-weight:500}
.locks{display:flex;flex-direction:column;gap:8px;margin-top:14px}
.lockrow{display:flex;align-items:center;gap:12px;padding:10px 10px 10px 12px;border-radius:var(--r-md);background:var(--tile);border:1px solid var(--stroke)}
.lockrow .ic{width:38px;height:38px;border-radius:12px;display:grid;place-items:center;background:var(--track)}
.lockrow.bad .ic{background:color-mix(in srgb,var(--warn) 18%,transparent);color:var(--warn)}
.lockrow.ok .ic{color:var(--good)}
.lockrow b{font-size:14.5px;font-weight:600;display:block}
.lockrow span{font-size:12.5px;color:var(--ink2)}
.lockrow .chip{margin-left:auto}
.lockrow.busy .chip{opacity:.55;pointer-events:none}

/* ───────────────────────── Calendar & tasks ───────────────────────── */
.cal-page{display:flex;flex-direction:column;min-height:0}
.cal-month{height:calc(100% - 4px)}
.cal-month>.card{min-height:260px}
[data-layout=portrait] #view>.view[data-key=calendar]{height:100%}
.cal-h{gap:12px;flex-wrap:wrap}
.cal-h h1{white-space:nowrap}
.cal-leg{display:flex;gap:6px;flex-wrap:wrap;min-width:0}
.cal-page{min-width:0;max-width:100%}
.cal-month .cal-leg{flex:1 1 0;flex-wrap:nowrap;overflow-x:auto;scrollbar-width:none;align-self:center;contain:inline-size}   /* GitHub #15: Safari let a long chip row widen the whole page; contain gives it no width of its own */
.cal-month .cal-leg::-webkit-scrollbar{display:none}
.cal-month .cal-leg span{flex:none}
.cal-leg span{display:inline-flex;align-items:center;gap:6px;font-size:12.5px;font-weight:600;padding:4px 10px;border-radius:99px;background:var(--tile);border:1px solid var(--stroke);color:var(--ink2)}
.cal-leg i{width:8px;height:8px;border-radius:50%;background:var(--c)}
.cm{flex:1;min-height:0;display:flex;flex-direction:column;padding:0;overflow:hidden}
.cm-dow{display:grid;grid-template-columns:repeat(7,minmax(0,1fr));border-bottom:1px solid var(--stroke)}
.cm-dow div{font-size:11px;font-weight:700;letter-spacing:.08em;color:var(--ink3);text-align:center;padding:8px 0;text-transform:uppercase}
.cm-weeks{flex:1;min-height:0;display:flex;flex-direction:column}
.cm-wk{flex:1;min-height:0;position:relative;display:grid;grid-template-columns:repeat(7,minmax(0,1fr));row-gap:2px;align-content:start;border-bottom:1px solid var(--stroke);overflow:hidden}
.cm-wk:last-child{border-bottom:0}
.cm-bg{position:absolute;inset:0;display:grid;grid-template-columns:repeat(7,minmax(0,1fr))}
.cm-day{border-left:1px solid var(--stroke);display:flex;justify-content:center;align-items:flex-start;padding-top:5px;border-radius:0;transition:background .2s}
.cm-day:first-child{border-left:0}
.cm-day:active{background:color-mix(in srgb,var(--ink) 6%,transparent)}
.cm-day.out{background:color-mix(in srgb,var(--ink) 3%,transparent)}
.cm-day.out .cm-n{opacity:.4}
.cm-n{font-size:13px;font-weight:600;color:var(--ink2);width:24px;height:24px;display:grid;place-items:center;border-radius:50%}
.cm-day.today .cm-n{background:var(--accent);color:var(--accent-ink);font-weight:700}
.cm-e,.cm-more{position:relative;z-index:1;margin:0 4px;min-width:0;font-size:12px;line-height:22px;height:22px;border-radius:6px;padding:0 6px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;font-weight:600;color:var(--ink);text-align:left}
.cm-e.bar{background:var(--c);color:#fff;text-shadow:0 1px 1px rgba(0,0,0,.25)}
.cm-e.bar.from{border-top-left-radius:0;border-bottom-left-radius:0;margin-left:0}
.cm-e.bar.on{border-top-right-radius:0;border-bottom-right-radius:0;margin-right:0}
.cm-e.timed{display:flex;align-items:center;gap:5px;padding:0 4px}
.cm-e.timed:active{background:color-mix(in srgb,var(--c) 18%,transparent)}
.cm-e.timed i{flex:none;width:7px;height:7px;border-radius:50%;background:var(--c)}
.cm-e.timed small{flex:none;color:var(--ink2);font-weight:550;font-size:11.5px}
.cm-e.timed span{overflow:hidden;text-overflow:ellipsis}
.cm-e.past{opacity:.5}
.cm-more{color:var(--ink2);font-size:11.5px;font-weight:650}
.cal-h .end{gap:8px;align-items:center}
.cal-seg{padding:3px;border-radius:13px}
.cal-seg button{height:30px;padding:0 12px;border-radius:10px}
.ct{flex:1;min-height:0;display:flex;flex-direction:column;padding:0;overflow:hidden}
.ct-head,.ct-all,.ct-grid{display:grid}
.ct-head{border-bottom:1px solid var(--stroke)}
.ct-d{display:flex;flex-direction:column;align-items:center;gap:2px;padding:6px 0 7px;border-radius:0;line-height:1}
.ct-d small{font-size:11px;font-weight:700;letter-spacing:.08em;text-transform:uppercase;color:var(--ink3)}
.ct-d b{font-size:17px;font-weight:650;width:30px;height:30px;display:grid;place-items:center;border-radius:50%;color:var(--ink2)}
.ct-d.today small{color:var(--accent)}
.ct-d.today b{background:var(--accent);color:var(--accent-ink);font-weight:700}
.ct-all{row-gap:2px;padding:4px 0;border-bottom:1px solid var(--stroke)}
.ct-all .cm-e,.ct-all .cm-more{margin:0 3px}
.ct-body{flex:1;min-height:0;overflow-y:auto;overscroll-behavior:contain;-webkit-overflow-scrolling:touch}
.ct-grid{position:relative;min-height:100%;background:linear-gradient(to bottom,var(--stroke) 0 1px,transparent 1px) 0 0/100% calc(100% / var(--hrs)) repeat-y}
.ct-hrs{position:relative}
.ct-hrs span{position:absolute;right:8px;transform:translateY(-50%);font-size:10.5px;font-weight:600;color:var(--ink3);white-space:nowrap}
.ct-col{position:relative;border-left:1px solid var(--stroke);min-width:0}
.ct-week .ct-col.today{background:color-mix(in srgb,var(--accent) 5%,transparent)}
.ct-e{position:absolute;z-index:1;box-sizing:border-box;padding:1px 3px 0 1px;min-width:0;overflow:hidden;text-align:left}
.ct-e::before{content:'';position:absolute;inset:1px 2px 1px 1px;border-radius:6px;background:color-mix(in srgb,var(--c) 28%,transparent);border-left:3px solid var(--c)}
.ct-e b,.ct-e small{position:relative;display:block;padding-left:7px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;line-height:1.25}
.ct-e b{font-size:12px;font-weight:650;color:var(--ink);padding-top:2px}
.ct-e small{font-size:11px;font-weight:550;color:var(--ink2)}
.ct-e:not(.tall){display:flex;align-items:center;gap:5px}
.ct-e:not(.tall) b{padding-top:0}
.ct-e:not(.tall) small{padding-left:0;flex:none}
.ct-day .ct-e b{font-size:13.5px}
.ct-day .ct-e small{font-size:12px}
.ct-e.past{opacity:.5}
.ct-now{position:absolute;left:0;right:0;height:2px;margin-top:-1px;background:#ef4444;z-index:2;pointer-events:none}
.ct-now::before{content:'';position:absolute;left:-5px;top:-4px;width:10px;height:10px;border-radius:50%;background:#ef4444}
.cal-list{height:calc(100% - 4px)}
.cl{flex:1;min-height:0;padding:6px 16px}
.cl-day{display:grid;grid-template-columns:48px minmax(0,1fr);gap:12px;padding:10px 0;border-top:1px solid var(--stroke)}
.cl-day:first-child{border-top:0}
.cl-date{display:flex;flex-direction:column;align-items:center;padding-top:4px;line-height:1}
.cl-date small{font-size:10.5px;font-weight:700;letter-spacing:.08em;text-transform:uppercase;color:var(--ink3)}
.cl-date b{font-size:22px;font-weight:700;margin-top:3px}
.cl-day.today .cl-date small{color:var(--accent)}
.cl-day.today .cl-date b{background:var(--accent);color:var(--accent-ink);width:34px;height:34px;display:grid;place-items:center;border-radius:50%;margin-top:4px;font-size:18px}
.cl-evs{display:flex;flex-direction:column;gap:6px;min-width:0}
.cl-e{display:block;width:100%;text-align:left;padding:9px 12px;border-radius:10px;background:color-mix(in srgb,var(--c) 16%,transparent);border-left:4px solid var(--c);min-width:0;line-height:1.3}
.cl-e.bar{background:var(--c);border-left-color:transparent;color:#fff}
.cl-e b{display:block;font-size:14.5px;font-weight:650;color:var(--ink);white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.cl-e>span{display:block;font-size:12.5px;color:var(--ink2);white-space:nowrap;overflow:hidden;text-overflow:ellipsis;margin-top:2px}
.cl-e.bar b{color:#fff}.cl-e.bar>span{color:rgba(255,255,255,.88)}
.cl-e.past{opacity:.5}
.cl-e .cl-prog{height:3px;border-radius:2px;background:color-mix(in srgb,var(--c) 30%,transparent);margin-top:6px;overflow:hidden}
.cl-prog i{display:block;height:100%;background:var(--c)}
.cl-none{font-size:13px;color:var(--ink3);padding:8px 0}
.cal-day-list{max-height:min(60vh,520px);overflow:auto}
.ce-h .ce-sw{flex:none;width:14px;height:14px;border-radius:4px;background:var(--c);margin:0 4px}
.ce-body{display:flex;flex-direction:column;gap:12px;padding:2px 4px 6px}
.ce-line{display:flex;align-items:center;gap:12px;font-size:15px;font-weight:550}
.ce-line>svg.i{flex:none;width:20px;height:20px;color:var(--ink2)}
.ce-line .cal-dot{display:inline-block;width:9px;height:9px;border-radius:50%;background:var(--c);margin-right:8px}
.ce-desc{margin:4px 0 0;font-size:14px;line-height:1.5;color:var(--ink2);white-space:pre-wrap;overflow-wrap:anywhere;max-height:40vh;overflow:auto}
.tasks{display:grid;grid-template-columns:repeat(3,1fr);gap:var(--gap);height:calc(100% - 58px)}
.task{display:flex;align-items:center;gap:12px;padding:11px 8px;border-radius:14px;text-align:left;width:100%;font-size:14.5px;font-weight:550;transition:opacity .3s}
.task .box{width:24px;height:24px;border-radius:8px;border:2px solid var(--ink3);display:grid;place-items:center;flex:none;transition:all .3s var(--spring)}
.task .box svg.i{width:15px;height:15px;stroke-width:3;opacity:0;transform:scale(.4);transition:all .3s var(--spring)}
.task.done{opacity:.5}
.task.done .t{text-decoration:line-through}
.task.done .box{background:var(--accent);border-color:var(--accent);color:var(--accent-ink)}
.task.done .box svg.i{opacity:1;transform:none}
.task .who{margin-left:auto;width:26px;height:26px;font-size:11px;box-shadow:none}
.task small{display:block;font-size:12px;color:var(--ink3);font-weight:500}

/* ───────────────────────── Settings ───────────────────────── */
.settings{display:grid;grid-template-columns:1fr 1fr;gap:var(--gap);align-content:start}
.set-row{display:flex;align-items:center;gap:12px;padding:12px 0;border-top:1px solid var(--stroke)}
.set-row:first-of-type{border-top:0}
.set-row b{font-size:14.5px;font-weight:600;display:block}
.set-row span{font-size:12.5px;color:var(--ink2)}
.set-row .end{margin-left:auto}
.swatches{display:flex;gap:10px}
.swatches button{width:34px;height:34px;border-radius:50%;background:var(--c);box-shadow:inset 0 0 0 2px rgba(255,255,255,.18);transition:transform .3s var(--spring)}
.swatches button[aria-pressed=true]{box-shadow:0 0 0 3px var(--glass-solid),0 0 0 5px var(--c)}
input[type=range]{accent-color:var(--accent);width:220px}

.settings .wide{grid-column:span 2}
.sc-card{display:flex;flex-direction:column}
.sc-card .shortcuts{overflow-y:auto;scrollbar-width:none;margin:-4px;padding:4px;align-content:start}
.sc.add{border:1.5px dashed var(--stroke-hi);background:transparent;color:var(--ink2)}
.sc.add .ic{background:rgba(var(--glow),.16);color:var(--accent)}
.sc.add.first{grid-column:span 2;min-height:130px;align-items:center;justify-content:center;text-align:center;font-size:16px}
.sc.add.first small{display:block;font-size:12.5px;color:var(--ink3);font-weight:500;margin-top:4px}
.sc.wiggle{animation:wig .32s ease-in-out infinite alternate;overflow:visible}
.sc.wiggle:nth-child(2n){animation-delay:-.16s}
@keyframes wig{from{transform:rotate(-.9deg)}to{transform:rotate(.9deg)}}
.sc .rm{position:absolute;top:-7px;left:-7px;width:24px;height:24px;border-radius:50%;background:var(--bad);color:#fff;display:grid;place-items:center;z-index:2;box-shadow:0 2px 8px rgba(0,0,0,.4)}
.sc .rm svg.i{width:14px;height:14px;stroke-width:3}
.picker-tabs{margin-bottom:14px}
.picker{display:grid;grid-template-columns:repeat(2,1fr);gap:8px;max-height:380px;overflow:auto;scrollbar-width:none}
.pick{display:flex;align-items:center;gap:12px;padding:10px 12px;border-radius:var(--r-md);background:var(--tile);border:1px solid var(--stroke);text-align:left;transition:transform .3s var(--spring)}
.pick .ic{width:38px;height:38px;border-radius:12px;display:grid;place-items:center;background:var(--track);flex:none}
.pick b{display:block;font-size:14px;font-weight:600}
.pick small{display:block;font-size:11.5px;color:var(--ink3);white-space:nowrap;overflow:hidden;text-overflow:ellipsis;max-width:220px}
.pick b>small.pk-room{display:inline!important;margin-left:7px;font-weight:500;max-width:none;vertical-align:baseline}   /* 3.7.1: a light's room after its name */
.pick .st{margin-left:auto;width:28px;height:28px;border-radius:50%;display:grid;place-items:center;border:1.5px solid var(--stroke-hi);flex:none}
.pick .st svg.i{width:15px;height:15px;stroke-width:2.6}
.pick.sel{border-color:rgba(var(--glow),.5);background:rgba(var(--glow),.1)}
.pick.sel .st{background:var(--accent);border-color:var(--accent);color:var(--accent-ink)}
.pick.sel .ic{color:var(--accent)}
select.sel{appearance:none;-webkit-appearance:none;height:44px;min-width:240px;padding:0 40px 0 16px;border-radius:14px;border:1px solid var(--stroke-hi);background:var(--tile) url("data:image/svg+xml;utf8,<svg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 24 24' width='18' height='18' fill='none' stroke='%23999' stroke-width='2'><path d='m6 9 6 6 6-6'/></svg>") no-repeat right 14px center;color:var(--ink);font:600 15px var(--font)}
select.sel option,select.sel optgroup{background:var(--glass-solid);color:var(--ink)}
.switch{width:56px;height:32px;border-radius:16px;background:var(--track);position:relative;transition:background .3s;border:1px solid var(--stroke)}
.switch i{position:absolute;top:3px;left:3px;width:24px;height:24px;border-radius:50%;background:#fff;box-shadow:0 2px 6px rgba(0,0,0,.3);transition:transform .35s var(--spring)}
.switch.on{background:var(--accent)}.switch.on i{transform:translateX(24px)}
.presets{display:flex;gap:8px;flex-wrap:wrap;justify-content:flex-end}
.togs{display:flex;gap:8px;flex-wrap:wrap}
.chip.tog{height:40px;color:var(--ink2)}
.chip.tog.on{background:rgba(var(--glow),.16);border-color:rgba(var(--glow),.5);color:var(--ink)}
.chip.tog svg.ck{width:15px;height:15px;color:var(--accent);stroke-width:2.6}
.chip.tog small{font-size:11px;color:var(--accent);font-weight:700;text-transform:uppercase;letter-spacing:.05em}
.chip.tog:disabled{opacity:1;cursor:default}
.rgroup{display:grid;grid-template-columns:90px 1fr;gap:10px;align-items:start;margin-bottom:10px}
.rgroup>span{font-size:13px;color:var(--ink3);font-weight:600;padding-top:11px}
.link{color:var(--accent);font-weight:700;text-transform:none;letter-spacing:0;font-size:12px;margin-left:6px}
.note{display:flex;gap:8px;align-items:center;font-size:13px;color:var(--warn);margin:6px 0}
.note svg.i{width:16px;height:16px}
.lockscreen{max-width:440px;margin:90px auto 0;text-align:center;padding:40px 30px}
.lockscreen h2{margin:0;font-size:24px;letter-spacing:-.02em}
.lockscreen p{color:var(--ink2);margin:8px 0 24px}
.lockscreen .hint{font-size:12px;color:var(--ink3);margin:16px 0 0}
.pin-dots{display:flex;gap:14px;justify-content:center;margin:6px 0 22px}
.pin-dots i{width:14px;height:14px;border-radius:50%;border:2px solid var(--ink3);transition:all .2s}
.pin-dots i.f{background:var(--accent);border-color:var(--accent)}
.pin-dots.shake{animation:shake .4s}
@keyframes shake{25%{transform:translateX(-10px)}75%{transform:translateX(10px)}}
.keypad{display:grid;grid-template-columns:repeat(3,76px);gap:14px;justify-content:center}
.keypad button{height:76px;border-radius:50%;background:var(--tile);border:1px solid var(--stroke);font-size:26px;font-weight:500;transition:transform .25s var(--spring)}
.keypad button:active{transform:scale(.9);background:var(--tile-press)}
.sheet.pin{width:420px;text-align:center}
/* ───────────────────────── Sheets, toasts, overlays ───────────────────────── */
.scrim{position:absolute;inset:0;z-index:40;background:var(--scrim);backdrop-filter:blur(8px);-webkit-backdrop-filter:blur(8px);animation:fade .3s both}
.scrim.out{animation:fade .25s reverse both}
@keyframes fade{from{opacity:0}}
.sheet{position:absolute;z-index:41;left:50%;top:50%;width:min(760px,calc(100% - 80px));max-height:calc(100% - 60px);overflow:auto;transform:translate(-50%,-50%);border-radius:34px;padding:26px;background:var(--glass);border:1px solid var(--stroke-hi);box-shadow:var(--sheen),0 40px 100px -30px rgba(0,0,0,.7);backdrop-filter:blur(50px) saturate(1.8);-webkit-backdrop-filter:blur(50px) saturate(1.8);animation:pop .45s var(--spring) both;scrollbar-width:none}
.pg[data-theme=dark] .sheet{background:rgba(30,33,43,.78)}
.pg[data-theme=light] .sheet{background:rgba(250,250,252,.85)}
.sheet.out{animation:popout .22s var(--ease) both}
@keyframes pop{from{opacity:0;transform:translate(-50%,-46%) scale(.94)}}
@keyframes popout{to{opacity:0;transform:translate(-50%,-48%) scale(.97)}}
.sheet-h{display:flex;align-items:center;gap:14px;margin-bottom:18px}
.sheet-h h2{margin:0;font-size:23px;font-weight:650;letter-spacing:-.02em}
.sheet-h span{color:var(--ink2);font-size:14px;font-weight:500}
.sheet-h .end{margin-left:auto}
.light-detail{display:grid;grid-template-columns:150px 1fr;gap:28px;align-items:stretch}
.vslider{--v:.5;position:relative;height:330px;border-radius:40px;background:var(--track);overflow:hidden;touch-action:none;cursor:pointer;border:1px solid var(--stroke)}
.vslider i{position:absolute;inset:0;transform-origin:bottom;transform:scaleY(var(--v));background:linear-gradient(0deg,rgba(var(--tglow,var(--glow)),.95),rgba(var(--tglow,var(--glow)),.65))}
.vslider .val{position:absolute;left:0;right:0;bottom:22px;text-align:center;font-size:28px;font-weight:600;letter-spacing:-.02em;color:#fff;text-shadow:0 1px 10px rgba(0,0,0,.35)}
.vslider svg.i{position:absolute;top:22px;left:50%;margin-left:-14px;width:28px;height:28px;color:#fff;opacity:.9}
.ct-sw{display:grid;grid-template-columns:repeat(5,1fr);gap:10px;margin-top:10px}
.ct-sw button{aspect-ratio:1;border-radius:50%;background:var(--c);box-shadow:inset 0 0 0 1px rgba(0,0,0,.15);transition:transform .3s var(--spring)}
.ct-sw button[aria-pressed=true]{box-shadow:0 0 0 3px var(--glass-solid),0 0 0 5px var(--c);transform:scale(.92)}
.ct-sw button:active{transform:scale(.85)}
.sect-t{font-size:12px;font-weight:650;letter-spacing:.08em;text-transform:uppercase;color:var(--ink3);margin:18px 0 8px}
.sect-t:first-child{margin-top:0}
.gn-list{display:flex;flex-direction:column;gap:8px}
.gn{display:flex;align-items:center;gap:12px;padding:12px 14px;border-radius:var(--r-md);background:var(--tile);border:1px solid var(--stroke);font-size:14.5px;font-weight:550}
.gn .st{width:28px;height:28px;border-radius:50%;display:grid;place-items:center;flex:none}
.gn .st svg.i{width:16px;height:16px;stroke-width:2.4}
.gn.todo .st{background:color-mix(in srgb,var(--warn) 18%,transparent);color:var(--warn)}
.gn.ok .st{background:color-mix(in srgb,var(--good) 18%,transparent);color:var(--good)}
.gn.manual .st{background:color-mix(in srgb,var(--bad) 18%,transparent);color:var(--bad)}
.gn.manual{border-color:color-mix(in srgb,var(--bad) 35%,transparent)}
.gn.busy .st{border:2.5px solid var(--track);border-top-color:var(--accent);animation:spin .8s linear infinite}
.gn>span:last-child{margin-left:auto;font-size:12.5px;color:var(--ink2)}
.sheet-actions{display:flex;justify-content:flex-end;gap:10px;margin-top:20px}
.btn{height:50px;padding:0 24px;border-radius:25px;font-size:15px;font-weight:650;background:var(--tile);border:1px solid var(--stroke);display:inline-flex;align-items:center;gap:8px;transition:transform .3s var(--spring)}
.btn:active{transform:scale(.95)}
.btn.primary{background:var(--accent);color:var(--accent-ink);border-color:transparent}
.btn.danger{background:color-mix(in srgb,var(--bad) 20%,transparent);color:var(--bad)}
.doorbell .cam{height:340px;grid-column:auto}
.room-sheet .tiles{grid-template-columns:repeat(3,1fr)}

#toasts{position:absolute;z-index:60;left:50%;bottom:22px;transform:translateX(-50%);display:flex;flex-direction:column;gap:8px;align-items:center;pointer-events:none}
.toast{pointer-events:auto;display:flex;align-items:center;gap:12px;height:52px;padding:0 8px 0 18px;border-radius:26px;background:rgba(24,26,34,.86);color:#fff;border:1px solid rgba(255,255,255,.1);box-shadow:0 20px 50px -20px #000;backdrop-filter:blur(30px);-webkit-backdrop-filter:blur(30px);font-size:14px;font-weight:550;animation:toastin .5s var(--spring) both}
.toast.out{animation:toastout .3s var(--ease) both}
.toast svg.i{width:18px;height:18px;color:var(--accent)}
.toast button{height:38px;padding:0 14px;border-radius:19px;background:rgba(255,255,255,.12);font-weight:650;font-size:13px}
.toast:not(:has(button)){padding-right:18px}
@keyframes toastin{from{opacity:0;transform:translateY(20px) scale(.9)}}
@keyframes toastout{to{opacity:0;transform:translateY(10px) scale(.95)}}

/* Bedside / night mode */
#night{position:absolute;inset:0;z-index:80;background:#000;display:none;color:#ff9f5a;cursor:pointer}
#night.on{display:grid;place-items:center;animation:fade 1s both}
#night .nclock{font-size:200px;font-weight:200;letter-spacing:-.06em;line-height:1;text-align:center;opacity:.55;font-variant-numeric:tabular-nums}
#night .nsub{text-align:center;font-size:18px;font-weight:500;opacity:.4;margin-top:12px;display:flex;gap:22px;justify-content:center;align-items:center}
#night .nsub svg.i{width:18px;height:18px}
#night .nctl{position:absolute;bottom:40px;left:50%;transform:translateX(-50%);display:flex;gap:14px;opacity:0;transition:opacity .5s}
#night.reveal .nctl{opacity:1}
#night .nctl button{height:54px;padding:0 22px;border-radius:27px;border:1px solid #ff9f5a33;color:#ff9f5a;background:#1a0d05;font-size:15px;font-weight:600;display:flex;gap:8px;align-items:center}
#night .hint{position:absolute;top:30px;width:100%;text-align:center;font-size:13px;opacity:.25}

/* ═════════════ Responsive layouts — chosen from the display's size & shape, not the browser's ═════════════ */
.ui{position:absolute;inset:0;zoom:var(--z,1)}   /* no width or height: percentages already ignore the element's own zoom */
#night{container-type:size}
#night .nclock{font-size:min(200px,34cqh,26cqw)}
.hero-alert{display:none}
.pg:not([data-layout=wide]) .home .col{display:contents}
.a-clock{grid-area:clock}.a-agenda{grid-area:agenda}.a-room{grid-area:room}.a-status{grid-area:status}.a-sc{grid-area:sc}
.pg:not([data-layout=wide]) #view{overflow-y:auto;scrollbar-width:none}
.pg:not([data-layout=wide]) :is(.climate,.media,.security,.cal,.tasks){height:auto}
.pg:not([data-layout=wide]) .card.scroll{max-height:none;height:auto;-webkit-mask-image:none}

/* compact: short landscape (≈1024×600) */
[data-layout=compact] .app{grid-template-columns:76px 1fr}
:is([data-layout=compact],[data-layout=mini]) .navbtn{width:58px;font-size:0;gap:0;padding:4px 0}
:is([data-layout=compact],[data-layout=mini]) .navbtn .pill{width:50px;height:42px;border-radius:15px}
:is([data-layout=compact],[data-layout=mini]) .navbtn .dot{top:4px;right:6px}
[data-layout=compact] .home{grid-template-columns:minmax(0,1.5fr) minmax(260px,1fr);grid-template-rows:auto auto 1fr;grid-template-areas:"room clock" "room status" "room sc"}
[data-layout=compact] .a-agenda{display:none!important}
[data-layout=compact] .home{grid-template-rows:auto auto minmax(0,1fr)!important;grid-template-areas:"room clock" "room glance" "room sc"!important}
[data-layout=compact] .a-status{display:none!important}
[data-layout=compact] .hero-alert{display:inline-flex;margin-top:10px;color:var(--warn)}
[data-layout=compact] :is(.rscenes,.greet){display:none}
[data-layout=compact] .a-sc{min-height:0;display:flex;flex-direction:column}
[data-layout=compact] .a-sc .shortcuts{flex:1;min-height:0}
[data-layout=compact] .roomcard .tiles{grid-auto-rows:minmax(92px,110px)}
[data-layout=compact] .tile b{margin-top:8px}
[data-layout=compact] .hero{padding:16px 18px}
[data-layout=compact] .clock{font-size:58px}
[data-layout=compact] .greet{font-size:16px;margin-top:6px}
[data-layout=compact] .alarm{margin-top:10px;padding:8px 10px}
[data-layout=compact] .tile{min-height:100px;padding:13px}
[data-layout=compact] .card{padding:16px}
[data-layout=compact] main{padding:12px 14px 12px 0}

/* mini: very short landscape (Echo Show 5 ≈960×480 / 640×320) */
[data-layout=mini] .app{grid-template-columns:64px 1fr}
[data-layout=mini] .rail{padding:8px 0;gap:2px;overflow-y:auto;scrollbar-width:none}
[data-layout=mini] .logo,[data-layout=mini] [data-act=night].navbtn{display:none}
[data-layout=mini] .navbtn .pill{width:46px;height:36px;border-radius:13px}
[data-layout=mini] main{padding:8px 10px 8px 0}
[data-layout=mini]{--gap:8px}
[data-layout=mini] .home{grid-template-columns:minmax(0,1.7fr) minmax(170px,1fr);grid-template-rows:auto minmax(0,1fr);grid-template-areas:"clock glance" "room sc"}
[data-layout=mini] :is(.a-agenda,.a-status){display:none!important}
[data-layout=mini] .date{white-space:nowrap}
[data-layout=mini] .a-room,[data-layout=mini] .a-sc{min-height:0;display:flex;flex-direction:column}
[data-layout=mini] .a-sc .shortcuts{flex:1;min-height:0}
[data-layout=mini] .card{padding:12px;border-radius:20px}
[data-layout=mini] .hero{display:flex;align-items:center;gap:16px;padding:8px 14px}
[data-layout=mini] .clock{font-size:40px}
[data-layout=mini] .clock small{font-size:13px}
[data-layout=mini] .greet{display:none}
[data-layout=mini] .date{margin:0;font-size:13px}
[data-layout=mini] .alarm{display:none}
[data-layout=mini] .hero-alert{display:inline-flex;height:30px;color:var(--warn)}
[data-layout=mini] .room-h{margin-bottom:8px}
[data-layout=mini] .room-h h2{font-size:17px}
[data-layout=mini] :is(.room-h .meta,.room-h .eyebrow,.rscenes,.cstrip,.roomcard .np){display:none}
[data-layout=mini] .roomcard .tiles{grid-template-columns:repeat(auto-fill,minmax(128px,1fr))!important;grid-auto-rows:auto;gap:8px;overflow-y:auto;scrollbar-width:none}
[data-layout=mini] .tile{min-height:72px;padding:10px;border-radius:16px}
[data-layout=mini] .tile .ic{width:32px;height:32px}
[data-layout=mini] .tile .ic svg.i{width:18px;height:18px}
[data-layout=mini] .tile b{font-size:13px;margin-top:6px}
[data-layout=mini] .tile small,[data-layout=mini] .tile .pct{font-size:11.5px}
[data-layout=mini] .tile.fan .pct{font-size:11.5px}
[data-layout=mini] .a-sc .card-h{margin-bottom:8px}
[data-layout=mini] .shortcuts{grid-template-columns:1fr;gap:6px}
[data-layout=mini] .sc{flex-direction:row;align-items:center;justify-content:flex-start;min-height:44px;padding:6px 10px 6px 6px;font-size:13px}
[data-layout=mini] .sc .ic{width:30px;height:30px}
[data-layout=mini] .sc.add.first{grid-column:auto;min-height:80px}
[data-layout=mini] .page-h{margin-bottom:10px}
[data-layout=mini] .page-h h1{font-size:24px}
[data-layout=mini] .page-h .sub{display:none}
[data-layout=mini] .clock{letter-spacing:-.04em}
/* extra-short (≤400px tall): single-row tiles */
[data-tiny] .tile{min-height:50px;flex-direction:row;align-items:center;justify-content:flex-start;gap:10px;padding:8px 10px}
[data-tiny] .tile .top{display:contents}
[data-tiny] .tile b{margin:0}
[data-tiny] .tile .pct{order:3;margin-left:auto}
[data-tiny] .tile .pct:empty{display:none}
[data-tiny] .roomcard .tiles{grid-template-columns:repeat(auto-fill,minmax(150px,1fr))!important}
/* item 57: one line each for the name and the status, cut short, so a long name never makes the row taller */
[data-tiny] .tile>span:last-child{min-width:0;flex:1}
[data-tiny] .tile :is(b,small){white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
[data-tiny] .hero{padding:4px 12px}
[data-tiny] .clock{font-size:32px}
[data-tiny] .room-h{margin-bottom:6px}
[data-tiny] .room-h .chip{height:30px;padding:0 10px}
[data-tiny] .room-h .iconbtn{width:30px;height:30px}
[data-tiny] .sc{min-height:38px}

/* portrait: vertical tablets & 10" displays */
[data-bar] .app{grid-template-columns:1fr}
[data-bar] .rail{position:absolute;left:14px;right:14px;bottom:14px;flex-direction:row;justify-content:space-around;gap:0;padding:6px;border-radius:30px;background:var(--glass);border:1px solid var(--stroke);box-shadow:var(--sheen),var(--shadow);backdrop-filter:blur(34px) saturate(1.7);-webkit-backdrop-filter:blur(34px) saturate(1.7)}
[data-bar] :is(.rail .logo,.rail .spacer){display:none}
[data-bar] .navbtn{flex:1;width:auto;padding:6px 0 4px}
[data-bar] .navbtn .pill{width:52px;height:30px}
:is([data-layout=portrait],[data-layout=phone]) main{padding:16px 16px 0}
:is([data-layout=portrait],[data-layout=phone]) #view>.view{padding-bottom:110px;height:auto;min-height:100%}
[data-layout=portrait] .home{grid-template-columns:1fr 1fr;grid-template-rows:auto;grid-template-areas:"clock clock" "status status" "room room" "sc agenda"}
[data-layout=phone] .home{grid-template-columns:1fr;grid-template-areas:"clock" "status" "room" "sc" "agenda"}
:is([data-layout=portrait],[data-layout=phone]) .home{height:auto}
[data-layout=portrait] .roomcard .tiles{grid-template-columns:repeat(3,1fr)!important}
[data-layout=phone] .roomcard .tiles{grid-template-columns:repeat(2,1fr)!important}
:is([data-layout=portrait],[data-layout=phone]) .a-agenda{min-height:300px}
[data-layout=phone] .navbtn{font-size:0;gap:0}
[data-layout=phone] .clock{font-size:64px}
/* other views */
:is([data-layout=portrait],[data-layout=phone]) :is(.media,.security,.tasks,.settings){grid-template-columns:1fr}
:is([data-layout=portrait],[data-layout=phone]) .settings .wide{grid-column:auto}
:is([data-layout=portrait],[data-layout=compact],[data-layout=mini]) .climate{grid-template-columns:1fr 1fr}
:is([data-layout=portrait],[data-layout=compact],[data-layout=mini]) .climate>.card:last-child{grid-column:1/-1}
[data-layout=phone] .climate{grid-template-columns:1fr}
.pg:not([data-layout=wide]) .cams{height:auto;grid-template-rows:none;grid-auto-rows:minmax(170px,auto)}
.pg:not([data-layout=wide]) .cam:first-child{min-height:260px}
[data-layout=mini] .tasks{grid-template-columns:repeat(3,1fr)}
:is([data-layout=portrait],[data-layout=phone]) .bigplayer .art{width:180px;height:180px}
[data-layout=phone] .bp-top{flex-direction:column;align-items:flex-start}
/* sheets on small screens */
.pg:is([data-layout=mini],[data-layout=phone],[data-layout=compact]) .sheet{width:calc(100% - 24px);max-height:calc(100% - 24px);padding:18px;border-radius:26px}
:is([data-layout=mini],[data-layout=phone]) .light-detail{grid-template-columns:110px 1fr;gap:16px}
/* Mini (Echo Show 8 and similar) and tiny: popups sized for the screen, with the page still showing around them. Panels full of controls
   (a light, fan, shade, room, the weather, a history) stay wide; menus, lists and questions are narrower. Full-screen ones keep their own size. */
.pg[data-layout=mini] #sheet-root .sheet{width:min(560px,calc(100% - 96px));max-height:calc(100% - 40px);padding:16px 18px;border-radius:24px}
.pg[data-layout=mini] #sheet-root .sheet:is(.s-light,.s-fan,.s-cover,.s-room,.s-history,.s-group,.s-players,.s-add-players,.s-found,.s-picker,.s-media-pick,.s-player,.s-state-history){width:min(720px,calc(100% - 64px))}
.pg[data-layout=mini] .sheet-h{gap:12px;margin-bottom:14px}
.pg[data-layout=mini] .sheet-h h2{font-size:20px}
.pg[data-layout=mini] .sheet-h span{font-size:13px}
.pg[data-layout=mini] .sheet-h .iconbtn{width:40px;height:40px}
.pg[data-tiny] #sheet-root .sheet{width:min(520px,calc(100% - 56px));max-height:calc(100% - 20px);padding:12px 14px;border-radius:20px}
.pg[data-tiny] #sheet-root .sheet:is(.s-light,.s-fan,.s-cover,.s-room,.s-history,.s-group,.s-players,.s-add-players,.s-found,.s-picker,.s-media-pick,.s-player,.s-state-history){width:calc(100% - 28px)}
.pg[data-tiny] .sheet-h{margin-bottom:10px}
.pg[data-tiny] .sheet-h h2{font-size:18px}
.pg[data-tiny] .sheet-h .iconbtn{width:36px;height:36px}
.pg[data-tiny] .light-detail{grid-template-columns:96px 1fr;gap:12px}
.pg[data-tiny] .vslider{height:170px}
/* Press-and-hold menus and their steps (rename): a list of rows, so no wider than the rows need, on every layout but the phone's bottom sheet.
   Rows stay at least 44px to tap; the tiny Mini tightens them a little more. */
.pg:not([data-layout=phone]) #sheet-root .sheet.s-item{width:min(520px,calc(100% - 64px))}
.pg[data-layout=mini] #sheet-root .sheet.s-item{width:min(480px,calc(100% - 96px))}
.pg[data-tiny] #sheet-root .sheet.s-item{width:min(460px,calc(100% - 48px))}
.s-item .actions-list{gap:6px}
.s-item .actions-list .gn{padding:10px 12px;min-height:48px}
.s-item .menu-gap{height:4px}
.s-item .menu-id{margin-top:8px}
.pg[data-tiny] .s-item .actions-list{gap:5px}
.pg[data-tiny] .s-item .actions-list .gn{padding:7px 10px;min-height:44px;font-size:14px}
.pg[data-tiny] .s-item .gsw-t small{font-size:12px}
:is([data-layout=mini],[data-layout=phone]) .vslider{height:220px}
:is([data-layout=mini]) .doorbell .cam{height:200px!important}
[data-layout=phone] .picker{grid-template-columns:1fr}
.relayout #view>.view{animation:viewin .45s var(--ease) both}
@media (prefers-reduced-motion:reduce){*{animation-duration:.01s!important;transition-duration:.01s!important}}
`;

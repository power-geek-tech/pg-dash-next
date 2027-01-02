// The Media page (5.1 redesign): the approved design's sizes, spacing, type and corners, drawn with each theme's own surfaces, ink
// and accent, so the page follows Flat or Studio, light or dark, and the display's accent. The large player stays dark in every
// theme: its words sit on the artwork. One still, blurred copy of the artwork behind it; none under Low power or reduced motion's
// still mode, and none on the themes that draw their own backgrounds. Sizes switch on the page's own width (a container query).
const M = '.pg .view.mx';
// The volume and the state word also dress the compact player on Home and in room panels (.np), which matches the Active players row.
const V = '.pg :is(.view.mx,.np)';
const INK = p => `color-mix(in srgb,var(--ink) ${p}%,transparent)`;

export const MX_CSS = `
${M}{height:auto;min-height:100%;container:mx / inline-size;max-width:1600px;margin:0 auto}
/* Where the page area has a fixed height (wide, compact, Mini), the page scrolls itself, so Media Favorites are reachable above the News Feed. */
.pg:not([data-layout=phone]):not([data-layout=portrait]) .view.mx{height:100%;overflow-y:auto;overscroll-behavior:contain;padding-bottom:20px;scrollbar-width:thin}
${M} button{font:inherit;color:inherit;cursor:pointer}
${M} .mx-top{display:flex;align-items:center;justify-content:space-between;gap:15px;padding:6px 2px 0}
${M} .mx-eyebrow{font-size:11px;font-weight:750;letter-spacing:.18em;color:color-mix(in srgb,var(--accent) 80%,var(--ink));text-transform:uppercase}
${M} .mx-top h1{font-size:38px;letter-spacing:-1.6px;margin:5px 0;line-height:1.15;font-weight:750;color:var(--ink)}
${M} .mx-sub{color:var(--ink2);margin-top:3px;font-size:15px}
${M} .mx-pill{display:inline-flex;align-items:center;gap:7px;border:1px solid ${INK(11)};background:${INK(4)};border-radius:999px;padding:10px 13px;font-size:12px;font-weight:600;white-space:nowrap;min-height:38px}
${M} .mx-pill.big{padding:11px 17px;font-size:13px;font-weight:650;min-height:44px}
${M} .mx-pill svg.i{width:16px;height:16px}
${M} .mx-pill:hover,${M} .mx-pill.lit{background:${INK(9)}}
${M} .mx-over{display:flex;gap:10px;align-items:center;margin:29px 2px 16px}
${M} :is(.mx-over,.mx-sect) h2{font-size:18px;letter-spacing:-.3px;margin:0;font-weight:700;color:var(--ink)}
${M} .mx-count{font-size:12px;color:var(--ink2);background:${INK(5)};border:1px solid var(--stroke);padding:5px 9px;border-radius:50px}
${M} .mx-grid,${M} .mx-pgrid{display:grid;grid-template-columns:minmax(0,1.35fr) minmax(320px,.8fr);gap:18px;align-items:stretch}
${M} .mx-pgrid .pcol{display:flex;flex-direction:column;gap:18px;min-width:0}${M} .mx-pgrid .pcol>*{flex:1}

/* The large player */
${M} .mx-hero{position:relative;overflow:hidden;border-radius:24px;min-height:440px;background:#202939;border:1px solid rgba(255,255,255,.094);color:#f5f6fa;isolation:isolate;display:flex;flex-direction:column}
${M} .mx-hero::before{content:"";position:absolute;inset:-30px;z-index:-1;background:linear-gradient(90deg,rgba(13,18,26,.94) 0%,rgba(15,19,27,.78) 51%,rgba(15,19,27,.58)),var(--art,none) center/cover;filter:blur(20px);transform:scale(1.08)}
${M} .mx-hero.no-art::before{background:radial-gradient(ellipse at 30% 0%,#2a3346 0,transparent 60%),linear-gradient(90deg,#141a24,#1b2230)}
.pg:is([data-motion=still],[data-skin=starship],[data-skin=synthwave]) .view.mx .mx-hero::before{filter:none;transform:none;inset:0;background:linear-gradient(90deg,rgba(13,18,26,.96) 0%,rgba(15,19,27,.9) 51%,rgba(15,19,27,.82)),var(--art,none) center/cover}
${M} .mx-in{position:relative;padding:27px;display:flex;flex-direction:column;flex:1;min-height:440px}
${M} .mx-htop{display:flex;justify-content:space-between;align-items:center}
${M} .mx-live{font-size:11px;letter-spacing:.12em;text-transform:uppercase;font-weight:800;color:color-mix(in srgb,var(--accent) 72%,#fff)}
${M} .mx-live::before{content:"●";font-size:9px;margin-right:8px;vertical-align:1px}
${M} .mx-live.dim{color:#c3c6cf}${M} .mx-live.dim::before{color:#8b909b}
${M} .mx-hero .mx-pill{border-color:rgba(255,255,255,.145);background:rgba(255,255,255,.063);color:#f5f6fa}
${M} .mx-hero .mx-pill:hover,${M} .mx-hero .mx-pill.lit{background:rgba(255,255,255,.12)}
${M} .mx-dots{padding:0;width:40px;height:36px;justify-content:center;font-size:12px;letter-spacing:1px}
${M} .mx-hc{display:grid;grid-template-columns:minmax(135px,220px) 1fr;gap:28px;align-items:center;margin:auto 0;padding:4px 0 0}
${M} .mx-cover{width:100%;aspect-ratio:1;border-radius:15px;box-shadow:0 18px 35px rgba(0,0,0,.44);overflow:hidden;padding:0;border:0;background:#2a3039;display:block}
${M} .mx-cover img{width:100%;height:100%;object-fit:cover;display:block}
${M} .mx-cover.ph{display:grid;place-items:center;color:#8a8f9d;background:linear-gradient(150deg,#303644,#1d222c)}
${M} .mx-cover.ph svg.i{width:38%;height:38%;opacity:.55}
${M} .mx-meta{min-width:0}
${M} .mx-room{color:#d5d6db;font-size:13px;font-weight:650;margin-bottom:12px}
${M} .mx-title{font-size:clamp(24px,2.4vw,36px);letter-spacing:-1px;line-height:1.1;margin:0 0 8px;font-weight:700;overflow-wrap:anywhere;display:-webkit-box;-webkit-line-clamp:3;-webkit-box-orient:vertical;overflow:hidden}
${M} .mx-artist{font-size:15px;color:#ced0d5;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
${M} .mx-detail{margin-top:15px;color:#aaaeb9;font-size:12px;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
${M} .mx-prog{display:flex;align-items:center;gap:10px;font-size:11px;color:#c6c9d0;margin-top:24px}
${M} .mx-prog.mx-none{color:#7f8492}
${M} .mx-bar{position:relative;flex:1;height:5px;border-radius:3px;background:rgba(255,255,255,.18)}
${M} .mx-bar i{position:absolute;inset:0 auto 0 0;width:var(--p,0);border-radius:inherit;background:var(--accent)}
/* The thin sliders (position and volume): a 5px track, the accent's fill and a round knob in the accent, as the design's. */
${V} .hslider.mx-range{flex:1;height:26px;background:none;border-radius:0;overflow:visible;touch-action:pan-y;min-width:60px}
${V} .hslider.mx-range::before{content:"";position:absolute;left:0;right:0;top:50%;height:5px;margin-top:-2.5px;border-radius:3px;background:${INK(18)}}
${V} .mx-hero .hslider.mx-range::before{background:rgba(255,255,255,.18)}
${V} .hslider.mx-range i{inset:auto;left:0;right:0;top:50%;height:5px;margin-top:-2.5px;border-radius:3px;opacity:1;background:var(--accent)}
${V} .hslider.mx-range::after{content:"";position:absolute;top:50%;left:calc(var(--v) * 100%);width:16px;height:16px;margin:-8px 0 0 -8px;border-radius:50%;background:var(--accent);box-shadow:0 1px 3px rgba(0,0,0,.35);transition:transform .15s var(--ease)}
${V} .hslider.mx-range.dragging::after{transform:scale(1.25)}
${V} .hslider.mx-range.muted i,${V} .hslider.mx-range.muted::after{opacity:.4}
${M} .mx-acts{display:flex;align-items:center;gap:9px;flex-wrap:wrap;margin-top:18px}
${M} .mx-sp{flex:1}
${M} .mx-round{width:39px;height:39px;border:0;border-radius:50%;background:rgba(255,255,255,.09);display:grid;place-items:center;padding:0;color:#f5f6fa}
${M} .mx-round svg.i{width:17px;height:17px}
${M} .mx-round.big{width:49px;height:49px;background:#fff;color:#151515}${M} .mx-round.big svg.i{width:20px;height:20px}
${M} .mx-round:disabled{opacity:.35;cursor:default}
${M} .mx-primary{display:inline-flex;align-items:center;gap:8px;background:var(--accent);color:var(--accent-ink);border:0;font-weight:800;border-radius:30px;padding:12px 20px;font-size:14px;min-height:44px}
${M} .mx-primary svg.i{width:17px;height:17px}
${V} .mx-vol{display:flex;align-items:center;gap:9px;flex:1 1 280px;max-width:360px;min-width:0;font-size:12px}
${V} .mx-vrow .mx-vol{color:#c9cbd2}
${V} .mx-vi{display:grid;place-items:center;width:30px;height:30px;border:0;border-radius:50%;background:none;padding:0;flex:none;color:inherit}
${V} button.mx-vi:hover{background:${INK(8)}}${V} .mx-vi.on{color:var(--warn)}
${V} .mx-vi svg.i{width:17px;height:17px}
${V} .mx-vw{white-space:nowrap;overflow:hidden;text-overflow:ellipsis;max-width:40%}
${V} .mx-vp{font-size:12px;white-space:nowrap;min-width:34px;font-variant-numeric:tabular-nums}
${V} .mx-step{display:grid;place-items:center;width:38px;height:34px;border-radius:17px;border:1px solid ${INK(14)};background:${INK(6)};padding:0;color:inherit}
${V} .mx-hero .mx-step{border-color:rgba(255,255,255,.145);background:rgba(255,255,255,.063)}
${V} .mx-step svg.i{width:16px;height:16px}
${M} .mx-blank{display:grid;place-items:center}
${M} .mx-empty{text-align:center;color:#aaa;padding:35px;line-height:1.6;display:flex;flex-direction:column;align-items:center}
${M} .mx-empty strong{color:#f3f3f5;display:block;font-size:20px}
${M} .mx-empty .mx-primary{margin-top:24px}

/* Active players */
${M} .mx-side{border-radius:24px;padding:22px;display:flex;flex-direction:column;min-width:0;min-height:0}
${M} .mx-shead{display:flex;align-items:center;justify-content:space-between;margin-bottom:13px;gap:10px}
${M} .mx-shead h2{font-size:17px;margin:0;font-weight:700;color:var(--ink)}
${M} .mx-shead span{font-size:12px;color:var(--ink2);display:block;margin-top:4px}
${M} .mx-start{display:inline-flex;align-items:center;gap:5px;border:0;border-radius:50px;background:var(--accent);color:var(--accent-ink);font-size:12px;font-weight:800;padding:11px 15px;white-space:nowrap;min-height:40px}
${M} .mx-start svg.i{width:15px;height:15px}
${M} .mx-list{display:flex;flex-direction:column;gap:2px;min-height:0}
${M} .mx-row{display:grid;grid-template-columns:minmax(0,1fr) 44px;align-items:center;border:1px solid transparent;border-radius:15px}
${M} .mx-row.sel{background:rgba(var(--glow),.07);border-color:rgba(var(--glow),.27)}
${M} .mx-pick{display:grid;grid-template-columns:48px minmax(0,1fr);gap:12px;align-items:center;padding:11px;border-radius:15px;cursor:pointer;text-align:left;min-width:0}
${M} .mx-row:not(.sel) .mx-pick:hover{background:${INK(3)}}
${M} .mx-thumb{width:48px;height:48px;object-fit:cover;border-radius:10px;background:${INK(10)};display:grid;place-items:center;color:var(--ink3)}
${M} .mx-thumb svg.i{width:22px;height:22px}
${M} .mx-pt{display:flex;flex-direction:column;min-width:0}
${M} .mx-pt b{font-size:14px;font-weight:700;color:var(--ink);overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
${M} .mx-pdesc{font-size:12px;color:var(--ink2);margin-top:5px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
${V} .mx-st{font-size:10px;font-weight:700;color:var(--accent);text-transform:uppercase;letter-spacing:.05em;margin-top:4px}
${V} .mx-st.dim{color:var(--ink3)}
${M} .mx-grp{display:flex;align-items:center;gap:4px;font-size:11px;color:color-mix(in srgb,var(--accent) 65%,var(--ink));margin-top:5px;min-width:0;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
${M} .mx-grp svg.i{width:12px;height:12px;flex:none}
${M} .mx-mini{width:34px;height:34px;border:1px solid ${INK(13)};background:${INK(4)};border-radius:50%;display:grid;place-items:center;padding:0;margin-right:8px}
${M} .mx-mini svg.i{width:15px;height:15px}
${M} .mx-extra{grid-column:1/-1;display:flex;align-items:center;gap:9px;padding:0 12px 11px 71px;color:var(--ink2);font-size:11px;min-height:30px}
${M} .mx-extra .mx-vol{max-width:none;flex:1}
${M} .mx-extra .hslider.mx-range{max-width:190px}
${M} .mx-x{margin-left:auto;display:grid;place-items:center;width:28px;height:28px;border:0;border-radius:50%;background:${INK(7)};padding:0;flex:none;color:var(--ink2)}
${M} .mx-x svg.i{width:12px;height:12px}
${M} .mx-blankrow{font-size:13px;color:var(--ink2);padding:22px 10px;line-height:1.5}
${M} .mx-note{margin:auto 4px 0;padding-top:15px;color:var(--ink3);font-size:11px}

/* Media Favorites */
${M} .mx-sect{display:flex;justify-content:space-between;align-items:flex-end;margin:32px 2px 14px;gap:12px}
${M} .mx-sect p{color:var(--ink2);font-size:12px;margin:5px 0 0}
${M} .mx-spark{color:color-mix(in srgb,var(--accent) 75%,#fff)}
${M} .mx-favs{display:grid;grid-template-columns:repeat(auto-fit,minmax(150px,1fr));gap:14px}
${M} .mx-fav{position:relative;border:1px solid ${INK(7)};background:var(--glass);border-radius:17px;padding:10px;min-width:0}
${M} .mx-fmain{border:0;background:none;padding:0;width:100%;text-align:left;display:block}
${M} .mx-fimg{height:122px;overflow:hidden;border-radius:11px;background:${INK(12)}}
${M} .mx-fimg img{height:100%;width:100%;object-fit:cover;display:block}
${M} .mx-fav strong{display:block;font-size:13px;margin:9px 40px 2px 3px;overflow:hidden;white-space:nowrap;text-overflow:ellipsis;color:var(--ink)}
${M} .mx-fav small{display:block;font-size:11px;color:var(--ink2);margin:3px}
${M} .mx-fmenu{position:absolute;right:16px;bottom:15px;width:30px;height:30px;border-radius:50%;background:${INK(7)};border:0;font-size:9px;letter-spacing:1px;padding:0}
${M} .mx-tip{font-size:11px;color:var(--ink3);margin:12px 2px 0}
${M} .mx-nofav{font-size:13px;color:var(--ink2);border:1px dashed ${INK(19)};border-radius:16px;padding:22px;margin-top:0}
.mx-app,${M} .mx-fimg.mx-app{display:grid;place-items:center;background:radial-gradient(circle at 55% 20%,#75383d,#32191e 60%,#161820);color:#fff;font-weight:800;font-size:22px;letter-spacing:-1px}
.mx-pa.mx-app{height:100%}
.mx-app.ph,${M} .mx-fimg.mx-app.ph{background:radial-gradient(circle at 55% 20%,#3a4256,#1f2430 60%,#15181f);color:#8d93a3}.mx-app.ph svg.i{width:34px;height:34px}
.mx-app>span{display:flex;align-items:center;min-width:0;padding:0 8px}
.mx-appn{overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
.mx-badge{display:inline-grid;place-items:center;background:rgba(255,255,255,.16);color:#fff;border-radius:9px;width:47px;height:32px;font-size:17px;margin-right:7px;flex:none}
.mx-badge.yt{background:#f00000}.mx-badge svg.i{width:16px;height:16px}

/* Popups: a favorite's heading, its players and results; Add favorites' rows; ☆ in the browser and the source list */
.mx-intro{display:flex;align-items:center;gap:13px;background:color-mix(in srgb,var(--ink) 4%,transparent);padding:12px;border-radius:14px;margin:4px 0 12px}
.mx-intro strong,.mx-intro small{display:block}.mx-intro small{color:var(--ink2);margin-top:4px;font-size:12.5px}
.mx-pa{width:57px;height:57px;overflow:hidden;border-radius:9px;flex:none;background:color-mix(in srgb,var(--ink) 10%,transparent)}
.mx-pa img{width:100%;height:100%;object-fit:cover;display:block}
.mx-pa.mx-app{font-size:0}.mx-pa .mx-badge{margin:0;width:38px;height:26px}.mx-pa .mx-appn{display:none}
.mx-devs{max-height:45vh;overflow:auto}
.mx-results{display:flex;flex-direction:column;gap:6px;margin:10px 0}
.mx-res{display:flex;align-items:center;gap:8px;font-size:13px;color:var(--good)}.mx-res.bad{color:var(--bad)}.mx-res svg.i{width:16px;height:16px;flex:none}
.mx-adds{display:flex;flex-direction:column;gap:8px;margin-top:6px}
.mx-addrow{display:flex;align-items:center;gap:12px;padding:10px 12px;border-radius:13px;border:1px solid var(--stroke);background:var(--tile)}
.mx-addrow .ic{display:grid;place-items:center;width:36px;height:36px;border-radius:10px;background:var(--track);flex:none}
.mx-addrow .t{flex:1;min-width:0}.mx-addrow .t b,.mx-addrow .t small{display:block;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}.mx-addrow .t small{color:var(--ink2);font-size:12px;margin-top:2px}
.mx-addb{display:flex;gap:6px;flex-wrap:wrap;justify-content:flex-end}
.mx-srow{display:flex;align-items:center;gap:6px}.mx-srow>.pick{flex:1;min-width:0}
.iconbtn.mx-star{flex:none;color:var(--ink2)}.iconbtn.mx-star.on{color:var(--warn)}

/* The page's own width: one column below about 820px (portrait tablets), the phone's sizes below 600px */
@container mx (max-width:820px){
  ${M} .mx-grid,${M} .mx-pgrid{grid-template-columns:1fr}
  ${M} .mx-hero,${M} .mx-in{min-height:390px}
}
@container mx (max-width:600px){
  ${M} .mx-top h1{font-size:32px}
  ${M} .mx-top .mx-pill.big{font-size:11px;padding:9px;min-height:40px;white-space:normal;text-align:center;max-width:110px}
  ${M} .mx-hero,${M} .mx-in{min-height:0}
  ${M} .mx-in{padding:19px}
  ${M} .mx-hc{grid-template-columns:108px 1fr;gap:17px;margin:27px 0 4px;padding:0}
  ${M} .mx-title{font-size:23px}
  ${M} .mx-artist{font-size:13px}
  ${M} .mx-detail{margin-top:9px}
  ${M} .mx-acts{gap:7px}
  ${M} .mx-hero .mx-pill{padding:9px}
  ${M} .mx-side{padding:18px}
  ${M} .mx-sect .mx-pill.big{white-space:normal;text-align:center;max-width:130px}
}
`;

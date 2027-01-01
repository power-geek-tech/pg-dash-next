// The phone layout (Settings → Layout & Pages → Phone, or Auto on a narrow upright screen). Built for the Home Assistant
// Companion app and phone browsers: one column, a five-button bar in thumb reach, panels that rise from the bottom,
// and room for the notch, rounded corners and the gesture bar (safe areas). Same theme, colors and cards as the wall displays.
// Every rule is scoped to [data-layout=phone], so the wall displays are untouched.

export const PHONE_CSS = `
.pg[data-layout=phone]{--gap:12px;
  --sat:env(safe-area-inset-top,0px);--sab:env(safe-area-inset-bottom,0px);--sal:env(safe-area-inset-left,0px);--sar:env(safe-area-inset-right,0px)}
/* Nothing wider than the screen: a long name or a select's longest option shrinks or wraps instead of widening the page. */
.pg[data-layout=phone][data-bar] .app{grid-template-columns:minmax(0,1fr)}
.pg[data-layout=phone] :is(#view>.view,.grid,.set-col,.card){min-width:0}
.pg[data-layout=phone] main{padding:12px calc(12px + var(--sar)) 0 calc(12px + var(--sal))}
.pg[data-layout=phone][data-edge-top] main{padding-top:calc(12px + var(--sat))}   /* no Home Assistant header above */
/* The page scrolls inside PG Dash; a fling at either end doesn't drag Home Assistant's page (or pull-to-refresh) along. */
.pg[data-layout=phone] #view{overscroll-behavior:contain;-webkit-overflow-scrolling:touch;scroll-padding-bottom:calc(96px + var(--sab))}
.pg[data-layout=phone] #view>.view{max-width:640px;margin:0 auto;padding-bottom:calc(98px + var(--sab))}
.pg[data-layout=phone] :is(button,.chip,.tile,.sc,[data-act]){touch-action:manipulation;-webkit-touch-callout:none}
.pg[data-layout=phone] .tile{touch-action:pan-y}

/* ── bottom bar: five buttons with labels, clear of the gesture bar ── */
.pg[data-layout=phone][data-bar] .rail{left:calc(10px + var(--sal));right:calc(10px + var(--sar));bottom:calc(8px + var(--sab));max-width:560px;margin:0 auto;padding:5px 4px;border-radius:28px}
.pg[data-layout=phone] .navbtn{flex:1 1 0;min-width:0;min-height:56px;padding:5px 0 4px;gap:3px;font-size:11px;font-weight:600;letter-spacing:0;white-space:nowrap}
.pg[data-layout=phone] .navbtn .pill{width:min(56px,100%);height:30px;border-radius:15px}
.pg[data-layout=phone] .navbtn .pill svg.i{width:21px;height:21px}
.pg[data-layout=phone] .navbtn .dot{top:5px;right:calc(50% - 21px)}
.pg[data-layout=phone] .navbtn.bell.alerting .pill{color:var(--bad)}
/* ── scrolling navigation (navScroll): every page in one sliding row, each button a fifth of the bar as before, so the bar keeps its size.
   The indicator is a 3px pill in the bar's own bottom padding (beside it in a column): its length is how much fits, its place where you are.
   A page out of view that needs attention puts a red dot at that end. ── */
.pg[data-layout=phone][data-navscroll] .navscroll{display:flex;flex:1 1 auto;min-width:0;min-height:0;align-self:stretch;overflow:auto;scrollbar-width:none;overscroll-behavior:contain;scroll-snap-type:x mandatory}
.pg[data-layout=phone][data-navscroll] .navscroll::-webkit-scrollbar{display:none}
.pg[data-layout=phone][data-navscroll] .navscroll>.navbtn{flex:0 0 20%;scroll-snap-align:start}
.pg[data-layout=phone][data-navscroll]:not([data-bar]) .rail{overflow:hidden}
.pg[data-layout=phone][data-navscroll] .navscroll>.navbtn:first-child{margin-left:auto}
.pg[data-layout=phone][data-navscroll] .navscroll>.navbtn:last-child{margin-right:auto}
.pg[data-layout=phone][data-navscroll]:not([data-bar]) .navscroll>.navbtn:first-child{margin:auto 0 0}
.pg[data-layout=phone][data-navscroll]:not([data-bar]) .navscroll>.navbtn:last-child{margin:0 0 auto}
.pg[data-layout=phone][data-navscroll]:not([data-bar]) .navscroll{flex-direction:column;gap:8px;scroll-snap-type:y mandatory;padding:0}
.pg[data-layout=phone][data-navscroll]:not([data-bar]) .navscroll>.navbtn{flex:none}
.pg[data-layout=phone] .navind{display:none;position:absolute;left:0;right:0;bottom:1px;height:3px;pointer-events:none}
.pg[data-layout=phone] .navind[data-over]{display:block}
.pg[data-layout=phone] .navind>b{position:absolute;left:16px;right:16px;top:0;bottom:0}   /* GitHub #61: the whole bar, so its end is the dock's end (it was the middle 40%, and looked stuck) */
.pg[data-layout=phone] .navind>b>s{position:absolute;top:0;bottom:0;left:calc(var(--a,0) * 100%);width:calc(var(--w,1) * 100%);border-radius:2px;background:var(--ink3,var(--ink2));opacity:.55}
.pg[data-layout=phone] .navind::before,.pg[data-layout=phone] .navind::after{content:'';display:none;position:absolute;top:-1px;width:5px;height:5px;border-radius:50%;background:var(--bad)}
.pg[data-layout=phone] .navind::before{left:5px}
.pg[data-layout=phone] .navind::after{right:5px}
.pg[data-layout=phone] .navind:is([data-flag=start],[data-flag=both])::before,.pg[data-layout=phone] .navind:is([data-flag=end],[data-flag=both])::after{display:block}
.pg[data-layout=phone]:not([data-bar]) .navind{left:auto;right:2px;top:0;bottom:0;width:3px;height:auto}
.pg[data-layout=phone][data-dock=left] .navind{right:auto;left:calc(2px + var(--sal))}
.pg[data-layout=phone]:not([data-bar]) .navind>b{left:0;right:0;top:16px;bottom:16px}
.pg[data-layout=phone]:not([data-bar]) .navind>b>s{left:0;right:0;width:auto;top:calc(var(--a,0) * 100%);height:calc(var(--w,1) * 100%)}
.pg[data-layout=phone]:not([data-bar]) .navind::before{left:-1px;top:5px}
.pg[data-layout=phone]:not([data-bar]) .navind::after{left:-1px;right:auto;top:auto;bottom:5px}
.pg[data-layout=phone] #toasts{bottom:calc(84px + var(--sab));width:calc(100% - 24px)}
.pg[data-layout=phone] .toast{max-width:100%}
.pg[data-layout=phone] .arrange-bar{bottom:calc(84px + var(--sab))}
.pg[data-layout=phone][data-arranging] #toasts{bottom:calc(150px + var(--sab))}

/* ── page headers and shared controls: thumb-sized ── */
.pg[data-layout=phone] .page-h{flex-wrap:wrap;align-items:center;gap:10px;margin:6px 4px 14px}
.pg[data-layout=phone] .page-h h1{font-size:28px}
.pg[data-layout=phone] .page-h .end{margin-left:auto}
.pg[data-layout=phone] .card{padding:16px;border-radius:24px}
.pg[data-layout=phone] .chip{height:38px}
.pg[data-layout=phone] .iconbtn.sm{width:40px;height:40px}
.pg[data-layout=phone] .card-h .chip,.pg[data-layout=phone] .sc-card .card-h .chip{height:34px!important;padding:0 14px!important}
.pg[data-layout=phone] .seg{flex-wrap:wrap;max-width:100%}
.pg[data-layout=phone] .seg:is(.picker-tabs,.ltabs,.bsrc){flex-wrap:nowrap}   /* a popup's tabs slide instead (styles.js) */
.pg[data-layout=phone] .seg button{height:38px;padding:0 13px}
/* item 156: a control sits beside its name when the name keeps 110 px; wider ones (most segments) go under it */
.pg[data-layout=phone] .set-row>div:first-child{min-width:0;flex:1 1 110px}
.pg[data-layout=phone] .settings-v .set-row{padding:10px 0}
.pg[data-layout=phone] .layout-row .seg{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));width:100%}
.pg[data-layout=phone] .layout-row .seg button{justify-content:center;padding:0 6px}
.pg[data-layout=phone] .set-row.inline>div:first-child{flex:1 1 0}
.pg[data-layout=phone] .set-row.dsp-row{flex-wrap:wrap}.pg[data-layout=phone] .set-row.dsp-row>div:first-child{flex:1 1 100%}   /* two buttons: under the text */
.pg[data-layout=phone] .gh-links{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:6px;width:100%}   /* all three on one line (item 152) */
.pg[data-layout=phone] .gh-row{flex-wrap:wrap}
.pg[data-layout=phone] .gh-links .chip{flex-direction:column;justify-content:center;gap:3px;height:54px;padding:0 4px;border-radius:14px;min-width:0;font-size:12px}.pg[data-layout=phone] .gh-links .chip>span{max-width:100%;overflow:hidden;text-overflow:ellipsis}
.pg[data-layout=phone] .gh-links .chip svg.i{width:17px;height:17px;flex:none}.pg[data-layout=phone] .gh-long{display:none}
.pg[data-layout=phone] .sup-btn{flex:1 1 100%;min-width:0}
.pg[data-layout=phone] .set-row .field{width:100%;max-width:none;height:44px}
.pg[data-layout=phone] .set-row input[type=range]{width:100%}
.pg[data-layout=phone] .settings-v .page-h .syncnote{flex-basis:100%;margin:0;text-align:left;white-space:normal;max-width:100%}

/* ── Home: greeting, glance, attention, then the controls ── */
.phone-home{display:flex!important;flex-direction:column;gap:var(--gap)}
/* The page scrolls, so every card keeps its own height. Shrinking (or Shortcuts' flex:1) let a card fall below its content
   when the column got a set height, and the next card drew over it. */
.pg[data-layout=phone] .phone-home>*{flex:none!important}
.pg[data-layout=phone] .phone-home>.upd-chip{align-self:flex-start;margin:0}
/* The top (3.1.0): the greeting fills the width, sized by its length (--n) between 18 and 32 px; a theme with wider letters sets --gw. */
.ph-head{display:flex;flex-direction:column;gap:2px;padding:2px 6px 2px;container-type:inline-size}
.ph-greet{margin:0;font-size:clamp(18px,calc(100cqw / (var(--n) * var(--gw,.56))),32px);font-weight:650;letter-spacing:-.02em;line-height:1.15;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.ph-top{display:flex;align-items:center;gap:12px;margin-top:2px}
.ph-hi{flex:1;min-width:0;display:flex;flex-direction:column;align-items:flex-start;padding:0;border:0;background:none;color:inherit;font:inherit;text-align:left;cursor:pointer}
.ph-hi>span{display:block;max-width:100%;color:var(--ink2);font-size:14px;font-weight:500;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.ph-clock{font-size:34px;font-weight:650;letter-spacing:-.02em;line-height:1.1}.ph-clock small{font-size:15px;font-weight:600;margin-left:4px;color:var(--ink2)}
.ph-head>.tm-home.tm-chips{margin-top:8px}
.ph-tools{display:flex;align-items:center;gap:8px}
.ph-tools .vmic{margin:0;width:44px;height:44px}
.ph-tools .logo.logo{display:grid;place-items:center;width:44px;height:44px;margin:0;border-radius:14px;align-self:center}
.ph-rows{display:flex;flex-direction:column;gap:8px}
.ph-row{display:flex;align-items:center;gap:12px;width:100%;min-height:58px;padding:8px 12px 8px 8px;border-radius:var(--r-md);background:var(--tile);border:1px solid var(--stroke);text-align:left;color:inherit;font:inherit}
.ph-row.ph-ok .ic{background:color-mix(in srgb,var(--good) 18%,transparent);color:var(--good)}
.ph-row.warn .ic{background:color-mix(in srgb,var(--warn) 18%,transparent);color:var(--warn)}
.ph-row.bad .ic{background:color-mix(in srgb,var(--bad) 18%,transparent);color:var(--bad)}
.ph-row .ic{width:38px;height:38px;border-radius:13px;display:grid;place-items:center;flex:none;background:var(--track);color:var(--ink2)}
.status+.ph-rows,.ph-all+.ph-rows,.ph-rows+.ph-rows{margin-top:8px}
.ph-row.lit .ic{background:rgba(var(--glow),.18);color:var(--accent)}
.ph-row .t{flex:1;min-width:0}
.ph-row b{display:block;font-size:14.5px;font-weight:600;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.ph-row.warn b,.ph-row.bad b{white-space:normal;line-height:1.25}
.ph-row small{display:block;font-size:12.5px;color:var(--ink2);white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.ph-row .go{color:var(--ink3);display:grid}
.ph-attn .alert{padding:8px 8px 8px 10px}
.ph-attn .alert>div{min-width:0}
.ph-attn .alert b{font-size:13.5px}
.ph-attn .alert .chip{flex:none;height:36px}
.ph-all{margin-top:10px;width:100%;justify-content:center}
.ph-all svg.i{width:16px;height:16px}
.phone-home>.card{animation-delay:0s!important}
/* shortcuts: two columns of slim rows, icon first */
.phone-home .sc-card .shortcuts{overflow:visible;margin:0;padding:0;gap:8px}
.phone-home .sc{flex-direction:row;align-items:center;justify-content:flex-start;gap:10px;min-height:56px;padding:8px 10px 8px 8px;font-size:13.5px;line-height:1.2}
.phone-home .sc .ic{flex:none;width:36px;height:36px}
.phone-home .sc>span:last-child{min-width:0;overflow:hidden;display:-webkit-box;-webkit-line-clamp:2;-webkit-box-orient:vertical}
.phone-home .sc.add.first{grid-column:1/-1;min-height:64px}
/* more than six shortcuts (3.7.4): pages of six that swipe sideways, like a phone's home screen, with dots under them */
.phone-home .sc-pages{display:flex;overflow-x:auto;overflow-y:hidden;scroll-snap-type:x mandatory;scrollbar-width:none;overscroll-behavior-x:contain;margin:0 -4px;-webkit-overflow-scrolling:touch}
.phone-home .sc-pages::-webkit-scrollbar{display:none}
.phone-home .sc-pages>.sc-page{flex:none;width:100%;box-sizing:border-box;padding:0 4px;scroll-snap-align:start;scroll-snap-stop:always;align-content:start}
.phone-home .sc-dots{display:flex;justify-content:center;gap:2px;margin:6px 0 -6px}
.phone-home .sc-dot{all:unset;cursor:pointer;width:24px;height:20px;display:flex;align-items:center;justify-content:center}
.phone-home .sc-dot::before{content:"";width:7px;height:7px;border-radius:50%;background:var(--ink2);opacity:.35;transition:opacity .2s,transform .2s}
.phone-home .sc-dot[aria-current]::before{opacity:1;transform:scale(1.15)}
.phone-home .sc-dot:focus-visible{outline:2px solid var(--accent);outline-offset:-2px;border-radius:10px}
/* this room: shorter tiles, two across */
.phone-home .roomcard .room-h{flex-wrap:wrap;margin-bottom:12px}
.phone-home .roomcard .room-h h2{font-size:20px}
.phone-home .roomcard .tiles{gap:8px;max-height:none!important;overflow:visible}
.phone-home .roomcard .tile{min-height:94px;padding:12px;border-radius:20px}
.phone-home .roomcard .tiles.many .tile{min-height:76px;padding:10px 12px}
.phone-home .roomcard .tile .ic{width:36px;height:36px}
.phone-home .roomcard .tile b{font-size:14px;margin-top:6px;line-height:17px;display:-webkit-box;-webkit-box-orient:vertical;-webkit-line-clamp:2;overflow:hidden;overflow-wrap:anywhere}
/* item 57: the name up to two lines, the status one, so neither runs past the tile's bottom edge */
.phone-home .roomcard .tile>span:last-child{min-width:0}
.phone-home .roomcard .tile small{white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.phone-home .rscenes{margin-top:10px;display:flex;flex-wrap:wrap;gap:8px}
.phone-home .rscenes:empty{display:none}
.phone-home .a-agenda{min-height:0!important}

/* players: the title gets the full width; transport and Browse on their own row */
.pg[data-layout=phone] .np:not(.multi){grid-template-columns:60px minmax(0,1fr);gap:10px 12px}
.pg[data-layout=phone] .np:not(.multi) .art{width:60px;height:60px;border-radius:14px}
.pg[data-layout=phone] .np:not(.multi) .ctl{grid-column:1/-1;display:grid;grid-template-columns:1fr auto auto auto 1fr;align-items:center;gap:14px}
.pg[data-layout=phone] .np:not(.multi) .ctl>*{grid-row:1}
.pg[data-layout=phone] .np:not(.multi) .ctl .browse-btn{grid-column:1;justify-self:start;margin:0}
.pg[data-layout=phone] .np:not(.multi) .ctl [data-cmd=prev]{grid-column:2}
.pg[data-layout=phone] .np:not(.multi) .ctl .playbtn{grid-column:3}
.pg[data-layout=phone] .np:not(.multi) .ctl [data-cmd=next]{grid-column:4}
.pg[data-layout=phone] .np:not(.multi) .ctl [data-act=mpower]{grid-column:2/5;justify-self:center}
.pg[data-layout=phone] .np.multi{grid-template-columns:52px minmax(0,1fr) auto}

/* ── service pages ── */
.pg[data-layout=phone] .rooms{grid-template-columns:repeat(2,minmax(0,1fr));gap:10px}
.pg[data-layout=phone] .rc{min-height:112px;padding:13px;border-radius:20px}
.pg[data-layout=phone] .rc .ric{width:36px;height:36px;border-radius:12px}
.pg[data-layout=phone] .rc b{font-size:15px;padding-top:10px}
.pg[data-layout=phone] .rc small{font-size:12px;line-height:1.3}
.pg[data-layout=phone] .rooms:is([data-tiles=short],[data-tiles=photos]){grid-auto-rows:minmax(56px,auto)}
.pg[data-layout=phone] .rc.short{min-height:56px;padding:8px 11px;column-gap:9px;border-radius:16px}
.pg[data-layout=phone] .rc.short .ric{width:32px;height:32px;border-radius:10px}
.pg[data-layout=phone] .rc.short{grid-template-areas:"ic b t" "ic s s"}
.pg[data-layout=phone] .rc.short b{font-size:14px;padding:0;white-space:normal;line-height:1.2;display:-webkit-box;-webkit-box-orient:vertical;-webkit-line-clamp:2}
.pg[data-layout=phone] .rc.photo{min-height:0}
.pg[data-layout=phone] .sh-row{grid-template-columns:auto minmax(0,1fr);row-gap:2px}.pg[data-layout=phone] .sh-row span{grid-column:2;white-space:normal}
.pg[data-layout=phone] .floor-h{flex-wrap:wrap}
.pg[data-layout=phone] .tstat .dial{width:min(250px,100%);margin-left:auto;margin-right:auto}
.pg[data-layout=phone] .bigplayer .art{width:min(100%,300px);height:auto;aspect-ratio:1}
.pg[data-layout=phone] .cam:first-child{min-height:220px}
.pg[data-layout=phone] .lockrow .chip{flex:none}

/* ── panels rise from the bottom edge, full width, with a grab handle ── */
.pg[data-layout=phone] #sheet-root .sheet{left:0;right:0;top:auto;bottom:0;width:auto;max-width:640px;margin:0 auto;max-height:calc(100% - 16px);
  transform:none;border-radius:28px 28px 0 0;border-bottom:0;padding:26px calc(16px + var(--sar)) calc(18px + var(--sab)) calc(16px + var(--sal));
  overscroll-behavior:contain;animation:sheetup .36s var(--ease) both}
.pg[data-layout=phone] #sheet-root .sheet::before{content:"";position:absolute;top:8px;left:50%;width:40px;height:5px;margin-left:-20px;border-radius:3px;background:var(--ink3);opacity:.45}
.pg[data-layout=phone] #sheet-root .sheet.dragging{animation:none;transition:none}
.pg[data-layout=phone] #sheet-root .sheet.settle{transition:transform .25s var(--ease)}
@keyframes sheetup{from{transform:translateY(100%)}}
.pg[data-layout=phone] #sheet-root .sheet:is(.browse-sheet,.wx-sheet,.person-sheet,.hapage-sheet){width:auto;height:calc(100% - 16px)}
.pg[data-layout=phone] .sheet-h{gap:10px;margin-bottom:14px;flex-wrap:wrap;touch-action:none}   /* drag the header down to close */
.pg[data-layout=phone] .sheet-h h2{font-size:20px}
.pg[data-layout=phone] .sheet-h>div{min-width:0;flex:1}
.pg[data-layout=phone] .sheet-actions{flex-wrap:wrap}
.pg[data-layout=phone] .sheet-actions .btn{flex:1 1 140px;justify-content:center}
.pg[data-layout=phone] .light-detail{grid-template-columns:96px minmax(0,1fr);gap:14px}
.pg[data-layout=phone] .vslider{height:240px;border-radius:32px}
.pg[data-layout=phone] .sheet .chip{max-width:100%;white-space:normal;height:auto;min-height:38px;padding-top:6px;padding-bottom:6px;line-height:1.2;text-align:left}
.pg[data-layout=phone] .ct-sw{grid-template-columns:repeat(auto-fill,40px);gap:8px}
.pg[data-layout=phone] .ct-sw button{width:40px;height:40px}
.pg[data-layout=phone] .picker{grid-template-columns:minmax(0,1fr)}
.pg[data-layout=phone] .pick>:not(.ic):not(.st):not(.row-id){min-width:0;flex:1}
.pg[data-layout=phone] .pick b{white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.pg[data-layout=phone] .pick small{max-width:100%}
.more-list .page-row{min-height:60px}
.more-list .pr-t{flex:1;min-width:0}
.more-list .pr-t b{display:block}
.more-list .pr-t small{display:block;text-align:left;margin-top:1px}
.more-list .go{color:var(--ink3);display:grid}
.more-list .page-row[aria-current=page] .ic{background:rgba(var(--glow),.2);color:var(--accent)}
.more-list .page-row.warn .ic{color:var(--bad);background:color-mix(in srgb,var(--bad) 16%,transparent)}
.more-list .page-row.warn small{color:var(--bad)}
.pg[data-layout=phone][data-motion=static] #sheet-root .sheet{animation:none}
/* 190: the keyboard is open: the popup sits on top of it, not under it */
.pg[data-layout=phone][data-kb] #sheet-root .sheet{bottom:var(--kb,0px);max-height:calc(100% - 16px - var(--kb,0px))}
/* Clock Mode events with whose calendar they're from: the short name goes under the title, so the title keeps the width */
.pg[data-layout=phone] .ck-events>div{display:grid;grid-template-columns:auto auto minmax(0,1fr);gap:0 16px;align-items:baseline}
.pg[data-layout=phone] .ck-events .cal-dot{margin-right:-8px}
.pg[data-layout=phone] .ck-events{gap:12px}
.pg[data-layout=phone] .ck-events>div>b{line-height:1.2}
.pg[data-layout=phone] .ck-events .cal-tag{grid-column:3;max-width:none;line-height:1.2}
/* the Sports page (2.48.0): one team a row, smaller badges and score */
.pg[data-layout=phone] .sp-teams{grid-template-columns:minmax(0,1fr)}
.pg[data-layout=phone] .sp-badge{width:56px;height:56px}
.pg[data-layout=phone] .sp-big{font-size:34px}
/* airing tips (item 123): the room popup's tip wraps instead of being cut */
.pg[data-layout=phone] .room-sheet .rs-title span.rs-tip{white-space:normal;overflow:visible}
/* a room's camera (item 124): its chip beside Room activity at the end of the room popup */
.pg[data-layout=phone] .room-sheet .rs-end-row{display:flex;gap:8px;flex-wrap:wrap}
`;

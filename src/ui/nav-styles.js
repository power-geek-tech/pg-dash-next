// Where the navigation sits (Settings → Navigation → Navigation position): top, bottom, left or right, in every layout.
// `data-bar` on .pg means it lies flat (top or bottom), and `data-dock` names the side. The two arrangements the layouts were drawn with are in the
// base styles: a column on the left in landscape, and a bar floating at the bottom of an upright display. This file has all the others.
const LAND = ':is([data-layout=wide],[data-layout=compact],[data-layout=mini])', TALL = ':is([data-layout=portrait],[data-layout=phone])';

export const NAV_CSS = `
/* ── a column on the right: the landscape one, mirrored ── */
.pg${LAND}[data-dock=right] .app{grid-template-columns:minmax(0,1fr) 92px}
.pg[data-layout=compact][data-dock=right] .app{grid-template-columns:minmax(0,1fr) 76px}
.pg[data-layout=mini][data-dock=right] .app{grid-template-columns:minmax(0,1fr) 64px}
.pg[data-dock=right] .rail{order:2}
.pg[data-layout=wide][data-dock=right] main{padding:18px 4px 18px 20px}
.pg[data-layout=compact][data-dock=right] main{padding:12px 0 12px 14px}
.pg[data-layout=mini][data-dock=right] main{padding:8px 0 8px 10px}

/* ── a bar in landscape: a row of its own above or below the page, so the page keeps its fixed height ── */
.pg${LAND}[data-bar] .app{grid-template-columns:minmax(0,1fr);grid-template-rows:minmax(0,1fr) auto}
.pg${LAND}[data-dock=top] .app{grid-template-rows:auto minmax(0,1fr)}
.pg${LAND}[data-bar] .rail{position:relative;inset:auto;grid-row:2;margin:0 20px 14px;justify-content:center;gap:4px}
.pg${LAND}[data-dock=top] .rail{grid-row:1;margin:14px 20px 0}
.pg${LAND}[data-bar] main{grid-row:1}
.pg${LAND}[data-dock=top] main{grid-row:2}
.pg${LAND}[data-bar] .navbtn{max-width:120px}
.pg[data-layout=wide][data-bar] main{padding:18px 20px 14px}
.pg[data-layout=compact][data-bar] main{padding:12px 14px 10px}
.pg[data-layout=mini][data-bar] main{padding:8px 10px 6px}
.pg[data-layout=compact][data-bar] .rail{margin:0 14px 10px;padding:4px 6px}
.pg[data-layout=compact][data-dock=top] .rail{margin:10px 14px 0}
.pg:is([data-layout=compact],[data-layout=mini])[data-bar] .navbtn{padding:2px 0}
.pg:is([data-layout=compact],[data-layout=mini])[data-bar] .navbtn .pill{width:50px;height:36px}
.pg:is([data-layout=wide],[data-layout=compact],[data-layout=mini])[data-bar] .navbtn .dot{right:calc(50% - 24px)}
.pg[data-layout=mini][data-bar] .rail.rail{margin:0 10px 6px;padding:2px 6px;overflow:visible;border-radius:20px}
.pg[data-layout=mini][data-dock=top] .rail.rail{margin:6px 10px 0}
.pg[data-layout=mini][data-bar] .rail>.navbtn.navbtn{flex:1 1 0;min-width:0}
.pg[data-layout=mini][data-bar] .rail>.navbtn.navbtn .pill{width:46px;height:32px}
.pg[data-layout=mini][data-bar] .rail>.logo.logo{width:34px;height:34px;margin:0 2px 0 0}
/* what's pinned to the bottom of the page stays clear of a bar there */
.pg[data-layout=wide][data-dock=bottom] .arrange-bar{bottom:96px}
.pg:is([data-layout=compact],[data-layout=mini])[data-dock=bottom] .arrange-bar{bottom:66px}
.pg[data-layout=wide][data-dock=bottom] #toasts{bottom:96px}
.pg:is([data-layout=compact],[data-layout=mini])[data-dock=bottom] #toasts{bottom:66px}
.pg[data-layout=wide][data-dock=bottom][data-arranging] #toasts{bottom:164px}
.pg:is([data-layout=compact],[data-layout=mini])[data-dock=bottom][data-arranging] #toasts{bottom:130px}

/* ── a column on an upright display or a phone: beside the page instead of over it ── */
.pg${TALL}[data-dock=left] .app{grid-template-columns:84px minmax(0,1fr)}
.pg${TALL}[data-dock=right] .app{grid-template-columns:minmax(0,1fr) 84px}
.pg[data-layout=portrait][data-dock=left] main{padding:16px 16px 0 2px}
.pg[data-layout=portrait][data-dock=right] main{padding:16px 2px 0 16px}
.pg[data-layout=portrait]:not([data-bar]) #view>.view{padding-bottom:24px}
.pg[data-layout=portrait]:not([data-bar]) .home{grid-template-columns:minmax(0,1fr) minmax(0,1fr)}
.pg${TALL}:not([data-bar]) .rail{overflow-y:auto;scrollbar-width:none}
.pg${TALL}:not([data-bar]) .arrange-bar{bottom:calc(18px + var(--sab,0px))}
.pg${TALL}:not([data-bar]) #toasts{bottom:calc(24px + var(--sab,0px))}
.pg${TALL}:not([data-bar])[data-arranging] #toasts{bottom:calc(90px + var(--sab,0px))}
.pg[data-layout=phone][data-dock=left] .app{grid-template-columns:calc(66px + var(--sal)) minmax(0,1fr)}
.pg[data-layout=phone][data-dock=right] .app{grid-template-columns:minmax(0,1fr) calc(66px + var(--sar))}
.pg[data-layout=phone]:not([data-bar]) .rail{justify-content:center;gap:8px;padding:12px 0 calc(12px + var(--sab)) var(--sal)}
.pg[data-layout=phone][data-dock=right] .rail{padding-left:0;padding-right:var(--sar)}
.pg[data-layout=phone]:not([data-bar]) .navbtn{flex:none;width:62px}
.pg[data-layout=phone][data-dock=left] main{padding-left:2px}
.pg[data-layout=phone][data-dock=right] main{padding-right:2px}
.pg[data-layout=phone]:not([data-bar],[data-setup]) #view>.view{padding-bottom:calc(20px + var(--sab))}

/* ── a phone's bar at the top: below the status bar, when nothing of Home Assistant's is above it ── */
.pg[data-layout=phone][data-dock=top] .rail{top:8px;bottom:auto}
.pg[data-layout=phone][data-dock=top][data-edge-top] .rail{top:calc(8px + var(--sat))}
.pg[data-layout=phone][data-dock=top]:not([data-setup]) #view>.view{padding-top:72px;padding-bottom:calc(20px + var(--sab))}
.pg[data-layout=phone][data-dock=top] .arrange-bar{bottom:calc(18px + var(--sab))}
.pg[data-layout=phone][data-dock=top] #toasts{bottom:calc(24px + var(--sab))}
.pg[data-layout=phone][data-dock=top][data-arranging] #toasts{bottom:calc(90px + var(--sab))}

/* ── more pages than fit (2.26.2): the dock slides instead of running off the screen, in every layout but the phone's (which has its own).
   A column keeps the page's height and scrolls up and down; a bar keeps its width and slides sideways, centered while everything fits. ── */
.pg:not([data-bar]) .app{grid-template-rows:minmax(0,1fr)}
.pg:not([data-bar]) .rail{min-height:0}
.pg:is([data-layout=wide],[data-layout=compact]):not([data-bar]) .rail{overflow-x:hidden;overflow-y:auto;scrollbar-width:none;overscroll-behavior:contain}
.pg:is([data-layout=wide],[data-layout=compact]):not([data-bar]) .rail>:not(.spacer){flex-shrink:0}
.pg:is([data-layout=wide],[data-layout=compact],[data-layout=portrait])[data-bar] .rail{overflow-x:auto;overflow-y:hidden;scrollbar-width:none;overscroll-behavior:contain;justify-content:flex-start}
.pg:is([data-layout=wide],[data-layout=compact],[data-layout=portrait])[data-bar] .rail>.navbtn{flex:1 0 auto;min-width:64px}
.pg:is([data-layout=wide],[data-layout=compact],[data-layout=portrait])[data-bar] .rail>.logo+.navbtn{margin-left:auto}
.pg:is([data-layout=wide],[data-layout=compact],[data-layout=portrait])[data-bar] .rail>.navbtn:last-of-type{margin-right:auto}
.pg .rail::-webkit-scrollbar{display:none}

/* ── setup and the tutorial have no navigation, wherever it goes afterwards ── */
.pg[data-setup] .app.app{grid-template-rows:minmax(0,1fr)}
.pg[data-setup] .app>main{grid-row:1}
.pg[data-setup][data-dock=top]${TALL} #view>.view{padding-top:0}
`;

// The Action Menu's look (4.1.0, the approved redesign): a compact sheet, a header with the thing's icon, name and state, then
// grouped rows on one surface with thin lines between them, as Settings' redesign draws its lists. Colors come from the theme's
// variables (every theme, light and dark, and the accent carry over); only the Favorites gold and the switch's green are the
// Action Menu's own, as approved. Movement is opacity and transform only, and none unless the display's Animation is on.
// Nothing newer than :has() and color-mix() (Chrome 111, Safari 16.4).
const AM = '.pg #sheet-root .sheet.am-sheet.am-sheet.am-sheet';
const LIGHT = '.pg[data-theme=light] #sheet-root .sheet.am-sheet.am-sheet.am-sheet';
const BIG = '.pg:not([data-layout=phone],[data-layout=mini],[data-layout=compact],[data-tiny]) #sheet-root .sheet.am-sheet.am-sheet.am-sheet';
export const ACTION_MENU_CSS = `
${AM}{--am-gold:#fbc56b;--am-on:#23856d;--am-off:rgba(255,255,255,.22);--am-surface:var(--tile,rgba(255,255,255,.05));--am-line:var(--stroke-hi,rgba(255,255,255,.1));
  width:min(410px,calc(100% - 32px));padding:0 16px 14px;border-radius:20px;font-size:14px;line-height:1.4}
${LIGHT}{--am-gold:#9a6204;--am-off:rgba(0,0,0,.2);--am-surface:#fff;--am-line:#dce2e9;background:#e7eaef}
/* the approved dark panel and groups (the Starship and Synthwave themes keep their own) */
.pg:not([data-theme=light],[data-skin=starship],[data-skin=synthwave]) #sheet-root .sheet.am-sheet.am-sheet.am-sheet{--am-surface:#20242a;--am-line:#2b3139;background:#171a1f;border-color:#343b44}
${BIG}{width:min(450px,calc(100% - 48px));font-size:15px}
.pg[data-layout=phone] #sheet-root .sheet.am-sheet.am-sheet.am-sheet{width:100%;border-radius:18px 18px 0 0}

/* the header: icon, name over where it is and what it's doing, then the star and Close */
${AM} .sheet-h{position:relative;display:flex;align-items:center;gap:11px;margin:0 -16px 12px;padding:17px 16px 14px;border-bottom:1px solid var(--am-line)}
${AM} .sheet-h>div:not(.end){min-width:0;flex:1}
${AM} .sheet-h h2{margin:0;font-size:18px;font-weight:650;line-height:1.2;letter-spacing:-.01em;overflow-wrap:anywhere}
${AM} .sheet-h h2+span{display:block;margin-top:2px;font-size:12px;color:var(--ink2);overflow-wrap:anywhere}
${BIG} .sheet-h h2{font-size:20px}
${BIG} .sheet-h h2+span{font-size:13px}
${AM} .sheet-h>.iconbtn:first-child,${AM} .sheet-h .am-hero{width:45px;height:45px;flex:none;border-radius:13px;border:0}
${AM} .sheet-h>.iconbtn:first-child svg.i,${AM} .sheet-h .am-hero svg.i{width:23px;height:23px}
${AM} .sheet-h.has-back>.am-hero{display:none}
${AM} .sheet-h .end{display:flex;align-items:center;gap:6px;margin-left:auto;flex:none}
${AM} .sheet-h .end>.iconbtn,${AM} .sheet-h>.sheet-back,${AM} .sheet-h>.iconbtn[data-act=tile-add-kind]{width:36px;height:36px;border-radius:10px;border:0;background:var(--am-surface);color:var(--ink2)}
${AM} .sheet-h .end>.iconbtn svg.i,${AM} .sheet-h>.sheet-back svg.i{width:18px;height:18px}
${AM} .sheet-fx .iconbtn{width:36px;height:36px}

/* the star: outline until it's a favorite, then filled gold; 44px to touch */
${AM} .am-star{display:grid;place-items:center;flex:none;width:44px;height:44px;margin:0;padding:0;border:0;border-radius:10px;background:none;color:var(--ink2);cursor:pointer}
${AM} .am-star svg.i{width:20px;height:20px}
${AM} .am-star.on{color:var(--am-gold)}
${AM} .am-star.on svg.i{fill:currentColor}
${AM} .am-star[aria-busy=true]{opacity:.55;pointer-events:none}
${AM} .am-star:hover{background:color-mix(in srgb,var(--ink) 7%,transparent)}

/* groups: a small heading, then one surface; thin lines between the rows, none around them */
${AM} .sect-t{margin:13px 2px 6px;font-size:11px;font-weight:650;letter-spacing:.07em;text-transform:uppercase;color:var(--ink2)}
${AM} .am-sec:first-of-type .sect-t,${AM} .sheet-h+.am-sec .sect-t,${AM} .sheet-h+.sect-t{margin-top:2px}
${AM} .am-sec+.am-sec{margin-top:13px}
${AM} .am-sec .sect-t{margin-top:0}
${AM} .actions-list{display:flex;flex-direction:column;gap:0;margin:0}
${AM} .actions-list+.actions-list,${AM} .actions-list+.tools{margin-top:13px}
${AM} .actions-list>.menu-gap{height:13px;margin:0;flex:none}
${AM} .actions-list>:is(.gn,.am-fx){border-radius:0;border:0;background:var(--am-surface)}
${AM} .actions-list>:is(.gn,.am-fx):first-child,${AM} .actions-list>.menu-gap+:is(.gn,.am-fx),${AM} .actions-list>:not(.gn,.am-fx)+:is(.gn,.am-fx){border-top-left-radius:12px;border-top-right-radius:12px}
${AM} .actions-list>:is(.gn,.am-fx):last-child,${AM} .actions-list>:is(.gn,.am-fx):has(+.menu-gap),${AM} .actions-list>:is(.gn,.am-fx):has(+:not(.gn,.am-fx)){border-bottom-left-radius:12px;border-bottom-right-radius:12px}
${AM} .actions-list>:is(.gn,.am-fx)+:is(.gn,.am-fx){border-top:1px solid var(--am-line)}

/* a row: its icon (no tile behind it), its name over a line of detail, a value at the right, a chevron only where a page opens */
${AM} .actions-list .gn{display:flex;align-items:center;flex-wrap:nowrap;width:100%;min-height:44px;margin:0;padding:10px 12px;gap:10px;font:inherit;font-size:inherit;font-weight:400;color:var(--ink);text-align:left;box-shadow:none;transform:none}
${AM} .actions-list .gn:not(.am-ctl):hover{background:color-mix(in srgb,var(--ink) 6%,var(--am-surface))}
${AM} .actions-list .gn:not(.am-ctl):active{background:color-mix(in srgb,var(--ink) 10%,var(--am-surface))}
${AM} .actions-list .gn .st{display:inline-flex;align-items:center;justify-content:center;width:20px;height:20px;flex:none;margin:0;padding:0;border:0;border-radius:0;background:none!important;color:var(--ink2)}
${AM} .actions-list .gn .st svg.i{width:18px;height:18px;stroke-width:1.8}
${AM} .actions-list .gn>span:last-child:not(.st,.switch,.am-chev,.am-v,.am-l,.gsw-t),${AM} .actions-list .gn>span:not(.st,.switch,.am-chev,.am-v,.am-l,.gsw-t):has(+.am-chev:last-child){margin-left:auto;padding-left:8px;max-width:48%;text-align:right;font-size:12px;font-weight:400;color:var(--ink2)}
${AM} .am-l{min-width:0;flex:1;overflow-wrap:anywhere}
${AM} .am-l small,${AM} .gsw-t small{display:block;margin-top:2px;font-size:11.5px;font-weight:400;line-height:1.35;color:var(--ink2)}
${AM} .gsw-t{min-width:0;flex:1}
/* a tile menu's row of choices (Size, Photo): the label keeps its width and the choices drop under it when they don't fit beside it (GitHub #82) */
${AM} .tt-menu .gn.gsw:has(>.seg){flex-wrap:wrap;row-gap:8px}${AM} .tt-menu .gn.gsw>.seg{margin-left:auto;max-width:100%}${AM} .tt-menu .gn.gsw:has(>.seg)>.gsw-t{flex:1 0 auto}
${AM} .gsw-t b{font-weight:400}
${AM} .actions-list .gn>.am-v{font-size:12px;font-weight:400}
/* a row with no chevron ends in its label or its value: the older trailing-description rules mustn't restyle either */
${AM} .actions-list .gn>span.am-l:last-child{margin-left:0;font-size:inherit;color:var(--ink)}
${AM} .actions-list .gn>span.am-v:last-child{font-size:12px;color:var(--ink2)}
${AM} .am-v{margin-left:auto;max-width:45%;text-align:right;font-size:12px;color:var(--ink2);overflow-wrap:anywhere}
${AM} .am-chev{display:inline-flex;flex:none;margin-left:auto;color:var(--ink2)}
${AM} .am-v+.am-chev,${AM} .am-l+.am-chev{margin-left:4px}
${AM} .am-l+.am-chev{margin-left:auto}
${AM} .am-chev svg.i{width:17px;height:17px}
${AM} .gn.danger{color:var(--bad)}
${AM} .gn.danger .st{color:var(--bad)}
${AM} .gn:disabled{opacity:.45}
${AM} .gn:focus-visible,${AM} .am-fx button:focus-visible,${AM} .am-star:focus-visible,${AM} .am-range:focus-visible,${AM} .am-seg button:focus-visible,${AM} .am-swatch:focus-visible{outline:2px solid var(--accent);outline-offset:-2px}

/* the switch: small and green when on, as approved */
${AM} .gn .switch{position:relative;display:block;flex:none;width:33px;height:19px;margin-left:auto;padding:0;border:0;border-radius:20px;background:var(--am-off);box-shadow:none}
${AM} .gn .switch i{position:absolute;top:3px;left:3px;width:13px;height:13px;border-radius:50%;background:#fff;opacity:.85;box-shadow:none;transform:none;transition:transform .15s}
${AM} .gn .switch.on{background:var(--am-on)}
${AM} .gn .switch.on i{opacity:1;transform:translateX(14px)}
${AM} .gn .switch::before,${AM} .gn .switch::after{display:none}

/* a control: its name and value over a slider or a row of choices */
${AM} .gn.am-ctl{display:block;padding:11px 12px}
${AM} .am-hedit .am-hrow{display:flex;gap:8px;margin-top:8px}
${AM} .am-hedit .am-hrow .field{flex:1;min-width:0;min-height:40px}
${AM} .am-hedit .am-hrow .btn{flex:none;min-height:40px}
${AM} .gn.am-ctl.am-stepper{display:flex;align-items:center;gap:10px}
${AM} .am-stepper .am-ch{flex:1;margin:0}
${AM} .am-step{display:flex;align-items:center;gap:10px}
${AM} .am-step b{min-width:3.2em;text-align:center;font-size:17px;font-weight:650}
${AM} .am-step .iconbtn{width:36px;height:36px;border-radius:10px}
${AM} .am-ch{display:flex;align-items:center;justify-content:space-between;gap:10px;font-size:inherit}
${AM} .am-ch b{font-weight:600;font-variant-numeric:tabular-nums}
${AM} .am-ch span small{display:block;font-size:12px;color:var(--ink2);font-weight:400}
/* a speaker's or TV's transport and volume (4.1.0): the same row shape, the player's own volume row inside */
${AM} .am-tp .am-ch span,${AM} .am-tp .am-ch b{min-width:0;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
${AM} .am-tp .am-ch b{color:var(--ink2);font-weight:500}
${AM} .am-tpb{display:flex;justify-content:center;gap:14px;margin-top:8px}
${AM} .am-tpb .iconbtn{width:40px;height:40px;border-radius:12px}
${AM} .am-tpb .iconbtn.am-play{width:48px;height:48px;border-radius:50%}
${AM} .am-tpb .iconbtn:disabled{opacity:.35}
${AM} .am-vol .vrow{margin-top:6px;display:flex;align-items:center;gap:10px}
${AM} .am-vol .hslider{flex:1;height:32px;background:none;border-radius:0;overflow:visible}
${AM} .am-vol .hslider::before{content:"";position:absolute;left:0;right:0;top:14px;height:4px;border-radius:3px;background:color-mix(in srgb,var(--ink) 10%,transparent);box-shadow:inset 0 0 0 1px color-mix(in srgb,var(--ink) 22%,transparent)}
${AM} .am-vol .hslider i{inset:auto;left:0;top:14px;height:4px;width:calc(var(--v) * 100%);border-radius:3px;opacity:1;background:var(--accent);transform:none}
${AM} .am-vol .hslider::after{content:"";position:absolute;top:9px;left:calc(var(--v) * 100% - 7px);width:14px;height:14px;border-radius:50%;background:var(--accent);box-shadow:0 0 0 2px var(--am-surface)}
${AM} .am-vol .hslider.muted::after,${AM} .am-vol .hslider.muted i{opacity:.4}
${AM} .am-range{cursor:pointer;touch-action:none;outline:0}
${AM} .am-track{position:relative;height:26px;margin-top:4px}
${AM} .am-track::before{content:"";position:absolute;left:0;right:0;top:11px;height:4px;border-radius:3px;background:color-mix(in srgb,var(--ink) 10%,transparent);box-shadow:inset 0 0 0 1px color-mix(in srgb,var(--ink) 22%,transparent)}
${AM} .am-track i{position:absolute;left:0;top:11px;height:4px;width:calc(var(--v) * 100%);border-radius:3px;background:rgb(var(--tglow))}
${AM} .am-track::after{content:"";position:absolute;top:6px;left:calc(var(--v) * 100% - 7px);width:14px;height:14px;border-radius:50%;background:rgb(var(--tglow));box-shadow:0 0 0 2px var(--am-surface)}
${AM} .am-seg{display:flex;flex-wrap:wrap;gap:5px;margin:9px 0 0;padding:0;border:0;background:none}
${AM} .am-seg button{flex:1 1 0;min-width:max-content;height:34px;min-height:34px;margin:0;padding:0 9px;display:flex;align-items:center;justify-content:center;text-align:center;border:0;border-radius:7px;background:color-mix(in srgb,var(--ink) 9%,var(--am-surface));color:var(--ink);font:inherit;font-size:12.5px;box-shadow:none}
${AM} .am-seg button[aria-pressed=true]{background:color-mix(in srgb,var(--accent) 52%,var(--am-surface));color:var(--ink)}
${AM} .am-seg button:disabled{opacity:.4}
/* Hue and Saturation, as approved: plain rails like Brightness (the finger still gets the full height) */
${AM} .gn.am-ctl .cpick{height:26px;margin:4px 0 0;border-radius:0;box-shadow:none;background:linear-gradient(90deg,var(--accent) 0 calc(18px + var(--v) * (100% - 36px)),color-mix(in srgb,var(--ink) 10%,transparent) 0) center/100% 4px no-repeat}
${AM} .gn.am-ctl .cpick i{width:14px;height:14px;margin:-7px 0 0 -7px;border:0;background:var(--accent)!important;box-shadow:0 0 0 2px var(--am-surface)}
${AM} .am-preview{height:8px;margin:14px 0 4px;border-radius:4px;background:var(--c)}

/* a list row with its own star: the name applies it, the star only keeps it */
${AM} .am-fx{display:flex;align-items:stretch;min-height:44px}
${AM} .am-fxapply{display:flex;align-items:center;flex:1;min-width:0;gap:10px;margin:0;padding:9px 12px;border:0;background:none;color:var(--ink);font:inherit;text-align:left;cursor:pointer}
${AM} .am-fxapply .st{display:inline-flex;width:20px;flex:none;color:var(--ink2)}
${AM} .am-fxapply .st svg.i{width:18px;height:18px}
${AM} .am-fxapply.on :is(.st,.am-l){color:var(--accent)}
${AM} .am-act{flex:none;font-size:11px;color:var(--accent)}
${AM} .am-fx .am-star{width:46px;height:auto;min-height:44px;border-radius:0}
${AM} .am-fxapply:hover,${AM} .am-fx .am-star:hover{background:color-mix(in srgb,var(--ink) 6%,transparent)}
${AM} .am-fxscroll>.actions-list{max-height:min(52vh,460px);overflow-y:auto;overscroll-behavior:contain;border-radius:12px}

/* the color wheel and the swatches, each with its own small star */
${AM} .am-wheel{position:relative;width:170px;height:170px;max-width:100%;margin:2px auto 8px;border-radius:50%;touch-action:none;cursor:crosshair;
  background:radial-gradient(closest-side,#fff,rgba(255,255,255,0)),conic-gradient(from 90deg,hsl(0,100%,50%),hsl(60,100%,50%),hsl(120,100%,50%),hsl(180,100%,50%),hsl(240,100%,50%),hsl(300,100%,50%),hsl(360,100%,50%))}
${AM} .am-mark{position:absolute;width:18px;height:18px;margin:-9px 0 0 -9px;border-radius:50%;border:2px solid #fff;box-shadow:0 0 0 2.5px rgba(0,0,0,.75);pointer-events:none}
${AM} .am-sw{display:grid;grid-template-columns:repeat(auto-fit,minmax(36px,1fr));gap:2px;margin:0 0 4px}
${AM} .am-swslot{display:flex;flex-direction:column;align-items:center;gap:1px}
${AM} .am-swatch{width:28px;height:28px;margin:0;padding:0;border-radius:50%;border:2px solid transparent;background:var(--c);cursor:pointer}
${AM} .am-swatch[aria-pressed=true]{border-color:#fff;box-shadow:0 0 0 2px var(--ink3)}
${AM} .am-swslot .am-star{width:36px;height:32px;border-radius:8px}
${AM} .am-swslot .am-star svg.i{width:15px;height:15px}
${AM} .am-whites{display:flex;flex-wrap:wrap;gap:8px;margin-top:9px}
${AM} .am-range .am-whites{gap:7px;margin-top:6px}
${AM} .am-range .am-whites button{width:24px;height:24px}
${AM} .am-whites button{width:30px;height:30px;padding:0;border-radius:50%;border:2px solid transparent;background:var(--c);cursor:pointer}
${AM} .am-whites button[aria-pressed=true]{border-color:var(--ink)}
${AM} .am-levels{display:flex;gap:5px;margin-top:9px}
${AM} .am-levels button{flex:1;min-height:32px;padding:0 4px;border:0;border-radius:8px;background:var(--track);color:var(--ink);font:inherit;font-size:12px}
@media (pointer:coarse){
  ${AM} .am-sw{grid-template-columns:repeat(auto-fit,minmax(44px,1fr))}
  ${AM} .am-swslot .am-star{width:44px;height:44px}
  ${AM} .actions-list .gn{min-height:46px}
}

/* notes, the scope choice, the foot */
${AM} .am-note,${AM} .hint{margin:9px 2px 0;font-size:12px;line-height:1.5;color:var(--ink2)}
${AM} .hint.tt-mini-h{margin:-4px 2px 12px}
${AM} .am-scope{display:grid;gap:7px}
${AM} .am-scope label{display:flex;align-items:flex-start;gap:10px;min-height:53px;padding:12px;border-radius:10px;background:var(--am-surface);cursor:pointer}
${AM} .am-scope label:has(input:checked){outline:1px solid var(--accent)}
${AM} .am-scope input{margin:3px 0;accent-color:var(--accent)}
${AM} .am-scope b{display:block;font-weight:600}
${AM} .am-scope small{display:block;margin-top:2px;font-size:11.5px;color:var(--ink2)}
${AM} .am-check{display:flex;align-items:flex-start;gap:10px;margin-top:8px;padding:12px;border-radius:10px;background:var(--am-surface);cursor:pointer}
${AM} .am-check input{margin:3px 0;accent-color:var(--accent)}
${AM} .am-check b{display:block;font-weight:600}
${AM} .am-check small{display:block;margin-top:2px;font-size:11.5px;color:var(--ink2)}
/* Also rename its device only matters with Home Assistant chosen */
${AM} .am-scope:not(:has(input[value=ha]:checked))~.am-check[data-am-dev]{display:none}
${AM} .am-field{display:grid;gap:7px;margin:2px 0 12px}
${AM} .am-flabel{font-size:14px;color:var(--ink)}
${AM} .am-field .field{height:42px;padding:0 12px;font-size:14.5px;font-weight:400;border-radius:9px;background:var(--am-surface);border:1px solid var(--am-line)}
${AM} .am-bar{display:flex;gap:8px;margin-top:14px}
${AM} .am-bar .btn{flex:1;justify-content:center;text-align:center;height:42px;border-radius:9px;font-size:14px;font-weight:600;background:var(--am-surface);color:var(--ink);border:0}
${AM} .am-bar .btn.primary{background:var(--accent);color:var(--accent-ink,#fff)}
${AM} .am-foot{display:flex;align-items:center;justify-content:space-between;gap:9px;margin-top:14px;font-size:10.5px;color:var(--ink2);overflow-wrap:anywhere}
${AM} .am-foot b{font-size:10.5px;font-weight:600;letter-spacing:.04em;text-transform:uppercase;white-space:nowrap}
${AM} .am-foot .menu-id{margin:0;padding:0;font-size:10.5px;text-align:right}
${AM} .menu-id{display:block;margin:12px auto 0}
${AM} .tools{margin-top:13px}

/* opening: a small rise, only with Animation on (the zoom from the held tile is the card's own, as before) */
@keyframes am-in{from{transform:scale(.96);opacity:.6}to{transform:none;opacity:1}}
.pg[data-motion=on]:not([data-layout=phone]) #sheet-root .sheet.am-sheet.am-in{animation:am-in .18s ease-out}
@media (prefers-reduced-motion:reduce){.pg #sheet-root .sheet.am-sheet,.pg #sheet-root .sheet.am-sheet *{animation:none!important;transition:none!important}}

/* the tooltip: on hover and keyboard focus, never on touch; it never covers what it names */
.am-tip{position:fixed;z-index:30;left:0;top:0;max-width:230px;padding:6px 9px;border-radius:7px;border:1px solid var(--stroke-hi,rgba(255,255,255,.14));background:var(--glass-solid,#20242a);color:var(--ink);font-size:12px;line-height:1.3;box-shadow:0 4px 18px rgba(0,0,0,.3);pointer-events:none;white-space:nowrap}
.am-tip[hidden]{display:none}

/* the Favorites pickers' star (4.1.0): an outline, gold and filled once it's a favorite */
.pg #sheet-root .pick.pk-fav .pk-star{color:var(--ink3);background:none}
.pg #sheet-root .pick.pk-fav .pk-star.on{color:#fbc56b}
.pg[data-theme=light] #sheet-root .pick.pk-fav .pk-star.on{color:#9a6204}
.pg #sheet-root .pick.pk-fav .pk-star.on svg.i path{fill:currentColor}
`;

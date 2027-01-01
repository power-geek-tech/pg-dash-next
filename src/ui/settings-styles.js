// The Settings shell's look (4.1.0, the approved settings redesign), measured from reference/approved-settings-demo.html in the
// redesign package: one framed window with a header, a 210 px sidebar of plain rows under small headings on one tinted column, and
// the open section beside it as grouped lists. Each scrolls on its own. Every size, weight, radius and spacing here is the
// reference's. Colors: Flat (the default, the theme the reference shows) takes the reference's own; every other theme, and Flat's
// seasonal themes, fill the same roles from their own variables, so their colors and the accent carry over. Every rule is scoped to
// `.settings-v`, so nothing reaches the dashboard's pages, popups or the setup screens. Nothing new is needed from the browser:
// flex, grid and :is() (Chrome 88); :has() (Chrome 105) only moves a note under its whole row, and without it the note stays
// under the name. No blur, blending or animation is added; low-power tablets draw it as cheaply as before.
const SS = '.pg .settings-v';
const SH = '.pg .settings-v.pgs-shell';
const FLAT = '.pg[data-skin=flat]:not([data-season])';
const PS = '.pg #sheet-root#sheet-root .sheet.pgs-sheet';   // the id twice: above every theme's own popup rules
export const SETTINGS_CSS = `
/* the palette: bg (the window), side (the sidebar), surface (a group, the chosen row), text, muted, line, on (a switch that's on) */
.pg :is(.settings-v,#sheet-root .sheet.pgs-sheet){--pgs-bg:var(--glass);--pgs-surface:var(--glass-solid,var(--glass));--pgs-side:var(--tile);--pgs-text:var(--ink);--pgs-muted:var(--ink2);--pgs-line:var(--stroke-hi);--pgs-on:var(--accent)}
${FLAT} :is(.settings-v,#sheet-root .sheet.pgs-sheet){--pgs-bg:#101216;--pgs-surface:#20242a;--pgs-side:#171a1f;--pgs-text:#edf2f8;--pgs-muted:#a6afbc;--pgs-line:#343b44;--pgs-on:#23856d}
${FLAT}[data-theme=light] :is(.settings-v,#sheet-root .sheet.pgs-sheet){--pgs-bg:#f1f3f6;--pgs-surface:#fff;--pgs-side:#e7eaef;--pgs-text:#1d2630;--pgs-muted:#556373;--pgs-line:#dce2e9;--pgs-on:#23856d}

/* the window: a 1px frame, 14px corners, the header, then the sidebar and the section (or, narrow, one of them) */
${SH}{border:1px solid var(--pgs-line);border-radius:14px;background:var(--pgs-bg);color:var(--pgs-text);font:14px/1.4 system-ui,-apple-system,sans-serif;font-feature-settings:normal;padding:0}
${SH}.split{overflow:hidden}
${SH}:not(.split){height:auto;min-height:calc(100% - 24px);overflow:visible;margin-bottom:24px}
/* a wide layout's page doesn't scroll, so a window without the sidebar (Interface lock's) scrolls inside its frame, as the section does */
.pg[data-layout=wide] #view>.settings-v.pgs-shell:not(.split){display:flex;flex-direction:column;height:calc(100% - 24px);min-height:0;overflow:hidden}
.pg[data-layout=wide] #view>.settings-v.pgs-shell:not(.split)>.pgs-body{flex:1;min-height:0;overflow-y:auto;overflow-x:hidden;overscroll-behavior:contain;scrollbar-width:thin}
/* the window keeps clear of a portrait display's or a phone's floating bar (bottom, or top): the space the pages leave for it */
.pg #view>.settings-v.pgs-shell{padding:0}
.pg:is([data-layout=portrait],[data-layout=phone]) #view>.settings-v.pgs-shell{min-height:calc(100% - 110px);margin:0 0 110px}
.pg:is([data-layout=portrait],[data-layout=phone]) #view>.settings-v.pgs-shell.split{height:calc(100% - 110px);min-height:0}
.pg[data-dock=top]:is([data-layout=portrait],[data-layout=phone]) #view>.settings-v.pgs-shell{margin:86px 0 24px}
.pg:not([data-bar]):is([data-layout=portrait],[data-layout=phone]) #view>.settings-v.pgs-shell{min-height:calc(100% - 16px);margin:0 0 16px}
.pg:not([data-bar]):is([data-layout=portrait],[data-layout=phone]) #view>.settings-v.pgs-shell.split{height:calc(100% - 16px)}
${SH} *{box-sizing:border-box}
${SH} .set-list>*,${SH} .set-list .set-group>*{flex:none}
${SH} .set-list .set-group{flex:none;align-self:stretch;width:100%}
${SH} :is(button,input,select){font-family:inherit}
${SH}>.page-h.pgs-top{flex:none;display:flex;flex-wrap:nowrap;align-items:center;gap:11px;margin:0;padding:15px 20px;border-bottom:1px solid var(--pgs-line)}
${SH} .pgs-brand{flex:none;padding:8px;border-radius:8px;background:#151a22;color:#ffb340;box-shadow:inset 0 0 0 2px #ffb340;font-size:19px;font-weight:800;letter-spacing:-1px;line-height:1.4}
${SH} .pgs-tt{min-width:0}
${SH} .pgs-tt h1{margin:0;font-size:14px;font-weight:700;letter-spacing:0;line-height:1.4;color:var(--pgs-text)}
${SH} .pgs-tt .sub{display:block;padding:0;font-size:smaller;font-weight:400;line-height:1.4;color:var(--pgs-muted)}
${SH} .pgs-top .syncnote{margin-left:auto;font-size:12px;color:var(--pgs-muted);text-align:right}
.pg[data-layout=phone] .settings-v.pgs-shell .pgs-top .syncnote{flex-basis:auto;max-width:40%}
${SH} .set-split{display:grid;grid-template-columns:minmax(0,210px) minmax(0,1fr);gap:0;align-items:stretch}

/* the sidebar: one tinted column, headings between the groups, plain rows; each side scrolls on its own, with a thin scrollbar */
${SH} .set-list,${SH}.split .set-list{display:flex;flex-direction:column;gap:4px;min-width:0;padding:13px 12px 12px;background:var(--pgs-side);grid-template-columns:none}
${SH}.split .set-list{border-right:1px solid var(--pgs-line)}
${SH}.split .set-list,${SH}.split .set-pane{min-height:0;max-height:100%;overflow-y:auto;overflow-x:hidden;overscroll-behavior:contain;scrollbar-width:thin;align-self:stretch}
${SH} .set-list [data-set-groups]:not([hidden]){display:contents}
${SH} .set-list .set-group,${SH}.split .set-list .set-group{display:flex;flex-direction:column;gap:0;margin:0;padding:0;border:0;border-radius:0;background:none;box-shadow:none;backdrop-filter:none;-webkit-backdrop-filter:none;animation:none}
${SH} .set-list .set-group>.sect-t,${SH}.split .set-list .set-group>.sect-t{margin:0;padding:12px 8px 4px;font-size:11px;font-weight:600;letter-spacing:.08em;line-height:1.4;text-transform:uppercase;color:var(--pgs-muted)}
${SH} .set-list .set-link,${SH}.split .set-list .set-link{display:flex;flex:none;align-items:center;gap:8px;width:100%;min-width:0;min-height:40px;padding:9px 8px;border-radius:7px;background:none;box-shadow:none;color:var(--pgs-text);line-height:1.25;text-align:left;white-space:normal;overflow-wrap:anywhere}
${SH}:not(.split) .set-list .set-link{min-height:44px}
${SH} .set-list .set-link .ic,${SH}.split .set-list .set-link .ic{width:17px;height:17px;border-radius:0;background:none;color:inherit;display:grid;place-items:center}
${SH} .set-list .set-link .ic svg.i{width:17px;height:17px}
${SH} .set-list .set-link b{font-size:14px;font-weight:400;line-height:1.25}
${SH} .set-list .set-link .t{flex:1;min-width:0}
${SH} .set-list .set-link :is(small,.go){display:none}
${SH} .set-list .set-link[aria-current=page],${SH}.split .set-list .set-link[aria-current=page]{background:var(--pgs-surface);color:var(--accent);box-shadow:inset 3px 0 var(--accent)}
${SH} .set-list .set-link[aria-current=page] .ic{background:none;color:var(--accent)}
${SH} .set-list .set-link:active{background:var(--pgs-surface)}
/* the search: a plain field; its results a list of names, each with where it is under it */
${SH} .set-list .set-search{flex:none;display:block;min-width:0;height:auto;margin:0 0 6px;padding:0;border:0;border-radius:0;background:none}
${SH} .set-list .set-search svg.i{display:none}
${SH} .set-list .set-search input{display:block;width:100%;min-width:0;padding:10px;border:1px solid var(--pgs-line);border-radius:8px;background:var(--pgs-surface);color:var(--pgs-text);font-size:14px;line-height:1.4;outline:0}
${SH} .set-list .set-search input:focus-visible{outline:2px solid var(--accent);outline-offset:1px}
${SH} .set-list [data-set-results]:not([hidden]){display:block}
${SH} .set-list [data-set-results] .set-group{gap:0}
${SH} .set-list [data-set-results] .set-group>.sect-t{padding:4px 7px}
${SH} .set-list [data-set-results] .set-link{display:block;min-height:44px;padding:8px 7px;border-radius:0;border-bottom:1px solid var(--pgs-line)}
${SH} .set-list [data-set-results] .set-link :is(.ic,.go){display:none}
${SH} .set-list [data-set-results] .set-link small{display:block;margin:0;font-size:11px;color:var(--pgs-muted);white-space:normal}
${SH} .set-list .empty{padding:8px 7px;font-size:13px;color:var(--pgs-muted)}

/* the open section: its padding, title and the way back up */
${SH}.split .set-pane{padding:22px clamp(13px,3vw,28px) 28px}
${SH} .pgs-body{padding:22px clamp(13px,3vw,28px) 28px}
${SH} .set-title{margin:0 0 18px;font-size:27px;font-weight:700;letter-spacing:-.7px;line-height:1.25;color:var(--pgs-text)}
${SH} .set-pane .set-col.pgs-col,${SH} .pgs-body .set-col.pgs-col{display:block;columns:auto;max-width:none;gap:0}
${SH} .set-pane .set-col.pgs-col>*{margin:0}
${SS} .pgs-back{display:inline-flex;align-items:center;gap:2px;min-height:0;margin:0 0 12px;padding:5px 0;border:0;background:none;color:var(--accent);font:inherit;font-size:14px;font-weight:500;cursor:pointer}
${SS} .pgs-back svg.i{width:15px;height:15px;margin-left:-3px;stroke-width:2.4}

/* a group: its name above, small and spaced, then the rows on one surface */
${SS} .pgs-grp{margin:0;min-width:0}
${SS} .pgs-gh{display:flex;align-items:center;flex-wrap:wrap;gap:4px 8px;margin:19px 0 7px;min-height:0}
${SS} .pgs-col>.pgs-grp:first-child>.pgs-gh{margin-top:1px}
${SS} .pgs-gh h3{margin:0;font-size:11px;font-weight:600;letter-spacing:.06em;line-height:1.4;text-transform:uppercase;color:var(--pgs-muted);white-space:normal}
${SS} .pgs-gsub{font-size:12px;color:var(--pgs-muted)}
${SS} .pgs-gend{margin-left:auto;display:flex;gap:6px;flex-wrap:wrap}
${SS} .pgs-grp>.pgs-help{display:block;margin:0 0 9px}
${SS} .card.pgs-card{padding:0 14px;border:0;border-radius:10px;background:var(--pgs-surface);box-shadow:none;backdrop-filter:none;-webkit-backdrop-filter:none;min-width:0;overflow:hidden;color:var(--pgs-text)}
${SS} .pgs-grp+.set-sect,${SS} .set-col>.set-sect{margin:19px 0 -12px}

/* rows: the name on the left, its value or control on the right, a line between them inside the group's 14px edges */
${SS} .pgs-card :is(.set-row,.pgs-nav){--pgs-cgap:10px;--pgs-rpad:10px}
${SS} .pgs-card .set-row{min-height:49px;padding:10px 0;gap:0 10px;border-top:1px solid var(--pgs-line);flex-wrap:wrap;align-items:center}
${SS} .pgs-card>.set-row:first-child,${SS} .pgs-card>:first-child .set-row:first-child,${SS} .pgs-card>.pgs-help+.set-row{border-top:0}
${SS} .pgs-card .set-row>div:first-child{display:flex;align-items:center;flex-wrap:wrap;gap:2px 0;min-width:0;flex:1 1 120px}
${SS} .pgs-card .set-row>div:first-child>b{font-size:14px;font-weight:400;line-height:1.4;color:var(--pgs-text);overflow-wrap:anywhere;display:inline-flex;align-items:center}
${SS} .pgs-card .set-row>div:first-child>span:not(.pgs-help){flex-basis:100%;font-size:12px;line-height:1.45;color:var(--pgs-muted)}
${SS} .pgs-card .set-row.sub-row,${SS} .pgs-card .hc-opts{margin-left:0;padding-left:12px;border-left:2px solid var(--pgs-line)}
${SS} .pgs-card .set-row.pgs-read>div:first-child{flex:1 1 auto}
${SS} .pgs-val{margin-left:auto;max-width:53%;text-align:right;font-size:13px;color:var(--pgs-muted);overflow-wrap:anywhere}
${SS} .pgs-val b{color:var(--pgs-muted);font-weight:400}
${SS} .pgs-card .set-row .set-val{font-size:13px;font-weight:400;color:var(--pgs-muted)}

/* ⓘ: a 17px circle right after a name, a larger target around it; its note opens under the whole row */
${SS} .pgs-i{position:relative;flex:none;display:inline-grid;place-items:center;width:17px;height:17px;margin:0 6px 0 5px;padding:0;border-radius:50%;border:1.5px solid currentColor;background:none;color:var(--accent);font:400 11px/14px system-ui,-apple-system,sans-serif;font-style:normal;cursor:pointer;vertical-align:middle}
${SS} .pgs-i::after{content:"";position:absolute;inset:-13px}
${SS} .pgs-help{display:block;flex-basis:100%;margin-top:6px;font-size:12px;line-height:1.5;color:var(--pgs-muted)}
${SS} .pgs-help[hidden]{display:none}
${SS} .pgs-card .set-row>div:first-child:has(>.pgs-help:not([hidden])){display:contents}
${SS} .pgs-card .set-row>div:first-child:has(>.pgs-help:not([hidden]))>b{flex:0 1 auto;min-width:0}
/* open (item 224): the ⓘ stays 5px after its name, as when closed (the row's gap would come between them), and the note starts as far
   under the row as the reference's: the row's padding, then 6px */
${SS} .pgs-card .set-row>div:first-child:has(>.pgs-help:not([hidden]))>.pgs-i{margin-left:calc(5px - var(--pgs-cgap,10px));margin-right:auto}
${SS} .pgs-card .set-row>div:first-child>.pgs-help:not([hidden]){order:9;margin:calc(var(--pgs-rpad,10px) + 6px) 0 3px}
${SS} .pgs-i:focus-visible,${SS} .pgs-sel:focus-visible,${SS} .pgs-card .field:focus-visible,${SS} .pgs-nav:focus-visible,${SS} .pgs-back:focus-visible{outline:2px solid var(--accent);outline-offset:2px}

/* choices: the value on the right in the accent, with a chevron */
${SS} .pgs-card select.field,${SS} .pgs-card .pgs-sel{appearance:none;-webkit-appearance:none;min-width:0;width:auto;max-width:52%;height:auto;min-height:30px;margin-left:auto;padding:6px 24px 6px 6px;border:0;border-radius:6px;background-color:transparent;
  background-image:linear-gradient(45deg,transparent 38%,currentColor 38% 62%,transparent 62%),linear-gradient(135deg,transparent 38%,currentColor 38% 62%,transparent 62%);background-position:calc(100% - 13px) 54%,calc(100% - 7px) 54%;background-size:6px 6px,6px 6px;background-repeat:no-repeat;
  color:var(--accent);font-size:14px;font-weight:400;line-height:normal;text-align:right;text-align-last:right;text-overflow:ellipsis;cursor:pointer}
.pg .settings-v.pgs-compact .pgs-card :is(select.field,.pgs-sel){width:auto;max-width:47%;height:auto}
${SS} .pgs-card select.field option,${SS} .pgs-card .pgs-sel option{color:initial;background:initial}
/* The browser's own list (older browsers, before the customizable select): its system colors follow the theme's mode, so a dark
   theme gets a dark list with light text rather than a bright white one. Every theme without a light mode is data-theme=dark. */
.pg[data-theme=dark] :is(.settings-v .pgs-card,#sheet-root .sheet.pgs-sheet) select{color-scheme:dark}
.pg[data-theme=light] :is(.settings-v .pgs-card,#sheet-root .sheet.pgs-sheet) select{color-scheme:light}
${SS} .pgs-card select.field:active,${SS} .pgs-card .pgs-sel:active{background-color:var(--tile-press,rgba(127,127,127,.12))}
/* The open list (Chrome and WebView 135+, customizable select): a rounded panel in the theme's colors, its choices centered, that
   grows out of the tap. Older browsers keep their own list. Movement is opacity and transform only, and none unless motion is on. */
@supports (appearance:base-select){
${SS} .pgs-card :is(select.field,.pgs-sel),${SS} .pgs-card :is(select.field,.pgs-sel)::picker(select){appearance:base-select}
${SS} .pgs-card :is(select.field,.pgs-sel){display:inline-flex;align-items:center;justify-content:flex-end}
${SS} .pgs-card :is(select.field,.pgs-sel)::picker-icon{display:none}
${SS} .pgs-card :is(select.field,.pgs-sel)::picker(select){box-sizing:border-box;min-width:max(anchor-size(width),190px);max-width:min(340px,calc(100vw - 24px));max-height:min(60vh,440px);overflow:auto;margin:6px 0;padding:6px;
  text-align:center;text-align-last:center;border:1px solid var(--pgs-line,var(--stroke));border-radius:10px;background:var(--pgs-surface);--pk:var(--pgs-text);color:var(--pk);box-shadow:0 14px 36px rgba(0,0,0,.22),0 2px 8px rgba(0,0,0,.12);
  opacity:0;transform:translateY(-6px) scale(.96);transform-origin:top center;transition:opacity .16s ease-out,transform .22s cubic-bezier(.2,.9,.25,1.1),overlay .22s allow-discrete,display .22s allow-discrete}
${SS} .pgs-card :is(select.field,.pgs-sel):open::picker(select){opacity:1;transform:none}
@starting-style{${SS} .pgs-card :is(select.field,.pgs-sel):open::picker(select){opacity:0;transform:translateY(-6px) scale(.96)}}
.pg:not([data-motion=on]) .settings-v .pgs-card :is(select.field,.pgs-sel)::picker(select){transition:none;transform:none}
${SS} .pgs-card :is(select.field,.pgs-sel) option{display:flex;justify-content:center;align-items:center;min-height:44px;padding:9px 16px;border-radius:7px;color:inherit;background:none;font-size:14px;font-weight:400;text-align:center;cursor:pointer}
${SS} .pgs-card :is(select.field,.pgs-sel) option::checkmark{display:none}
${SS} .pgs-card :is(select.field,.pgs-sel) option:checked{color:var(--accent);font-weight:600;background:color-mix(in srgb,var(--accent) 12%,transparent)}
${SS} .pgs-card :is(select.field,.pgs-sel) option:is(:hover,:focus-visible):not(:disabled){background:color-mix(in srgb,currentColor 8%,transparent);outline:none}
${SS} .pgs-card :is(select.field,.pgs-sel) option:checked:is(:hover,:focus-visible){background:color-mix(in srgb,var(--accent) 18%,transparent)}
${SS} .pgs-card :is(select.field,.pgs-sel) option:disabled{opacity:.42;cursor:default}
${SS} .pgs-card :is(select.field,.pgs-sel) option+option{margin-top:2px}
${SS} .pgs-card :is(select.field,.pgs-sel) optgroup{display:block;background:none;margin-top:6px;padding-top:6px;border-top:1px solid color-mix(in srgb,currentColor 12%,transparent);font-size:11px;font-weight:600;letter-spacing:.06em;text-transform:uppercase;text-align:center;color:color-mix(in srgb,var(--pk) 52%,transparent)}
${SS} .pgs-card :is(select.field,.pgs-sel) optgroup:first-child{margin-top:0;padding-top:0;border-top:0}
${SS} .pgs-card :is(select.field,.pgs-sel) optgroup option{text-transform:none;letter-spacing:0;color:var(--pk)}
}
/* a text field: the value on the right in the accent, a plain field while it's being typed in */
${SS} .pgs-card input.field:not([type=range]):not([type=file]),.pg[data-layout=phone] .settings-v .pgs-card .set-row input.field:not([type=range]):not([type=file]){min-width:0;width:45%;max-width:none;height:auto;margin-left:auto;padding:7px 0;border:0;border-radius:6px;background:transparent;color:var(--accent);text-align:right;font-size:14px;font-weight:400;line-height:1.4}
${SS} .pgs-card input.field:not([type=range]):focus{padding:7px 8px;box-shadow:inset 0 0 0 1px var(--pgs-line);background:var(--pgs-bg);color:var(--pgs-text);text-align:left}
/* switches: 40 × 23, a 17px knob; green when on (in Flat), the theme's own color elsewhere */
${SS} .pgs-card .switch{width:40px;height:23px;border-radius:20px;border:1px solid var(--pgs-line);flex:none;margin:0}
:where(.pg .settings-v) .pgs-card .switch{background:var(--pgs-side)}
:where(.pg .settings-v) .pgs-card .switch.on{background:var(--pgs-on);border-color:var(--pgs-on)}
${SS} .pgs-card .switch i{top:2px;left:2px;width:17px;height:17px;box-shadow:none}
${SS} .pgs-card .switch.on i{transform:translateX(17px)}
${SS} .pgs-card .set-switch{margin-left:auto;padding:0;margin-top:0;margin-bottom:0}

/* buttons in a row: quiet outlines in the accent */
${SS} .pgs-card .chip,${SS} .pgs-gend .chip,${SS} .pgs-card .btn:not(.primary){height:auto;min-height:38px;padding:8px 12px;gap:5px;border:1px solid var(--pgs-line);border-radius:8px;background:transparent;color:var(--accent);font-size:13px;font-weight:400;line-height:1.4;box-shadow:none;text-transform:none;letter-spacing:0}
${SS} .pgs-card .chip svg.i,${SS} .pgs-gend .chip svg.i{width:15px;height:15px}
${SS} .pgs-card .chip.lit{background:rgba(var(--glow),.12);border-color:rgba(var(--glow),.45)}
${SS} .pgs-card .chip:disabled{opacity:.45}
${SS} .pgs-card .btn.primary{min-height:38px;border-radius:8px;font-size:13px}
${SS} .pgs-card .row-chips,${SS} .pgs-card .row-end,${SS} .pgs-card .sched-tools,${SS} .pgs-card .upd-btns,${SS} .pgs-card .set-links{display:flex;flex-wrap:wrap;gap:6px;margin-left:auto;justify-content:flex-end}

/* lists of switches (pages, rooms, thermostats, cameras…): one row each, like every other row */
${SS} .pgs-card .page-list{display:flex;flex-direction:column;gap:0}
${SS} .pgs-card .page-list.cols{display:grid;grid-template-columns:repeat(auto-fill,minmax(min(300px,100%),1fr));column-gap:28px}
${SS} .pgs-card .page-row{min-height:49px;padding:10px 0;border-radius:0;background:transparent;border-top:1px solid var(--pgs-line);gap:10px;color:var(--pgs-text)}
${SS} .pgs-card .page-list>.page-row:first-child,${SS} .pgs-card .page-list>:first-child>.page-row,${SS} .pgs-card>.page-list:first-child>.pg-row:first-child .page-row{border-top:0}
${SS} .pgs-card .page-list.cols>.page-row:nth-child(-n+2){border-top-color:var(--pgs-line)}
${SS} .pgs-card .page-row .ic{width:17px;height:17px;border-radius:0;background:transparent;color:var(--pgs-muted)}
${SS} .pgs-card .page-row .ic svg.i{width:17px;height:17px}
${SS} .pgs-card .page-row>b{font-size:14px;font-weight:400;padding-left:0}
${SS} .pgs-card .page-row[aria-checked=true] .ic{background:transparent}
${SS} .pgs-card .pg-row{border-top:1px solid var(--pgs-line);margin:0}
${SS} .pgs-card .pg-row .page-row{border-top:0}
${SS} .pgs-card .sect-t{margin:14px 0 4px;font-size:11px;font-weight:600;letter-spacing:.06em;color:var(--pgs-muted)}
${SS} .pgs-card>.sect-t:first-child{margin-top:12px}
${SS} .pgs-card .set-note,${SS} .pgs-card .hint{margin:0;padding:6px 0 13px;font-size:12px;line-height:1.5;color:var(--pgs-muted)}
${SS} .pgs-card .empty{padding:14px 0;font-size:13px;color:var(--pgs-muted)}
${SS} .pgs-card .kv{padding:12px 0;gap:9px 16px;font-size:14px}
${SS} .pgs-card .kv b{text-align:right;font-weight:400;color:var(--pgs-muted)}
${SS} .pgs-card .hidden-list .gn{border-radius:0;background:transparent;border-top:1px solid var(--pgs-line);padding:8px 0}
${SS} .pgs-card .hidden-list .gn:first-child{border-top:0}

/* a row that opens a page of its own (pgs-nav): its value, small and muted, and a chevron */
${SS} .pgs-nav{display:flex;align-items:center;gap:10px;width:100%;min-height:49px;padding:10px 0;border:0;border-top:1px solid var(--pgs-line);background:none;color:var(--pgs-text);font:inherit;font-size:14px;line-height:1.4;text-align:left;cursor:pointer}
${SS} .pgs-card>.pgs-nav:first-child{border-top:0}
${SS} .pgs-nav>b{flex:1 1 auto;min-width:0;font-size:14px;font-weight:400;overflow-wrap:anywhere}
${SS} .pgs-nav>.pgs-val{flex:0 1 auto}
${SS} .pgs-nav>.go{flex:none;display:grid;color:var(--pgs-text)}${SS} .pgs-nav>.go svg.i{width:14px;height:14px;stroke-width:2.2}
${SS} .pgs-nav:active{background:var(--tile-press,rgba(127,127,127,.1))}
/* a row that opens a page and has an ⓘ (subRow's info): one button fills the row, the ⓘ and its note sit above it */
${SS} .pgs-nav.has-i{position:relative;flex-wrap:wrap;cursor:pointer}
${SS} .pgs-nav.has-i>b{flex:0 1 auto}
${SS} .pgs-nav.has-i>.pgs-i{z-index:1;margin-left:calc(5px - var(--pgs-cgap,10px));margin-right:auto}
${SS} .pgs-nav.has-i>.pgs-help{position:relative;z-index:1;order:9;flex-basis:100%;margin:calc(var(--pgs-rpad,10px) + 6px) 0 3px;cursor:default}
${SS} .pgs-hit{position:absolute;inset:0;width:100%;margin:0;padding:0;border:0;background:none;cursor:pointer}
${SS} .pgs-hit:focus-visible{outline:2px solid var(--accent);outline-offset:-2px}

/* Dock position: a small outline of the display held upright or sideways, beside the name */
${SS} .pgs-orient{display:inline-block;flex:none;position:relative;width:10px;height:14px;margin:0 6px 0 0;border:1.5px solid var(--pgs-muted);border-radius:2px;vertical-align:-2px}
${SS} .pgs-orient.wide{width:15px;height:10px;vertical-align:0}
${SS} .pgs-orient::after{content:"";position:absolute;left:35%;right:35%;bottom:1px;height:1px;background:var(--pgs-muted)}
${SS} .pgs-orient.wide::after{left:35%;right:35%;top:auto;bottom:1px;width:auto;height:1px}

/* a list to choose one from (themes, screen savers, sizes, accents): a picture or a dot, the name and a line on it, and a check */
${SS} .pgs-pick{display:flex;align-items:center;gap:12px;width:100%;min-height:49px;padding:12px 0;border:0;border-top:1px solid var(--pgs-line);background:none;color:var(--pgs-text);font:inherit;font-size:14px;line-height:1.4;text-align:left;cursor:pointer}
${SS} .pgs-card>.pgs-pick:first-child,${SS} .pgs-card>.set-note+.pgs-pick{border-top:0}
${SS} .pgs-pt{flex:1;min-width:0}${SS} .pgs-pt b{display:block;font-size:14px;font-weight:600}${SS} .pgs-pt small{display:block;margin-top:3px;font-size:12px;line-height:1.45;color:var(--pgs-muted)}
${SS} .pgs-check{flex:none;width:18px;display:grid;place-items:center;color:var(--accent)}${SS} .pgs-check svg.i{width:16px;height:16px;stroke-width:2.6}
${SS} .pgs-pick[aria-pressed=true] .pgs-pt b{color:inherit}
${SS} .pgs-thumb{flex:none;width:112px;height:59px;border-radius:6px;overflow:hidden;background:#101318;display:grid;place-items:center}
${SS} .pgs-thumb svg{display:block;width:100%;height:100%}
${SS} .pgs-dot{display:inline-block;flex:none;width:15px;height:15px;border-radius:50%;background:var(--c);box-shadow:inset 0 0 0 1px rgba(136,136,136,.33);vertical-align:-3px;margin-right:7px}
.pg .settings-v.pgs-compact .pgs-pick{gap:9px;padding-top:10px;padding-bottom:10px}
.pg .settings-v.pgs-compact .pgs-thumb{width:86px;height:46px}

/* Appearance → Theme: the real drawings of every theme, in their three groups, as a list to pick from */
${SS} .pgs-card .th-groups{gap:0;padding:0}
${SS} .pgs-card .th-group{border-top:1px solid var(--pgs-line)}${SS} .pgs-card .th-group:first-child{border-top:0}
${SS} .pgs-card .th-fold{min-height:49px;padding:10px 0;color:var(--pgs-muted);font-size:11px;font-weight:600;letter-spacing:.06em;text-transform:uppercase}
${SS} .pgs-card .th-list{gap:0}
${SS} .pgs-card .th-item,${SS} .pgs-card .th-item.on{border:0;border-radius:0;background:transparent;border-top:1px solid var(--pgs-line)}
${SS} .pgs-card .th-head{padding-right:0}
${SS} .pgs-card .th-row{min-height:83px;padding:12px 0;gap:12px;border-radius:0}
${SS} .pgs-card .th-row .pv{width:112px;height:59px;border-radius:6px}
${SS} .pgs-card .th-txt b{font-size:14px;font-weight:600}${SS} .pgs-card .th-txt small{font-size:12px;color:var(--pgs-muted)}
${SS} .pgs-card .th-item.on .th-txt b{color:inherit}
${SS} .pgs-card .th-try{min-height:34px;height:auto;border-radius:8px;font-size:13px}
.pg .settings-v.pgs-compact .pgs-card .th-row{gap:9px;padding-top:10px;padding-bottom:10px}
.pg .settings-v.pgs-compact .pgs-card .th-row .pv{width:86px;height:46px}
${SS} .pgs-thumb.sm{width:56px;height:30px;border-radius:5px;margin-right:4px}
${SS} .pgs-nav>.pgs-thumb.sm+b{flex:1}
${SS} .pgs-val .pgs-dot{margin-right:6px}

/* Screen Saver: the saver list's pictures, scaled into the list's thumbnail, and the Schedule's times */
${SS} .pgs-thumb .sv-thumb{width:100%;height:100%;border-radius:0;font-size:19px}
${SS} .pgs-thumb .sv-thumb.broker{font-size:15px;gap:6px}${SS} .pgs-thumb .sv-thumb.broker em{width:20px;height:20px}
${SS} .pgs-thumb .sv-thumb.pixel b{font-size:13px}${SS} .pgs-thumb .sv-thumb.custom b{font-size:15px}
${SS} .sv-rule2{border-top:1px solid var(--pgs-line);padding-bottom:4px}
${SS} .sv-rule2 .set-row{border-top:0;min-height:44px;padding-left:12px}
${SS} .sv-rule2 .sv-rh{padding-left:0;min-height:49px}
${SS} .sv-rule2.off>.set-row:not(.sv-rh){opacity:.55}
${SS} .sv-dates,${SS} .sv-rule2 .sv-rule{display:flex;flex-wrap:wrap;gap:10px}
${SS} .sv-racts{justify-content:space-between}
${SS} .sv-bad{display:flex;align-items:center;gap:6px;color:var(--warn);padding-left:12px}${SS} .sv-bad svg.i{width:16px;height:16px;flex:none}
${SS} input[type=date].field{text-align:left;color-scheme:light dark;min-width:150px;width:auto;flex:none}
${SS} .sv-dates .ck-when{flex:0 1 auto;min-width:0}

/* the reference's choice lists run their lines edge to edge; lists of switches stay one column, as its lists do */
${SS} .pgs-card>.pgs-pick,${SS} .pgs-card .th-item{width:calc(100% + 28px);margin:0 -14px;padding-left:14px;padding-right:14px}
${SS} .pgs-card .th-group{margin:0 -14px;padding:0 14px}
${SS} .pgs-card .th-group .th-item{width:calc(100% + 28px)}
${SS} .pgs-card .page-list.cols{grid-template-columns:minmax(0,1fr)}
${SS} .pgs-card .page-list.cols>.page-row:nth-child(2){border-top-color:var(--pgs-line)}
${SS} .pgs-card .page-list.cols>.page-row:first-child,${SS} .pgs-card .sect-t+.page-row,${SS} .pgs-card .sect-t+.page-list>.page-row:first-child{border-top:0}
/* a section's own action beside its title (Screen Saver's Preview): a quiet outline, as the row buttons are */
${SH} .set-title .chip{height:auto;min-height:38px;padding:8px 12px;gap:5px;border:1px solid var(--pgs-line);border-radius:8px;background:transparent;color:var(--accent);font-size:13px;font-weight:400;letter-spacing:0;box-shadow:none}
${SH} .set-title .chip svg.i{width:15px;height:15px}

/* Backup & Reset's rows (one button each): plain rows, the name and its line under it, the reset in the reference's red */
${SS} .pgs-card .actions-list{display:flex;flex-direction:column;gap:0}
${SS} .pgs-card .actions-list .gn{display:flex;align-items:center;gap:10px;width:100%;min-height:49px;margin:0;padding:10px 0;border:0;border-top:1px solid var(--pgs-line);border-radius:0;background:none;box-shadow:none;color:var(--pgs-text);text-align:left}
${SS} .pgs-card .actions-list .gn:first-child{border-top:0}
${SS} .pgs-card .actions-list .gn>.st{display:none}
${SS} .pgs-card .actions-list .gn .bk{flex:1;min-width:0;color:inherit}
${SS} .pgs-card .actions-list .gn b{display:block;font-size:14px;font-weight:400;color:inherit}
${SS} .pgs-card .actions-list .gn small{display:block;margin-top:2px;font-size:12px;line-height:1.45;color:var(--pgs-muted)}
${SS} .pgs-card .actions-list .gn::after{content:"›";margin-left:auto;font-size:16px;line-height:1;color:var(--pgs-text)}
${SS} .pgs-card .actions-list .gn.danger,${SS} .pgs-card .actions-list .gn.danger b{color:#b9283b}
.pg:not([data-theme=light]) .settings-v .pgs-card .actions-list .gn.danger,.pg:not([data-theme=light]) .settings-v .pgs-card .actions-list .gn.danger b{color:#f0707f}
${SS} .pgs-card .actions-list .gn:active{background:var(--tile-press,rgba(127,127,127,.1))}

/* Delete a display: the approved shell's callout (surface, 3px accent bar, muted 13px words) with its two outline buttons */
${SS} .pgs-card .dsp-ask{padding:12px 14px;border-radius:6px;border-left:3px solid var(--accent);background:var(--pgs-surface);color:var(--pgs-muted);font-size:13px;line-height:1.4}
${SS} .pgs-card .dsp-ask b{display:inline;font-size:inherit;font-weight:inherit;color:inherit}
${SS} .pgs-card .dsp-ask .row-chips{margin:8px 0 0;justify-content:flex-start}
${SS} .pgs-card .dsp-ask .chip.danger{color:var(--accent)}
/* Compact (the window too narrow to split: the approved demo's 610px and under): a row's content 10px in from the group's edge, 12px
   above and below it, 7px between its parts; its separator stays 14px in, as the demo draws it (a border image, so nothing else moves). */
.pg .settings-v.pgs-compact .pgs-card{padding:0 10px}
.pg .settings-v.pgs-compact .pgs-card :is(.set-row,.page-row,.pgs-nav,.actions-list .gn,.ann-links){padding-top:12px;padding-bottom:12px;column-gap:7px;--pgs-cgap:7px;--pgs-rpad:12px}
.pg .settings-v.pgs-compact .pgs-card :is(.set-row:not(.sub-row),.page-row,.pg-row,.hidden-list .gn,.pgs-nav,.pgs-pick,.th-group,.th-item.on,.sv-rule2,.actions-list .gn,.ann-links){border-image:linear-gradient(90deg,transparent 4px,var(--pgs-line) 4px,var(--pgs-line) calc(100% - 4px),transparent calc(100% - 4px)) 1 0 0 0}
/* Touch: each control answers a tap over at least 44×44 px where there's room, and nothing drawn changes: padding taken back by
   negative margins, or a transparent extension past the edges into the space around it. */
${SS} .pgs-i::after{inset:-14px}
/* a group heading's ⓘ: its surface starts 8px below, so the reach goes up into the free space over the heading instead of over the
   surface, as far as the group above (about 43px in all); under the page's title, which takes no taps, the first heading's goes higher */
${SS} .pgs-gh>.pgs-i::after{inset:-19px -14px -8px}
${SS} .pgs-col>.pgs-grp:first-child>.pgs-gh>.pgs-i::after{top:-24px}
/* the sidebar's rows touch, so on a touch screen they're 44px tall, as the approved shell has them on a narrow screen; a mouse keeps 40 */
@media (pointer:coarse){${SH} .set-list .set-link,${SH}.split .set-list .set-link{min-height:44px}${SH} .set-list .set-search input{padding-top:11px;padding-bottom:11px}}
${SS} .pgs-card .set-switch{padding:10.5px 2px;margin:-10.5px -2px -10.5px auto}
${SS} .pgs-back{padding:12px 0;margin:-7px 0 5px}
${SS} .pgs-card select.field,${SS} .pgs-card .pgs-sel{min-height:44px;margin-top:-7px;margin-bottom:-7px}
${SS} .pgs-card input.field:not([type=range]):not([type=file]),.pg[data-layout=phone] .settings-v .pgs-card .set-row input.field:not([type=range]):not([type=file]){padding-top:12px;padding-bottom:12px;margin-top:-5px;margin-bottom:-5px}
${SS} :is(.pgs-card,.pgs-gh,.set-title,.set-list) :is(.chip,.btn){--accent:inherit}   /* the accent of the page they're on: Starship's filled buttons set a black one of their own */
${SS} :is(.chip,[data-act=find-browse]){position:relative}
${SS} :is(.chip,[data-act=find-browse])::after{content:"";position:absolute;inset:-4px -1px}
${SS} .find-filters{padding-top:4px;padding-bottom:4px;margin-top:-4px;margin-bottom:8px}   /* room inside its scrolling row for the chips' reach */
${SS} .pgs-card .cal-sw{position:relative}
${SS} .pgs-card .cal-sw::after{content:"";position:absolute;inset:-7px;border-radius:50%}
${SS} .pgs-card .cal-sws{gap:14px}   /* 30px swatches 44px apart, so each one's reach meets the next's and never covers it */
/* HA-nnounce's options button was the group's last line with no room under it, so its reach was cut off: it's a row now */
${SS} .pgs-card .ann-links{display:flex;align-items:center;min-height:49px;margin:0;padding:10px 0;border-top:1px solid var(--pgs-line)}
/* The screen saver's Position grid on a touch screen: each spot a 44×44 tap (cells 38×36, 6px and 8px apart, the reach filling the
   gaps). A mouse keeps the 36×28 cells. */
/* A row that wraps on a touch screen (its buttons under its name, as on a phone): 16px between the lines, so the ⓘ's reach and the
   buttons' never meet. Only wrapped rows have a second line, so nothing else moves; an open note keeps its 6px. */
@media (pointer:coarse){${SS} .pgs-card .set-row{row-gap:16px}${SS} .pgs-card .set-row:has(>div:first-child>.pgs-help:not([hidden])){row-gap:0}}
@media (pointer:coarse){${SS} .ck-pos{grid-template-columns:repeat(3,38px);gap:8px 6px}${SS} .ck-pos button{position:relative;height:36px}${SS} .ck-pos button::after{content:"";position:absolute;inset:-4px -3px}}
/* The popups Settings opens (its questions, prompts and lists to choose from): the window's colors, type, 14px corners and plain
   outline buttons (at least 44px tall to tap), so they don't look like the dashboard's popups. What they do is unchanged. */
${PS}{background:var(--pgs-bg);border:1px solid var(--pgs-line);border-radius:14px;color:var(--pgs-text);font:14px/1.4 system-ui,-apple-system,sans-serif;font-feature-settings:normal}
${PS} :is(button,input,select,textarea){font-family:inherit}
.pg[data-layout=phone] #sheet-root#sheet-root .sheet.pgs-sheet{border-bottom:0;border-radius:14px 14px 0 0}   /* a phone's popup rises from the bottom edge */
${PS} .sheet-h>span.iconbtn{width:auto;min-width:0;height:auto;padding:0 2px;background:none!important;border:0;box-shadow:none}
${PS} .sheet-h>span.iconbtn svg.i{width:20px;height:20px}
${PS} .sheet-h h2{font-size:20px;font-weight:700;letter-spacing:-.4px;line-height:1.25;color:var(--pgs-text)}
${PS} .sheet-h h2~span:not(.end),${PS} .sheet-h>div>span:not(.end){font-size:13px;font-weight:400;color:var(--pgs-muted)}
${PS} :is(.fix,.set-note,.hint){font-size:13px;line-height:1.5;color:var(--pgs-muted)}
${PS} :is(.btn,.chip){--accent:inherit}   /* Starship gives its filled buttons a black accent of their own */
${PS} .btn{height:auto;min-height:44px;padding:10px 16px;border:1px solid var(--pgs-line);border-radius:8px;background:var(--pgs-surface);color:var(--pgs-text);font-size:14px;font-weight:500;box-shadow:none}
${PS} .btn.primary{color:var(--accent);font-weight:600}
${PS} .btn.danger{color:#b9283b}
.pg:not([data-theme=light]) #sheet-root#sheet-root .sheet.pgs-sheet .btn.danger{color:#f0707f}
${PS} .btn:disabled{opacity:.45}
${PS} .chip{border:1px solid var(--pgs-line);border-radius:8px;background:var(--pgs-surface);color:var(--accent);font-size:13px;font-weight:500;box-shadow:none}
${PS} .search{border:1px solid var(--pgs-line);border-radius:8px;background:var(--pgs-surface);box-shadow:none}
${PS} :is(.pick:not(.sel),.chk-row){border-color:transparent;background:var(--pgs-surface);box-shadow:none}
${PS} :is(.pick,.chk-row){border-radius:10px}
${PS} .pick b{font-weight:400}
${PS} .seg{border-radius:8px;background:var(--pgs-side)}
${PS} .seg button{border-radius:7px;font-size:13px}
${PS} .sect-t{font-size:11px;font-weight:600;letter-spacing:.06em;text-transform:uppercase;color:var(--pgs-muted)}
@media (prefers-reduced-motion:reduce){${SS} .pgs-card .switch i{transition:none}}
`;

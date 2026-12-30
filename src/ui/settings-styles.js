// The Settings shell's look (4.1.0, the approved settings redesign): calm grouped lists on the theme's own surfaces. Every rule is
// scoped to `.settings-v` and to the shell's own pgs- classes (src/ui/setshell.js), so nothing here reaches the dashboard's pages,
// popups or the setup screens. Colors come from the theme's variables, so every theme, light and dark, and the accent carry over.
// Nothing new is needed from the browser: flex, grid, gradients and :is(), all well inside Chrome 111 and Safari 16.4.
const SS = '.settings-v';
export const SETTINGS_CSS = `
${SS} .pgs-col{gap:0}
${SS} .pgs-grp{margin:0 0 20px;min-width:0}
${SS} .pgs-grp:last-child{margin-bottom:6px}
${SS} .pgs-gh{display:flex;align-items:center;flex-wrap:wrap;gap:4px 8px;margin:0 14px 7px;min-height:22px}
${SS} .pgs-gh h3{margin:0;font-size:12px;font-weight:650;letter-spacing:.06em;text-transform:uppercase;color:var(--ink2);white-space:normal}
${SS} .pgs-gsub{font-size:12.5px;color:var(--ink3)}
${SS} .pgs-gend{margin-left:auto;display:flex;gap:6px;flex-wrap:wrap}
${SS} .pgs-grp>.pgs-help{display:block;margin:0 14px 9px}
${SS} .card.pgs-card{padding:2px 16px;border-radius:16px;min-width:0}

/* rows: the name on the left, its control on the right, thin lines between them inside the card's padding */
${SS} .pgs-card .set-row{min-height:50px;padding:9px 0;gap:6px 12px;border-top:1px solid var(--stroke);flex-wrap:wrap}
${SS} .pgs-card>.set-row:first-child,${SS} .pgs-card>:first-child .set-row:first-child{border-top:0}
${SS} .pgs-card .set-row>div:first-child{display:flex;align-items:center;flex-wrap:wrap;gap:2px 0;min-width:min(180px,100%);flex:1 1 180px}
${SS} .pgs-card .set-row>div:first-child>b{font-size:15px;font-weight:500;color:var(--ink);overflow-wrap:anywhere;display:inline-flex;align-items:center}
${SS} .pgs-card .set-row>div:first-child>span:not(.pgs-help){flex-basis:100%;font-size:12.5px;color:var(--ink2)}
${SS} .pgs-card .set-row.sub-row,${SS} .pgs-card .hc-opts{margin-left:0;padding-left:14px;border-left:2px solid var(--stroke)}
${SS} .pgs-card .set-row.pgs-read>div:first-child{flex:1 1 auto}
${SS} .pgs-val{margin-left:auto;max-width:58%;text-align:right;font-size:14px;color:var(--ink2);overflow-wrap:anywhere}
${SS} .pgs-val b{color:var(--ink2);font-weight:500}

/* ⓘ: right after a name, a 44px target around a small circle; its note opens under the row */
${SS} .pgs-i{position:relative;flex:none;display:inline-grid;place-items:center;width:18px;height:18px;margin:0 2px 0 7px;padding:0;border-radius:50%;border:1.5px solid currentColor;background:none;color:var(--accent);font:700 11px/1 ui-serif,Georgia,serif;font-style:italic;cursor:pointer}
${SS} .pgs-i::after{content:"";position:absolute;inset:-13px}
${SS} .pgs-i[aria-expanded=true]{background:var(--accent);color:var(--card-bg,#fff);border-color:var(--accent)}
${SS} .pgs-i[aria-expanded=true] span{color:var(--panel,#0b0d12)}
${SS} .pgs-help{display:block;flex-basis:100%;margin-top:6px;font-size:13px;line-height:1.45;color:var(--ink2);max-width:62ch}
${SS} .pgs-help[hidden]{display:none}
${SS} .pgs-i:focus-visible,${SS} .pgs-sel:focus-visible,${SS} .pgs-card .field:focus-visible,${SS} .pgs-nav:focus-visible{outline:2px solid var(--accent);outline-offset:2px}

/* choices: the value on the right in the accent, with a small chevron; switches a little smaller */
${SS} .pgs-card select.field,${SS} .pgs-card .pgs-sel{appearance:none;-webkit-appearance:none;min-width:0;width:auto;max-width:min(58%,340px);height:40px;margin-left:auto;padding:0 24px 0 8px;border:0;border-radius:10px;background-color:transparent;
  background-image:linear-gradient(45deg,transparent 50%,currentColor 50%),linear-gradient(135deg,currentColor 50%,transparent 50%);background-position:calc(100% - 12px) 52%,calc(100% - 7px) 52%;background-size:5px 5px,5px 5px;background-repeat:no-repeat;
  color:var(--accent);font-size:14.5px;font-weight:550;text-align:right;text-align-last:right;text-overflow:ellipsis;cursor:pointer}
${SS} .pgs-card select.field option,${SS} .pgs-card .pgs-sel option{color:initial;background:initial}
${SS} .pgs-card select.field:active,${SS} .pgs-card .pgs-sel:active{background-color:var(--tile-press,rgba(127,127,127,.12))}
/* The open list (Chrome and WebView 135+, customizable select): a rounded panel in the theme's colors, its choices centered, that
   grows out of the tap. Older browsers keep their own list. Movement is opacity and transform only, and none unless motion is on. */
@supports (appearance:base-select){
${SS} .pgs-card :is(select.field,.pgs-sel),${SS} .pgs-card :is(select.field,.pgs-sel)::picker(select){appearance:base-select}
${SS} .pgs-card :is(select.field,.pgs-sel){display:inline-flex;align-items:center;justify-content:flex-end;height:40px}
${SS} .pgs-card :is(select.field,.pgs-sel)::picker-icon{display:none}
${SS} .pgs-card :is(select.field,.pgs-sel)::picker(select){box-sizing:border-box;min-width:max(anchor-size(width),190px);max-width:min(340px,calc(100vw - 24px));max-height:min(60vh,440px);overflow:auto;margin:6px 0;padding:6px;
  text-align:center;text-align-last:center;border:1px solid var(--stroke-hi,var(--stroke));border-radius:18px;background:#fff;--pk:#151821;color:var(--pk);box-shadow:0 14px 36px rgba(0,0,0,.28),0 2px 8px rgba(0,0,0,.14);
  opacity:0;transform:translateY(-6px) scale(.96);transform-origin:top center;transition:opacity .16s ease-out,transform .22s cubic-bezier(.2,.9,.25,1.1),overlay .22s allow-discrete,display .22s allow-discrete}
.pg:not([data-theme=light]) ${SS} .pgs-card :is(select.field,.pgs-sel)::picker(select){background:#1c1f28;--pk:#f2f3f7}
${SS} .pgs-card :is(select.field,.pgs-sel):open::picker(select){opacity:1;transform:none}
@starting-style{${SS} .pgs-card :is(select.field,.pgs-sel):open::picker(select){opacity:0;transform:translateY(-6px) scale(.96)}}
.pg:not([data-motion=on]) ${SS} .pgs-card :is(select.field,.pgs-sel)::picker(select){transition:none;transform:none}
${SS} .pgs-card :is(select.field,.pgs-sel) option{display:flex;justify-content:center;align-items:center;min-height:44px;padding:9px 16px;border-radius:12px;color:inherit;background:none;font-size:15px;font-weight:500;text-align:center;cursor:pointer}
${SS} .pgs-card :is(select.field,.pgs-sel) option::checkmark{display:none}
${SS} .pgs-card :is(select.field,.pgs-sel) option:checked{color:var(--accent);font-weight:650;background:color-mix(in srgb,var(--accent) 14%,transparent)}
${SS} .pgs-card :is(select.field,.pgs-sel) option:is(:hover,:focus-visible):not(:disabled){background:color-mix(in srgb,currentColor 9%,transparent);outline:none}
${SS} .pgs-card :is(select.field,.pgs-sel) option:checked:is(:hover,:focus-visible){background:color-mix(in srgb,var(--accent) 20%,transparent)}
${SS} .pgs-card :is(select.field,.pgs-sel) option:disabled{opacity:.42;cursor:default}
${SS} .pgs-card :is(select.field,.pgs-sel) option+option{margin-top:2px}
${SS} .pgs-card :is(select.field,.pgs-sel) optgroup{display:block;margin-top:6px;padding-top:6px;border-top:1px solid color-mix(in srgb,currentColor 12%,transparent);font-size:11.5px;font-weight:650;letter-spacing:.06em;text-transform:uppercase;text-align:center;color:color-mix(in srgb,var(--pk) 52%,transparent)}
${SS} .pgs-card :is(select.field,.pgs-sel) optgroup:first-child{margin-top:0;padding-top:0;border-top:0}
${SS} .pgs-card :is(select.field,.pgs-sel) optgroup option{text-transform:none;letter-spacing:0;color:var(--pk)}
}
${SS} .pgs-card input.field:not([type=range]):not([type=file]){min-width:0;width:min(58%,320px);margin-left:auto;height:40px;border:1px solid transparent;border-radius:10px;background:transparent;color:var(--accent);text-align:right;font-size:14.5px}
${SS} .pgs-card input.field:not([type=range]):focus{border-color:var(--stroke-hi);background:var(--tile);color:var(--ink);text-align:left}
${SS} .pgs-card .switch{width:46px;height:28px;border-radius:14px}
${SS} .pgs-card .switch i{top:2px;left:2px;width:22px;height:22px}
${SS} .pgs-card .switch.on i{transform:translateX(18px)}
${SS} .pgs-card .set-switch{margin-left:auto}

/* buttons in a row: quiet outlines in the accent; the main action of a row keeps its fill */
${SS} .pgs-card .chip,${SS} .pgs-gend .chip{height:38px;padding:0 12px;border-radius:10px;background:transparent;border-color:var(--stroke-hi,var(--stroke));color:var(--accent);font-weight:550}
${SS} .pgs-card .chip svg.i,${SS} .pgs-gend .chip svg.i{width:16px;height:16px}
${SS} .pgs-card .chip.lit{background:rgba(var(--glow),.14);border-color:rgba(var(--glow),.5)}
${SS} .pgs-card .chip:disabled{opacity:.45}
${SS} .pgs-card .row-chips,${SS} .pgs-card .row-end,${SS} .pgs-card .sched-tools,${SS} .pgs-card .upd-btns,${SS} .pgs-card .set-links{display:flex;flex-wrap:wrap;gap:6px;margin-left:auto;justify-content:flex-end}

/* lists of switches (pages, rooms, thermostats, cameras…): one row each, like every other row */
${SS} .pgs-card .page-list{display:flex;flex-direction:column;gap:0}
${SS} .pgs-card .page-list.cols{display:grid;grid-template-columns:repeat(auto-fill,minmax(min(300px,100%),1fr));column-gap:24px}
${SS} .pgs-card .page-row{min-height:50px;padding:6px 0;border-radius:0;background:transparent;border-top:1px solid var(--stroke);gap:10px}
${SS} .pgs-card .page-list>.page-row:first-child,${SS} .pgs-card .page-list>:first-child>.page-row,${SS} .pgs-card>.page-list:first-child>.pg-row:first-child .page-row{border-top:0}
${SS} .pgs-card .page-list.cols>.page-row:nth-child(-n+2){border-top-color:var(--stroke)}
${SS} .pgs-card .page-row .ic{width:28px;height:28px;border-radius:8px;background:transparent}
${SS} .pgs-card .page-row>b{font-size:15px;font-weight:550;padding-left:0}
${SS} .pgs-card .page-row[aria-checked=true] .ic{background:transparent}
${SS} .pgs-card .pg-row{border-top:1px solid var(--stroke)}
${SS} .pgs-card .pg-row .page-row{border-top:0}
${SS} .pgs-card .sect-t{margin:16px 0 4px;font-size:11.5px;color:var(--ink3)}
${SS} .pgs-card>.sect-t:first-child{margin-top:12px}
${SS} .pgs-card .set-note,${SS} .pgs-card .hint{margin:8px 0 12px;font-size:12.5px;line-height:1.45;color:var(--ink2)}
${SS} .pgs-card .empty{padding:14px 0;font-size:14px}
${SS} .pgs-card .kv{padding:12px 0;gap:9px 16px;font-size:14px}
${SS} .pgs-card .kv b{text-align:right;font-weight:550}
${SS} .pgs-card .hidden-list .gn{border-radius:0;background:transparent;border-top:1px solid var(--stroke);padding:8px 0}
${SS} .pgs-card .hidden-list .gn:first-child{border-top:0}

/* a row that opens a page of its own (pgs-nav), and the way back from it */
${SS} .pgs-nav{display:flex;align-items:center;gap:10px;width:100%;min-height:50px;padding:9px 0;border:0;border-top:1px solid var(--stroke);background:none;color:var(--ink);font:inherit;text-align:left;cursor:pointer}
${SS} .pgs-card>.pgs-nav:first-child{border-top:0}
${SS} .pgs-nav>b{flex:1 1 auto;min-width:0;font-size:15px;font-weight:500;overflow-wrap:anywhere}
${SS} .pgs-nav>.pgs-val{flex:0 1 auto}
${SS} .pgs-nav>.go{flex:none;display:grid;color:var(--ink3)}${SS} .pgs-nav>.go svg.i{width:17px;height:17px}
${SS} .pgs-nav:active{background:var(--tile-press,rgba(127,127,127,.1))}
/* a row that opens a page and has an ⓘ (subRow's info): one button fills the row, the ⓘ and its note sit above it */
${SS} .pgs-nav.has-i{position:relative;flex-wrap:wrap;cursor:pointer}
${SS} .pgs-nav.has-i>b{flex:0 1 auto}
${SS} .pgs-nav.has-i>.pgs-i{z-index:1;margin-left:-3px;margin-right:auto}
${SS} .pgs-nav.has-i>.pgs-help{position:relative;z-index:1;order:9;flex-basis:100%;cursor:default}
${SS} .pgs-hit{position:absolute;inset:0;width:100%;margin:0;padding:0;border:0;background:none;cursor:pointer}
${SS} .pgs-hit:focus-visible{outline:2px solid var(--accent);outline-offset:-2px}
${SS} .pgs-back{display:inline-flex;align-items:center;gap:4px;min-height:44px;margin:-6px 0 4px -4px;padding:0 8px 0 2px;border:0;background:none;color:var(--accent);font:inherit;font-size:15px;font-weight:550;cursor:pointer}
${SS} .pgs-back svg.i{width:18px;height:18px}

/* the split view: a sidebar of sections and the open one, each scrolling on its own under the header */
${SS}.split .set-list{gap:0;padding:2px 2px 20px}
${SS}.split .set-group{padding:6px;border-radius:16px;margin-bottom:12px}
${SS}.split .set-group>.sect-t{margin:8px 10px 6px;font-size:11.5px;letter-spacing:.07em}
${SS}.split .set-link{min-height:44px;padding:6px 10px;border-radius:10px;gap:10px;box-shadow:none}
${SS}.split .set-link .ic{width:28px;height:28px;border-radius:8px;background:transparent}
${SS}.split .set-link b{font-size:14.5px;font-weight:500}
${SS}.split .set-link small,${SS}.split .set-link .go{display:none}
${SS}.split .set-link[aria-current=page]{background:var(--tile);color:var(--accent);box-shadow:inset 3px 0 0 var(--accent)}
${SS}.split .set-link[aria-current=page] .ic{background:transparent;color:var(--accent)}
${SS} .set-title{font-size:27px;font-weight:700;letter-spacing:-.02em;margin:4px 6px 16px}
${SS} .set-pane .set-col.pgs-col{max-width:860px}
@container (min-width:1200px){${SS} .set-pane .set-col.pgs-col{columns:auto;display:flex;max-width:900px}}

/* Dock position: a small outline of the display held upright or sideways, beside the name */
${SS} .pgs-orient{display:inline-block;flex:none;position:relative;width:10px;height:15px;margin:0 8px 0 1px;border:1.5px solid var(--ink2);border-radius:2.5px;vertical-align:-2px}
${SS} .pgs-orient.wide{width:16px;height:11px;vertical-align:0}
${SS} .pgs-orient::after{content:"";position:absolute;left:35%;right:35%;bottom:1.5px;height:1.5px;border-radius:1px;background:var(--ink2)}
${SS} .pgs-orient.wide::after{left:auto;right:1.5px;top:35%;bottom:35%;width:1.5px;height:auto}

/* a list to choose one from (themes, screen savers, sizes, accents): a picture or a dot, the name and a line on it, and a check */
${SS} .pgs-pick{display:flex;align-items:center;gap:12px;width:100%;min-height:56px;padding:10px 0;border:0;border-top:1px solid var(--stroke);background:none;color:var(--ink);font:inherit;text-align:left;cursor:pointer}
${SS} .pgs-card>.pgs-pick:first-child,${SS} .pgs-card>.set-note+.pgs-pick{border-top:0}
${SS} .pgs-pt{flex:1;min-width:0}${SS} .pgs-pt b{display:block;font-size:15px;font-weight:550}${SS} .pgs-pt small{display:block;margin-top:3px;font-size:12.5px;line-height:1.4;color:var(--ink2)}
${SS} .pgs-check{flex:none;width:22px;display:grid;place-items:center;color:var(--accent)}${SS} .pgs-check svg.i{width:20px;height:20px}
${SS} .pgs-pick[aria-pressed=true] .pgs-pt b{color:var(--accent)}
${SS} .pgs-thumb{flex:none;width:112px;height:59px;border-radius:8px;overflow:hidden;background:#101318;display:grid;place-items:center}
${SS} .pgs-thumb svg{display:block;width:100%;height:100%}
${SS} .pgs-dot{display:inline-block;flex:none;width:16px;height:16px;border-radius:50%;background:var(--c);box-shadow:inset 0 0 0 1px rgba(127,127,127,.4);vertical-align:-3px;margin-right:8px}
.pg[data-layout=phone] ${SS} .pgs-thumb{width:86px;height:46px}

/* Appearance → Theme: the real drawings of every theme, in their three groups, as a list to pick from */
${SS} .pgs-card .th-groups{gap:0;padding:0}
${SS} .pgs-card .th-group{border-top:1px solid var(--stroke)}${SS} .pgs-card .th-group:first-child{border-top:0}
${SS} .pgs-card .th-fold{min-height:48px;padding:6px 0;color:var(--ink2)}
${SS} .pgs-card .th-list{gap:0}
${SS} .pgs-card .th-item,${SS} .pgs-card .th-item.on{border:0;border-radius:0;background:transparent;border-top:1px solid var(--stroke)}
${SS} .pgs-card .th-head{padding-right:0}
${SS} .pgs-card .th-row{min-height:76px;padding:9px 0;border-radius:0}
${SS} .pgs-card .th-row .pv{width:112px;height:59px}
${SS} .pgs-card .th-item.on .th-txt b{color:var(--accent)}
${SS} .pgs-card .th-try{height:34px;border-radius:9px}
.pg[data-layout=phone] ${SS} .pgs-card .th-row .pv{width:86px;height:46px}
${SS} .pgs-thumb.sm{width:56px;height:30px;border-radius:5px;margin-right:4px}
${SS} .pgs-nav>.pgs-thumb.sm+b{flex:1}
${SS} .pgs-val .pgs-dot{margin-right:6px}

/* Screen Saver: the saver list's pictures, scaled into the list's thumbnail, and the Schedule's times */
${SS} .pgs-thumb .sv-thumb{width:100%;height:100%;border-radius:0;font-size:19px}
${SS} .pgs-thumb .sv-thumb.broker{font-size:15px;gap:6px}${SS} .pgs-thumb .sv-thumb.broker em{width:20px;height:20px}
${SS} .pgs-thumb .sv-thumb.pixel b{font-size:13px}${SS} .pgs-thumb .sv-thumb.custom b{font-size:15px}
${SS} .sv-rule2{border-top:1px solid var(--stroke);padding-bottom:4px}
${SS} .sv-rule2 .set-row{border-top:0;min-height:44px;padding-left:12px}
${SS} .sv-rule2 .sv-rh{padding-left:0;min-height:52px}
${SS} .sv-rule2.off>.set-row:not(.sv-rh){opacity:.55}
${SS} .sv-dates,${SS} .sv-rule2 .sv-rule{display:flex;flex-wrap:wrap;gap:10px}
${SS} .sv-racts{justify-content:space-between}
${SS} .sv-bad{display:flex;align-items:center;gap:6px;color:var(--warn);padding-left:12px}${SS} .sv-bad svg.i{width:16px;height:16px;flex:none}
${SS} input[type=date].field{text-align:left;color-scheme:light dark;min-width:150px;width:auto;flex:none}
${SS} .sv-dates .ck-when{flex:0 1 auto;min-width:0}

@media (prefers-reduced-motion:reduce){${SS} .pgs-card .switch i{transition:none}}
`;

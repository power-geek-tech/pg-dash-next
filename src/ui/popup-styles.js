// Popups, the 3.0 look: bigger type and targets, plain labels, no outlines inside, more air. One layer over the parts every popup is built
// from (its header, rows, chips, sliders, choices), so what each popup offers doesn't change. Themes keep their own frames and colors:
// only Flat and Studio (and the themes drawn over them) lose the inner outlines. Phones, small and short displays keep today's sizes.
const POP_N = '.pg[data-popups=new]', POP_B = `${POP_N}:not([data-layout=phone],[data-layout=mini],[data-layout=compact],[data-tiny])`, POP_Q = `${POP_N}:is([data-skin=flat],[data-skin=studio])`;
const POP_SHEET = '#sheet-root .sheet';
export const POPUP_CSS = `
${POP_N} ${POP_SHEET} .sect-t{font-size:14px;font-weight:600;letter-spacing:0;text-transform:none;color:var(--ink2)}
${POP_Q} ${POP_SHEET} :is(.gn,.chip:not(.on,[aria-pressed=true]),.btn,.pick:not(.sel),.vslider,.sheet-h .iconbtn){border-color:transparent}
${POP_Q} ${POP_SHEET} :is(.chip,.btn,.sheet-h .end .iconbtn):not(.primary,.accent,.on,[aria-pressed=true]){background:var(--track)}
${POP_B} ${POP_SHEET}{padding:28px;width:min(860px,calc(100% - 64px))}
${POP_Q}:not([data-layout=phone],[data-layout=mini],[data-layout=compact],[data-tiny]) ${POP_SHEET}{border-radius:36px}
${POP_B} ${POP_SHEET}.s-item{width:min(680px,calc(100% - 64px))}
${POP_B} ${POP_SHEET}:is(.s-homecard,.s-page,.s-issue,.s-player-info,.s-confirm,.s-car-menu,.s-team-menu){width:min(780px,calc(100% - 64px))}
${POP_B} ${POP_SHEET}:is(.wx-sheet,.s-camera){width:min(1000px,calc(100% - 56px))}
${POP_B} ${POP_SHEET} .sheet-h{gap:16px;margin-bottom:22px}
${POP_B} ${POP_SHEET} .sheet-h h2{font-size:28px;line-height:1.12;letter-spacing:-.03em}
${POP_B} ${POP_SHEET} .sheet-h h2+span{display:block;margin-top:3px;font-size:16px}
${POP_B} ${POP_SHEET} .sheet-h>.iconbtn:first-child{width:56px;height:56px;flex:none}
${POP_B} ${POP_SHEET} .sheet-h>.iconbtn:first-child svg.i{width:28px;height:28px}
${POP_B} ${POP_SHEET} .sheet-h .end>.iconbtn{width:56px;height:56px}
${POP_B} ${POP_SHEET} .sheet-h .end>.iconbtn svg.i{width:24px;height:24px}
${POP_B} ${POP_SHEET} .sect-t{font-size:16px;margin:20px 0 9px}
${POP_B} ${POP_SHEET} .actions-list{gap:7px}
${POP_B} ${POP_SHEET} .actions-list .gn{min-height:60px;padding:8px 18px 8px 10px;gap:15px;border-radius:20px;font-size:18px;font-weight:600}
${POP_B} ${POP_SHEET} .actions-list .gn>span:last-child:not(.st,.switch){font-size:15.5px}
${POP_B} ${POP_SHEET} .actions-list .gn .st{width:44px;height:44px}
${POP_B} ${POP_SHEET} .actions-list .gn .st svg.i{width:22px;height:22px;stroke-width:1.9}
${POP_B} ${POP_SHEET} .gsw-t small{font-size:15px}
${POP_B} ${POP_SHEET} .pick{padding:13px 16px;border-radius:20px;gap:14px}
${POP_B} ${POP_SHEET} .pick b{font-size:17px}
${POP_B} ${POP_SHEET} .pick small{font-size:14.5px}
${POP_B} ${POP_SHEET} :is(.levels,.tools,.src-acts,.sheet-actions,.tm-presets) .chip,${POP_B} ${POP_SHEET} .lpane>.chip{height:48px;padding:0 19px;border-radius:24px;font-size:16px;gap:9px}
${POP_B} ${POP_SHEET} .chip.ghost{color:var(--ink)}
${POP_B} ${POP_SHEET} :is(.levels,.tools){display:flex;flex-wrap:wrap;gap:9px}
${POP_B} ${POP_SHEET} .tools{margin-top:16px}
${POP_B} ${POP_SHEET} .btn{height:54px;padding:0 24px;border-radius:27px;font-size:17px}
${POP_B} ${POP_SHEET} .seg{border-radius:18px;flex-wrap:wrap}
${POP_B} ${POP_SHEET} .seg:is(.picker-tabs,.ltabs,.bsrc){flex-wrap:nowrap}
${POP_B} ${POP_SHEET} .seg button{height:44px;padding:0 18px;border-radius:14px;font-size:16px}
${POP_B} ${POP_SHEET} .picker{grid-template-columns:repeat(2,minmax(0,1fr))}
${POP_B} ${POP_SHEET} .picker .pick>*{min-width:0}
${POP_B} ${POP_SHEET} .picker .pick :is(b,small){display:block;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
${POP_B} ${POP_SHEET} .picker-tabs button{padding:0 13px;font-size:15px}
${POP_B} ${POP_SHEET} .light-detail{grid-template-columns:180px minmax(0,1fr);gap:30px}
${POP_B} ${POP_SHEET} .vslider{height:356px;border-radius:44px}
${POP_B} ${POP_SHEET} .vslider .val{font-size:34px}
${POP_B} ${POP_SHEET} .ct-sw{gap:12px;flex-wrap:wrap}
${POP_B} ${POP_SHEET} .ct-sw button{width:46px;height:46px}
${POP_B} ${POP_SHEET}.wx-sheet{height:min(800px,calc(100% - 32px))}
${POP_B} ${POP_SHEET}.s-camera .cv{max-height:calc(100vh - 270px)}
${POP_B} ${POP_SHEET}.room-sheet .sect-t{margin:14px 0 8px}
${POP_B} ${POP_SHEET} .menu-id{font-size:13.5px;margin-top:16px}
${POP_B} ${POP_SHEET} .field{height:52px;font-size:17px;border-radius:18px}
${POP_B} ${POP_SHEET} .hint{font-size:15px}
`;

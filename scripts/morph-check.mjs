// morph() in a real browser (item 229): node tests have no DOM. Checks that the keyed pairing (data-stable) keeps marked elements,
// moved within a column, into another column or into a new wrapper, and leaves unmarked ones exactly as the positional morph did;
// then a random run comparing the result with the HTML asked for. With and without Element.moveBefore (Chrome 133+).
//
//   node scripts/morph-check.mjs          (PLAYWRIGHT, CHROMIUM as for scripts/bench: docs/PERFORMANCE.md)
import {chromium, exe, serve} from './bench/lib.mjs';

const {base, close} = await serve();
const browser = await chromium.launch({executablePath: exe});
const page = await browser.newPage();
await page.goto(`${base}/demo/_fr.html`).catch(() => {});
let failed = 0;
for (const native of [true, false]) {
  const r = await page.evaluate(async ({native, base}) => {
    const {morph} = await import(`${base}/src/ui/html.js`);
    if (!native) delete Element.prototype.moveBefore;
    const out = [], ok = (name, v) => out.push([name, !!v]);
    let conn = 0;
    if (!customElements.get('x-live')) customElements.define('x-live', class extends HTMLElement { connectedCallback() { conn++; } });
    const root = document.createElement('div'); document.body.append(root);
    const card = (k, extra = '') => `<section class="card" data-key="c-${k}" data-stable="c-${k}"${extra}><b>${k}</b><div class="host" data-keep><x-live></x-live></div></section>`;
    const plain = k => `<section class="card" data-key="${k}"><b>${k}</b></section>`;
    const live = k => root.querySelector(`[data-stable="c-${k}"]`);
    const fill = el => { for (const h of el.querySelectorAll('.host')) if (!h.firstChild) h.append(document.createElement('x-live')); };

    // 1. The card above goes, then comes back: the marked card is the same element, its content kept.
    morph(root, `<div class="col">${plain('sc')}${card('a')}${card('b')}</div>`); fill(root);
    const a = live('a'), b = live('b'), inner = a.querySelector('x-live');
    conn = 0;
    morph(root, `<div class="col">${card('a')}${card('b')}</div>`);
    ok('card above hidden: kept', live('a') === a && live('b') === b && a.querySelector('x-live') === inner);
    morph(root, `<div class="col">${plain('energy')}${plain('sc')}${card('a')}${card('b')}</div>`);
    ok('cards above shown: kept', live('a') === a && live('b') === b && a.querySelector('x-live') === inner);
    ok('order right', [...root.querySelectorAll('.card')].map(n => n.dataset.key).join() === 'energy,sc,c-a,c-b');
    // 2. Swapped, and into another column.
    morph(root, `<div class="col">${plain('energy')}${card('b')}${plain('sc')}${card('a')}</div>`);
    ok('swapped: kept', live('a') === a && live('b') === b && root.querySelectorAll('.card')[1] === b);
    morph(root, `<div class="col">${plain('energy')}${card('b')}</div><div class="col">${card('a')}${plain('sc')}</div>`);
    ok('into another column: kept', live('a') === a && a.parentElement === root.children[1] && a.querySelector('x-live') === inner);
    morph(root, `<div class="col">${card('a')}${plain('energy')}</div><div class="col">${plain('sc')}${card('b')}</div>`);
    ok('back, and the other across: kept', live('a') === a && live('b') === b && a.parentElement === root.children[0] && b.parentElement === root.children[1]);
    // A custom element without connectedMoveCallback is told it left and came back either way (the spec); it isn't rebuilt.
    ok(`${native ? 'moveBefore' : 'insertBefore'}: reconnected (${conn}×), not rebuilt`, a.querySelector('x-live') === inner && b.querySelector('x-live'));
    // 2b. Drawn again with the same HTML: nothing is moved (a needless move dirties the layout, and the next size read pays for it).
    const before = root.innerHTML, mo = new MutationObserver(() => {}); mo.observe(root, {childList: true, subtree: true});
    morph(root, `<div class="col">${card('a')}${plain('energy')}</div><div class="col">${plain('sc')}${card('b')}</div>`);
    ok('same HTML again: nothing moved', mo.takeRecords().length === 0 && root.innerHTML === before); mo.disconnect();
    // 3. Attributes of a kept card still follow the new HTML.
    morph(root, `<div class="col">${card('a', ' data-hold="x"')}${plain('energy')}</div><div class="col">${plain('sc')}${card('b')}</div>`);
    ok('attributes patched', live('a') === a && a.dataset.hold === 'x');
    // 4. Into a new wrapper (a tall Compact's left column).
    morph(root, `<div class="col"><div class="cmp-left" data-key="cmp">${plain('room')}${card('a')}</div></div><div class="col">${card('b')}</div>`);
    ok('into a new wrapper: kept', live('a') === a && a.parentElement.classList.contains('cmp-left') && live('b') === b);
    // 5. Removed: gone; drawn again later: a new one.
    morph(root, `<div class="col">${card('b')}</div>`);
    ok('removed: gone', !live('a') && live('b') === b && root.querySelectorAll('.card').length === 1);
    morph(root, `<div class="col">${card('a')}${card('b')}</div>`);
    ok('drawn again: new', live('a') && live('a') !== a && live('b') === b);
    // 6. A key used twice among the old ones: positional, no error, the right result.
    root.innerHTML = `<div class="col">${card('d')}${card('d')}</div>`;
    morph(root, `<div class="col">${plain('x')}${card('d')}</div>`);
    ok('duplicate key: drawn right', root.querySelectorAll('[data-stable="c-d"]').length === 1 && root.querySelectorAll('.card').length === 2);
    // 7. Inside data-keep: never taken out.
    root.innerHTML = `<div data-keep data-key="k">${card('k')}</div>`;
    const kept = root.querySelector('[data-stable]');
    morph(root, `<div data-keep data-key="k"></div>${card('k')}`);
    ok('inside data-keep: left alone', kept.isConnected && kept.parentElement.hasAttribute('data-keep'));
    // 8. No marker in the HTML: the plain morph, element for element.
    root.innerHTML = `<div class="col">${plain('x')}${plain('y')}</div>`;
    const y = root.querySelectorAll('.card')[1];
    morph(root, `<div class="col">${plain('y')}</div>`);
    ok('unmarked: positional as before', root.querySelectorAll('.card').length === 1 && root.querySelector('.card') !== y);

    // 9. Random: nested columns of marked and plain cards, text and inputs; the result must equal what was asked, and every marked
    // card drawn both times must be the same element.
    let seed = 7; const rnd = n => ((seed = (seed * 1103515245 + 12345) % 2147483648) % n);
    const tree = () => Array.from({length: 1 + rnd(3)}, () => `<div class="col">${Array.from({length: rnd(6)}, () => {
      const k = rnd(8), t = rnd(10);
      return t < 4 ? `<section data-key="s${k}" data-stable="s${k}"><i>${rnd(3)}</i></section>` : t < 7 ? `<section data-key="p${k}"><i>${rnd(3)}</i></section>` : t < 8 ? `txt${rnd(2)}` : t < 9 ? `<input type="${rnd(2) ? 'text' : 'checkbox'}">` : `<span>${rnd(3)}</span>`;
    }).join('')}</div>`).join('');
    const dedupe = html => { const seen = new Set(); return html.replace(/data-stable="(s\d)"/g, (m, k) => (seen.has(k) ? '' : (seen.add(k), m))); };
    let bad = 0, moves = 0;
    root.innerHTML = '';
    for (let i = 0; i < 3000; i++) {
      const html = dedupe(tree()), was = new Map([...root.querySelectorAll('[data-stable]')].map(n => [n.dataset.stable, n]));
      morph(root, html);
      const t = document.createElement('template'); t.innerHTML = html;
      const eq = root.childNodes.length === t.content.childNodes.length && [...t.content.childNodes].every((n, j) => n.isEqualNode(root.childNodes[j]));
      const keptAll = [...root.querySelectorAll('[data-stable]')].every(n => !was.has(n.dataset.stable) || (was.get(n.dataset.stable) === n && ++moves));
      if (!eq || !keptAll) bad++;
    }
    ok(`random 3000: equal and kept (${moves} kept)`, bad === 0);
    root.remove();
    return out;
  }, {native, base});
  console.log(`— ${native ? 'with' : 'without'} moveBefore`);
  for (const [name, v] of r) { console.log(`${v ? 'ok  ' : 'FAIL'} ${name}`); if (!v) failed++; }
}
await browser.close(); await close();
if (failed) { console.log(`${failed} failed`); process.exit(1); }

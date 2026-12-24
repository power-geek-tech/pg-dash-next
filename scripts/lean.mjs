// The bundle without what only people read (3.1.1): comments, indentation and blank lines. Strings, templates (the styles and
// the markup) and regular expressions are copied exactly; every line break between statements stays, so no line joins another
// and the code means the same. Each display downloads less, keeps less source in memory and compiles a little faster.
//
// A small tokenizer for the JavaScript in src/: quotes, templates with ${…} inside (nested to any depth), regular expressions
// (told from division by what comes before), line and block comments.

const WORD_BEFORE_REGEX = new Set(['return', 'typeof', 'case', 'do', 'else', 'in', 'of', 'new', 'delete', 'void', 'throw', 'instanceof', 'yield', 'await']);

/** The code with its comments, indentation and empty lines taken out. */
export function leanCode(src) {
  let out = '', i = 0, line = '';   // `line`: the output line being built, while in code
  const stack = [];   // 'code' for a { in code, 'tpl' for a template's ${
  let last = '';      // the last significant token in code: decides whether a / starts a regular expression
  const n = src.length;
  const flush = () => { const t = line.replace(/[ \t]+$/, ''); if (t.trim()) out += t + '\n'; line = ''; };
  const emit = s => { line += s; };
  while (i < n) {
    const c = src[i], d = src[i + 1];
    if (c === '\n') { flush(); i++; continue; }
    if ((c === ' ' || c === '\t') && !line.trim()) { i++; continue; }   // indentation
    if (c === '/' && d === '/') { while (i < n && src[i] !== '\n') i++; continue; }
    if (c === '/' && d === '*') {
      const end = src.indexOf('*/', i + 2);
      if (end < 0) throw new Error('leanCode: unclosed comment');
      const multi = src.slice(i, end).includes('\n');
      i = end + 2;
      if (multi) flush();
      else { line = line.replace(/[ \t]+$/, ''); while (src[i] === ' ' || src[i] === '\t') i++; if (line && src[i] !== '\n') emit(' '); }   // one space where it was
      continue;
    }
    if (c === '\'' || c === '"') {
      let j = i + 1;
      while (j < n && src[j] !== c) { if (src[j] === '\\') { j += 2; continue; } if (src[j] === '\n') throw new Error(`leanCode: line break in a string near ${JSON.stringify(src.slice(i, i + 40))}`); j++; }
      emit(src.slice(i, j + 1)); i = j + 1; last = 'str'; continue;
    }
    if (c === '`') { i = template(i); last = 'str'; continue; }
    if (c === '/') {
      const regex = !['id', 'num', 'str', 'regex', ')'].includes(last);   // a value just ended: division; otherwise a regular expression starts
      if (regex) {
        let j = i + 1, cls = false;
        while (j < n) {
          const e = src[j];
          if (e === '\\') { j += 2; continue; }
          if (e === '\n') throw new Error(`leanCode: line break in a regular expression near ${JSON.stringify(src.slice(i, i + 40))}`);
          if (e === '[') cls = true; else if (e === ']') cls = false; else if (e === '/' && !cls) break;
          j++;
        }
        j++;
        while (j < n && /[a-z]/i.test(src[j])) j++;   // flags
        emit(src.slice(i, j)); i = j; last = 'regex'; continue;
      }
      emit(c); i++; last = '/'; continue;
    }
    if (c === '{') { stack.push('code'); emit(c); i++; last = '{'; continue; }
    if (c === '}') {
      if (stack.pop() === 'tpl') { emit(c); i = template(i, true); last = 'str'; continue; }   // back into the template
      emit(c); i++; last = '}'; continue;
    }
    if (/[A-Za-z_$\d]/.test(c)) {
      let j = i; while (j < n && /[\w$]/.test(src[j])) j++;
      const word = src.slice(i, j);
      emit(word); i = j; last = /^\d/.test(word) ? 'num' : WORD_BEFORE_REGEX.has(word) ? word : 'id';
      continue;
    }
    if (c === ' ' || c === '\t') { emit(c); i++; continue; }
    // punctuation: keep the operator itself as `last` (two characters where it's one of those)
    const two = src.slice(i, i + 2), three = src.slice(i, i + 3);
    const op = ['===', '!==', '**=', '...', '>>>', '&&=', '||=', '??='].includes(three) ? three
      : ['==', '!=', '<=', '>=', '&&', '||', '??', '=>', '++', '--', '+=', '-=', '*=', '/=', '%=', '?.', '<<', '>>', '&=', '|=', '^='].includes(two) ? two : c;
    emit(op); i += op.length;
    last = op === ')' || op === ']' ? ')' : op === '++' || op === '--' ? 'id' : op === '?.' ? '.' : op;
  }
  flush();
  return out.replace(/\n$/, '');

  /** Copies a template from its opening ` (or, `resume`, from the } that closes a ${…}) to its end or its next ${. → where code goes on. */
  function template(at, resume = false) {
    let j = at + 1;
    const start = resume ? at + 1 : at;
    while (j < n) {
      const e = src[j];
      if (e === '\\') { j += 2; continue; }
      if (e === '`') { emitRaw(src.slice(start, j + 1)); return j + 1; }
      if (e === '$' && src[j + 1] === '{') { emitRaw(src.slice(start, j + 2)); stack.push('tpl'); last = '{'; return j + 2; }
      j++;
    }
    throw new Error('leanCode: unclosed template');
  }
  /** Template text goes out exactly as written, line breaks included. */
  function emitRaw(s) {
    const parts = s.split('\n');
    line += parts[0];
    for (const p of parts.slice(1)) { out += line + '\n'; line = p; }
  }
}

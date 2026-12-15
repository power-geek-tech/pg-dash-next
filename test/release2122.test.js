// 2.12.2: the thermostat's Fan label sits beside its switch, and the first-run tutorial can be skipped.
import test from 'node:test';
import assert from 'node:assert/strict';
import {CSS} from '../src/ui/styles.js';
import {startLesson, lessonNext, renderLesson} from '../src/ui/lesson.js';

test('the fan row keeps its label and switch together in the middle', () => {
  const rule = CSS.match(/\.fanrow\{[^}]*\}/)[0];
  assert.match(rule, /justify-content:center/);
  assert.doesNotMatch(rule, /space-between/);
});

test('every step of a first tutorial offers Skip tutorial, which finishes it', () => {
  let s = startLesson();
  for (let i = 0; i < 6; i++, s = lessonNext(s)) {
    const html = renderLesson(s);
    assert.match(html, /<button class="linkbtn" data-act="lesson-skip">Skip tutorial<\/button>/, s.step);
    assert.match(html, /always in Settings/);
  }
});

test('a tutorial reopened from Settings has Close, not Skip', () => {
  const html = renderLesson(startLesson(true));
  assert.doesNotMatch(html, /Skip tutorial/);
  assert.match(html, /data-act="lesson-close"/);
});

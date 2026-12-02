import test from 'node:test';
import assert from 'node:assert/strict';
import { gradeAnswer } from '../api/_grading.js';

test('multiple choice needs the exact option', () => {
  const q = { type: 'multiple_choice', answer: 'int', options: ['String', 'int'] };
  assert.equal(gradeAnswer(q, { selected: 'int' }).credit, 1);
  assert.equal(gradeAnswer(q, { selected: 'String' }).credit, 0);
  assert.equal(gradeAnswer(q, {}).credit, 0);
});

test('fill_blank trims, lowercases and accepts alternatives', () => {
  const q = { type: 'fill_blank', answer: '9', accepted_answers: ['nine'] };
  assert.equal(gradeAnswer(q, { selected: '  9 ' }).credit, 1);
  assert.equal(gradeAnswer(q, { selected: 'NINE' }).credit, 1);
  assert.equal(gradeAnswer(q, { selected: '' }).credit, 0);
});

test('multiple_select must match the whole set', () => {
  const q = { type: 'multiple_select', answer: ['a', 'b'] };
  assert.equal(gradeAnswer(q, { selected: ['b', 'a'] }).credit, 1);
  assert.equal(gradeAnswer(q, { selected: ['a'] }).credit, 0);
  assert.equal(gradeAnswer(q, { selected: ['a', 'b', 'c'] }).credit, 0);
});

test('matching gives partial credit per correct pair', () => {
  const q = {
    type: 'matching',
    pairs: [
      { left: 'one', right: '1' },
      { left: 'two', right: '2' },
    ],
  };
  const grade = gradeAnswer(q, {
    rows: [
      { left: 'one', picked: '1' },
      { left: 'two', picked: '1' },
    ],
  });
  assert.equal(grade.credit, 0.5);
  assert.equal(grade.isCorrect, false);
  assert.deepEqual(grade.rows.map((row) => row.ok), [true, false]);
});

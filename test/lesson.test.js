import test from 'node:test';
import assert from 'node:assert/strict';
import { parseLesson, topicStyle } from '../api/_lesson.js';

const valid = () => ({
  title: 'Photosynthesis',
  introduction: 'Plants turn light into sugar. This lesson covers both stages.',
  concepts: [
    { title: 'Light reactions', explanation: 'Light splits water and makes ATP.' },
    { title: 'Calvin cycle', explanation: 'Carbon dioxide becomes sugar.' },
  ],
  questions: [
    {
      type: 'multiple_choice',
      question: 'Where do the light reactions happen?',
      options: ['Chloroplast', 'Nucleus', 'Mitochondrion'],
      answer: 'Chloroplast',
      explanation: 'Thylakoid membranes inside the chloroplast.',
    },
    {
      type: 'true_false',
      question: 'Photosynthesis releases oxygen.',
      options: ['True', 'False'],
      answer: 'true',
      explanation: 'Oxygen comes from split water.',
    },
    {
      type: 'fill_blank',
      question: 'The gas released is ___.',
      answer: 'oxygen',
      accepted_answers: ['O2'],
      explanation: 'Water is split, releasing O2.',
    },
    {
      type: 'matching',
      question: 'Match each stage with its output.',
      pairs: [
        { left: 'Light reactions', right: 'ATP' },
        { left: 'Calvin cycle', right: 'Sugar' },
      ],
      explanation: 'Energy first, sugar second.',
    },
  ],
});

const reject = (mutate, pattern = /Invalid lesson/) => {
  const data = valid();
  mutate(data);
  assert.throws(() => parseLesson(JSON.stringify(data)), pattern);
};

test('parses a valid lesson and normalizes true/false', () => {
  const lesson = parseLesson(JSON.stringify(valid()));
  assert.equal(lesson.title, 'Photosynthesis');
  assert.equal(lesson.questions.length, 4);
  assert.equal(lesson.questions[1].answer, 'True');
  assert.deepEqual(lesson.questions[1].options, ['True', 'False']);
  assert.equal(lesson.questions[2].accepted_answers[0], 'O2');
});

test('accepts a fenced json block', () => {
  const lesson = parseLesson('```json\n' + JSON.stringify(valid()) + '\n```');
  assert.equal(lesson.questions.length, 4);
});

test('rejects a multiple-choice answer that is not an option', () => {
  reject((data) => {
    data.questions[0].answer = 'Golgi';
  });
});

test('rejects a missing explanation', () => {
  reject((data) => {
    delete data.questions[0].explanation;
  }, /missing explanation/);
});

test('rejects a blank explanation', () => {
  reject((data) => {
    data.questions[2].explanation = '   ';
  }, /missing explanation/);
});

test('rejects duplicate options', () => {
  reject((data) => {
    data.questions[0].options = ['Chloroplast', 'Chloroplast'];
  });
});

test('accepts fifteen questions', () => {
  const data = valid();
  data.questions = Array.from({ length: 15 }, () => ({
    type: 'multiple_choice',
    question: 'Which one?',
    options: ['A', 'B'],
    answer: 'A',
    explanation: 'Because A.',
  }));
  assert.equal(parseLesson(JSON.stringify(data)).questions.length, 15);
});

test('rejects fewer than three questions', () => {
  reject((data) => {
    data.questions = data.questions.slice(0, 2);
  });
});

test('rejects an unknown question type', () => {
  reject((data) => {
    data.questions[0].type = 'multiple_select';
  });
});

test('rejects a matching question with one pair', () => {
  reject((data) => {
    data.questions[3].pairs = [{ left: 'Light reactions', right: 'ATP' }];
  });
});

test('rejects a blank fill-in answer', () => {
  reject((data) => {
    data.questions[2].answer = '   ';
  });
});

test('rejects a missing title', () => {
  reject((data) => {
    data.title = '';
  });
});

test('rejects output that is not JSON', () => {
  assert.throws(() => parseLesson('Here is your lesson!'), /did not return JSON/);
});

test('topicStyle is deterministic and in range', () => {
  const style = topicStyle('the Krebs cycle');
  assert.deepEqual(style, topicStyle('the Krebs cycle'));
  assert.match(style.color, /^#[0-9a-f]{6}$/);
  assert.ok(style.icon.length > 0);
});

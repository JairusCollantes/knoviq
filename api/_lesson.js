const TYPES = ['multiple_choice', 'true_false', 'fill_blank', 'matching'];

// Keep in sync with src/lib/topicIcons.js
const ICONS = [
  'Atom', 'BookOpen', 'Brain', 'Calculator', 'Code', 'Coffee', 'Cpu', 'Flame',
  'Globe', 'Languages', 'Music', 'Palette', 'SquareFunction', 'Target', 'Trophy',
];
const COLORS = ['#5f9de8', '#d36557', '#cfa32e', '#4ade80', '#a78bfa', '#f472b6'];

function fail(message) {
  throw new Error(`Invalid lesson: ${message}`);
}

function clip(value, max) {
  const text = typeof value === 'string' ? value.trim() : '';
  if (!text) fail('missing text');
  return text.slice(0, max);
}

function optionalText(value, max) {
  return typeof value === 'string' ? value.trim().slice(0, max) : '';
}

function take(value, min, max, what) {
  if (!Array.isArray(value) || value.length < min) fail(`expected at least ${min} ${what}`);
  return value.slice(0, max);
}

// The model output is untrusted: every field that reaches the database is
// re-checked here so a bad response fails before it is stored.
function normalizeQuestion(raw, index) {
  const at = `question ${index + 1}`;
  if (!raw || typeof raw !== 'object') fail(`${at} is not an object`);
  if (!TYPES.includes(raw.type)) fail(`${at} has unknown type "${raw.type}"`);

  const base = {
    type: raw.type,
    question: clip(raw.question, 500),
    explanation: optionalText(raw.explanation, 600),
  };

  if (raw.type === 'matching') {
    const pairs = take(raw.pairs, 2, 6, 'matching pairs').map((pair) => ({
      left: clip(pair?.left, 120),
      right: clip(pair?.right, 120),
    }));
    if (new Set(pairs.map((pair) => pair.left)).size !== pairs.length) fail(`${at} repeats a left side`);
    if (new Set(pairs.map((pair) => pair.right)).size !== pairs.length) fail(`${at} repeats a right side`);
    return { ...base, options: null, answer: null, accepted_answers: null, pairs };
  }

  if (raw.type === 'fill_blank') {
    const accepted = Array.isArray(raw.accepted_answers)
      ? raw.accepted_answers
          .filter((value) => typeof value === 'string' && value.trim())
          .map((value) => value.trim().slice(0, 120))
      : [];
    return { ...base, options: null, answer: clip(raw.answer, 120), accepted_answers: accepted, pairs: null };
  }

  if (raw.type === 'true_false') {
    const value = String(raw.answer ?? '').trim().toLowerCase();
    const answer = value === 'true' ? 'True' : value === 'false' ? 'False' : fail(`${at} needs a True/False answer`);
    return { ...base, options: ['True', 'False'], answer, accepted_answers: null, pairs: null };
  }

  const options = take(raw.options, 2, 6, 'options').map((option) => clip(option, 160));
  if (new Set(options).size !== options.length) fail(`${at} has duplicate options`);
  const answer = clip(raw.answer, 160);
  if (!options.includes(answer)) fail(`${at} answer is not one of its options`);
  return { ...base, options, answer, accepted_answers: null, pairs: null };
}

export function parseLesson(raw) {
  const text = String(raw ?? '')
    .trim()
    .replace(/^```(?:json)?\s*/i, '')
    .replace(/\s*```$/, '');

  let data;
  try {
    data = JSON.parse(text);
  } catch {
    fail('model did not return JSON');
  }

  return {
    title: clip(data.title, 80),
    introduction: clip(data.introduction, 2000),
    concepts: take(data.concepts, 2, 6, 'concepts').map((concept) => ({
      title: clip(concept?.title, 80),
      explanation: clip(concept?.explanation, 1000),
    })),
    questions: take(data.questions, 3, 15, 'questions').map(normalizeQuestion),
  };
}

// Deterministic so the same topic always gets the same badge colour.
export function topicStyle(name) {
  let hash = 0;
  for (const char of name) hash = (hash * 31 + char.codePointAt(0)) >>> 0;
  return { icon: ICONS[hash % ICONS.length], color: COLORS[(hash >>> 8) % COLORS.length] };
}

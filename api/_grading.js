export function normalizeBlank(value) {
  return String(value ?? '').trim().toLowerCase().replace(/\s+/g, ' ');
}

export function gradeAnswer(question, submission = {}) {
  const type = question.type || 'multiple_choice';

  if (type === 'matching') {
    const pairs = Array.isArray(question.pairs) ? question.pairs : [];
    const pickedByLeft = new Map();
    for (const row of Array.isArray(submission.rows) ? submission.rows : []) {
      pickedByLeft.set(String(row?.left ?? ''), String(row?.picked ?? ''));
    }
    const rows = pairs.map((pair) => {
      const picked = pickedByLeft.get(String(pair.left)) ?? '';
      return { left: pair.left, picked, expected: pair.right, ok: picked !== '' && picked === pair.right };
    });
    const correct = rows.filter((row) => row.ok).length;
    const credit = pairs.length ? correct / pairs.length : 0;
    return {
      credit,
      isCorrect: credit === 1,
      selected: `${correct}/${pairs.length} pairs`,
      correct: `${pairs.length}/${pairs.length} pairs`,
      rows,
    };
  }

  if (type === 'fill_blank') {
    const selected = String(submission.selected ?? '').trim();
    const accepted = [question.answer, ...(Array.isArray(question.accepted_answers) ? question.accepted_answers : [])]
      .filter((value) => value != null)
      .map(normalizeBlank);
    const ok = normalizeBlank(selected).length > 0 && accepted.includes(normalizeBlank(selected));
    return { credit: ok ? 1 : 0, isCorrect: ok, selected, correct: question.answer ?? '', rows: null };
  }

  if (type === 'multiple_select') {
    const expected = (Array.isArray(question.answer) ? question.answer : [question.answer])
      .filter((value) => value != null)
      .map(String)
      .sort();
    const picked = (Array.isArray(submission.selected) ? submission.selected : [submission.selected])
      .filter((value) => value != null)
      .map(String)
      .sort();
    const ok =
      expected.length > 0 &&
      expected.length === picked.length &&
      expected.every((value, index) => value === picked[index]);
    return { credit: ok ? 1 : 0, isCorrect: ok, selected: picked.join(', '), correct: expected.join(', '), rows: null };
  }

  const selected = submission.selected == null ? '' : String(submission.selected);
  const ok = selected === String(question.answer ?? '');
  return { credit: ok ? 1 : 0, isCorrect: ok, selected, correct: question.answer ?? '', rows: null };
}

export function answerRecord(question, grade) {
  return {
    question: question.question,
    type: question.type || 'multiple_choice',
    selected: grade.selected,
    correct: grade.correct,
    credit: grade.credit,
    isCorrect: grade.isCorrect,
    explanation: question.explanation || '',
    options: question.options ?? null,
    rows: grade.rows,
  };
}

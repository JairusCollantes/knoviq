-- Optional starter content so the library, quiz, and results pages can be
-- tested before lesson generation exists. Safe to run more than once.
-- Delete these rows whenever you want an empty library.

insert into public.topics (id, name, color, icon) values
  ('java', 'Java', '#5f9de8', 'Coffee'),
  ('calculus', 'Calculus', '#d36557', 'SquareFunction')
on conflict (id) do nothing;

insert into public.lessons (id, topic_id, title, difficulty, introduction, concepts) values
  (
    'java-basics',
    'java',
    'Java Basics',
    'beginner',
    'Java is a statically typed, object-oriented language that runs on the JVM. This lesson covers the pieces you touch in every program: types, variables, and methods.',
    '[
      {"title": "Primitive types", "explanation": "int, double, boolean and char are the basic value types. They are not objects and hold their value directly."},
      {"title": "Variables", "explanation": "A variable is a named box with a fixed type. Declare it once with a type, then assign values of that type."},
      {"title": "Methods", "explanation": "A method groups statements behind a name. It declares a return type, a name, and parameters."}
    ]'::jsonb
  ),
  (
    'calc-limits',
    'calculus',
    'Limits & Continuity',
    'beginner',
    'A limit describes the value a function approaches near a point, even if the function is undefined there. Continuity means the limit equals the function value.',
    '[
      {"title": "Limit notation", "explanation": "lim x→a f(x) = L means f(x) gets arbitrarily close to L as x approaches a."},
      {"title": "One-sided limits", "explanation": "The left and right limits must agree for the two-sided limit to exist."},
      {"title": "Continuity", "explanation": "f is continuous at a when f(a) is defined, the limit exists, and the two are equal."}
    ]'::jsonb
  )
on conflict (id) do nothing;

-- Re-running replaces the seed questions instead of duplicating them.
delete from public.questions where lesson_id in ('java-basics', 'calc-limits');

insert into public.questions (lesson_id, type, question, options, answer, accepted_answers, pairs, explanation) values
  (
    'java-basics',
    'multiple_choice',
    'Which of these is a primitive type in Java?',
    '["String", "int", "Integer", "Object"]'::jsonb,
    'int',
    null,
    null,
    'int is a primitive. String, Integer and Object are reference types.'
  ),
  (
    'java-basics',
    'true_false',
    'A Java variable can change its declared type after it is created.',
    '["True", "False"]'::jsonb,
    'False',
    null,
    null,
    'Java is statically typed, so the type is fixed at declaration.'
  ),
  (
    'java-basics',
    'fill_blank',
    'Complete the method signature keyword: public ___ add(int a, int b)',
    null,
    'int',
    '["int", "Int"]'::jsonb,
    null,
    'The return type comes before the method name, so this method returns an int.'
  ),
  (
    'java-basics',
    'matching',
    'Match each type with an example value.',
    null,
    null,
    null,
    '[
      {"left": "boolean", "right": "true"},
      {"left": "double", "right": "3.14"},
      {"left": "char", "right": "'\''a'\''"},
      {"left": "int", "right": "42"}
    ]'::jsonb,
    'Each primitive has a literal form: true, 3.14, ''a'' and 42.'
  ),
  (
    'calc-limits',
    'multiple_choice',
    'What is lim x→2 (3x + 1)?',
    '["5", "6", "7", "Does not exist"]'::jsonb,
    '7',
    null,
    null,
    'Substitute x = 2: 3(2) + 1 = 7. The function is a polynomial, so it is continuous.'
  ),
  (
    'calc-limits',
    'true_false',
    'If the left-hand and right-hand limits differ, the two-sided limit does not exist.',
    '["True", "False"]'::jsonb,
    'True',
    null,
    null,
    'A two-sided limit exists only when both one-sided limits agree.'
  ),
  (
    'calc-limits',
    'fill_blank',
    'For f(x) = x², the limit as x approaches 3 is ___.',
    null,
    '9',
    '["9", "nine"]'::jsonb,
    null,
    'x² is continuous, so the limit equals f(3) = 9.'
  ),
  (
    'calc-limits',
    'matching',
    'Match each expression with its limit as x approaches 0.',
    null,
    null,
    null,
    '[
      {"left": "x + 5", "right": "5"},
      {"left": "2x", "right": "0"},
      {"left": "x² + 1", "right": "1"}
    ]'::jsonb,
    'These are all polynomials, so each limit is just the value at x = 0.'
  )
on conflict do nothing;

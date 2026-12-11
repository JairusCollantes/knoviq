import { useEffect, useMemo, useState } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { ArrowLeft, Check, X, ChevronDown, ChevronUp, Trash2 } from 'lucide-react';
import { api, invalidateApi } from '../lib/apiClient';
import { topicIcon } from '../lib/topicIcons';
import DeleteModal from '../components/DeleteModal';
import './Learn.css';

function hashString(s) {
  let h = 2166136261;
  for (let i = 0; i < s.length; i++) {
    h ^= s.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return h >>> 0;
}

function mulberry32(seed) {
  let a = seed >>> 0;
  return () => {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function shuffleArray(array, seed) {
  const rand = mulberry32(seed);
  const result = [...array];
  for (let i = result.length - 1; i > 0; i--) {
    const j = Math.floor(rand() * (i + 1));
    [result[i], result[j]] = [result[j], result[i]];
  }
  return result;
}

function shuffledPairRights(pairs) {
  const rights = pairs.map((pair) => pair.right);
  const rand = mulberry32(hashString(pairs.map((pair) => pair.left).join('|')));
  for (let i = rights.length - 1; i > 0; i--) {
    const j = Math.floor(rand() * (i + 1));
    [rights[i], rights[j]] = [rights[j], rights[i]];
  }
  return rights;
}

function prepareQuestions(questions, lessonId) {
  const shuffledQuestions = shuffleArray(questions, hashString(lessonId));
  return shuffledQuestions.map((q) => {
    if (q.type === 'multiple_choice' && Array.isArray(q.options)) {
      const seed = hashString(`${lessonId}|${q.id}`);
      return { ...q, options: shuffleArray(q.options, seed) };
    }
    return q;
  });
}

export default function Learn() {
  const { lessonId } = useParams();
  const navigate = useNavigate();

  const [data, setData] = useState(null);
  const [status, setStatus] = useState('loading');
  const [error, setError] = useState('');

  const [phase, setPhase] = useState('study');
  const [currentQ, setCurrentQ] = useState(0);
  const [selected, setSelected] = useState(null);
  const [matchMap, setMatchMap] = useState({});
  const [checked, setChecked] = useState(false);
  const [feedback, setFeedback] = useState(null);
  const [submissions, setSubmissions] = useState([]);
  const [expandedConcept, setExpandedConcept] = useState(0);
  const [busy, setBusy] = useState(false);
  const [showDelete, setShowDelete] = useState(false);
  const [deleting, setDeleting] = useState(false);
  const [deleteError, setDeleteError] = useState('');

  useEffect(() => {
    let cancelled = false;
    api
      .lesson(lessonId)
      .then((payload) => {
        if (cancelled) return;
        const preparedQuestions = prepareQuestions(payload.questions || [], lessonId);
        setData({ ...payload, questions: preparedQuestions, topic: { ...(payload.topic || {}), icon: topicIcon(payload.topic?.icon) } });
        setPhase('study');
        setCurrentQ(0);
        setSelected(null);
        setMatchMap({});
        setChecked(false);
        setFeedback(null);
        setSubmissions([]);
        setExpandedConcept(0);
        setError('');
        setStatus('ready');
      })
      .catch((err) => {
        if (cancelled) return;
        setError(err?.message || 'Could not load this lesson.');
        setStatus('error');
      });
    return () => {
      cancelled = true;
    };
  }, [lessonId]);

  const questions = data?.questions || [];
  const totalQ = questions.length;
  const q = questions[currentQ] || null;

  const shuffledRights = useMemo(
    () => (q?.type === 'matching' && Array.isArray(q.pairs) ? shuffledPairRights(q.pairs) : []),
    [q]
  );

  if (status === 'loading') {
    return (
      <div className="learn-page">
        <div className="lib-empty">Loading lesson…</div>
      </div>
    );
  }

  if (status === 'error') {
    return (
      <div className="learn-page">
        <div className="lib-empty">{error}</div>
        <button className="btn-ghost back-btn" onClick={() => navigate('/library')}>
          <ArrowLeft size={18} /> Back to Library
        </button>
      </div>
    );
  }

  if (!data || !q) {
    return (
      <div className="learn-page">
        <div className="lib-empty">This lesson has no questions yet.</div>
        <button className="btn-ghost back-btn" onClick={() => navigate('/library')}>
          <ArrowLeft size={18} /> Back to Library
        </button>
      </div>
    );
  }

  const topic = data.topic;
  const lesson = data.lesson;

  const canCheck =
    q.type === 'matching'
      ? (q.pairs || []).every((pair) => matchMap[pair.left])
      : q.type === 'fill_blank'
        ? String(selected ?? '').trim().length > 0
        : !!selected;

  const progressPct = phase === 'study' ? 0 : ((currentQ + (checked ? 1 : 0)) / Math.max(totalQ, 1)) * 100;

  const credit = feedback?.credit ?? 0;
  const isCorrect = credit === 1;
  const isPartial = credit > 0 && credit < 1;
  const verdictClass = isCorrect ? 'correct' : isPartial ? 'partial' : 'wrong';
  const verdictText = isCorrect
    ? 'Correct'
    : isPartial
      ? `Partially correct (${(feedback?.rows || []).filter((row) => row.ok).length}/${(q.pairs || []).length} pairs)`
      : 'Not quite';

  const options =
    q.type === 'true_false' && !Array.isArray(q.options) ? ['True', 'False'] : q.options || [];

  function buildSubmission() {
    if (q.type === 'matching') {
      return {
        questionId: q.id,
        rows: (q.pairs || []).map((pair) => ({ left: pair.left, picked: matchMap[pair.left] || '' })),
      };
    }
    return { questionId: q.id, selected: selected == null ? '' : selected };
  }

  async function handleCheck() {
    if (!canCheck || busy) return;
    setBusy(true);
    setError('');
    try {
      const submission = buildSubmission();
      const result = await api.check({ lessonId, ...submission });
      setFeedback(result.feedback);
      setChecked(true);
      setSubmissions((prev) => [...prev, submission]);
    } catch (err) {
      setError(err?.message || 'Could not check that answer.');
    } finally {
      setBusy(false);
    }
  }

  async function handleNext() {
    if (busy) return;
    if (currentQ + 1 >= totalQ) {
      setBusy(true);
      setError('');
      try {
        const result = await api.submitAttempt({ lessonId, answers: submissions });
        invalidateApi('/api/lessons');
        invalidateApi('/api/profile');
        invalidateApi('/api/attempts');
        navigate(`/results/${result.attempt.id}`, { replace: true });
      } catch (err) {
        setError(err?.message || 'Could not save your attempt.');
        setBusy(false);
      }
      return;
    }
    setCurrentQ((value) => value + 1);
    setSelected(null);
    setMatchMap({});
    setChecked(false);
    setFeedback(null);
  }

  async function handleDelete() {
    if (deleting) return;
    setDeleting(true);
    setDeleteError('');
    try {
      await api.deleteLesson(lessonId);
      invalidateApi('/api/topics');
      invalidateApi('/api/lessons');
      invalidateApi('/api/attempts');
      invalidateApi('/api/profile');
      navigate('/library', { replace: true });
    } catch (err) {
      setDeleteError(err?.message || 'Could not delete this lesson.');
      setDeleting(false);
    }
  }

  function renderQuestionBody() {
    if (q.type === 'matching') {
      return (
        <div className="match-list">
          {(q.pairs || []).map((pair) => {
            const row = checked ? feedback?.rows?.find((item) => item.left === pair.left) : null;
            const cls = 'match-row' + (checked ? (row && row.ok ? ' correct' : ' wrong') : '');
            return (
              <div key={pair.left} className={cls}>
                <span className="match-left">{pair.left}</span>
                <select
                  className="select match-select"
                  value={matchMap[pair.left] ?? ''}
                  disabled={checked}
                  onChange={(e) => !checked && setMatchMap((map) => ({ ...map, [pair.left]: e.target.value }))}
                  aria-label={`Match for ${pair.left}`}
                >
                  <option value="" disabled>Pick a match…</option>
                  {shuffledRights.map((right) => (
                    <option key={right} value={right}>{right}</option>
                  ))}
                </select>
                {checked && row && (row.ok
                  ? <Check size={18} className="option-icon match-icon-correct" />
                  : <X size={18} className="option-icon match-icon-wrong" />)}
              </div>
            );
          })}
        </div>
      );
    }

    if (q.type === 'fill_blank') {
      const cls = 'blank-input' + (checked ? (isCorrect ? ' correct' : ' wrong') : '');
      return (
        <div className="blank-wrap">
          <input
            type="text"
            className={`input ${cls}`}
            value={selected ?? ''}
            disabled={checked}
            placeholder="Type your answer…"
            onChange={(e) => !checked && setSelected(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === 'Enter' && canCheck && !checked) handleCheck();
            }}
            aria-label="Fill in the blank"
          />
        </div>
      );
    }

    return (
      <div className="options-list">
        {options.map((option, i) => {
          let cls = 'option-btn';
          if (checked) {
            if (feedback?.correct === option) cls += ' correct';
            else if (option === selected && !isCorrect) cls += ' wrong';
          } else if (option === selected) {
            cls += ' selected';
          }

          return (
            <button
              key={i}
              className={cls}
              onClick={() => !checked && setSelected(option)}
              disabled={checked}
            >
              <span className="option-letter">{String.fromCharCode(65 + i)}</span>
              <span className="option-text">{option}</span>
              {checked && feedback?.correct === option && <Check size={18} className="option-icon" />}
              {checked && option === selected && !isCorrect && <X size={18} className="option-icon" />}
            </button>
          );
        })}
      </div>
    );
  }

  return (
    <div className="learn-page">
      <div className="learn-topbar">
        <button className="btn-ghost back-btn" onClick={() => navigate('/library')}>
          <ArrowLeft size={18} />
          Back
        </button>
        <div className="learn-topbar-info">
          <span className="badge-accent learn-topic-badge" style={{ background: `color-mix(in srgb, ${topic.color} 14%, transparent)`, color: topic.color }}>
            <span className="badge-icon" style={{ color: topic.color }}><topic.icon size={16} /></span>
            {topic.name}
          </span>
          <span className="learn-lesson-title">{lesson.title}</span>
        </div>
        <span className="learn-counter">
          {phase === 'study' ? 'Study Material' : `${currentQ + 1} / ${totalQ}`}
        </span>
        <button
          type="button"
          className="learn-delete-btn"
          title="Delete lesson"
          onClick={() => setShowDelete(true)}
        >
          <Trash2 size={18} />
        </button>
      </div>

      <div
        className="progress-track learn-progress-track"
        role="progressbar"
        aria-valuenow={Math.round(progressPct)}
        aria-valuemin={0}
        aria-valuemax={100}
        aria-label="Lesson progress"
      >
        <div className="progress-fill learn-progress-fill" aria-hidden="true" style={{ width: `${progressPct}%`, background: topic.color }} />
      </div>

      {phase === 'study' && (
        <div className="card card-elevated study-card">
          <div className="study-header">
            <h1 className="study-title">{lesson.title}</h1>
            <div className="study-badges">
              <span
                className="badge-neutral ai-badge"
                title="This lesson was generated by an AI model and may contain errors. Verify important facts."
              >
                AI-generated
              </span>
              <span className="difficulty-badge" style={{ background: `color-mix(in srgb, ${topic.color} 14%, transparent)`, color: topic.color }}>
                {lesson.difficulty}
              </span>
            </div>
          </div>
          <p className="study-intro">{lesson.introduction}</p>

          <h3 className="concepts-heading">Key Concepts</h3>
          <div className="concepts-list">
            {(lesson.concepts || []).map((concept, i) => (
              <div
                key={i}
                className={`concept-item ${expandedConcept === i ? 'expanded' : ''}`}
              >
                <button
                  type="button"
                  className="concept-header"
                  aria-expanded={expandedConcept === i}
                  aria-controls={`concept-body-${i}`}
                  onClick={() => setExpandedConcept(expandedConcept === i ? -1 : i)}
                >
                  <span className="concept-bullet" style={{ background: topic.color }}></span>
                  <span className="concept-title">{concept.title}</span>
                  {expandedConcept === i ? <ChevronUp size={18} aria-hidden="true" /> : <ChevronDown size={18} aria-hidden="true" />}
                </button>

                <div
                  id={`concept-body-${i}`}
                  className={`concept-body ${expandedConcept === i ? 'open' : ''}`}
                >
                  <div className="concept-body-inner">
                    <p className="concept-explanation">{concept.explanation}</p>
                  </div>
                </div>
              </div>
            ))}
          </div>

          <button
            className="btn-primary start-quiz-btn"
            onClick={() => setPhase('quiz')}
            style={{ background: topic.color }}
          >
            Start Quiz →
          </button>
        </div>
      )}

      {phase === 'quiz' && (
        <div
          className="card card-elevated question-card"
          key={currentQ}
          style={{ '--accent': topic.color }}
        >
          <div className="badge-neutral question-number">Question {currentQ + 1}</div>
          <h2 className="question-text">{q.question}</h2>

          {renderQuestionBody()}

          {checked && !isCorrect && q.type === 'fill_blank' && (
            <div className="answer-reveal">
              Correct answer: <strong>{feedback?.correct}</strong>
            </div>
          )}

          {error && <div className="answer-reveal">{error}</div>}

          {checked && (
            <div className={`explanation explanation-${verdictClass}`} role="status">
              <strong>{verdictText}</strong>
              <p>{feedback?.explanation || 'No explanation was generated for this question.'}</p>
            </div>
          )}

          <div className="question-actions">
            {!checked ? (
              <button
                className="btn-primary check-btn"
                onClick={handleCheck}
                disabled={!canCheck || busy}
                style={{ background: topic.color }}
              >
                {busy ? 'Checking…' : 'Check Answer'}
              </button>
            ) : (
              <button
                className="btn-primary next-btn"
                onClick={handleNext}
                disabled={busy}
                style={{ background: topic.color }}
              >
                {busy ? 'Saving…' : currentQ + 1 >= totalQ ? 'See Results →' : 'Next Question →'}
              </button>
            )}
          </div>
        </div>
      )}

      {showDelete && (
        <DeleteModal
          title={lesson.title}
          onConfirm={handleDelete}
          onCancel={() => setShowDelete(false)}
          deleting={deleting}
          error={deleteError}
        />
      )}
    </div>
  );
}

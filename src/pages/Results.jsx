import { useEffect, useRef, useState } from 'react';
import { useParams, Link, useNavigate } from 'react-router-dom';
import { ArrowLeft, Check, X, RotateCcw, LibraryBig, Sparkles } from 'lucide-react';
import { api } from '../lib/apiClient';
import { topicIcon } from '../lib/topicIcons';
import './Results.css';

function normalizeCredit(raw, isCorrect) {
  const n = Number(raw);
  if (Number.isFinite(n)) return Math.min(1, Math.max(0, n));
  return isCorrect ? 1 : 0;
}

function normalizeRows(raw) {
  if (!Array.isArray(raw)) return null;
  const rows = raw
    .filter(Boolean)
    .map((r) => ({
      left: String(r.left ?? ''),
      picked: String(r.picked ?? ''),
      expected: String(r.expected ?? ''),
      ok: Boolean(r.ok),
    }));
  return rows.length === 0 ? null : rows;
}

function verdictOf(answer) {
  const credit = answer.credit ?? (answer.isCorrect ? 1 : 0);
  if (credit === 1) return 'good';
  if (credit > 0) return 'partial';
  return 'bad';
}

function verdictLabel(answer) {
  const v = verdictOf(answer);
  if (v === 'good') return 'Correct';
  if (v === 'partial') return 'Partial';
  return 'Wrong';
}

function normalizeAttempt(raw) {
  if (!raw || typeof raw !== 'object' || !Array.isArray(raw.answers)) return null;
  const answers = raw.answers
    .filter(Boolean)
    .map((a) => {
      const isCorrect = Boolean(a.isCorrect);
      return {
        question: String(a.question ?? 'Untitled question'),
        type: String(a.type ?? 'multiple_choice'),
        selected: String(a.selected ?? '—'),
        correct: String(a.correct ?? '—'),
        credit: normalizeCredit(a.credit, isCorrect),
        isCorrect,
        explanation: String(a.explanation ?? ''),
        options: Array.isArray(a.options) ? a.options.map(String) : null,
        rows: normalizeRows(a.rows),
      };
    });
  if (answers.length === 0) return null;
  return {
    id: String(raw.id ?? ''),
    lessonId: String(raw.lessonId ?? ''),
    lessonTitle: String(raw.lessonTitle ?? ''),
    topicName: String(raw.topicName ?? '').trim() || 'Lesson',
    topicColor: String(raw.topicColor ?? '#5f9de8'),
    topicIcon: topicIcon(String(raw.topicIcon ?? 'BookOpen')),
    difficulty: String(raw.difficulty ?? ''),
    answers,
  };
}

const TYPE_LABELS = {
  multiple_choice: 'Multiple choice',
  fill_blank: 'Fill-in-blank',
  fill_in_blank: 'Fill-in-blank',
  matching: 'Matching',
  true_false: 'True / false',
};

function typeLabel(type) {
  if (TYPE_LABELS[type]) return TYPE_LABELS[type];
  const spaced = type.replace(/_/g, ' ');
  return spaced.charAt(0).toUpperCase() + spaced.slice(1);
}

function prefersReducedMotion() {
  return (
    typeof window !== 'undefined' &&
    window.matchMedia('(prefers-reduced-motion: reduce)').matches
  );
}

function ScoreRing({ pct, correctCount, total, accent }) {
  const radius = 44;
  const circumference = 2 * Math.PI * radius;
  const [display, setDisplay] = useState(() => (prefersReducedMotion() ? pct : 0));
  const [drawn, setDrawn] = useState(() => prefersReducedMotion());

  useEffect(() => {
    if (prefersReducedMotion()) return undefined;

    let raf = 0;
    let drawFrame = 0;
    const duration = 900;
    const start = performance.now();
    const tick = (now) => {
      const t = Math.min(1, (now - start) / duration);
      const eased = 1 - Math.pow(1 - t, 3);
      setDisplay(Math.round(eased * pct));
      if (t < 1) raf = requestAnimationFrame(tick);
    };
    drawFrame = requestAnimationFrame(() => setDrawn(true));
    raf = requestAnimationFrame(tick);
    return () => {
      cancelAnimationFrame(raf);
      cancelAnimationFrame(drawFrame);
    };
  }, [pct]);

  return (
    <div
      className="score-ring-wrap"
      role="progressbar"
      aria-valuenow={pct}
      aria-valuemin={0}
      aria-valuemax={100}
      aria-label={`Score ${pct} percent, ${correctCount} of ${total} correct`}
    >
      <svg className="score-ring" viewBox="0 0 100 100" aria-hidden="true">
        <circle className="score-ring-track" cx="50" cy="50" r={radius} />
        <circle
          className="score-ring-progress"
          cx="50"
          cy="50"
          r={radius}
          style={{
            stroke: accent,
            strokeDasharray: circumference,
            strokeDashoffset: drawn ? circumference * (1 - pct / 100) : circumference,
          }}
        />
      </svg>
      <div className="score-ring-center">
        <span className="score-pct">{display}%</span>
        <span className="score-fraction">
          {correctCount}/{total} correct
        </span>
      </div>
    </div>
  );
}

function Confetti({ active, accent }) {
  const canvasRef = useRef(null);

  useEffect(() => {
    if (!active || prefersReducedMotion()) return undefined;

    let raf = 0;
    let stop = () => {};

    // Let the score ring finish drawing before the burst lands.
    const startTimer = setTimeout(() => {
      const canvas = canvasRef.current;
      if (!canvas) return;
      const ctx = canvas.getContext('2d');
      if (!ctx) return;

      const dpr = window.devicePixelRatio || 1;
      const rect = canvas.getBoundingClientRect();
      const w = rect.width;
      const h = rect.height;
      canvas.width = Math.round(w * dpr);
      canvas.height = Math.round(h * dpr);
      ctx.scale(dpr, dpr);

      const colors = [accent, '#ffffff', '#ffd166', '#06d6a0', '#118ab2'];
      const particles = Array.from({ length: 160 }, (_, i) => ({
        x: w / 2 + (Math.random() - 0.5) * 80,
        y: h * 0.42,
        vx: (Math.random() - 0.5) * 11,
        vy: -Math.random() * 13 - 5,
        size: 4 + Math.random() * 7,
        color: colors[i % colors.length],
        rot: Math.random() * Math.PI,
        vr: (Math.random() - 0.5) * 0.4,
      }));

      const start = performance.now();
      const life = 2400;
      const tick = (now) => {
        const elapsed = now - start;
        ctx.clearRect(0, 0, w, h);
        let alive = false;
        for (const p of particles) {
          p.vy += 0.38;
          p.vx *= 0.99;
          p.x += p.vx;
          p.y += p.vy;
          p.rot += p.vr;
          const alpha = Math.max(0, 1 - elapsed / life);
          if (alpha > 0 && p.y < h + 30) alive = true;
          ctx.save();
          ctx.globalAlpha = alpha;
          ctx.translate(p.x, p.y);
          ctx.rotate(p.rot);
          ctx.fillStyle = p.color;
          ctx.fillRect(-p.size / 2, -p.size / 2, p.size, p.size * 0.62);
          ctx.restore();
        }
        if (alive && elapsed < life) {
          raf = requestAnimationFrame(tick);
        } else {
          ctx.clearRect(0, 0, w, h);
        }
      };
      raf = requestAnimationFrame(tick);
      stop = () => cancelAnimationFrame(raf);
    }, 900);

    return () => {
      clearTimeout(startTimer);
      stop();
    };
  }, [active, accent]);

  if (!active) return null;
  return <canvas ref={canvasRef} className="confetti-canvas" aria-hidden="true" />;
}

export default function Results() {
  const { attemptId } = useParams();
  const navigate = useNavigate();

  const [data, setData] = useState(null);
  const [status, setStatus] = useState('loading');

  useEffect(() => {
    let cancelled = false;
    api
      .attempt(attemptId)
      .then((payload) => {
        if (cancelled) return;
        const attempt = normalizeAttempt(payload?.attempt);
        setData(attempt);
        setStatus(attempt ? 'ready' : 'not-found');
      })
      .catch(() => {
        if (cancelled) return;
        setStatus('not-found');
      });
    return () => {
      cancelled = true;
    };
  }, [attemptId]);

  if (status === 'loading') {
    return (
      <div className="results">
        <div className="lib-empty">Loading your results…</div>
      </div>
    );
  }

  if (status === 'not-found' || !data) {
    return (
      <div className="results">
        <header className="res-header">
          <h1>Results</h1>
          <p className="res-subtitle">Review your answers and keep the streak going.</p>
        </header>

        <section className="card card-elevated not-found-card">
          <h2 className="not-found-title">Attempt not found</h2>
          <p className="not-found-text">
            This attempt{attemptId ? ` (${attemptId})` : ''} doesn&apos;t exist or belongs to another account.
          </p>
          <div className="score-actions">
            <Link to="/library" className="btn-ghost ghost-btn">
              <LibraryBig size={16} /> Library
            </Link>
          </div>
        </section>

        <button className="btn-ghost back-btn res-back" onClick={() => navigate('/library')}>
          <ArrowLeft size={18} /> Back to Library
        </button>
      </div>
    );
  }

  const total = data.answers.length;
  const creditOf = (a) => (Number.isFinite(a.credit) ? a.credit : a.isCorrect ? 1 : 0);
  const totalCredit = data.answers.reduce((sum, a) => sum + creditOf(a), 0);
  const correctCount = data.answers.filter((a) => creditOf(a) === 1).length;
  const partialCount = data.answers.filter((a) => creditOf(a) > 0 && creditOf(a) < 1).length;
  const wrongCount = total - correctCount - partialCount;
  const pct = total === 0 ? 0 : Math.round((totalCredit / total) * 100);
  const accent = data.topicColor;

  const typeStats = (() => {
    const map = new Map();
    for (const a of data.answers) {
      const type = a.type || 'multiple_choice';
      if (!map.has(type)) map.set(type, { type, total: 0, correct: 0 });
      const entry = map.get(type);
      entry.total += 1;
      if (creditOf(a) === 1) entry.correct += 1;
    }
    return Array.from(map.values());
  })();

  return (
    <div className="results">
      <header className="res-header">
        <h1>Results</h1>
        <p className="res-subtitle">Review your answers and keep the streak going.</p>
      </header>

      <section className="card card-elevated score-card">
        <Confetti key={data.id || attemptId} active={pct === 100} accent={accent} />

        <div className="score-top">
          <span className="badge-accent learn-topic-badge" style={{ background: `color-mix(in srgb, ${accent} 14%, transparent)`, color: accent }}>
            <span className="badge-icon" style={{ color: accent }}>
              <data.topicIcon size={16} />
            </span>
            {data.topicName}
          </span>
          {data.difficulty && (
            <span className="difficulty-badge" style={{ background: `color-mix(in srgb, ${accent} 14%, transparent)`, color: accent }}>
              {data.difficulty}
            </span>
          )}
        </div>

        <h2 className="score-title">{data.lessonTitle}</h2>

        {pct === 100 && (
          <span className="perfect-badge">
            <Sparkles size={14} aria-hidden="true" /> Perfect score
          </span>
        )}

        <div className="score-main">
          <ScoreRing pct={pct} correctCount={correctCount} total={total} accent={accent} />
          <div className="score-bars">
            <div
              className="progress-track progress-bar-track"
              role="progressbar"
              aria-valuenow={pct}
              aria-valuemin={0}
              aria-valuemax={100}
              aria-label="Score progress"
            >
              <div className="progress-fill progress-bar-fill" aria-hidden="true" style={{ width: `${pct}%`, background: accent }} />
            </div>
            <div className="score-stats">
              <span className="badge badge-success stat-pill good">
                <Check size={14} aria-hidden="true" /> {correctCount} correct
              </span>
              {partialCount > 0 && (
                <span className="badge badge-warning stat-pill partial">
                  {partialCount} partial
                </span>
              )}
              <span className="badge badge-danger stat-pill bad">
                <X size={14} aria-hidden="true" /> {wrongCount} wrong
              </span>
            </div>
            {typeStats.length > 1 && (
              <div className="type-breakdown" aria-label="Breakdown by question type">
                {typeStats.map((t) => (
                  <span key={t.type} className="type-chip">
                    <span className="type-chip-name">{typeLabel(t.type)}</span>
                    <span className="type-chip-score">
                      {t.correct}/{t.total}
                    </span>
                  </span>
                ))}
              </div>
            )}
          </div>
        </div>

        <div className="score-actions">
          {data.lessonId && (
            <button
              className="btn-primary check-btn"
              style={{ background: accent }}
              onClick={() => navigate(`/learn/${data.lessonId}`)}
            >
              <RotateCcw size={16} /> Retake Quiz
            </button>
          )}
          <Link to="/library" className="btn-ghost ghost-btn">
            <LibraryBig size={16} /> Library
          </Link>
        </div>
      </section>

      <section className="review-section">
        <h2 className="section-title">Answer Review</h2>
        <ol className="review-list">
          {data.answers.map((a, i) => {
            const verdict = verdictOf(a);
            return (
            <li key={i} className={`card review-item ${verdict}`}>
            <article aria-label={`Question ${i + 1}: ${verdictLabel(a)}`}>
              <div className="review-header">
                <span className="badge-neutral review-num">Q{i + 1}</span>
                <span className={`review-verdict ${verdict}`}>
                  {verdict === 'good' ? <Check size={14} aria-hidden="true" /> : verdict === 'partial' ? null : <X size={14} aria-hidden="true" />}
                  {verdictLabel(a)}
                </span>
              </div>
              <p className="review-question">{a.question}</p>
              {a.type === 'matching' && a.rows ? (
                <div className="review-answers">
                  {a.rows.map((r, j) => (
                    <div key={j} className="review-row">
                      <span className="review-label">{r.left}</span>
                      <span className={`review-value ${r.ok ? 'good' : 'bad'}`}>
                        {r.picked || '—'}
                        {!r.ok && (
                          <span className="review-expected"> → {r.expected}</span>
                        )}
                      </span>
                    </div>
                  ))}
                </div>
              ) : (
                <div className="review-answers">
                  <div className="review-row">
                    <span className="review-label">Your answer</span>
                    <span className={`review-value ${verdict === 'good' ? 'good' : verdict === 'partial' ? 'partial' : 'bad'}`}>{a.selected}</span>
                  </div>
                  {verdict !== 'good' && (
                    <div className="review-row">
                      <span className="review-label">Correct answer</span>
                      <span className="review-value good">{a.correct}</span>
                    </div>
                  )}
                </div>
              )}
              {(a.explanation || verdict !== 'good') && (
                <div className={`explanation explanation-${verdict === 'good' ? 'correct' : verdict === 'partial' ? 'partial' : 'wrong'}`}>
                  <p>{a.explanation || 'No explanation was generated for this question.'}</p>
                </div>
              )}
            </article>
            </li>
            );
          })}
        </ol>
      </section>

      <button className="btn-ghost back-btn res-back" onClick={() => navigate('/library')}>
        <ArrowLeft size={18} /> Back to Library
      </button>
    </div>
  );
}

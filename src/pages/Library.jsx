import { useEffect, useMemo, useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { Search, Plus, Trash2 } from 'lucide-react';
import { api, invalidateApi } from '../lib/apiClient';
import { topicIcon } from '../lib/topicIcons';
import ContinueCard from '../components/ContinueCard';
import DeleteModal from '../components/DeleteModal';
import './Library.css';

function pctOf(lesson) {
  return lesson.total > 0 ? Math.round((lesson.progress / lesson.total) * 100) : 0;
}

export default function Library() {
  const location = useLocation();
  const navigate = useNavigate();
  const [search, setSearch] = useState('');
  const [showGenerate, setShowGenerate] = useState(() => Boolean(location.state?.topic));
  const [topicInput, setTopicInput] = useState(() => location.state?.topic || '');
  const [difficulty, setDifficulty] = useState('beginner');
  const [generating, setGenerating] = useState(false);
  const [genError, setGenError] = useState('');
  const [topics, setTopics] = useState([]);
  const [lessons, setLessons] = useState([]);
  const [status, setStatus] = useState('loading');
  const [error, setError] = useState('');
  const [deletingLesson, setDeletingLesson] = useState(null);
  const [deleteBusy, setDeleteBusy] = useState(false);
  const [deleteError, setDeleteError] = useState('');

  useEffect(() => {
    let cancelled = false;
    Promise.all([api.topics(), api.lessons()])
      .then(([topicsData, lessonsData]) => {
        if (cancelled) return;
        setTopics(topicsData?.topics || []);
        setLessons(lessonsData?.lessons || []);
        setStatus('ready');
      })
      .catch((err) => {
        if (cancelled) return;
        setError(err?.message || 'Could not load your library.');
        setStatus('error');
      });
    return () => {
      cancelled = true;
    };
  }, []);

  async function generate(e) {
    e.preventDefault();
    const topic = topicInput.trim();
    if (!topic || generating) return;
    setGenerating(true);
    setGenError('');
    try {
      const result = await api.generateLesson({ topic, difficulty });
      invalidateApi('/api/topics');
      invalidateApi('/api/lessons');
      navigate(`/learn/${result.lesson.id}`);
    } catch (err) {
      setGenError(err?.message || 'Could not generate that lesson.');
      setGenerating(false);
    }
  }

  async function handleDeleteLesson() {
    if (!deletingLesson || deleteBusy) return;
    setDeleteBusy(true);
    setDeleteError('');
    try {
      await api.deleteLesson(deletingLesson.id);
      invalidateApi('/api/topics');
      invalidateApi('/api/lessons');
      invalidateApi('/api/attempts');
      invalidateApi('/api/profile');
      setLessons((prev) => prev.filter((l) => l.id !== deletingLesson.id));
      const remainingInTopic = lessons.filter((l) => l.topicId === deletingLesson.topicId && l.id !== deletingLesson.id);
      if (remainingInTopic.length === 0) {
        setTopics((prev) => prev.filter((t) => t.id !== deletingLesson.topicId));
      }
      setDeletingLesson(null);
    } catch (err) {
      setDeleteError(err?.message || 'Could not delete lesson.');
    } finally {
      setDeleteBusy(false);
    }
  }

  const topicsView = useMemo(
    () => topics.map((topic) => ({ ...topic, icon: topicIcon(topic.icon) })),
    [topics]
  );

  const nextLesson = useMemo(
    () =>
      lessons
        .filter((lesson) => lesson.total > 0 && lesson.progress < lesson.total)
        .sort((a, b) => b.progress / b.total - a.progress / a.total)[0] || null,
    [lessons]
  );
  const nextTopic = nextLesson ? topicsView.find((topic) => topic.id === nextLesson.topicId) : null;

  const filteredTopics = topicsView
    .map((topic) => ({
      ...topic,
      lessons: lessons.filter(
        (lesson) =>
          lesson.topicId === topic.id && lesson.title.toLowerCase().includes(search.toLowerCase())
      ),
    }))
    .filter((topic) => topic.lessons.length > 0);

  if (status === 'loading') {
    return (
      <div className="library">
        <div className="lib-empty">Loading your library…</div>
      </div>
    );
  }

  if (status === 'error') {
    return (
      <div className="library">
        <div className="lib-empty">{error}</div>
      </div>
    );
  }

  return (
    <div className="library">
      <header className="lib-header">
        <h1>My Lessons</h1>
        <p className="lib-subtitle">Pick up where you left off, or start something new.</p>
      </header>

      {nextLesson && nextTopic && (
        <section className="lib-continue" aria-label="Continue learning">
          <ContinueCard lesson={nextLesson} topic={nextTopic} />
        </section>
      )}

      <div className="search-wrap" role="search">
        <Search size={16} className="search-icon" aria-hidden="true" />
        <label htmlFor="lesson-search" className="visually-hidden">
          Search lessons
        </label>
        <input
          id="lesson-search"
          type="search"
          placeholder="Search lessons..."
          aria-label="Search lessons"
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          className="search-input"
        />
        {search && (
          <button
            type="button"
            className="search-clear"
            onClick={() => setSearch('')}
            aria-label="Clear search"
          >
            ×
          </button>
        )}
      </div>

      <div className="lib-topics">
        {filteredTopics.map((topic) => (
          <div key={topic.id} className="card lib-topic-group" style={{ '--topic-color': topic.color }}>
            <div className="lib-topic-header">
              <span className="lib-topic-icon" style={{ color: topic.color }}>
                <topic.icon />
              </span>
              <h2 className="lib-topic-name">{topic.name}</h2>
              <span className="badge-neutral lib-topic-count">
                {topic.lessons.length} {topic.lessons.length === 1 ? 'lesson' : 'lessons'}
              </span>
            </div>

            <div className="lib-lesson-list">
              {topic.lessons.map((lesson) => {
                const pct = pctOf(lesson);
                return (
                  <Link key={lesson.id} to={`/learn/${lesson.id}`} className="lib-lesson-row">
                    <span className="lib-lesson-title">{lesson.title}</span>
                    <span
                      className="difficulty-badge lib-difficulty"
                      style={{ background: `color-mix(in srgb, ${topic.color} 14%, transparent)`, color: topic.color }}
                    >
                      {lesson.difficulty}
                    </span>
                    <div className="lib-lesson-progress">
                      <div
                        className="lib-mini-bar"
                        role="progressbar"
                        aria-valuenow={pct}
                        aria-valuemin={0}
                        aria-valuemax={100}
                        aria-label={`${lesson.title} progress`}
                      >
                        <div
                          className="lib-mini-fill"
                          aria-hidden="true"
                          style={{ width: `${pct}%`, background: topic.color }}
                        />
                      </div>
                      <span className="lib-lesson-score">
                        {lesson.progress}/{lesson.total}
                      </span>
                    </div>
                    <button
                      type="button"
                      className="lib-lesson-delete"
                      title="Delete lesson"
                      onClick={(e) => {
                        e.preventDefault();
                        e.stopPropagation();
                        setDeletingLesson(lesson);
                      }}
                    >
                      <Trash2 size={16} />
                    </button>
                  </Link>
                );
              })}
            </div>
          </div>
        ))}

        {search !== '' && filteredTopics.length === 0 && (
          <div className="lib-empty">No lessons match "{search}"</div>
        )}
      </div>

      {lessons.length === 0 && (
        <div className="lib-empty">
          No lessons yet. Generate your first lesson to get started.
        </div>
      )}

      {showGenerate ? (
        <form className="generate-form" onSubmit={generate}>
          <label className="visually-hidden" htmlFor="generate-topic">
            Topic to learn
          </label>
          <input
            id="generate-topic"
            className="search-input"
            value={topicInput}
            maxLength={80}
            autoFocus
            placeholder="e.g. the Krebs cycle"
            disabled={generating}
            onChange={(e) => {
              setTopicInput(e.target.value);
              if (genError) setGenError('');
            }}
          />
          <select
            className="input generate-difficulty"
            value={difficulty}
            disabled={generating}
            aria-label="Difficulty"
            onChange={(e) => setDifficulty(e.target.value)}
          >
            <option value="beginner">Beginner</option>
            <option value="intermediate">Intermediate</option>
            <option value="advanced">Advanced</option>
          </select>
          <button type="submit" className="btn-primary generate-btn generate-submit" disabled={generating || !topicInput.trim()}>
            {generating ? 'Generating… (~15s)' : 'Generate'}
          </button>
          <button
            type="button"
            className="generate-cancel"
            onClick={() => {
              setShowGenerate(false);
              setGenError('');
            }}
            disabled={generating}
          >
            Cancel
          </button>
          {genError && (
            <p className="generate-error" role="alert">
              {genError}
            </p>
          )}
        </form>
      ) : (
        <button type="button" className="generate-btn" onClick={() => setShowGenerate(true)}>
          <Plus size={16} aria-hidden="true" />
          Generate Lesson
        </button>
      )}

      {deletingLesson && (
        <DeleteModal
          title={deletingLesson.title}
          onConfirm={handleDeleteLesson}
          onCancel={() => {
            setDeletingLesson(null);
            setDeleteError('');
          }}
          deleting={deleteBusy}
          error={deleteError}
        />
      )}
    </div>
  );
}

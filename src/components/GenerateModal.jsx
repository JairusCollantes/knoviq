import { useEffect, useState } from 'react';
import { api, invalidateApi } from '../lib/apiClient';
import { useLocation, useNavigate } from 'react-router-dom';
import './GenerateModal.css';

export default function GenerateModal({ isOpen, onClose }) {
  const location = useLocation();
  const navigate = useNavigate();
  const [topic, setTopic] = useState(() => location.state?.topic || '');
  const [difficulty, setDifficulty] = useState('beginner');
  const [error, setError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    function onKeyDown(e) {
      if (e.key === 'Escape' && !submitting) {
        setError('');
        onClose();
      }
    }
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [submitting, onClose]);

  if (!isOpen) return null;

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setSubmitting(true);
    try {
      const result = await api.generateLesson({ topic: topic.trim(), difficulty });
      invalidateApi('/api/topics');
      invalidateApi('/api/lessons');
      navigate(`/learn/${result.lesson.id}`);
      onClose();
    } catch (err) {
      setError(err?.message || 'Could not generate that lesson.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="modal-backdrop" onClick={() => !submitting && onClose()}>
      <div className="modal-card" role="dialog" aria-modal="true" aria-labelledby="modal-title" onClick={(e) => e.stopPropagation()}>
        <h3 id="modal-title" className="modal-title">Generate a New Lesson</h3>
        {error && <p className="modal-error" role="alert">{error}</p>}
        <form onSubmit={handleSubmit} className="generate-form">
          <div className="generate-card">
            <input
              id="generate-topic"
              type="text"
              className="search-input"
              aria-label="Topic to learn"
              value={topic}
              maxLength={80}
              placeholder="Topic to learn (e.g. the Krebs cycle)"
              onChange={(e) => setTopic(e.target.value)}
              disabled={submitting}
            />
            <select
              className="input generate-difficulty"
              value={difficulty}
              disabled={submitting}
              aria-label="Difficulty"
              onChange={(e) => setDifficulty(e.target.value)}
            >
              <option value="beginner">Beginner</option>
              <option value="intermediate">Intermediate</option>
              <option value="advanced">Advanced</option>
            </select>
          </div>
          <div className="generate-actions">
            <button
              type="submit"
              className="btn-primary generate-btn generate-submit"
              disabled={submitting || !topic.trim()}
            >
              {submitting ? 'Generating… (~15s)' : 'Generate'}
            </button>
            <button
              type="button"
              className="generate-cancel"
              onClick={() => {
                setError('');
                onClose();
              }}
              disabled={submitting}
            >
              Cancel
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
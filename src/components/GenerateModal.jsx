import { useEffect, useState, useRef } from 'react';
import { api, invalidateApi } from '../lib/apiClient';
import { useLocation, useNavigate } from 'react-router-dom';
import { X, Sparkles } from 'lucide-react';
import './GenerateModal.css';

export default function GenerateModal({ isOpen, onClose }) {
  const location = useLocation();
  const navigate = useNavigate();
  const [topic, setTopic] = useState(() => location.state?.topic || '');
  const [difficulty, setDifficulty] = useState('beginner');
  const [error, setError] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const inputRef = useRef(null);

  // Autofocus input when modal opens
  useEffect(() => {
    if (isOpen && inputRef.current) {
      inputRef.current.focus();
    }
    return () => {
      // optional: blur on close
    };
  }, [isOpen]);

  const suggestions = [
    'The Krebs Cycle',
    'Python Decorators',
    'Big O Notation',
  ];

  const handleTopicSuggestion = (suggestion) => {
    setTopic(suggestion);
  };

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

  // Difficulty labels and colors
  const difficultyOptions = [
    { id: 'beginner', label: 'Beginner', color: '#34d399' },
    { id: 'intermediate', label: 'Intermediate', color: '#fbbf24' },
    { id: 'advanced', label: 'Advanced', color: '#f43f7e' },
  ];

  const difficultyHelperText = {
    beginner: 'Assumes no prior knowledge.',
    intermediate: 'Some fundamentals expected.',
    advanced: 'Fast-paced, deep technical detail.',
  };

  if (!isOpen) return null;

  return (
    <div
      className="modal-backdrop"
      onClick={() => !submitting && onClose()}
      aria-label="Generate lesson modal"
    >
      <div className="modal-card" role="dialog" aria-modal="true" aria-labelledby="modal-title">
        {/* Header */}
        <div className="generate-header">
          <div className="generate-icon">
            <Sparkles width={20} height={20} color="#fff" />
          </div>
          <div>
            <h2 id="modal-title" className="generate-title">Generate a new lesson</h2>
            <p className="generate-subtitle">Tell Knoviq what to teach you and it builds the lesson.</p>
          </div>
          <button
            className="close-btn"
            aria-label="Close modal"
            onClick={() => onClose()}
          >
            <X width={18} height={18} />
          </button>
        </div>

        {/* Topic field */}
        <div className="generate-input-wrapper">
          <label className="generate-label" htmlFor="generate-topic">Topic</label>
          <input
            ref={inputRef}
            id="generate-topic"
            type="text"
            className="generate-input"
            aria-label="Topic to learn"
            value={topic}
            maxLength={80}
            placeholder="e.g. The Krebs Cycle, Python decorators"
            onChange={(e) => setTopic(e.target.value)}
            disabled={submitting}
            autoFocus={!isOpen} // handled via ref
          />
          <div className="suggestion-chips">
            {suggestions.map((s) => (
              <div
                key={s}
                className="suggestion-chip"
                onClick={() => handleTopicSuggestion(s)}
              >
                {s}
              </div>
            ))}
          </div>
        </div>

        {/* Difficulty segmented control */}
        <div className="difficulty-control">
          {difficultyOptions.map((opt) => (
            <div
              key={opt.id}
              className="difficulty-option"
              data-id={opt.id}
              onClick={() => setDifficulty(opt.id)}
              role="radio"
              aria-checked={difficulty === opt.id}
              tabIndex={0}
            >
              {opt.label}
              <span
                style={{
                  backgroundColor: opt.color,
                  width: '8px',
                  height: '8px',
                  borderRadius: '50%',
                  position: 'absolute',
                  right: '0.75rem',
                  boxSizing: 'border-box',
                }}
                ariaHidden="true"
              />
            </div>
          ))}
        </div>
        <p className="difficulty-helper">
          {difficultyHelperText[difficulty]}
        </p>

        {error && <p className="error-text" role="alert">{error}</p>}

        {/* Footer */}
        <button
          className="primary-btn"
          type="submit"
          disabled={submitting || !topic.trim()}
          onClick={handleSubmit}
        >
          <Sparkles width={16} height={16} />
          Generate lesson
        </button>

        <button
          className="ghost-btn"
          type="button"
          onClick={() => {
            setError('');
            onClose();
          }}
          disabled={submitting}
        >
          Cancel
        </button>
      </div>
    </div>
  );
}

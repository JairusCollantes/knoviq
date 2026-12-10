import { useEffect } from 'react';
import './DeleteModal.css';

export default function DeleteModal({ title, onConfirm, onCancel, deleting, error }) {
  useEffect(() => {
    function onKeyDown(e) {
      if (e.key === 'Escape' && !deleting) onCancel();
    }
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [deleting, onCancel]);

  return (
    <div className="modal-backdrop" onClick={() => !deleting && onCancel()}>
      <div
        className="modal-card"
        role="dialog"
        aria-modal="true"
        aria-labelledby="modal-title"
        onClick={(e) => e.stopPropagation()}
      >
        <h3 id="modal-title" className="modal-title">Delete Lesson?</h3>
        <p className="modal-desc">
          Are you sure you want to delete <strong>{title}</strong>? All progress and quiz history for this lesson will be permanently removed.
        </p>
        {error && <p className="modal-error" role="alert">{error}</p>}
        <div className="modal-actions">
          <button
            type="button"
            className="btn-ghost modal-btn"
            onClick={onCancel}
            disabled={deleting}
          >
            Cancel
          </button>
          <button
            type="button"
            className="btn-danger modal-btn"
            onClick={onConfirm}
            disabled={deleting}
          >
            {deleting ? 'Deleting…' : 'Delete'}
          </button>
        </div>
      </div>
    </div>
  );
}

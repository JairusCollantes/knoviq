import { useEffect, useMemo, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { BookOpen, Download, Flame, Target, Trash2, Trophy, Pencil } from 'lucide-react';
import { api, invalidateApi } from '../lib/apiClient';
import { useAuth } from '../hooks/useAuth';
import { topicIcon } from '../lib/topicIcons';
import './Profile.css';

function initialsOf(profile, email) {
  const source = profile?.name || email || '';
  const parts = source.trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) return '?';
  return parts.slice(0, 2).map((part) => part[0].toUpperCase()).join('');
}

function joinedLabel(createdAt) {
  if (!createdAt) return '';
  const date = new Date(createdAt);
  if (Number.isNaN(date.getTime())) return '';
  return date.toLocaleDateString(undefined, { month: 'long', year: 'numeric' });
}

function timeAgo(value) {
  const then = new Date(value).getTime();
  if (!Number.isFinite(then)) return '';
  const minutes = Math.max(0, Math.round((Date.now() - then) / 60000));
  if (minutes < 1) return 'just now';
  if (minutes < 60) return `${minutes}m ago`;
  const hours = Math.round(minutes / 60);
  if (hours < 24) return `${hours}h ago`;
  const days = Math.round(hours / 24);
  if (days < 30) return `${days}d ago`;
  return new Date(value).toLocaleDateString();
}

export default function Profile() {
  const navigate = useNavigate();
  const { signOut } = useAuth();

  const [data, setData] = useState(null);
  const [status, setStatus] = useState('loading');
  const [error, setError] = useState('');

  const [editing, setEditing] = useState(false);
  const [form, setForm] = useState({ name: '', handle: '', bio: '' });
  const [saving, setSaving] = useState(false);

  const [dangerBusy, setDangerBusy] = useState('');
  const [dangerError, setDangerError] = useState('');
  const [confirmDelete, setConfirmDelete] = useState(false);
  const [deleteText, setDeleteText] = useState('');

  useEffect(() => {
    let cancelled = false;
    api
      .profile()
      .then((payload) => {
        if (cancelled) return;
        setData(payload);
        setStatus('ready');
      })
      .catch((err) => {
        if (cancelled) return;
        setError(err?.message || 'Could not load your profile.');
        setStatus('error');
      });
    return () => {
      cancelled = true;
    };
  }, []);

  const profile = data?.profile;
  const stats = data?.stats;
  const mastery = useMemo(
    () => (data?.mastery || []).map((entry) => ({ ...entry, icon: topicIcon(entry.icon) })),
    [data]
  );
  const recentAttempts = data?.recentAttempts || [];
  const email = data?.user?.email || '';

  const statCards = useMemo(
    () => [
      { id: 'quizzes', icon: BookOpen, value: stats?.quizzes ?? 0, label: 'Quizzes taken' },
      { id: 'avg', icon: Target, value: `${stats?.avgScore ?? 0}%`, label: 'Average score' },
      { id: 'streak', icon: Flame, value: stats?.streak ?? 0, label: 'Day streak' },
      { id: 'mastered', icon: Trophy, value: stats?.mastered ?? 0, label: 'Lessons mastered' },
    ],
    [stats]
  );

  async function startEditing() {
    setForm({
      name: profile?.name || '',
      handle: (profile?.handle || '').replace(/^@+/, ''),
      bio: profile?.bio || '',
    });
    setEditing(true);
    setError('');
  }

  async function save(e) {
    e.preventDefault();
    if (saving) return;
    setSaving(true);
    setError('');
    try {
      const result = await api.updateProfile(form);
      setData((prev) => ({ ...prev, profile: result.profile }));
      invalidateApi ('/api/profile');
      setEditing (false);
      setForm ({ name: '', handle: '', bio: '' });
    } catch (err) {
      setError (err?.message || 'Could not save your profile.');
    } finally {
      setSaving (false);
    }
  }

  async function downloadData() {
    if (dangerBusy) return;
    setDangerBusy('export');
    setDangerError('');
    try {
      const payload = await api.exportAccount();
      const blob = new Blob([JSON.stringify(payload, null, 2)], { type: 'application/json' });
      const url = URL.createObjectURL(blob);
      const link = document.createElement('a');
      link.href = url;
      link.download = `knoviq-data-${new Date().toISOString().slice(0, 10)}.json`;
      document.body.appendChild(link);
      link.click();
      link.remove();
      URL.revokeObjectURL(url);
    } catch (err) {
      setDangerError(err?.message || 'Could not prepare your download.');
    } finally {
      setDangerBusy('');
    }
  }

  async function deleteAccount() {
    if (dangerBusy) return;
    if (deleteText.trim().toUpperCase() !== 'DELETE') {
      setDangerError('Type DELETE to confirm.');
      return;
    }
    setDangerBusy('delete');
    setDangerError('');
    try {
      await api.deleteAccount();
      await signOut().catch(() => {});
      navigate('/', { replace: true });
    } catch (err) {
      setDangerError(err?.message || 'Could not delete your account.');
      setDangerBusy('');
    }
  }

  if (status === 'loading') {
    return (
      <div className="profile">
        <div className="lib-empty">Loading your profile…</div>
      </div>
    );
  }

  if (status === 'error' || !data) {
    return (
      <div className="profile">
        <div className="lib-empty">{error}</div>
      </div>
    );
  }

  const name = profile?.name || 'Learner';
  const joined = joinedLabel(profile?.joined_at);
  const handleLabel = profile?.handle
    ? profile.handle.startsWith('@')
      ? profile.handle
      : `@${profile.handle}`
    : email;

  return (
    <div className="profile">
      <header className="prof-header">
        <h1>How am I doing overall?</h1>
        <p className="prof-subtitle">Your progress and account at a glance.</p>
      </header>

      <div className="profile-grid">
        <div className="profile-left">
          <section className="prof-section">
            <h2 className="section-title">Account</h2>
            <div className="profile-hero-compact">
              <div className="avatar">{initialsOf(profile, email)}</div>
              <div className="profile-info-compact">
                <h3 className="profile-name-compact">{name}</h3>
                <span className="profile-handle-compact">{handleLabel}</span>
                {profile?.plan && profile.plan !== 'free' && (
                  <span className="profile-plan-compact" style={{ display: 'block', fontSize: '0.8rem', color: '#666', marginTop: '4px' }}>
                    Plan: {profile.plan}
                  </span>
                )}
                {profile?.bio && <p className="profile-bio-compact">{profile.bio}</p>}
                {joined && <span className="profile-joined-compact">Joined {joined}</span>}
              </div>
              {!editing && (
                <button className="edit-btn" type="button" onClick={startEditing}>
                  <Pencil size={15} aria-hidden="true" />
                  Edit
                </button>
              )}
            </div>
          </section>

          {editing && (
            <section className="prof-section">
              <h2 className="section-title">Edit Profile</h2>
              <div className="profile-edit-form">
                <label className="profile-edit-label">Name</label>
                <input
                  className="input"
                  placeholder="Name"
                  value={form.name}
                  onChange={(e) => setForm({ ...form, name: e.target.value })}
                />
                <label className="profile-edit-label">Handle</label>
                <input
                  className="input"
                  placeholder="Handle (without @)"
                  value={form.handle}
                  onChange={(e) => setForm({ ...form, handle: e.target.value })}
                />
                <label className="profile-edit-label">Bio</label>
                <textarea
                  className="input"
                  placeholder="Bio"
                  rows={3}
                  value={form.bio}
                  onChange={(e) => setForm({ ...form, bio: e.target.value })}
                ></textarea>
                <div className="profile-edit-actions">
                  <button className="btn btn-ghost" type="button" onClick={() => setEditing(false)}>
                    Cancel
                  </button>
                  <button className="btn btn-primary" type="button" onClick={save} disabled={saving}>
                    {saving ? 'Saving…' : 'Save changes'}
                  </button>
                </div>
              </div>
            </section>
          )}

          <section className="prof-section">
            <h2 className="section-title">Stats</h2>
            <div className="stats-grid">
              {statCards.map((s) => (
                <div key={s.id} className="stat-card">
                  <span className="stat-icon"><s.icon size={16} /></span>
                  <span className="stat-value">{s.value}</span>
                  <span className="stat-label">{s.label}</span>
                </div>
              ))}
            </div>
          </section>

          <section className="prof-section">
            <h2 className="section-title">Your data</h2>
            <div className="prof-data">
              <p className="prof-data__lead">
                Download a copy of your profile, lessons, questions, attempts, and generation history as a
                JSON file. You can also permanently delete your account and its data.
              </p>

              <div className="prof-data__actions">
                <button className="edit-btn" type="button" onClick={downloadData} disabled={!!dangerBusy}>
                  <Download size={15} aria-hidden="true" />
                  {dangerBusy === 'export' ? 'Preparing…' : 'Download my data'}
                </button>
                <button
                  className="edit-btn prof-data__danger-btn"
                  type="button"
                  onClick={() => {
                    setConfirmDelete(true);
                    setDeleteText('');
                    setDangerError('');
                  }}
                  disabled={!!dangerBusy || confirmDelete}
                >
                  <Trash2 size={15} aria-hidden="true" />
                  Delete account
                </button>
              </div>

              {confirmDelete && (
                <div className="prof-data__confirm" role="group" aria-labelledby="prof-delete-title">
                  <p id="prof-delete-title">
                    This permanently deletes your account, profile, lessons, topics, attempts, and
                    generation history. It cannot be undone.
                  </p>
                  <label className="prof-data__confirm-field" htmlFor="prof-delete-input">
                    <span>
                      Type <strong>DELETE</strong> to confirm
                    </span>
                    <input
                      id="prof-delete-input"
                      type="text"
                      value={deleteText}
                      onChange={(e) => setDeleteText(e.target.value)}
                      autoComplete="off"
                      spellCheck={false}
                      disabled={dangerBusy === 'delete'}
                    />
                  </label>
                  <div className="prof-data__actions">
                    <button
                      className="edit-btn prof-data__danger-btn"
                      type="button"
                      onClick={deleteAccount}
                      disabled={dangerBusy === 'delete' || deleteText.trim().toUpperCase() !== 'DELETE'}
                    >
                      {dangerBusy === 'delete' ? 'Deleting…' : 'Delete permanently'}
                    </button>
                    <button
                      className="edit-btn"
                      type="button"
                      onClick={() => {
                        setConfirmDelete(false);
                        setDeleteText('');
                        setDangerError('');
                      }}
                      disabled={dangerBusy === 'delete'}
                    >
                      Cancel
                    </button>
                  </div>
                </div>
              )}

              {dangerError && (
                <p className="profile-edit-error" role="alert">
                  {dangerError}
                </p>
              )}

              <p className="prof-data__note">
                Read more in our <Link to="/privacy">Privacy Policy</Link>.
              </p>
            </div>
          </section>
        </div>

        <div className="profile-right">
          <section className="prof-section">
            <h2 className="section-title">Topic Mastery</h2>
            {mastery.length === 0 ? (
              <div className="lib-empty">No topics yet.</div>
            ) : (
              <div className="prof-mastery-list">
                {mastery.map((m) => (
                  <div key={m.topicId} className="prof-mastery-row">
                    <span className="prof-mastery-icon" style={{ color: m.color }}>
                      <m.icon />
                    </span>
                    <span className="prof-mastery-name">{m.name}</span>
                    <div className="prof-mastery-progress">
                      <div
                        className="prof-mastery-bar"
                        role="progressbar"
                        aria-valuenow={m.accuracy}
                        aria-valuemin={0}
                        aria-valuemax={100}
                        aria-label={`${m.name} mastery`}
                      >
                        <div
                          className="prof-mastery-fill"
                          aria-hidden="true"
                          style={{ width: `${m.accuracy}%`, background: m.color }}
                        />
                      </div>
                      <span className="prof-mastery-score">{m.accuracy}%</span>
                    </div>
                    <span className="prof-mastery-count">
                      {m.mastered}/{m.total} lessons
                    </span>
                  </div>
                ))}
              </div>
            )}
          </section>

          <section className="prof-section">
            <h2 className="section-title">Recent Activity</h2>
            {recentAttempts.length === 0 ? (
              <div className="lib-empty">No quizzes yet. Finish a lesson to see your activity here.</div>
            ) : (
              <div className="activity-list">
                {recentAttempts.map((a) => (
                  <Link key={a.id} to={`/results/${a.id}`} className="activity-item activity-link">
                    <div className="activity-dot-wrap">
                      <span className={`activity-dot ${a.scorePct >= 90 ? 'complete' : 'practice'}`} />
                    </div>
                    <div className="activity-content">
                      <span className="activity-text">
                        {a.lessonTitle || a.topicName || 'Lesson'}
                      </span>
                      <span className="activity-score">
                        {a.correctCount}/{a.total}
                      </span>
                    </div>
                    <span className="activity-time">{timeAgo(a.createdAt)}</span>
                  </Link>
                ))}
              </div>
            )}
          </section>
        </div>
      </div>
    </div>
  );
}
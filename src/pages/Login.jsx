import { useEffect, useRef, useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { AlertCircle, Eye, EyeOff, Loader2, Mail } from 'lucide-react';
import { supabase, isSupabaseConfigured } from '../lib/supabase';
import './Login.css';

const callbackUrl = () => `${window.location.origin}/auth/callback`;

const FACTS = [
  {
    n: '01',
    title: 'A lesson in ~15 seconds',
    body: 'Name a topic. Get a lesson with a beginning, a middle, and an end.',
  },
  {
    n: '02',
    title: 'Recall, not rereading',
    body: 'Short quizzes ask you to retrieve the idea, then explain the miss.',
  },
  {
    n: '03',
    title: 'A record you can read',
    body: 'Attempts and mastery stay attached to your account, on every device.',
  },
];

function friendlyAuthError(message = '') {
  const m = message.toLowerCase();
  if (m.includes('invalid login credentials')) {
    return 'That email and password don’t match. Try again, or create an account.';
  }
  if (m.includes('email not confirmed')) {
    return 'This email still needs confirmation — check your inbox.';
  }
  if (m.includes('user already registered')) {
    return 'An account already exists for this email. Sign in instead.';
  }
  if (m.includes('password should be at least')) {
    return 'Passwords need at least 6 characters.';
  }
  if (m.includes('rate limit') || m.includes('too many')) {
    return 'Too many attempts. Wait a few minutes, then try again.';
  }
  if (m.includes('invalid email') || m.includes('unable to validate email')) {
    return 'That email doesn’t look right. Check it and try again.';
  }
  return message || 'Something went wrong. Try again.';
}

async function checkLoginLimit() {
  try {
    const response = await fetch('/api/auth/login-limit', { method: 'POST' });
    if (response.status !== 429) return;
    const body = await response.json().catch(() => null);
    const error = new Error(
      body?.error || 'Too many sign-in attempts. Wait a few minutes and try again.'
    );
    error.status = 429;
    error.retryAfter = Number(response.headers.get('retry-after')) || 300;
    throw error;
  } catch (err) {
    if (err.status === 429) throw err;
    // Plain `vite dev` doesn't serve API routes; Supabase still rate-limits.
  }
}

export default function Login() {
  const navigate = useNavigate();
  const location = useLocation();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [mode, setMode] = useState('signin');
  const [error, setError] = useState('');
  const [invalid, setInvalid] = useState(null);
  const [busy, setBusy] = useState(false);
  const [showPassword, setShowPassword] = useState(false);
  const [pendingEmail, setPendingEmail] = useState('');
  const [cooldown, setCooldown] = useState(0);
  const [retryIn, setRetryIn] = useState(0);
  const [agreed, setAgreed] = useState(false);
  const alertRef = useRef(null);
  const configured = isSupabaseConfigured();
  const nextPath = location.state?.from?.pathname || '/library';
  const isSignup = mode === 'signup';
  const lockedOut = retryIn > 0;

  useEffect(() => {
    if (!cooldown) return undefined;
    const timer = setTimeout(() => setCooldown((s) => s - 1), 1000);
    return () => clearTimeout(timer);
  }, [cooldown]);

  useEffect(() => {
    if (!retryIn) return undefined;
    const timer = setTimeout(() => setRetryIn((s) => s - 1), 1000);
    return () => clearTimeout(timer);
  }, [retryIn]);

  useEffect(() => {
    if (error) alertRef.current?.focus();
  }, [error]);

  function onEmailChange(e) {
    setEmail(e.target.value);
    if (error) setError('');
    if (invalid === 'email') setInvalid(null);
  }

  function onPasswordChange(e) {
    setPassword(e.target.value);
    if (error) setError('');
    if (invalid === 'password') setInvalid(null);
  }

  function switchMode(next) {
    if (next === mode) return;
    setMode(next);
    setError('');
    setInvalid(null);
    setShowPassword(false);
  }

  function backToSignIn() {
    setPendingEmail('');
    setError('');
    setInvalid(null);
    setPassword('');
    setMode('signin');
  }

  async function submit(e) {
    e.preventDefault();
    setError('');
    setInvalid(null);

    const trimmed = email.trim();
    if (!trimmed) {
      setInvalid('email');
      setError('Enter the email address for your account.');
      return;
    }
    if (!/^\S+@\S+\.\S+$/.test(trimmed)) {
      setInvalid('email');
      setError('That email looks incomplete. Check it and try again.');
      return;
    }
    if (password.length < 6) {
      setInvalid('password');
      setError('Passwords are at least 6 characters.');
      return;
    }
    if (isSignup && !agreed) {
      setError('Confirm that you are 13 or older and agree to the Terms and Privacy Policy.');
      return;
    }
    if (!supabase) {
      setError('Accounts are offline in this build — the Supabase env vars are not set.');
      return;
    }

    setBusy(true);
    try {
      if (isSignup) {
        const { data, error: err } = await supabase.auth.signUp({
          email: trimmed,
          password,
          options: {
            emailRedirectTo: callbackUrl(),
            data: {
              terms_accepted_at: new Date().toISOString(),
              terms_version: '2026-11-30',
            },
          },
        });
        if (err) throw err;
        if (data.session) {
          navigate(nextPath, { replace: true });
          return;
        }
        setPendingEmail(trimmed);
      } else {
        await checkLoginLimit();
        const { error: err } = await supabase.auth.signInWithPassword({ email: trimmed, password });
        if (err) throw err;
        navigate(nextPath, { replace: true });
      }
    } catch (err) {
      if (/email not confirmed/i.test(err?.message || '')) setPendingEmail(trimmed);
      if (err?.status === 429 || /rate limit|too many/i.test(err?.message || '')) {
        setRetryIn(Number(err?.retryAfter) || 60);
      }
      setError(friendlyAuthError(err?.message));
    } finally {
      setBusy(false);
    }
  }

  async function resend() {
    setError('');
    if (!supabase || !pendingEmail) return;
    setBusy(true);
    try {
      const { error: err } = await supabase.auth.resend({
        type: 'signup',
        email: pendingEmail,
        options: { emailRedirectTo: callbackUrl() },
      });
      if (err) throw err;
      setCooldown(60);
    } catch (err) {
      setError(friendlyAuthError(err?.message));
    } finally {
      setBusy(false);
    }
  }

  const aside = (
    <aside className="auth__aside">
      <p className="auth__quote">
        “Notes don’t stick. <em>Questions</em> do.”
      </p>
      <p className="auth__quote-by">The idea behind every Knoviq lesson</p>
      <ul className="auth__facts">
        {FACTS.map((fact) => (
          <li key={fact.n}>
            <span className="auth__fact-n" aria-hidden="true">
              {fact.n}
            </span>
            <div>
              <strong>{fact.title}</strong>
              <p>{fact.body}</p>
            </div>
          </li>
        ))}
      </ul>
    </aside>
  );

  if (pendingEmail) {
    return (
      <div className="auth">
        <div className="auth__shell">
          <section className="auth__panel" aria-labelledby="auth-title">
            <p className="auth__eyebrow">Almost there</p>
            <span className="auth__mail" aria-hidden="true">
              <Mail size={20} strokeWidth={1.75} />
            </span>
            <h1 id="auth-title">Check your inbox.</h1>
            <p className="auth__lead">
              We sent a confirmation link to{' '}
              <strong className="auth__email">{pendingEmail}</strong>. Click it to activate your
              account — it signs you in automatically.
            </p>

            {error && (
              <div className="auth-alert" role="alert" tabIndex={-1} ref={alertRef}>
                <AlertCircle size={16} aria-hidden="true" />
                <span>{error}</span>
              </div>
            )}

            <div className="auth__stack">
              <button
                type="button"
                className="auth-resend"
                onClick={resend}
                disabled={busy || cooldown > 0}
              >
                {busy && <Loader2 className="auth-spin" size={16} aria-hidden="true" />}
                {cooldown > 0
                  ? `Resend in ${cooldown}s`
                  : busy
                    ? 'Sending…'
                    : 'Resend confirmation email'}
              </button>
              <button type="button" className="auth-textbtn" onClick={backToSignIn}>
                Use a different email
              </button>
            </div>
          </section>
          {aside}
        </div>
      </div>
    );
  }

  return (
    <div className="auth">
      <div className="auth__shell">
        <section className="auth__panel" aria-labelledby="auth-title">
          <p className="auth__eyebrow">Account</p>
          <h1 id="auth-title">{isSignup ? 'Start a shelf.' : 'Welcome back.'}</h1>
          <p className="auth__lead">
            {isSignup
              ? 'One account keeps your lessons, attempts, and mastery in one place.'
              : 'Pick up where you left off — your lessons and attempts are waiting.'}
          </p>

          <div className="auth-switch" role="group" aria-label="Account mode">
            <button type="button" aria-pressed={!isSignup} onClick={() => switchMode('signin')}>
              Sign in
            </button>
            <button type="button" aria-pressed={isSignup} onClick={() => switchMode('signup')}>
              Create account
            </button>
          </div>

          {!configured && (
            <p className="auth-notice" role="status">
              Accounts need <code>VITE_SUPABASE_URL</code> and{' '}
              <code>VITE_SUPABASE_PUBLISHABLE_KEY</code>. Set both to sign in.
            </p>
          )}

          <form className="auth-form" onSubmit={submit} noValidate aria-busy={busy}>
            {error && (
              <div className="auth-alert" id="auth-error" role="alert" tabIndex={-1} ref={alertRef}>
                <AlertCircle size={16} aria-hidden="true" />
                <span>{error}</span>
              </div>
            )}

            <div className="auth-field">
              <label className="auth-field__label" htmlFor="auth-email">
                Email
              </label>
              <div className="auth-field__control">
                <input
                  id="auth-email"
                  type="email"
                  name="email"
                  value={email}
                  onChange={onEmailChange}
                  autoComplete="email"
                  inputMode="email"
                  autoCapitalize="none"
                  spellCheck={false}
                  placeholder="you@example.com"
                  aria-invalid={invalid === 'email' || undefined}
                  aria-describedby={error ? 'auth-error' : undefined}
                />
              </div>
            </div>

            <div className="auth-field">
              <div className="auth-field__top">
                <label className="auth-field__label" htmlFor="auth-password">
                  Password
                </label>
                {isSignup && <span className="auth-field__hint">6+ characters</span>}
              </div>
              <div className="auth-field__control">
                <input
                  id="auth-password"
                  type={showPassword ? 'text' : 'password'}
                  name="password"
                  value={password}
                  onChange={onPasswordChange}
                  autoComplete={isSignup ? 'new-password' : 'current-password'}
                  placeholder={isSignup ? 'At least 6 characters' : 'Your password'}
                  aria-invalid={invalid === 'password' || undefined}
                  aria-describedby={error ? 'auth-error' : undefined}
                />
                <button
                  type="button"
                  className="auth-field__reveal"
                  onClick={() => setShowPassword((v) => !v)}
                  aria-pressed={showPassword}
                  aria-label={showPassword ? 'Hide password' : 'Show password'}
                >
                  {showPassword ? (
                    <EyeOff size={18} aria-hidden="true" />
                  ) : (
                    <Eye size={18} aria-hidden="true" />
                  )}
                </button>
              </div>
            </div>

            {isSignup && (
              <label className="auth-consent" htmlFor="auth-terms">
                <input
                  id="auth-terms"
                  type="checkbox"
                  checked={agreed}
                  onChange={(e) => {
                    setAgreed(e.target.checked);
                    if (error) setError('');
                  }}
                />
                <span>
                  I am 13 or older and agree to the <Link to="/terms">Terms of Service</Link> and{' '}
                  <Link to="/privacy">Privacy Policy</Link>.
                </span>
              </label>
            )}

            <button className="auth-submit" type="submit" disabled={busy || lockedOut}>
              {busy && <Loader2 className="auth-spin" size={18} aria-hidden="true" />}
              {lockedOut
                ? `Try again in ${retryIn}s`
                : busy
                  ? isSignup
                    ? 'Creating account…'
                    : 'Signing in…'
                  : isSignup
                    ? 'Create account'
                    : 'Sign in'}
            </button>

            {isSignup && (
              <p className="auth__fineprint">
                You’ll get a confirmation email before your account is active.
              </p>
            )}
          </form>
        </section>
        {aside}
      </div>
    </div>
  );
}

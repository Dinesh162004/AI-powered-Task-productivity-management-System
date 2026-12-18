import { useState } from 'react';
import { CheckCircle2, CheckSquare, Loader2, Sparkles } from 'lucide-react';
import { useAuth } from '../../context/AuthContext.jsx';

export default function AuthPage() {
  const { login, register } = useAuth();
  const [mode, setMode] = useState('login');
  const [form, setForm] = useState({ name: '', email: '', password: '' });
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');

  const handleModeSwitch = (nextMode) => {
    setMode(nextMode);
    setError('');
  };

  const handleChange = (e) => {
    setForm((prev) => ({ ...prev, [e.target.name]: e.target.value }));
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');

    if (mode === 'register' && form.name.trim().length < 2) {
      setError('Please enter your full name (at least 2 characters).');
      return;
    }
    if (!form.email.trim()) {
      setError('Please enter a valid email address.');
      return;
    }
    if (form.password.length < 6) {
      setError('Password must be at least 6 characters.');
      return;
    }

    setSubmitting(true);
    try {
      if (mode === 'login') {
        await login({ email: form.email.trim(), password: form.password });
      } else {
        await register({
          name: form.name.trim(),
          email: form.email.trim(),
          password: form.password,
        });
      }
    } catch (err) {
      setError(err.message || 'Authentication failed. Please try again.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="auth-page">
      <div className="auth-shell">
        <section className="auth-hero">
          <div>
            <div style={{ display: 'flex', alignItems: 'center', gap: '0.6rem', fontWeight: 700 }}>
              <CheckSquare size={22} />
              <span>TaskFlow AI</span>
            </div>
            <h1>Organize smarter. Ship faster with AI.</h1>
            <p>
              A full-stack productivity workspace to prioritize daily work, track deadlines, and break big goals into actionable steps.
            </p>
          </div>

          <ul className="auth-feature-list">
            <li>
              <Sparkles size={16} />
              AI-generated task descriptions & step breakdowns
            </li>
            <li>
              <CheckCircle2 size={16} />
              Real-time search, filtering, sorting & progress stats
            </li>
            <li>
              <CheckCircle2 size={16} />
              Secure personal workspace protected with JWT auth
            </li>
          </ul>
        </section>

        <section className="auth-form-panel">
          <div className="auth-tabs" role="tablist">
            <button
              type="button"
              role="tab"
              aria-selected={mode === 'login'}
              className={`auth-tab ${mode === 'login' ? 'active' : ''}`}
              onClick={() => handleModeSwitch('login')}
            >
              Sign In
            </button>
            <button
              type="button"
              role="tab"
              aria-selected={mode === 'register'}
              className={`auth-tab ${mode === 'register' ? 'active' : ''}`}
              onClick={() => handleModeSwitch('register')}
            >
              Create Account
            </button>
          </div>

          <div>
            <h2 style={{ margin: '0 0 0.25rem', fontSize: '1.3rem' }}>
              {mode === 'login' ? 'Welcome back' : 'Get started'}
            </h2>
            <p style={{ margin: 0, color: 'var(--text-muted)', fontSize: '0.88rem' }}>
              {mode === 'login'
                ? 'Sign in to access your personal tasks and AI insights.'
                : 'Create your account to start managing tasks efficiently.'}
            </p>
          </div>

          {error && (
            <div className="alert alert-error" role="alert">
              <span>{error}</span>
            </div>
          )}

          <form onSubmit={handleSubmit} style={{ display: 'flex', flexDirection: 'column', gap: '0.9rem' }}>
            {mode === 'register' && (
              <div className="form-group">
                <label className="form-label" htmlFor="auth-name">
                  Full Name
                </label>
                <input
                  id="auth-name"
                  name="name"
                  type="text"
                  className="form-control"
                  placeholder="Alex Rivera"
                  value={form.name}
                  onChange={handleChange}
                  required
                  minLength={2}
                />
              </div>
            )}

            <div className="form-group">
              <label className="form-label" htmlFor="auth-email">
                Email Address
              </label>
              <input
                id="auth-email"
                name="email"
                type="email"
                className="form-control"
                placeholder="you@example.com"
                value={form.email}
                onChange={handleChange}
                required
              />
            </div>

            <div className="form-group">
              <label className="form-label" htmlFor="auth-password">
                Password
              </label>
              <input
                id="auth-password"
                name="password"
                type="password"
                className="form-control"
                placeholder="Minimum 6 characters"
                value={form.password}
                onChange={handleChange}
                required
                minLength={6}
              />
            </div>

            <button type="submit" className="btn btn-primary" disabled={submitting} style={{ marginTop: '0.35rem' }}>
              {submitting && <Loader2 size={16} className="spin" />}
              {mode === 'login' ? 'Sign In' : 'Create Account'}
            </button>
          </form>
        </section>
      </div>
    </div>
  );
}


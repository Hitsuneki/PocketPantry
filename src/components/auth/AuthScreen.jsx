import { useState } from 'react';
import { Eye, EyeOff, LockKeyhole, LogIn, Sparkles, UserPlus } from 'lucide-react';
import { api } from '../../services/api';
import GameIcon from '../assets/GameIcon';
import CozySlidingTabs from '../ui/CozySlidingTabs';

const AUTH_TABS = [
  { id: 'login', label: 'Sign In', icon: LogIn },
  { id: 'register', label: 'Open New Café', icon: UserPlus },
];

export default function AuthScreen({ onAuthenticated }) {
  const [mode, setMode] = useState('login');
  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [form, setForm] = useState({
    username: '',
    email: '',
    cafeName: '',
    password: '',
  });

  const update = (key) => (event) => {
    setForm((current) => ({ ...current, [key]: event.target.value }));
    setError('');
  };

  const submit = async (event) => {
    event?.preventDefault();
    setError('');
    if (mode === 'register' && (!form.username || !form.email || !form.cafeName || form.password.length < 8)) {
      setError('Complete every field; passwords must contain at least 8 characters.');
      return;
    }
    if (mode === 'login' && (!form.username || !form.password)) {
      setError('Enter both your username and password.');
      return;
    }
    setLoading(true);
    try {
      const path = mode === 'login' ? '/auth/login.php' : '/auth/register.php';
      await api.post(path, form);
      onAuthenticated();
    } catch (caught) {
      setError(caught.message || 'Could not sign in.');
    } finally {
      setLoading(false);
    }
  };

  const demoLogin = () => {
    setMode('login');
    const demo = { username: 'baker_pip', email: '', cafeName: '', password: 'password123' };
    setForm(demo);
    setLoading(true);
    setError('');
    api.post('/auth/login.php', demo)
      .then(() => onAuthenticated())
      .catch((caught) => setError(caught.message || 'Could not sign in. Run seed_demo.php first.'))
      .finally(() => setLoading(false));
  };

  return (
    <main className="fixed inset-0 z-[100] flex h-screen w-screen items-center justify-center overflow-hidden bg-cozy-stars p-4">
      <section className="cozy-sheet w-full max-w-md animate-pop-in p-6 sm:p-8">
        <header className="text-center">
          <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-full bg-honey-soft text-3xl ring-4 ring-cream-light">
            <GameIcon name="effect-pie-mark" className="h-10 w-10" />
          </div>
          <h1 className="mt-3 font-display text-3xl font-bold text-espresso">Pocket Pantry</h1>
          <p className="mt-1 text-sm font-bold text-taupe">Welcome back to the woodland café</p>
        </header>

        <div className="mt-5">
          <CozySlidingTabs
            tabs={AUTH_TABS}
            value={mode}
            onChange={(nextMode) => {
              setMode(nextMode);
              setError('');
            }}
            variant="pill"
            size="sm"
            ariaLabel="Account mode"
          />
        </div>

        <form onSubmit={submit} className="mt-5 space-y-3">
          {mode === 'register' && (
            <>
              <input
                value={form.cafeName}
                onChange={update('cafeName')}
                placeholder="Café Name"
                aria-label="Café Name"
                className="cozy-input py-2.5 text-sm"
              />
              <input
                value={form.email}
                onChange={update('email')}
                type="email"
                placeholder="Email"
                aria-label="Email"
                className="cozy-input py-2.5 text-sm"
              />
            </>
          )}
          <input
            value={form.username}
            onChange={update('username')}
            autoComplete="username"
            placeholder="Username"
            aria-label="Username"
            className="cozy-input py-2.5 text-sm"
          />
          <div>
            <div className="relative">
              <LockKeyhole className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-taupe" />
              <input
                value={form.password}
                onChange={update('password')}
                type={showPassword ? 'text' : 'password'}
                autoComplete={mode === 'login' ? 'current-password' : 'new-password'}
                placeholder="Password"
                aria-label="Password"
                className="cozy-input py-2.5 pl-10 pr-11 text-sm"
              />
              <button
                type="button"
                onClick={() => setShowPassword((shown) => !shown)}
                aria-label={showPassword ? 'Hide password' : 'Show password'}
                title={showPassword ? 'Hide password' : 'Show password'}
                className="absolute right-1.5 top-1/2 flex h-8 w-8 -translate-y-1/2 items-center justify-center rounded-full text-taupe transition hover:bg-slot hover:text-espresso"
              >
                {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
              </button>
            </div>
            {mode === 'register' && (
              <p className="mt-1.5 pl-3 text-[11px] font-semibold text-taupe">
                Use at least 8 characters for your café password.
              </p>
            )}
          </div>

          {error && (
            <div
              role="alert"
              className="rounded-2xl bg-coral-soft px-4 py-2.5 text-xs font-extrabold text-espresso"
            >
              {error}
            </div>
          )}

          <button
            type="submit"
            disabled={loading}
            className="cozy-pill cozy-pill-dark w-full py-3.5 text-sm disabled:cursor-wait"
          >
            {loading ? 'Opening the café...' : mode === 'login' ? 'Sign In' : 'Open New Café'}
          </button>
        </form>

        <div className="cozy-ruled my-4" />

        <button
          type="button"
          onClick={demoLogin}
          disabled={loading}
          className="cozy-pill cozy-pill-soft w-full py-2.5 text-xs"
        >
          <Sparkles className="h-3.5 w-3.5 text-amber-ink" />
          Quick Demo Login (baker_pip)
        </button>
      </section>
    </main>
  );
}

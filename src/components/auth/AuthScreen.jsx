import { useState } from 'react';
import { Eye, EyeOff, LockKeyhole, LogIn, Mail, UserPlus } from 'lucide-react';
import { signInWithEmail, signUpAccount } from '../../services/gameApi';
import { isSupabaseConfigured } from '../../services/supabaseClient';
import {
  validateCafeName,
  validateEmail,
  validatePassword,
  validateUsername,
} from '../../utils/validation';
import GameIcon from '../assets/GameIcon';
import CozySlidingTabs from '../ui/CozySlidingTabs';

const AUTH_TABS = [
  { id: 'login', label: 'Sign In', icon: LogIn },
  { id: 'register', label: 'Open New Café', icon: UserPlus },
];

export default function AuthScreen({ onAuthenticated, onPlayAsGuest }) {
  const [mode, setMode] = useState('login');
  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');
  const [form, setForm] = useState({
    username: '',
    email: '',
    cafeName: '',
    password: '',
  });

  const update = (key) => (event) => {
    setForm((current) => ({ ...current, [key]: event.target.value }));
    setError('');
    setNotice('');
  };

  const submit = async (event) => {
    event?.preventDefault();
    setError('');
    setNotice('');

    if (!isSupabaseConfigured) {
      setError(
        'Supabase is not configured yet. Add VITE_SUPABASE_URL and VITE_SUPABASE_ANON_KEY to your .env file.'
      );
      return;
    }

    const emailCheck = validateEmail(form.email);
    if (!emailCheck.valid) {
      setError(emailCheck.error);
      return;
    }

    if (mode === 'register') {
      const cafeCheck = validateCafeName(form.cafeName);
      if (!cafeCheck.valid) {
        setError(cafeCheck.error);
        return;
      }
      const userCheck = validateUsername(form.username);
      if (!userCheck.valid) {
        setError(userCheck.error);
        return;
      }
    }

    const passwordCheck = validatePassword(form.password, { isSignup: mode === 'register' });
    if (!passwordCheck.valid) {
      setError(passwordCheck.error);
      return;
    }

    setLoading(true);
    try {
      if (mode === 'login') {
        await signInWithEmail({ email: emailCheck.value, password: form.password });
        onAuthenticated();
      } else {
        const cafeCheck = validateCafeName(form.cafeName);
        const userCheck = validateUsername(form.username);
        const result = await signUpAccount({
          email: emailCheck.value,
          password: form.password,
          username: userCheck.value,
          cafeName: cafeCheck.value,
        });
        if (result.needsEmailConfirmation) {
          setNotice(
            'Your café account was created! Check your email to confirm your address, then sign in.'
          );
          setMode('login');
        } else {
          onAuthenticated();
        }
      }
    } catch (caught) {
      setError(caught.message || 'Could not sign in.');
    } finally {
      setLoading(false);
    }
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
              setNotice('');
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
                maxLength={60}
                placeholder="Café Name"
                aria-label="Café Name"
                className="cozy-input py-2.5 text-sm"
              />
              <input
                value={form.username}
                onChange={update('username')}
                maxLength={30}
                autoComplete="username"
                placeholder="Username"
                aria-label="Username"
                className="cozy-input py-2.5 text-sm"
              />
            </>
          )}
          <div className="relative">
            <Mail className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-taupe" />
            <input
              value={form.email}
              onChange={update('email')}
              type="email"
              maxLength={120}
              autoComplete="email"
              placeholder="Email"
              aria-label="Email"
              className="cozy-input py-2.5 pl-10 text-sm"
            />
          </div>
          <div>
            <div className="relative">
              <LockKeyhole className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-taupe" />
              <input
                value={form.password}
                onChange={update('password')}
                maxLength={128}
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
                Use 8–128 characters with at least one letter and one number.
              </p>
            )}
          </div>

          {notice && (
            <div
              role="status"
              className="rounded-2xl bg-sage-soft px-4 py-2.5 text-xs font-extrabold text-espresso"
            >
              {notice}
            </div>
          )}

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

          {onPlayAsGuest && (
            <>
              <div className="flex items-center gap-3 pt-1" aria-hidden="true">
                <span className="h-px flex-1 bg-taupe/30" />
                <span className="text-[11px] font-extrabold uppercase tracking-wide text-taupe">or</span>
                <span className="h-px flex-1 bg-taupe/30" />
              </div>
              <button
                type="button"
                onClick={onPlayAsGuest}
                className="cozy-pill cozy-pill-soft w-full py-3 text-sm"
              >
                Play as Guest
              </button>
              <p className="text-center text-[11px] font-semibold text-taupe">
                No account needed — guest progress is saved only in this browser.
              </p>
            </>
          )}
        </form>
      </section>
    </main>
  );
}

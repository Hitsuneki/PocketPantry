import { useState } from 'react';
import { Eye, EyeOff, LockKeyhole, LogIn, UserPlus } from 'lucide-react';
import { api } from '../../services/api';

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
    <main className="fixed inset-0 z-[100] flex h-screen w-screen items-center justify-center overflow-hidden bg-[radial-gradient(circle_at_top,#FDE68A_0%,#F3EAD8_48%,#DCCDAA_100%)] p-4">
      <section className="w-full max-w-md rounded-3xl border-2 border-b-8 border-[#4A3525] bg-[#FFFBEB] p-5 shadow-2xl sm:p-7">
        <header className="text-center">
          <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl border-2 border-[#4A3525] bg-[#D99B52] text-3xl shadow-sm">
            🥧
          </div>
          <h1 className="mt-3 font-display text-3xl font-extrabold text-[#4A3525]">Pocket Pantry</h1>
          <p className="mt-1 text-sm font-bold text-[#4F6D4E]">Welcome back to the woodland café</p>
        </header>

        <div className="mt-5 grid grid-cols-2 rounded-2xl border-2 border-[#4A3525]/30 bg-[#F3EAD8] p-1">
          {[
            ['login', 'Sign In', LogIn],
            ['register', 'Open New Café', UserPlus],
          ].map(([key, label, Icon]) => (
            <button
              key={key}
              type="button"
              onClick={() => { setMode(key); setError(''); }}
              className={`flex cursor-pointer items-center justify-center gap-1.5 rounded-xl px-3 py-2 text-xs font-extrabold transition ${
                mode === key
                  ? 'border-2 border-[#4A3525] bg-[#4F6D4E] text-white'
                  : 'text-[#4A3525] hover:bg-[#FFFBEB]'
              }`}
            >
              <Icon className="h-4 w-4" /> {label}
            </button>
          ))}
        </div>

        <form onSubmit={submit} className="mt-5 space-y-3">
          {mode === 'register' && (
            <>
              <input value={form.cafeName} onChange={update('cafeName')} placeholder="Café Name" className="w-full rounded-xl border-2 border-[#4A3525]/40 bg-white px-3 py-2.5 text-sm font-bold outline-none focus:border-[#4F6D4E]" />
              <input value={form.email} onChange={update('email')} type="email" placeholder="Email" className="w-full rounded-xl border-2 border-[#4A3525]/40 bg-white px-3 py-2.5 text-sm font-bold outline-none focus:border-[#4F6D4E]" />
            </>
          )}
          <input value={form.username} onChange={update('username')} autoComplete="username" placeholder="Username" className="w-full rounded-xl border-2 border-[#4A3525]/40 bg-white px-3 py-2.5 text-sm font-bold outline-none focus:border-[#4F6D4E]" />
          <div className="relative">
            <LockKeyhole className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[#4A3525]/60" />
            <input value={form.password} onChange={update('password')} type={showPassword ? 'text' : 'password'} autoComplete={mode === 'login' ? 'current-password' : 'new-password'} placeholder="Password" className="w-full rounded-xl border-2 border-[#4A3525]/40 bg-white py-2.5 pl-9 pr-10 text-sm font-bold outline-none focus:border-[#4F6D4E]" />
            <button type="button" onClick={() => setShowPassword((shown) => !shown)} className="absolute right-3 top-1/2 -translate-y-1/2 text-[#4A3525]/60" aria-label="Toggle password">
              {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
            </button>
          </div>

          {error && (
            <div role="alert" className="rounded-xl border-2 border-[#C86D51] bg-[#FEE2E2] px-3 py-2 text-xs font-extrabold text-rose-800">
              {error}
            </div>
          )}

          <button type="submit" disabled={loading} className="w-full cursor-pointer rounded-2xl border-2 border-b-4 border-[#4A3525] bg-[#8EA276] px-4 py-3 text-sm font-extrabold text-white transition hover:bg-[#4F6D4E] disabled:cursor-wait disabled:opacity-60">
            {loading ? 'Opening the café...' : mode === 'login' ? 'Sign In' : 'Open New Café'}
          </button>
        </form>

        <button type="button" onClick={demoLogin} className="mt-3 w-full cursor-pointer rounded-xl border-2 border-[#4A3525]/40 bg-[#F3EAD8] px-3 py-2 text-xs font-extrabold text-[#4A3525] hover:bg-[#FDE68A]">
          Quick Demo Login (baker_pip)
        </button>
      </section>
    </main>
  );
}

import { useState } from 'react';
import {
  CheckCircle2,
  Layers,
  Lock,
  Mail,
  ShieldCheck,
  Sparkles,
  User,
  Zap,
  ArrowRight,
} from 'lucide-react';

export function AuthScreen({ onAuthenticated, darkMode }) {
  const [mode, setMode] = useState('login');
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  async function handleSubmit(e) {
    e.preventDefault();
    setError('');
    setLoading(true);
    try {
      await onAuthenticated(mode, { name, email, password });
    } catch (err) {
      setError(err.message || 'Authentication failed');
    } finally {
      setLoading(false);
    }
  }

  async function handleDemo() {
    setError('');
    setLoading(true);
    try {
      await onAuthenticated('demo', {});
    } catch (err) {
      setError(err.message || 'Unable to start demo workspace');
    } finally {
      setLoading(false);
    }
  }

  return (
    <div
      className={`min-h-screen relative overflow-hidden flex items-center justify-center p-4 sm:p-6 ${
        darkMode ? 'bg-[#07090f] text-slate-100' : 'bg-[#f6f7fb] text-slate-900'
      }`}
    >
      {/* Ambient aurora blobs */}
      <div className="pointer-events-none fixed inset-0 overflow-hidden">
        <div className="absolute -top-40 -left-32 h-96 w-96 rounded-full bg-indigo-600/25 blur-3xl" />
        <div className="absolute top-1/3 -right-32 h-[28rem] w-[28rem] rounded-full bg-violet-600/20 blur-3xl" />
        <div className="absolute -bottom-32 left-1/3 h-80 w-80 rounded-full bg-cyan-500/15 blur-3xl" />
      </div>

      <div className="relative z-10 w-full max-w-5xl grid lg:grid-cols-12 gap-5 sm:gap-6 items-stretch">
        {/* Left brand showcase (appears below form on mobile) */}
        <div
          className={`order-2 lg:order-1 lg:col-span-6 rounded-3xl p-6 sm:p-10 flex flex-col justify-between border backdrop-blur-xl ${
            darkMode
              ? 'bg-gradient-to-br from-slate-900/90 via-slate-900/75 to-indigo-950/60 border-white/10 shadow-2xl shadow-indigo-950/30'
              : 'bg-gradient-to-br from-white via-indigo-50/60 to-violet-50/70 border-slate-200/80 shadow-xl'
          }`}
        >
          <div>
            <div className="inline-flex items-center gap-2.5 px-3.5 py-1.5 rounded-full bg-indigo-500/15 border border-indigo-500/30 text-indigo-400 text-xs font-semibold tracking-wide mb-8">
              <Sparkles className="w-3.5 h-3.5" />
              REAL-TIME TASK WORKSPACE
            </div>

            <div className="flex items-center gap-3 mb-5">
              <div className="w-11 h-11 rounded-2xl bg-gradient-to-br from-indigo-500 via-violet-500 to-cyan-400 flex items-center justify-center shadow-lg shadow-indigo-500/30">
                <Layers className="w-6 h-6 text-white" />
              </div>
              <span className="font-display text-2xl font-extrabold tracking-tight">
                TaskFlow
              </span>
            </div>

            <h1 className="font-display text-3xl sm:text-4xl font-extrabold leading-tight mb-4">
              Ship faster with{' '}
              <span className="bg-gradient-to-r from-indigo-400 via-violet-400 to-cyan-400 bg-clip-text text-transparent">
                live-synced
              </span>{' '}
              clarity.
            </h1>

            <p
              className={`text-sm sm:text-base leading-relaxed mb-8 ${
                darkMode ? 'text-slate-400' : 'text-slate-600'
              }`}
            >
              Organize sprints on an interactive Kanban board, switch to rapid list view,
              filter by priority, and see every change update instantly across tabs via
              WebSockets.
            </p>
          </div>

          <div className="space-y-3.5">
            {[
              {
                icon: ShieldCheck,
                title: 'JWT & Ownership Authorization',
                desc: 'Secure per-user task isolation with httpOnly cookies.',
              },
              {
                icon: Zap,
                title: 'WebSocket Real-Time Sync',
                desc: 'Changes reflect immediately across every open session.',
              },
              {
                icon: CheckCircle2,
                title: 'Responsive Desktop & Mobile UI',
                desc: 'Drag-and-drop Kanban board plus one-tap mobile status controls.',
              },
            ].map((item) => {
              const Icon = item.icon;
              return (
                <div
                  key={item.title}
                  className={`flex items-start gap-3.5 p-3.5 rounded-2xl border ${
                    darkMode
                      ? 'bg-white/[0.03] border-white/[0.07]'
                      : 'bg-white/75 border-slate-200/80'
                  }`}
                >
                  <div className="w-9 h-9 rounded-xl bg-indigo-500/15 text-indigo-400 flex items-center justify-center shrink-0">
                    <Icon className="w-4 h-4" />
                  </div>
                  <div>
                    <div className="text-sm font-semibold">{item.title}</div>
                    <div
                      className={`text-xs mt-0.5 ${
                        darkMode ? 'text-slate-400' : 'text-slate-600'
                      }`}
                    >
                      {item.desc}
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        </div>

        {/* Right auth card (appears first on mobile) */}
        <div
          className={`order-1 lg:order-2 lg:col-span-6 rounded-3xl p-6 sm:p-10 border backdrop-blur-xl flex flex-col justify-center ${
            darkMode
              ? 'bg-slate-900/80 border-white/10 shadow-2xl'
              : 'bg-white/95 border-slate-200 shadow-xl'
          }`}
        >
          <div className="flex items-center justify-between mb-7">
            <div>
              <h2 className="font-display text-2xl font-bold">
                {mode === 'login' ? 'Welcome back' : 'Create your account'}
              </h2>
              <p
                className={`text-sm mt-1 ${
                  darkMode ? 'text-slate-400' : 'text-slate-500'
                }`}
              >
                {mode === 'login'
                  ? 'Sign in to access your real-time task board'
                  : 'Get started with your personal workspace in seconds'}
              </p>
            </div>
          </div>

          {/* Mode switcher */}
          <div
            className={`grid grid-cols-2 p-1 rounded-2xl mb-6 border ${
              darkMode
                ? 'bg-slate-950/70 border-white/10'
                : 'bg-slate-100 border-slate-200'
            }`}
          >
            <button
              type="button"
              onClick={() => {
                setMode('login');
                setError('');
              }}
              className={`py-2.5 text-sm font-semibold rounded-xl transition-all cursor-pointer ${
                mode === 'login'
                  ? 'bg-gradient-to-r from-indigo-500 to-violet-500 text-white shadow-md shadow-indigo-500/25'
                  : darkMode
                  ? 'text-slate-400 hover:text-slate-200'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              Sign In
            </button>
            <button
              type="button"
              onClick={() => {
                setMode('register');
                setError('');
              }}
              className={`py-2.5 text-sm font-semibold rounded-xl transition-all cursor-pointer ${
                mode === 'register'
                  ? 'bg-gradient-to-r from-indigo-500 to-violet-500 text-white shadow-md shadow-indigo-500/25'
                  : darkMode
                  ? 'text-slate-400 hover:text-slate-200'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              Create Account
            </button>
          </div>

          {error && (
            <div className="mb-5 px-4 py-3 rounded-xl bg-rose-500/15 border border-rose-500/30 text-rose-400 text-sm">
              {error}
            </div>
          )}

          <form onSubmit={handleSubmit} className="space-y-4">
            {mode === 'register' && (
              <div>
                <label className="block text-xs font-semibold uppercase tracking-wider mb-1.5 opacity-75">
                  Full Name
                </label>
                <div className="relative">
                  <User className="w-4 h-4 absolute left-3.5 top-1/2 -translate-y-1/2 opacity-45" />
                  <input
                    type="text"
                    required
                    minLength={2}
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    placeholder="Alex Mercer"
                    className={`w-full pl-10 pr-4 py-3 rounded-xl border text-base sm:text-sm outline-none transition focus:ring-2 focus:ring-indigo-500/50 ${
                      darkMode
                        ? 'bg-slate-950/70 border-white/10 text-white placeholder:text-slate-500'
                        : 'bg-slate-50 border-slate-200 text-slate-900 placeholder:text-slate-400'
                    }`}
                  />
                </div>
              </div>
            )}

            <div>
              <label className="block text-xs font-semibold uppercase tracking-wider mb-1.5 opacity-75">
                Email Address
              </label>
              <div className="relative">
                <Mail className="w-4 h-4 absolute left-3.5 top-1/2 -translate-y-1/2 opacity-45" />
                <input
                  type="email"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="you@company.com"
                  className={`w-full pl-10 pr-4 py-3 rounded-xl border text-base sm:text-sm outline-none transition focus:ring-2 focus:ring-indigo-500/50 ${
                    darkMode
                      ? 'bg-slate-950/70 border-white/10 text-white placeholder:text-slate-500'
                      : 'bg-slate-50 border-slate-200 text-slate-900 placeholder:text-slate-400'
                  }`}
                />
              </div>
            </div>

            <div>
              <label className="block text-xs font-semibold uppercase tracking-wider mb-1.5 opacity-75">
                Password
              </label>
              <div className="relative">
                <Lock className="w-4 h-4 absolute left-3.5 top-1/2 -translate-y-1/2 opacity-45" />
                <input
                  type="password"
                  required
                  minLength={6}
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="At least 6 characters"
                  className={`w-full pl-10 pr-4 py-3 rounded-xl border text-base sm:text-sm outline-none transition focus:ring-2 focus:ring-indigo-500/50 ${
                    darkMode
                      ? 'bg-slate-950/70 border-white/10 text-white placeholder:text-slate-500'
                      : 'bg-slate-50 border-slate-200 text-slate-900 placeholder:text-slate-400'
                  }`}
                />
              </div>
            </div>

            <button
              type="submit"
              disabled={loading}
              className="w-full py-3.5 px-5 rounded-xl bg-gradient-to-r from-indigo-500 via-violet-500 to-indigo-600 hover:brightness-110 text-white font-semibold text-sm shadow-lg shadow-indigo-500/25 flex items-center justify-center gap-2 transition disabled:opacity-60 cursor-pointer"
            >
              {loading
                ? 'Please wait...'
                : mode === 'login'
                ? 'Sign In to Workspace'
                : 'Create Account & Launch'}
              <ArrowRight className="w-4 h-4" />
            </button>
          </form>

          <div className="my-6 flex items-center gap-3">
            <div
              className={`h-px flex-1 ${darkMode ? 'bg-white/10' : 'bg-slate-200'}`}
            />
            <span className="text-xs uppercase tracking-wider opacity-50">or</span>
            <div
              className={`h-px flex-1 ${darkMode ? 'bg-white/10' : 'bg-slate-200'}`}
            />
          </div>

          <button
            type="button"
            disabled={loading}
            onClick={handleDemo}
            className={`w-full py-3 px-4 rounded-xl border text-sm font-semibold flex items-center justify-center gap-2 transition cursor-pointer ${
              darkMode
                ? 'bg-white/[0.04] hover:bg-white/[0.08] border-white/15 text-slate-200'
                : 'bg-slate-50 hover:bg-slate-100 border-slate-200 text-slate-800'
            }`}
          >
            <Sparkles className="w-4 h-4 text-indigo-400" />
            Try Instant Demo Workspace (Alex Mercer)
          </button>
        </div>
      </div>
    </div>
  );
}

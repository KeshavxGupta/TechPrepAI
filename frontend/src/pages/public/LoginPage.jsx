import React, { useEffect, useState } from 'react';
import { useAuth } from '../../context/AuthContext';
import { Link, useRouter } from '../../context/RouterContext';
import { useToast } from '../../context/ToastContext';

export default function LoginPage() {
  const { user, login, loading } = useAuth();
  const { navigate, search } = useRouter();
  const { showToast } = useToast();

  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPass, setShowPass] = useState(false);

  useEffect(() => {
    if (user) {
      navigate(user.role === 'admin' ? '/admin' : '/dashboard', { replace: true });
    }
  }, [user, navigate]);

  useEffect(() => {
    const params = new URLSearchParams(search || '');
    const prefill = params.get('email');
    if (prefill) setEmail(prefill);
  }, [search]);

  const handleSubmit = async (e) => {
    e.preventDefault();
    const res = await login(email, password);
    if (res.success && res.user) {
      showToast('Welcome back!', 'success');
      navigate(res.user.role === 'admin' ? '/admin' : '/dashboard');
    } else {
      showToast(res.message || 'Invalid credentials', 'error');
    }
  };

  return (
    <div className="min-h-screen flex items-center justify-center p-4 bg-surface-primary text-neutral-900 dark:text-neutral-100 bg-grid-pattern">
      <div className="w-full max-w-md rounded-2xl border border-neutral-200/80 dark:border-neutral-800/80 bg-surface-elevated subtle-glass shadow-2xl overflow-hidden text-left">
        <div className="h-1.5 w-full bg-gradient-to-r from-blue-600 via-sky-500 to-indigo-600 dark:from-blue-500 dark:via-sky-400 dark:to-indigo-500" />
        <div className="p-6 sm:p-8 space-y-6">
          <div className="flex items-start justify-between">
            <div className="space-y-1">
              <h1 className="text-xl font-extrabold tracking-tight text-neutral-900 dark:text-white flex items-center gap-2">
                <svg className="w-5 h-5 text-blue-500" fill="none" stroke="currentColor" strokeWidth="2.5" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" d="M16.5 10.5V6.75a4.5 4.5 0 10-9 0v3.75m-.75 11.25h10.5a2.25 2.25 0 002.25-2.25v-6.75a2.25 2.25 0 00-2.25-2.25H6.75a2.25 2.25 0 00-2.25 2.25v6.75a2.25 2.25 0 002.25 2.25z" />
                </svg>
                Welcome Back
              </h1>
              <p className="text-xs text-neutral-500 dark:text-neutral-400">
                Sign in to your student placement prep dashboard
              </p>
            </div>
            <Link
              to="/"
              className="px-2.5 py-1 rounded-lg border border-neutral-200 dark:border-neutral-800 text-xs text-neutral-500 hover:text-neutral-900 dark:hover:text-white transition-colors"
            >
              Home
            </Link>
          </div>

          <form onSubmit={handleSubmit} className="space-y-4 text-xs">
            <div className="space-y-1">
              <label className="block text-neutral-700 dark:text-neutral-300 font-semibold">Email Address</label>
              <input
                type="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="student@college.edu"
                className="w-full p-3 rounded-lg border border-neutral-300 dark:border-neutral-700 bg-surface-secondary text-neutral-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500 transition-all"
              />
            </div>

            <div className="space-y-1">
              <label className="block text-neutral-700 dark:text-neutral-300 font-semibold">Password</label>
              <div className="relative">
                <input
                  type={showPass ? 'text' : 'password'}
                  required
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="Enter your password"
                  className="w-full p-3 pr-10 rounded-lg border border-neutral-300 dark:border-neutral-700 bg-surface-secondary text-neutral-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500 transition-all"
                />
                <button
                  type="button"
                  onClick={() => setShowPass((p) => !p)}
                  className="absolute right-3 top-1/2 -translate-y-1/2 p-1 text-neutral-400 hover:text-neutral-600 dark:hover:text-neutral-200"
                  title="Toggle password visibility"
                >
                  <i className={`fas ${showPass ? 'fa-eye-slash' : 'fa-eye'} text-xs`} />
                </button>
              </div>
            </div>

            <button
              type="submit"
              disabled={loading}
              className="w-full py-3.5 mt-2 rounded-lg bg-neutral-900 text-white dark:bg-white dark:text-neutral-950 font-bold transition-all hover:bg-neutral-800 dark:hover:bg-neutral-100 shadow-sm tracking-wide disabled:opacity-60"
            >
              {loading ? 'Signing In...' : 'Sign In'}
            </button>
          </form>

          <div className="text-center text-xs text-neutral-500 pt-4 border-t border-neutral-200 dark:border-neutral-800">
            Don&apos;t have an account?{' '}
            <Link to="/signup" className="text-blue-500 font-semibold hover:underline">
              Sign up free
            </Link>
          </div>
        </div>
      </div>
    </div>
  );
}

import React, { useEffect, useState } from 'react';
import { Lock, Mail, ShieldCheck, UserPlus } from 'lucide-react';
import { api } from '../api/client';
import { useAuth } from '../context/AuthContext';

export function LoginPage() {
  const { needsSetup, setUser, setNeedsSetup } = useAuth();
  const [isSetupMode, setIsSetupMode] = useState(needsSetup);
  const [email, setEmail] = useState('');
  const [displayName, setDisplayName] = useState('Edulit Admin');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');

  useEffect(() => {
    setIsSetupMode(needsSetup);
  }, [needsSetup]);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError('');
    setNotice('');

    if (isSetupMode && password !== confirmPassword) {
      setError('Passwords do not match');
      return;
    }

    setSubmitting(true);
    try {
      if (isSetupMode) {
        const res = await api.setupAdmin({
          email: email.trim(),
          displayName: displayName.trim() || email.trim().split('@')[0],
          password,
        });
        setNeedsSetup(false);
        if (res.needsEmailConfirmation) {
          setNotice(
            'Admin account created! Check your inbox to confirm your email, then sign in below.'
          );
          setIsSetupMode(false);
          setPassword('');
          setConfirmPassword('');
        } else if (res.user) {
          setUser(res.user);
        }
      } else {
        const res = await api.login({ email: email.trim(), password });
        setUser(res.user);
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Authentication failed');
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div className="flex min-h-screen items-center justify-center bg-[#0B1120] bg-[radial-gradient(ellipse_at_top,_rgba(37,99,235,0.25),_transparent_55%)] px-4 py-12">
      <div className="animate-modal-pop w-full max-w-md rounded-2xl border border-slate-200/80 bg-white p-8 shadow-2xl">
        <div className="mb-6 flex items-center gap-3">
          <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-gradient-to-br from-blue-600 to-indigo-600 text-white shadow-md shadow-blue-600/25">
            {isSetupMode ? (
              <UserPlus className="h-5 w-5" />
            ) : (
              <ShieldCheck className="h-5 w-5" />
            )}
          </div>
          <div>
            <h1 className="text-xl font-extrabold tracking-tight text-slate-900">
              {isSetupMode ? 'Create Edulit Admin' : 'Edulit Admin Portal'}
            </h1>
            <p className="text-xs text-slate-500">
              {isSetupMode
                ? 'First-time Supabase admin setup for your fest fund & expense desk'
                : 'Sign in with your Supabase admin account to manage collections & expenses'}
            </p>
          </div>
        </div>

        <form onSubmit={handleSubmit} className="space-y-4">
          {notice && (
            <div className="rounded-lg bg-emerald-50 px-3.5 py-2.5 text-sm font-medium text-emerald-800 ring-1 ring-emerald-200">
              {notice}
            </div>
          )}
          {error && (
            <div className="rounded-lg bg-rose-50 px-3.5 py-2.5 text-sm font-medium text-rose-700 ring-1 ring-rose-200">
              {error}
            </div>
          )}

          <div>
            <label className="mb-1 block text-xs font-semibold text-slate-700">
              Admin Email
            </label>
            <div className="relative">
              <Mail className="pointer-events-none absolute left-3 top-3 h-4 w-4 text-slate-400" />
              <input
                type="email"
                required
                autoFocus
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="admin@example.com"
                className="w-full rounded-lg border border-slate-300 py-2.5 pl-9 pr-3.5 text-sm focus:border-blue-500 focus:outline-none focus:ring-2 focus:ring-blue-500/20"
              />
            </div>
          </div>

          {isSetupMode && (
            <div>
              <label className="mb-1 block text-xs font-semibold text-slate-700">
                Display Name
              </label>
              <input
                type="text"
                required
                value={displayName}
                onChange={(e) => setDisplayName(e.target.value)}
                placeholder="Edulit Treasurer"
                className="w-full rounded-lg border border-slate-300 px-3.5 py-2.5 text-sm focus:border-blue-500 focus:outline-none focus:ring-2 focus:ring-blue-500/20"
              />
            </div>
          )}

          <div>
            <label className="mb-1 block text-xs font-semibold text-slate-700">
              Password
            </label>
            <div className="relative">
              <Lock className="pointer-events-none absolute left-3 top-3 h-4 w-4 text-slate-400" />
              <input
                type="password"
                required
                minLength={6}
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder={
                  isSetupMode
                    ? 'Choose a password (min 6 chars)'
                    : 'Enter password'
                }
                className="w-full rounded-lg border border-slate-300 py-2.5 pl-9 pr-3.5 text-sm focus:border-blue-500 focus:outline-none focus:ring-2 focus:ring-blue-500/20"
              />
            </div>
          </div>

          {isSetupMode && (
            <div>
              <label className="mb-1 block text-xs font-semibold text-slate-700">
                Confirm Password
              </label>
              <input
                type="password"
                required
                minLength={6}
                value={confirmPassword}
                onChange={(e) => setConfirmPassword(e.target.value)}
                placeholder="Re-enter password"
                className="w-full rounded-lg border border-slate-300 px-3.5 py-2.5 text-sm focus:border-blue-500 focus:outline-none focus:ring-2 focus:ring-blue-500/20"
              />
            </div>
          )}

          <button
            type="submit"
            disabled={submitting}
            className="w-full rounded-xl bg-blue-600 px-4 py-2.5 text-sm font-semibold text-white shadow-sm transition hover:bg-blue-700 disabled:opacity-50"
          >
            {submitting
              ? 'Please wait...'
              : isSetupMode
                ? 'Initialize Admin Portal'
                : 'Sign In to Portal'}
          </button>

          {needsSetup && (
            <div className="pt-1 text-center">
              <button
                type="button"
                onClick={() => {
                  setIsSetupMode((v) => !v);
                  setError('');
                }}
                className="text-xs font-medium text-blue-600 hover:text-blue-700"
              >
                {isSetupMode
                  ? 'Already have an account? Sign in instead'
                  : 'First-time setup? Create initial admin'}
              </button>
            </div>
          )}
        </form>
      </div>
    </div>
  );
}

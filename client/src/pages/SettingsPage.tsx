import React, { useState } from 'react';
import { Database, KeyRound, RotateCcw, Save, Trash2 } from 'lucide-react';
import { api } from '../api/client';
import { useAuth } from '../context/AuthContext';
import type { FestSettings } from '../types';

interface SettingsPageProps {
  settings: FestSettings;
  onRefresh: () => void;
}

export function SettingsPage({ settings, onRefresh }: SettingsPageProps) {
  const { user, setUser } = useAuth();
  const [festName, setFestName] = useState(settings.festName);
  const [defaultTarget, setDefaultTarget] = useState(
    String(settings.defaultTargetAmount)
  );
  const [displayName, setDisplayName] = useState(user?.displayName || '');
  const [currentPassword, setCurrentPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');

  const [msg, setMsg] = useState('');
  const [error, setError] = useState('');

  async function handleSaveSettings(e: React.FormEvent) {
    e.preventDefault();
    setMsg('');
    setError('');
    try {
      await api.updateSettings({
        festName: festName.trim(),
        defaultTargetAmount: Number(defaultTarget),
      });
      setMsg('Fest settings saved.');
      onRefresh();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to update settings');
    }
  }

  async function handleUpdateAccount(e: React.FormEvent) {
    e.preventDefault();
    setMsg('');
    setError('');
    try {
      const res = await api.updatePassword({
        currentPassword,
        newPassword: newPassword || undefined,
        displayName: displayName.trim() || undefined,
      });
      setUser(res.user);
      setCurrentPassword('');
      setNewPassword('');
      setMsg('Admin credentials updated.');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to update password');
    }
  }

  async function handleSeedSample() {
    setMsg('');
    setError('');
    try {
      await api.seedSampleData();
      setMsg('Sample Edulit batches, teams, students, payments, and expenses loaded.');
      onRefresh();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to seed sample data');
    }
  }

  async function handleClearData() {
    if (
      !window.confirm(
        'Are you sure? This permanently deletes all batches, teams, students, transactions, and expenses (your Admin login stays intact).'
      )
    ) {
      return;
    }
    setMsg('');
    setError('');
    try {
      await api.clearAllData();
      setMsg('All fest records cleared.');
      onRefresh();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to clear data');
    }
  }

  async function handleResetKeepStudents() {
    if (
      !window.confirm(
        'Reset collections and expenses? This permanently deletes all payment transactions and expenses while keeping all student profiles, batches, teams, and your Admin login intact.'
      )
    ) {
      return;
    }
    setMsg('');
    setError('');
    try {
      await api.resetKeepStudents();
      setMsg('All payments and expenses cleared. Student data kept intact.');
      onRefresh();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to reset records');
    }
  }

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-xl font-bold text-slate-900">
          Settings &amp; Admin Account
        </h1>
        <p className="text-xs text-slate-500">
          Configure fest defaults, update your Admin password, or manage sample data
        </p>
      </div>

      {msg && (
        <div className="rounded-xl bg-emerald-50 px-4 py-3 text-sm font-semibold text-emerald-800 ring-1 ring-emerald-200">
          {msg}
        </div>
      )}
      {error && (
        <div className="rounded-xl bg-rose-50 px-4 py-3 text-sm font-medium text-rose-700 ring-1 ring-rose-200">
          {error}
        </div>
      )}

      <div className="grid grid-cols-1 gap-6 xl:grid-cols-2">
        <form
          onSubmit={handleSaveSettings}
          className="space-y-4 rounded-2xl border border-slate-200 bg-white p-6 shadow-xs"
        >
          <h2 className="text-base font-bold text-slate-900">Fest Defaults</h2>
          <div>
            <label className="mb-1 block text-xs font-semibold text-slate-700">
              Fest / Portal Name
            </label>
            <input
              type="text"
              required
              value={festName}
              onChange={(e) => setFestName(e.target.value)}
              className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
            />
          </div>
          <div>
            <label className="mb-1 block text-xs font-semibold text-slate-700">
              Optional Global Fallback Target per Student (₹)
            </label>
            <input
              type="number"
              min="0"
              required
              value={defaultTarget}
              onChange={(e) => setDefaultTarget(e.target.value)}
              className="w-full rounded-lg border border-slate-300 px-3 py-2 font-mono-num text-sm"
            />
            <p className="mt-1 text-xs text-slate-500">
              Keep 0 to only apply targets fixed per Batch in Batches &amp; Teams.
            </p>
          </div>
          <button
            type="submit"
            className="inline-flex items-center gap-1.5 rounded-lg bg-blue-600 px-4 py-2 text-sm font-semibold text-white hover:bg-blue-700"
          >
            <Save className="h-4 w-4" />
            Save Defaults
          </button>
        </form>

        <form
          onSubmit={handleUpdateAccount}
          className="space-y-4 rounded-2xl border border-slate-200 bg-white p-6 shadow-xs"
        >
          <div className="flex items-center gap-2">
            <KeyRound className="h-4 w-4 text-blue-600" />
            <h2 className="text-base font-bold text-slate-900">
              Admin Account ({user?.email})
            </h2>
          </div>
          <div>
            <label className="mb-1 block text-xs font-semibold text-slate-700">
              Display Name
            </label>
            <input
              type="text"
              value={displayName}
              onChange={(e) => setDisplayName(e.target.value)}
              className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
            />
          </div>
          <div>
            <label className="mb-1 block text-xs font-semibold text-slate-700">
              Current Password
            </label>
            <input
              type="password"
              required
              value={currentPassword}
              onChange={(e) => setCurrentPassword(e.target.value)}
              className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
            />
          </div>
          <div>
            <label className="mb-1 block text-xs font-semibold text-slate-700">
              New Password (leave blank to keep current)
            </label>
            <input
              type="password"
              value={newPassword}
              onChange={(e) => setNewPassword(e.target.value)}
              className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
            />
          </div>
          <button
            type="submit"
            className="inline-flex items-center gap-1.5 rounded-lg bg-slate-900 px-4 py-2 text-sm font-semibold text-white hover:bg-slate-800"
          >
            Update Credentials
          </button>
        </form>
      </div>

      <div className="flex flex-wrap items-center justify-between gap-4 rounded-2xl border border-slate-200 bg-white p-6 shadow-xs">
        <div>
          <h2 className="text-base font-bold text-slate-900">
            Database Utilities
          </h2>
          <p className="text-xs text-slate-500">
            Load sample Edulit fest data for testing or reset all fest data before going live
          </p>
        </div>
        <div className="flex flex-wrap gap-2">
          <button
            type="button"
            onClick={handleSeedSample}
            className="inline-flex items-center gap-1.5 rounded-lg border border-blue-200 bg-blue-50 px-3.5 py-2 text-xs font-semibold text-blue-700 hover:bg-blue-100"
          >
            <Database className="h-3.5 w-3.5" />
            Load Sample Fest Data
          </button>
          <button
            type="button"
            onClick={handleResetKeepStudents}
            className="inline-flex items-center gap-1.5 rounded-lg border border-amber-200 bg-amber-50 px-3.5 py-2 text-xs font-semibold text-amber-800 hover:bg-amber-100"
          >
            <RotateCcw className="h-3.5 w-3.5" />
            Reset (Keep Students)
          </button>
          <button
            type="button"
            onClick={handleClearData}
            className="inline-flex items-center gap-1.5 rounded-lg border border-rose-200 bg-rose-50 px-3.5 py-2 text-xs font-semibold text-rose-700 hover:bg-rose-100"
          >
            <Trash2 className="h-3.5 w-3.5" />
            Clear All Records
          </button>
        </div>
      </div>
    </div>
  );
}

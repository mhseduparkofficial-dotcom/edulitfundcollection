import React, { useEffect, useState } from 'react';
import { Banknote, Smartphone, X } from 'lucide-react';
import { api } from '../api/client';
import type { ExpenseRecord, PaymentMode, TeamSummary } from '../types';

interface ExpenseModalProps {
  open: boolean;
  editingExpense: ExpenseRecord | null;
  categories: string[];
  teams: TeamSummary[];
  onClose: () => void;
  onSaved: () => void;
}

const DEFAULT_CATEGORIES = [
  'Stage & Sound',
  'Decor & Printing',
  'Food & Refreshments',
  'Prizes & Mementos',
  'Travel & Logistics',
  'Hospitality & Guests',
  'Misc',
];

export function ExpenseModal({
  open,
  editingExpense,
  categories,
  teams,
  onClose,
  onSaved,
}: ExpenseModalProps) {
  const catList = Array.from(new Set([...DEFAULT_CATEGORIES, ...categories]));
  const [title, setTitle] = useState('');
  const [category, setCategory] = useState(catList[0]);
  const [customCategory, setCustomCategory] = useState('');
  const [amount, setAmount] = useState('');
  const [mode, setMode] = useState<PaymentMode>('CASH');
  const [paidTo, setPaidTo] = useState('');
  const [upiRef, setUpiRef] = useState('');
  const [teamId, setTeamId] = useState<string>('');
  const [spentAt, setSpentAt] = useState('');
  const [notes, setNotes] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    if (!open) return;
    setError('');
    if (editingExpense) {
      setTitle(editingExpense.title);
      if (catList.includes(editingExpense.category)) {
        setCategory(editingExpense.category);
        setCustomCategory('');
      } else {
        setCategory('__CUSTOM__');
        setCustomCategory(editingExpense.category);
      }
      setAmount(String(editingExpense.amount));
      setMode(editingExpense.payment_mode);
      setPaidTo(editingExpense.paid_to || '');
      setUpiRef(editingExpense.upi_ref || '');
      setTeamId(editingExpense.team_id ? String(editingExpense.team_id) : '');
      setSpentAt(
        editingExpense.spent_at
          ? editingExpense.spent_at.slice(0, 10)
          : new Date().toISOString().slice(0, 10)
      );
      setNotes(editingExpense.notes || '');
    } else {
      setTitle('');
      setCategory(catList[0]);
      setCustomCategory('');
      setAmount('');
      setMode('CASH');
      setPaidTo('');
      setUpiRef('');
      setTeamId('');
      setSpentAt(new Date().toISOString().slice(0, 10));
      setNotes('');
    }
  }, [open, editingExpense]);

  if (!open) return null;

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    const numAmount = Number(amount);
    const resolvedCategory =
      category === '__CUSTOM__' ? customCategory.trim() : category;
    if (!title.trim()) {
      setError('Expense title is required');
      return;
    }
    if (!resolvedCategory) {
      setError('Please type a custom category name');
      return;
    }
    if (!Number.isFinite(numAmount) || numAmount <= 0) {
      setError('Enter a valid amount greater than 0');
      return;
    }

    setSubmitting(true);
    setError('');
    try {
      const payload = {
        title: title.trim(),
        category: resolvedCategory,
        amount: numAmount,
        paymentMode: mode,
        paidTo: paidTo.trim(),
        upiRef: mode === 'UPI' ? upiRef.trim() : '',
        teamId: teamId ? Number(teamId) : null,
        notes: notes.trim(),
        spentAt: spentAt ? new Date(`${spentAt}T12:00:00`).toISOString() : undefined,
      };
      if (editingExpense) {
        await api.updateExpense(editingExpense.id, payload);
      } else {
        await api.createExpense(payload);
      }
      onSaved();
      onClose();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to save expense');
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div className="animate-backdrop-fade fixed inset-0 z-50 flex items-end justify-center bg-slate-900/55 p-0 backdrop-blur-xs sm:items-center sm:p-4">
      <div className="animate-modal-pop max-h-[92dvh] w-full max-w-lg overflow-y-auto rounded-t-3xl border border-slate-200 bg-white shadow-2xl sm:rounded-2xl">
        <div className="flex items-center justify-between border-b border-slate-100 px-6 py-4">
          <div>
            <h2 className="text-lg font-bold text-slate-900">
              {editingExpense ? `Edit Expense (${editingExpense.expense_no})` : 'Add Fest Expense'}
            </h2>
            <p className="text-xs text-slate-500">
              Track outgoing Cash or UPI spend against fest funds
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-100 hover:text-slate-700"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="space-y-4 p-6">
          {error && (
            <div className="rounded-lg bg-rose-50 px-3.5 py-2.5 text-sm font-medium text-rose-700 ring-1 ring-rose-200">
              {error}
            </div>
          )}

          <div>
            <label className="mb-1 block text-xs font-semibold text-slate-700">
              Expense Title / Item
            </label>
            <input
              type="text"
              required
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="e.g. Main Stage Flex Banner, Sound Advance"
              className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-blue-500 focus:outline-none focus:ring-2 focus:ring-blue-500/20"
            />
          </div>

          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <div>
              <label className="mb-1 block text-xs font-semibold text-slate-700">
                Category
              </label>
              <select
                value={category}
                onChange={(e) => setCategory(e.target.value)}
                className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm focus:border-blue-500 focus:outline-none"
              >
                {catList.map((c) => (
                  <option key={c} value={c}>
                    {c}
                  </option>
                ))}
                <option value="__CUSTOM__">+ Custom category...</option>
              </select>
              {category === '__CUSTOM__' && (
                <input
                  type="text"
                  required
                  value={customCategory}
                  onChange={(e) => setCustomCategory(e.target.value)}
                  placeholder="Type custom category..."
                  className="mt-2 w-full rounded-lg border border-blue-300 px-3 py-2 text-sm focus:border-blue-500 focus:outline-none"
                />
              )}
            </div>
            <div>
              <label className="mb-1 block text-xs font-semibold text-slate-700">
                Amount (₹)
              </label>
              <input
                type="number"
                min="1"
                step="any"
                required
                value={amount}
                onChange={(e) => setAmount(e.target.value)}
                placeholder="0"
                className="w-full rounded-lg border border-slate-300 px-3 py-2 font-mono-num text-sm font-semibold focus:border-blue-500 focus:outline-none focus:ring-2 focus:ring-blue-500/20"
              />
            </div>
          </div>

          <div>
            <label className="mb-1.5 block text-xs font-semibold text-slate-700">
              Paid Via
            </label>
            <div className="grid grid-cols-2 gap-2.5">
              <button
                type="button"
                onClick={() => setMode('CASH')}
                className={`flex items-center justify-center gap-2 rounded-xl border px-3 py-2 text-sm font-semibold transition-all ${
                  mode === 'CASH'
                    ? 'border-emerald-600 bg-emerald-50 text-emerald-800 ring-2 ring-emerald-500/20'
                    : 'border-slate-200 bg-white text-slate-600 hover:bg-slate-50'
                }`}
              >
                <Banknote className="h-4 w-4" />
                Cash
              </button>
              <button
                type="button"
                onClick={() => setMode('UPI')}
                className={`flex items-center justify-center gap-2 rounded-xl border px-3 py-2 text-sm font-semibold transition-all ${
                  mode === 'UPI'
                    ? 'border-violet-600 bg-violet-50 text-violet-800 ring-2 ring-violet-500/20'
                    : 'border-slate-200 bg-white text-slate-600 hover:bg-slate-50'
                }`}
              >
                <Smartphone className="h-4 w-4" />
                UPI
              </button>
            </div>
          </div>

          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <div>
              <label className="mb-1 block text-xs font-semibold text-slate-700">
                Paid To (Vendor / Person)
              </label>
              <input
                type="text"
                value={paidTo}
                onChange={(e) => setPaidTo(e.target.value)}
                placeholder="e.g. PrintCraft Studio"
                className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-blue-500 focus:outline-none"
              />
            </div>
            <div>
              <label className="mb-1 block text-xs font-semibold text-slate-700">
                Team Attribution (optional)
              </label>
              <select
                value={teamId}
                onChange={(e) => setTeamId(e.target.value)}
                className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm focus:border-blue-500 focus:outline-none"
              >
                <option value="">General Fest Expense</option>
                {teams.map((t) => (
                  <option key={t.id} value={t.id}>
                    {t.name}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <div>
              <label className="mb-1 block text-xs font-semibold text-slate-700">
                Date
              </label>
              <input
                type="date"
                value={spentAt}
                onChange={(e) => setSpentAt(e.target.value)}
                className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-blue-500 focus:outline-none"
              />
            </div>
            {mode === 'UPI' ? (
              <div>
                <label className="mb-1 block text-xs font-semibold text-slate-700">
                  UPI Ref / UTR (optional)
                </label>
                <input
                  type="text"
                  value={upiRef}
                  onChange={(e) => setUpiRef(e.target.value)}
                  placeholder="UTR / Ref ID"
                  className="w-full rounded-lg border border-slate-300 px-3 py-2 font-mono-num text-sm focus:border-violet-500 focus:outline-none"
                />
              </div>
            ) : (
              <div>
                <label className="mb-1 block text-xs font-semibold text-slate-700">
                  Notes (optional)
                </label>
                <input
                  type="text"
                  value={notes}
                  onChange={(e) => setNotes(e.target.value)}
                  placeholder="Bill / remark"
                  className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-blue-500 focus:outline-none"
                />
              </div>
            )}
          </div>

          {mode === 'UPI' && (
            <div>
              <label className="mb-1 block text-xs font-semibold text-slate-700">
                Notes (optional)
              </label>
              <input
                type="text"
                value={notes}
                onChange={(e) => setNotes(e.target.value)}
                placeholder="Bill / remark"
                className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-blue-500 focus:outline-none"
              />
            </div>
          )}

          <div className="flex justify-end gap-2 border-t border-slate-100 pt-4">
            <button
              type="button"
              onClick={onClose}
              className="rounded-lg border border-slate-200 px-4 py-2 text-sm font-semibold text-slate-700 hover:bg-slate-50"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={submitting}
              className="rounded-lg bg-rose-600 px-5 py-2 text-sm font-semibold text-white hover:bg-rose-700 disabled:opacity-50"
            >
              {submitting
                ? 'Saving...'
                : editingExpense
                  ? 'Save Changes'
                  : 'Log Expense'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}

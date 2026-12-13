import React, { useEffect, useMemo, useState } from 'react';
import { Banknote, CheckCircle2, Search, Smartphone, X } from 'lucide-react';
import { api } from '../api/client';
import type { PaymentMode, StudentRecord, TransactionRecord } from '../types';
import { formatCurrency } from '../utils/format';

interface PaymentModalProps {
  open: boolean;
  initialStudent: StudentRecord | null;
  students: StudentRecord[];
  defaultCollector: string;
  onClose: () => void;
  onSaved: () => void;
}

export function PaymentModal({
  open,
  initialStudent,
  students,
  defaultCollector,
  onClose,
  onSaved,
}: PaymentModalProps) {
  const [search, setSearch] = useState('');
  const [selectedId, setSelectedId] = useState<number | null>(null);
  const [amount, setAmount] = useState('');
  const [mode, setMode] = useState<PaymentMode>('CASH');
  const [upiRef, setUpiRef] = useState('');
  const [collectedBy, setCollectedBy] = useState(defaultCollector);
  const [notes, setNotes] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');
  const [receipt, setReceipt] = useState<TransactionRecord | null>(null);

  useEffect(() => {
    if (!open) return;
    setError('');
    setReceipt(null);
    setUpiRef('');
    setNotes('');
    setCollectedBy(defaultCollector);
    if (initialStudent) {
      setSelectedId(initialStudent.id);
      setAmount(
        initialStudent.balance > 0 ? String(initialStudent.balance) : ''
      );
      setSearch('');
    } else {
      setSelectedId(null);
      setAmount('');
      setSearch('');
    }
  }, [open, initialStudent, defaultCollector]);

  const selectedStudent = useMemo(
    () => students.find((s) => s.id === selectedId) || initialStudent || null,
    [students, selectedId, initialStudent]
  );

  const filteredStudents = useMemo(() => {
    const q = search.trim().toLowerCase();
    if (!q) return students.slice(0, 8);
    return students
      .filter(
        (s) =>
          s.name.toLowerCase().includes(q) ||
          (s.roll_no || '').toLowerCase().includes(q) ||
          s.batch_name.toLowerCase().includes(q) ||
          s.team_name.toLowerCase().includes(q)
      )
      .slice(0, 10);
  }, [students, search]);

  if (!open) return null;

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!selectedStudent) {
      setError('Please select a student');
      return;
    }
    const numAmount = Number(amount);
    if (!Number.isFinite(numAmount) || numAmount <= 0) {
      setError('Enter a valid amount greater than 0');
      return;
    }

    setSubmitting(true);
    setError('');
    try {
      const res = await api.createTransaction({
        studentId: selectedStudent.id,
        amount: numAmount,
        paymentMode: mode,
        upiRef: mode === 'UPI' ? upiRef : '',
        collectedBy,
        notes,
      });
      setReceipt(res.transaction);
      onSaved();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to record payment');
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
              {receipt ? 'Payment Recorded' : 'Record Cash / UPI Payment'}
            </h2>
            <p className="text-xs text-slate-500">
              {receipt
                ? 'Receipt generated and student ledger updated'
                : 'Add a fest fund entry to a student account'}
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

        {receipt ? (
          <div className="space-y-4 p-6">
            <div className="flex items-center gap-3 rounded-xl bg-emerald-50 p-4 text-emerald-900 ring-1 ring-emerald-200">
              <CheckCircle2 className="h-6 w-6 shrink-0 text-emerald-600" />
              <div>
                <div className="text-sm font-bold">
                  Receipt {receipt.receipt_no} saved
                </div>
                <div className="text-xs text-emerald-700">
                  {receipt.student_name} ({receipt.batch_name} · {receipt.team_name})
                </div>
              </div>
              <div className="ml-auto font-mono-num text-lg font-bold text-emerald-700">
                {formatCurrency(receipt.amount)}
              </div>
            </div>

            <div className="grid grid-cols-2 gap-3 rounded-xl bg-slate-50 p-4 text-xs">
              <div>
                <span className="text-slate-500">Mode</span>
                <div className="mt-0.5 font-semibold text-slate-900">
                  {receipt.payment_mode}
                </div>
              </div>
              <div>
                <span className="text-slate-500">Collected By</span>
                <div className="mt-0.5 font-semibold text-slate-900">
                  {receipt.collected_by || 'Admin'}
                </div>
              </div>
              {receipt.upi_ref && (
                <div className="col-span-2">
                  <span className="text-slate-500">UPI Reference</span>
                  <div className="mt-0.5 font-mono-num font-semibold text-slate-900">
                    {receipt.upi_ref}
                  </div>
                </div>
              )}
            </div>

            <div className="flex justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={() => {
                  setReceipt(null);
                  setSelectedId(null);
                  setAmount('');
                  setUpiRef('');
                  setNotes('');
                }}
                className="rounded-lg border border-slate-200 px-4 py-2 text-sm font-semibold text-slate-700 hover:bg-slate-50"
              >
                Add Another
              </button>
              <button
                type="button"
                onClick={onClose}
                className="rounded-lg bg-blue-600 px-4 py-2 text-sm font-semibold text-white hover:bg-blue-700"
              >
                Done
              </button>
            </div>
          </div>
        ) : (
          <form onSubmit={handleSubmit} className="space-y-4 p-6">
            {error && (
              <div className="rounded-lg bg-rose-50 px-3.5 py-2.5 text-sm font-medium text-rose-700 ring-1 ring-rose-200">
                {error}
              </div>
            )}

            {!selectedStudent ? (
              <div className="space-y-2">
                <label className="block text-xs font-semibold text-slate-700">
                  Select Student
                </label>
                <div className="relative">
                  <Search className="pointer-events-none absolute left-3 top-2.5 h-4 w-4 text-slate-400" />
                  <input
                    type="text"
                    value={search}
                    onChange={(e) => setSearch(e.target.value)}
                    placeholder="Search by name, roll no, batch, or team..."
                    className="w-full rounded-lg border border-slate-300 py-2 pl-9 pr-3 text-sm focus:border-blue-500 focus:outline-none focus:ring-2 focus:ring-blue-500/20"
                  />
                </div>
                <div className="max-h-44 divide-y divide-slate-100 overflow-y-auto rounded-lg border border-slate-200">
                  {filteredStudents.length === 0 ? (
                    <div className="p-3 text-center text-xs text-slate-500">
                      No matching students found
                    </div>
                  ) : (
                    filteredStudents.map((s) => (
                      <button
                        key={s.id}
                        type="button"
                        onClick={() => {
                          setSelectedId(s.id);
                          setAmount(s.balance > 0 ? String(s.balance) : '');
                        }}
                        className="flex w-full items-center justify-between px-3 py-2 text-left hover:bg-blue-50"
                      >
                        <div>
                          <div className="text-sm font-semibold text-slate-900">
                            {s.name}{' '}
                            {s.roll_no && (
                              <span className="font-mono-num text-xs font-normal text-slate-500">
                                ({s.roll_no})
                              </span>
                            )}
                          </div>
                          <div className="text-xs text-slate-500">
                            {s.batch_name} · {s.team_name}
                          </div>
                        </div>
                        <div className="text-right font-mono-num text-xs">
                          <div className="font-semibold text-slate-800">
                            Bal: {formatCurrency(s.balance)}
                          </div>
                          <div className="text-slate-500">
                            Paid: {formatCurrency(s.total_paid)}
                          </div>
                        </div>
                      </button>
                    ))
                  )}
                </div>
              </div>
            ) : (
              <div className="flex items-center justify-between rounded-xl bg-slate-50 p-3.5 ring-1 ring-slate-200">
                <div>
                  <div className="text-sm font-bold text-slate-900">
                    {selectedStudent.name}{' '}
                    {selectedStudent.roll_no && (
                      <span className="font-mono-num text-xs font-medium text-slate-500">
                        ({selectedStudent.roll_no})
                      </span>
                    )}
                  </div>
                  <div className="text-xs text-slate-600">
                    {selectedStudent.batch_name} · {selectedStudent.team_name}
                  </div>
                  <div className="mt-1 flex gap-3 font-mono-num text-xs">
                    <span className="text-slate-600">
                      Target: {formatCurrency(selectedStudent.target_amount)}
                    </span>
                    <span className="text-emerald-700">
                      Paid: {formatCurrency(selectedStudent.total_paid)}
                    </span>
                    <span className="font-semibold text-amber-700">
                      Due: {formatCurrency(selectedStudent.balance)}
                    </span>
                  </div>
                </div>
                {!initialStudent && (
                  <button
                    type="button"
                    onClick={() => setSelectedId(null)}
                    className="text-xs font-semibold text-blue-600 hover:underline"
                  >
                    Change
                  </button>
                )}
              </div>
            )}

            <div>
              <label className="mb-1.5 block text-xs font-semibold text-slate-700">
                Payment Mode
              </label>
              <div className="grid grid-cols-2 gap-2.5">
                <button
                  type="button"
                  onClick={() => setMode('CASH')}
                  className={`flex items-center justify-center gap-2 rounded-xl border px-3 py-2.5 text-sm font-semibold transition-all ${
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
                  className={`flex items-center justify-center gap-2 rounded-xl border px-3 py-2.5 text-sm font-semibold transition-all ${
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

            <div>
              <div className="mb-1.5 flex items-center justify-between">
                <label className="text-xs font-semibold text-slate-700">
                  Amount (₹)
                </label>
                <div className="flex gap-1.5">
                  {selectedStudent && selectedStudent.balance > 0 && (
                    <button
                      type="button"
                      onClick={() => setAmount(String(selectedStudent.balance))}
                      className="rounded-md bg-blue-50 px-2 py-0.5 text-[11px] font-semibold text-blue-700 hover:bg-blue-100"
                    >
                      Due ({formatCurrency(selectedStudent.balance)})
                    </button>
                  )}
                  {[100, 250, 500].map((preset) => (
                    <button
                      key={preset}
                      type="button"
                      onClick={() => setAmount(String(preset))}
                      className="rounded-md bg-slate-100 px-2 py-0.5 text-[11px] font-semibold text-slate-700 hover:bg-slate-200"
                    >
                      ₹{preset}
                    </button>
                  ))}
                </div>
              </div>
              <input
                type="number"
                min="1"
                step="any"
                required
                value={amount}
                onChange={(e) => setAmount(e.target.value)}
                placeholder="Enter amount"
                className="w-full rounded-lg border border-slate-300 px-3 py-2 font-mono-num text-base font-semibold focus:border-blue-500 focus:outline-none focus:ring-2 focus:ring-blue-500/20"
              />
            </div>

            {mode === 'UPI' && (
              <div>
                <label className="mb-1 block text-xs font-semibold text-slate-700">
                  UPI Transaction ID / UTR (optional)
                </label>
                <input
                  type="text"
                  value={upiRef}
                  onChange={(e) => setUpiRef(e.target.value)}
                  placeholder="e.g. 432910889211"
                  className="w-full rounded-lg border border-slate-300 px-3 py-2 font-mono-num text-sm focus:border-violet-500 focus:outline-none focus:ring-2 focus:ring-violet-500/20"
                />
              </div>
            )}

            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              <div>
                <label className="mb-1 block text-xs font-semibold text-slate-700">
                  Collected By
                </label>
                <input
                  type="text"
                  value={collectedBy}
                  onChange={(e) => setCollectedBy(e.target.value)}
                  placeholder="Admin"
                  className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-blue-500 focus:outline-none"
                />
              </div>
              <div>
                <label className="mb-1 block text-xs font-semibold text-slate-700">
                  Notes (optional)
                </label>
                <input
                  type="text"
                  value={notes}
                  onChange={(e) => setNotes(e.target.value)}
                  placeholder="e.g. 1st installment"
                  className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-blue-500 focus:outline-none"
                />
              </div>
            </div>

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
                disabled={submitting || !selectedStudent}
                className="rounded-lg bg-blue-600 px-5 py-2 text-sm font-semibold text-white hover:bg-blue-700 disabled:opacity-50"
              >
                {submitting ? 'Saving...' : `Record ${mode} Payment`}
              </button>
            </div>
          </form>
        )}
      </div>
    </div>
  );
}

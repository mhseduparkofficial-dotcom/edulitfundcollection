import { useCallback, useEffect, useState } from 'react';
import { Plus, Search, Trash2 } from 'lucide-react';
import { api } from '../api/client';
import { ModeBadge } from '../components/StatusBadge';
import type { BatchSummary, TeamSummary, TransactionRecord } from '../types';
import { formatCurrency, formatDateTime } from '../utils/format';

interface TransactionsPageProps {
  batches: BatchSummary[];
  teams: TeamSummary[];
  refreshKey: number;
  onQuickPay: () => void;
  onChanged: () => void;
}

export function TransactionsPage({
  batches,
  teams,
  refreshKey,
  onQuickPay,
  onChanged,
}: TransactionsPageProps) {
  const [transactions, setTransactions] = useState<TransactionRecord[]>([]);
  const [summary, setSummary] = useState({ total: 0, cash: 0, upi: 0, count: 0 });
  const [search, setSearch] = useState('');
  const [mode, setMode] = useState('ALL');
  const [batchId, setBatchId] = useState('ALL');
  const [teamId, setTeamId] = useState('ALL');

  const load = useCallback(async () => {
    const res = await api.getTransactions({
      search,
      mode,
      batchId,
      teamId,
    });
    setTransactions(res.transactions);
    setSummary(res.summary);
  }, [search, mode, batchId, teamId]);

  useEffect(() => {
    load();
  }, [load, refreshKey]);

  async function handleVoid(tr: TransactionRecord) {
    if (
      !window.confirm(
        `Void receipt ${tr.receipt_no} (${formatCurrency(tr.amount)} from ${tr.student_name})?`
      )
    ) {
      return;
    }
    await api.deleteTransaction(tr.id);
    onChanged();
    load();
  }

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-xl font-bold text-slate-900">
            Cash &amp; UPI Transactions Log
          </h1>
          <p className="text-xs text-slate-500">
            Complete audit ledger of all student fund receipts
          </p>
        </div>
        <button
          type="button"
          onClick={onQuickPay}
          className="inline-flex items-center gap-1.5 rounded-lg bg-blue-600 px-3.5 py-2 text-xs font-semibold text-white hover:bg-blue-700"
        >
          <Plus className="h-3.5 w-3.5" />
          Record Cash / UPI
        </button>
      </div>

      <div className="grid grid-cols-3 gap-2.5 sm:gap-3">
        <div className="card-modern rounded-xl p-3 sm:p-4">
          <div className="truncate text-[11px] font-semibold text-slate-500 sm:text-xs">
            Total ({summary.count})
          </div>
          <div className="mt-1 truncate font-mono-num text-base font-bold text-slate-900 sm:text-xl">
            {formatCurrency(summary.total)}
          </div>
        </div>
        <div className="card-modern rounded-xl p-3 sm:p-4">
          <div className="text-[11px] font-semibold text-emerald-700 sm:text-xs">
            Cash
          </div>
          <div className="mt-1 truncate font-mono-num text-base font-bold text-emerald-700 sm:text-xl">
            {formatCurrency(summary.cash)}
          </div>
        </div>
        <div className="card-modern rounded-xl p-3 sm:p-4">
          <div className="text-[11px] font-semibold text-violet-700 sm:text-xs">
            UPI
          </div>
          <div className="mt-1 truncate font-mono-num text-base font-bold text-violet-700 sm:text-xl">
            {formatCurrency(summary.upi)}
          </div>
        </div>
      </div>

      <div className="card-modern grid grid-cols-2 gap-2.5 rounded-2xl p-3.5 sm:gap-3 sm:p-4 md:grid-cols-12">
        <div className="relative col-span-2 md:col-span-5">
          <Search className="pointer-events-none absolute left-3 top-2.5 h-4 w-4 text-slate-400" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search receipt #, student, roll no, or UPI ref..."
            className="w-full rounded-lg border border-slate-300 py-2 pl-9 pr-3 text-sm focus:border-blue-500 focus:outline-none"
          />
        </div>
        <select
          value={mode}
          onChange={(e) => setMode(e.target.value)}
          className="rounded-lg border border-slate-300 bg-white px-2.5 py-2 text-xs sm:px-3 sm:text-sm md:col-span-2"
        >
          <option value="ALL">All Modes</option>
          <option value="CASH">Cash Only</option>
          <option value="UPI">UPI Only</option>
        </select>
        <select
          value={batchId}
          onChange={(e) => setBatchId(e.target.value)}
          className="rounded-lg border border-slate-300 bg-white px-2.5 py-2 text-xs sm:px-3 sm:text-sm md:col-span-3"
        >
          <option value="ALL">All Batches</option>
          {batches.map((b) => (
            <option key={b.id} value={b.id}>
              {b.name}
            </option>
          ))}
        </select>
        <select
          value={teamId}
          onChange={(e) => setTeamId(e.target.value)}
          className="col-span-2 rounded-lg border border-slate-300 bg-white px-2.5 py-2 text-xs sm:px-3 sm:text-sm md:col-span-2"
        >
          <option value="ALL">All Teams</option>
          {teams.map((t) => (
            <option key={t.id} value={t.id}>
              {t.name}
            </option>
          ))}
        </select>
      </div>

      {/* Mobile Transaction Cards */}
      <div className="space-y-3 md:hidden">
        {transactions.length === 0 ? (
          <div className="card-modern rounded-2xl p-6 text-center text-sm text-slate-500">
            No transactions found.
          </div>
        ) : (
          transactions.map((tr) => (
            <div key={tr.id} className="card-modern rounded-2xl p-4">
              <div className="flex items-start justify-between gap-2">
                <div className="min-w-0">
                  <div className="flex items-center gap-2">
                    <span className="font-mono-num text-xs font-bold text-slate-500">
                      {tr.receipt_no}
                    </span>
                    <ModeBadge mode={tr.payment_mode} />
                  </div>
                  <div className="mt-1 truncate text-sm font-bold text-slate-900">
                    {tr.student_name}
                  </div>
                  <div className="text-xs text-slate-500">
                    {tr.batch_name} · {tr.team_name}
                  </div>
                </div>
                <div className="text-right">
                  <div className="font-mono-num text-base font-bold text-emerald-700">
                    +{formatCurrency(tr.amount)}
                  </div>
                  <button
                    type="button"
                    onClick={() => handleVoid(tr)}
                    className="mt-1.5 inline-flex items-center gap-1 rounded-lg border border-rose-200 bg-rose-50 px-2 py-1 text-[11px] font-semibold text-rose-600"
                  >
                    <Trash2 className="h-3 w-3" />
                    Void
                  </button>
                </div>
              </div>
              <div className="mt-2 flex flex-wrap items-center justify-between gap-2 border-t border-slate-100 pt-2 text-[11px] text-slate-500">
                <span>{formatDateTime(tr.paid_at)}</span>
                {tr.upi_ref ? (
                  <span className="font-mono-num font-medium text-violet-700">
                    UTR: {tr.upi_ref}
                  </span>
                ) : tr.notes ? (
                  <span>{tr.notes}</span>
                ) : null}
              </div>
            </div>
          ))
        )}
      </div>

      {/* Desktop Table */}
      <div className="card-modern hidden overflow-hidden rounded-2xl md:block">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead className="border-b border-slate-200 bg-slate-50 text-xs font-semibold text-slate-600">
              <tr>
                <th className="px-4 py-3">Receipt</th>
                <th className="px-4 py-3">Date &amp; Time</th>
                <th className="px-4 py-3">Student</th>
                <th className="px-4 py-3">Batch / Team</th>
                <th className="px-4 py-3">Mode</th>
                <th className="px-4 py-3">UPI Ref / Notes</th>
                <th className="px-4 py-3 text-right">Amount</th>
                <th className="px-4 py-3 text-right">Void</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {transactions.length === 0 ? (
                <tr>
                  <td colSpan={8} className="px-4 py-10 text-center text-sm text-slate-500">
                    No transactions found.
                  </td>
                </tr>
              ) : (
                transactions.map((tr) => (
                  <tr key={tr.id} className="hover:bg-slate-50/80">
                    <td className="px-4 py-3 font-mono-num text-xs font-bold text-slate-800">
                      {tr.receipt_no}
                    </td>
                    <td className="px-4 py-3 text-xs text-slate-600">
                      {formatDateTime(tr.paid_at)}
                    </td>
                    <td className="px-4 py-3">
                      <div className="font-semibold text-slate-900">
                        {tr.student_name}
                      </div>
                      <div className="font-mono-num text-xs text-slate-500">
                        {tr.roll_no || '—'}
                      </div>
                    </td>
                    <td className="px-4 py-3 text-xs text-slate-600">
                      <div>{tr.batch_name}</div>
                      <div className="font-medium text-slate-800">{tr.team_name}</div>
                    </td>
                    <td className="px-4 py-3">
                      <ModeBadge mode={tr.payment_mode} />
                    </td>
                    <td className="px-4 py-3 text-xs text-slate-600">
                      {tr.upi_ref && (
                        <div className="font-mono-num font-medium text-violet-700">
                          UTR: {tr.upi_ref}
                        </div>
                      )}
                      {tr.notes && <div>{tr.notes}</div>}
                      {!tr.upi_ref && !tr.notes && (
                        <span className="text-slate-400">
                          By {tr.collected_by || 'Admin'}
                        </span>
                      )}
                    </td>
                    <td className="px-4 py-3 text-right font-mono-num font-bold text-emerald-700">
                      {formatCurrency(tr.amount)}
                    </td>
                    <td className="px-4 py-3 text-right">
                      <button
                        type="button"
                        onClick={() => handleVoid(tr)}
                        title="Void Transaction"
                        className="rounded-lg p-1.5 text-slate-400 hover:bg-rose-50 hover:text-rose-600"
                      >
                        <Trash2 className="h-4 w-4" />
                      </button>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}

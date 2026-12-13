import { useCallback, useEffect, useState } from 'react';
import {
  Download,
  Edit2,
  FileSpreadsheet,
  FileText,
  Plus,
  Search,
  Trash2,
} from 'lucide-react';
import { api } from '../api/client';
import { ModeBadge } from '../components/StatusBadge';
import type { ExpenseRecord, TeamSummary } from '../types';
import { exportExpensesPdf } from '../utils/exportPdf';
import { exportExpensesSpreadsheet } from '../utils/exportSpreadsheet';
import { formatCurrency, formatDateShort } from '../utils/format';

interface ExpensesPageProps {
  festName: string;
  teams: TeamSummary[];
  refreshKey: number;
  onAddExpense: () => void;
  onEditExpense: (expense: ExpenseRecord) => void;
  onChanged: () => void;
}

export function ExpensesPage({
  festName,
  teams,
  refreshKey,
  onAddExpense,
  onEditExpense,
  onChanged,
}: ExpensesPageProps) {
  const [categories, setCategories] = useState<string[]>([]);
  const [expenses, setExpenses] = useState<ExpenseRecord[]>([]);
  const [summary, setSummary] = useState<{
    total: number;
    cash: number;
    upi: number;
    count: number;
    byCategory: Array<{
      category: string;
      total: number;
      cash: number;
      upi: number;
      count: number;
    }>;
  }>({ total: 0, cash: 0, upi: 0, count: 0, byCategory: [] });
  const [treasury, setTreasury] = useState({
    cashInHand: 0,
    upiBalance: 0,
    totalCollected: 0,
    totalAllExpenses: 0,
  });

  const [search, setSearch] = useState('');
  const [category, setCategory] = useState('ALL');
  const [mode, setMode] = useState('ALL');
  const [teamId, setTeamId] = useState('ALL');

  const load = useCallback(async () => {
    const res = await api.getExpenses({ search, category, mode, teamId });
    setCategories(res.categories);
    setExpenses(res.expenses);
    setSummary(res.summary);
    setTreasury(res.treasury);
  }, [search, category, mode, teamId]);

  useEffect(() => {
    load();
  }, [load, refreshKey]);

  async function handleDelete(exp: ExpenseRecord) {
    if (
      !window.confirm(
        `Delete expense ${exp.expense_no} (${exp.title} — ${formatCurrency(exp.amount)})?`
      )
    ) {
      return;
    }
    await api.deleteExpense(exp.id);
    onChanged();
    load();
  }

  async function downloadServerReport(format: 'csv' | 'xlsx') {
    const qs: Record<string, string> = {};
    if (category !== 'ALL') qs.category = category;
    if (mode !== 'ALL') qs.mode = mode;
    if (teamId !== 'ALL' && teamId !== 'GENERAL') qs.teamId = teamId;
    const report = await api.getExpensesReport(qs);
    exportExpensesSpreadsheet(format, report.expenses, report.treasury);
  }

  async function handlePdfExport() {
    const qs: Record<string, string> = {};
    if (category !== 'ALL') qs.category = category;
    if (mode !== 'ALL') qs.mode = mode;
    if (teamId !== 'ALL' && teamId !== 'GENERAL') qs.teamId = teamId;
    const report = await api.getExpensesReport(qs);
    exportExpensesPdf(festName, report.expenses, report.treasury);
  }

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-xl font-bold text-slate-900">
            Expenses Tracker &amp; Treasury Balance
          </h1>
          <p className="text-xs text-slate-500">
            Track Cash and UPI expenses across fest categories and monitor remaining Cash-in-Hand &amp; UPI balance
          </p>
        </div>
        <div className="flex flex-wrap gap-2">
          <button
            type="button"
            onClick={() => downloadServerReport('csv')}
            className="inline-flex items-center gap-1.5 rounded-lg border border-slate-300 bg-white px-3 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50"
          >
            <Download className="h-3.5 w-3.5" />
            CSV
          </button>
          <button
            type="button"
            onClick={() => downloadServerReport('xlsx')}
            className="inline-flex items-center gap-1.5 rounded-lg border border-slate-300 bg-white px-3 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50"
          >
            <FileSpreadsheet className="h-3.5 w-3.5 text-emerald-600" />
            Excel
          </button>
          <button
            type="button"
            onClick={handlePdfExport}
            className="inline-flex items-center gap-1.5 rounded-lg border border-slate-300 bg-white px-3 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50"
          >
            <FileText className="h-3.5 w-3.5 text-rose-600" />
            PDF
          </button>
          <button
            type="button"
            onClick={onAddExpense}
            className="inline-flex items-center gap-1.5 rounded-lg bg-rose-600 px-3.5 py-2 text-xs font-semibold text-white hover:bg-rose-700"
          >
            <Plus className="h-3.5 w-3.5" />
            Add Expense
          </button>
        </div>
      </div>

      {/* Expense KPI Strip */}
      <div className="grid grid-cols-2 gap-2.5 sm:gap-3 lg:grid-cols-5">
        <div className="card-modern col-span-2 rounded-xl p-3.5 sm:col-span-1 sm:p-4">
          <div className="text-[11px] font-semibold text-slate-500 sm:text-xs">
            Filtered Spent ({summary.count})
          </div>
          <div className="mt-1 font-mono-num text-lg font-bold text-rose-700 sm:text-xl">
            {formatCurrency(summary.total)}
          </div>
        </div>
        <div className="card-modern rounded-xl p-3.5 sm:p-4">
          <div className="text-[11px] font-semibold text-slate-500 sm:text-xs">
            Cash Spent
          </div>
          <div className="mt-1 font-mono-num text-lg font-bold text-slate-900 sm:text-xl">
            {formatCurrency(summary.cash)}
          </div>
        </div>
        <div className="card-modern rounded-xl p-3.5 sm:p-4">
          <div className="text-[11px] font-semibold text-slate-500 sm:text-xs">
            UPI Spent
          </div>
          <div className="mt-1 font-mono-num text-lg font-bold text-slate-900 sm:text-xl">
            {formatCurrency(summary.upi)}
          </div>
        </div>
        <div className="rounded-xl border border-emerald-200 bg-emerald-50/70 p-3.5 sm:p-4">
          <div className="text-[11px] font-semibold text-emerald-800 sm:text-xs">
            Cash-in-Hand
          </div>
          <div className="mt-1 font-mono-num text-lg font-bold text-emerald-900 sm:text-xl">
            {formatCurrency(treasury.cashInHand)}
          </div>
        </div>
        <div className="rounded-xl border border-violet-200 bg-violet-50/70 p-3.5 sm:p-4">
          <div className="text-[11px] font-semibold text-violet-800 sm:text-xs">
            UPI Balance
          </div>
          <div className="mt-1 font-mono-num text-lg font-bold text-violet-900 sm:text-xl">
            {formatCurrency(treasury.upiBalance)}
          </div>
        </div>
      </div>

      {/* Category Breakdown */}
      {summary.byCategory.length > 0 && (
        <div className="card-modern rounded-2xl p-4">
          <h2 className="mb-3 text-xs font-bold uppercase tracking-wider text-slate-500">
            Spend by Category
          </h2>
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
            {summary.byCategory.map((c) => {
              const pct =
                summary.total > 0 ? Math.round((c.total / summary.total) * 100) : 0;
              return (
                <div
                  key={c.category}
                  className="rounded-xl border border-slate-100 bg-slate-50/80 p-3"
                >
                  <div className="flex items-center justify-between text-xs font-semibold">
                    <span className="text-slate-800">{c.category}</span>
                    <span className="font-mono-num text-rose-700">
                      {formatCurrency(c.total)} ({pct}%)
                    </span>
                  </div>
                  <div className="mt-2 h-1.5 w-full overflow-hidden rounded-full bg-slate-200">
                    <div
                      className="h-full rounded-full bg-rose-500"
                      style={{ width: `${pct}%` }}
                    />
                  </div>
                  <div className="mt-1.5 flex justify-between font-mono-num text-[11px] text-slate-500">
                    <span>Cash: {formatCurrency(c.cash)}</span>
                    <span>UPI: {formatCurrency(c.upi)}</span>
                    <span>{c.count} item(s)</span>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* Filter Bar */}
      <div className="card-modern grid grid-cols-2 gap-2.5 rounded-2xl p-3.5 sm:gap-3 sm:p-4 md:grid-cols-12">
        <div className="relative col-span-2 md:col-span-4">
          <Search className="pointer-events-none absolute left-3 top-2.5 h-4 w-4 text-slate-400" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search voucher #, item, vendor, or UTR..."
            className="w-full rounded-lg border border-slate-300 py-2 pl-9 pr-3 text-sm focus:border-blue-500 focus:outline-none"
          />
        </div>
        <select
          value={category}
          onChange={(e) => setCategory(e.target.value)}
          className="col-span-2 rounded-lg border border-slate-300 bg-white px-2.5 py-2 text-xs sm:col-span-1 sm:px-3 sm:text-sm md:col-span-3"
        >
          <option value="ALL">All Categories</option>
          {categories.map((c) => (
            <option key={c} value={c}>
              {c}
            </option>
          ))}
        </select>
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
          value={teamId}
          onChange={(e) => setTeamId(e.target.value)}
          className="rounded-lg border border-slate-300 bg-white px-2.5 py-2 text-xs sm:px-3 sm:text-sm md:col-span-3"
        >
          <option value="ALL">All Teams &amp; General</option>
          <option value="GENERAL">General Fest Only</option>
          {teams.map((t) => (
            <option key={t.id} value={t.id}>
              {t.name}
            </option>
          ))}
        </select>
      </div>

      {/* Mobile Expense Cards */}
      <div className="space-y-3 md:hidden">
        {expenses.length === 0 ? (
          <div className="card-modern rounded-2xl p-6 text-center text-sm text-slate-500">
            No expenses logged yet. Tap &ldquo;Add Expense&rdquo; to track fest spending.
          </div>
        ) : (
          expenses.map((exp) => (
            <div key={exp.id} className="card-modern rounded-2xl p-4">
              <div className="flex items-start justify-between gap-2">
                <div className="min-w-0">
                  <div className="flex flex-wrap items-center gap-1.5">
                    <span className="font-mono-num text-xs font-bold text-slate-500">
                      {exp.expense_no}
                    </span>
                    <ModeBadge mode={exp.payment_mode} />
                    <span className="rounded-md bg-slate-100 px-2 py-0.5 text-[11px] font-medium text-slate-700">
                      {exp.category}
                    </span>
                  </div>
                  <div className="mt-1 truncate text-sm font-bold text-slate-900">
                    {exp.title}
                  </div>
                  <div className="text-xs text-slate-500">
                    {exp.paid_to ? `To: ${exp.paid_to} · ` : ''}
                    {exp.team_name || 'General Fest'}
                  </div>
                </div>
                <div className="shrink-0 text-right">
                  <div className="font-mono-num text-base font-bold text-rose-700">
                    {formatCurrency(exp.amount)}
                  </div>
                  <div className="mt-0.5 text-[11px] text-slate-400">
                    {formatDateShort(exp.spent_at)}
                  </div>
                </div>
              </div>
              <div className="mt-2.5 flex items-center justify-between gap-2 border-t border-slate-100 pt-2">
                <div className="truncate text-xs text-slate-500">
                  {exp.upi_ref
                    ? `UTR: ${exp.upi_ref}`
                    : exp.notes || 'No remarks'}
                </div>
                <div className="flex items-center gap-1.5">
                  <button
                    type="button"
                    onClick={() => onEditExpense(exp)}
                    className="rounded-xl border border-slate-200 bg-white p-2 text-slate-600"
                    title="Edit Expense"
                  >
                    <Edit2 className="h-3.5 w-3.5" />
                  </button>
                  <button
                    type="button"
                    onClick={() => handleDelete(exp)}
                    className="rounded-xl border border-rose-200 bg-rose-50 p-2 text-rose-600"
                    title="Delete Expense"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                  </button>
                </div>
              </div>
            </div>
          ))
        )}
      </div>

      {/* Desktop Expense Table */}
      <div className="card-modern hidden overflow-hidden rounded-2xl md:block">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead className="border-b border-slate-200 bg-slate-50 text-xs font-semibold text-slate-600">
              <tr>
                <th className="px-4 py-3">Voucher</th>
                <th className="px-4 py-3">Date</th>
                <th className="px-4 py-3">Expense Item</th>
                <th className="px-4 py-3">Category</th>
                <th className="px-4 py-3">Paid To / Team</th>
                <th className="px-4 py-3">Mode</th>
                <th className="px-4 py-3 text-right">Amount</th>
                <th className="px-4 py-3 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {expenses.length === 0 ? (
                <tr>
                  <td colSpan={8} className="px-4 py-10 text-center text-sm text-slate-500">
                    No expenses logged yet. Click &ldquo;Add Expense&rdquo; to track fest spending.
                  </td>
                </tr>
              ) : (
                expenses.map((exp) => (
                  <tr key={exp.id} className="hover:bg-slate-50/80">
                    <td className="px-4 py-3 font-mono-num text-xs font-bold text-slate-800">
                      {exp.expense_no}
                    </td>
                    <td className="px-4 py-3 text-xs text-slate-600">
                      {formatDateShort(exp.spent_at)}
                    </td>
                    <td className="px-4 py-3">
                      <div className="font-semibold text-slate-900">{exp.title}</div>
                      {exp.notes && (
                        <div className="text-xs text-slate-500">{exp.notes}</div>
                      )}
                    </td>
                    <td className="px-4 py-3">
                      <span className="rounded-md bg-slate-100 px-2 py-0.5 text-xs font-medium text-slate-700">
                        {exp.category}
                      </span>
                    </td>
                    <td className="px-4 py-3 text-xs text-slate-600">
                      <div className="font-medium text-slate-800">
                        {exp.paid_to || '—'}
                      </div>
                      <div className="text-slate-500">
                        {exp.team_name || 'General Fest'}
                      </div>
                    </td>
                    <td className="px-4 py-3">
                      <div className="flex flex-col items-start gap-1">
                        <ModeBadge mode={exp.payment_mode} />
                        {exp.upi_ref && (
                          <span className="font-mono-num text-[11px] text-violet-700">
                            {exp.upi_ref}
                          </span>
                        )}
                      </div>
                    </td>
                    <td className="px-4 py-3 text-right font-mono-num font-bold text-rose-700">
                      {formatCurrency(exp.amount)}
                    </td>
                    <td className="px-4 py-3 text-right">
                      <div className="inline-flex items-center gap-1">
                        <button
                          type="button"
                          onClick={() => onEditExpense(exp)}
                          title="Edit Expense"
                          className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-100 hover:text-slate-700"
                        >
                          <Edit2 className="h-3.5 w-3.5" />
                        </button>
                        <button
                          type="button"
                          onClick={() => handleDelete(exp)}
                          title="Delete Expense"
                          className="rounded-lg p-1.5 text-slate-400 hover:bg-rose-50 hover:text-rose-600"
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                        </button>
                      </div>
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

import { useMemo, useState } from 'react';
import {
  Edit2,
  Plus,
  Search,
  Trash2,
  Upload,
} from 'lucide-react';
import { api } from '../api/client';
import { StatusBadge } from '../components/StatusBadge';
import type { BatchSummary, StudentRecord, TeamSummary } from '../types';
import { formatCurrency } from '../utils/format';

interface StudentsPageProps {
  students: StudentRecord[];
  batches: BatchSummary[];
  teams: TeamSummary[];
  onRefresh: () => void;
  onAddStudent: () => void;
  onEditStudent: (student: StudentRecord) => void;
  onBulkImport: () => void;
  onPayStudent: (student: StudentRecord) => void;
}

export function StudentsPage({
  students,
  batches,
  teams,
  onRefresh,
  onAddStudent,
  onEditStudent,
  onBulkImport,
  onPayStudent,
}: StudentsPageProps) {
  const [search, setSearch] = useState('');
  const [batchId, setBatchId] = useState('ALL');
  const [teamId, setTeamId] = useState('ALL');
  const [status, setStatus] = useState('ALL');
  const [sort, setSort] = useState<'name' | 'top_to_bottom' | 'bottom_to_top'>('name');

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    const list = students.filter((s) => {
      if (batchId !== 'ALL' && s.batch_id !== Number(batchId)) return false;
      if (teamId !== 'ALL' && s.team_id !== Number(teamId)) return false;
      if (status !== 'ALL' && s.status !== status) return false;
      if (q) {
        const hit =
          s.name.toLowerCase().includes(q) ||
          (s.roll_no || '').toLowerCase().includes(q) ||
          s.batch_name.toLowerCase().includes(q) ||
          s.team_name.toLowerCase().includes(q);
        if (!hit) return false;
      }
      return true;
    });

    if (sort === 'top_to_bottom') {
      return [...list].sort(
        (a, b) => b.total_paid - a.total_paid || a.name.localeCompare(b.name)
      );
    }
    if (sort === 'bottom_to_top') {
      return [...list].sort(
        (a, b) => a.total_paid - b.total_paid || b.balance - a.balance || a.name.localeCompare(b.name)
      );
    }
    return [...list].sort((a, b) => a.name.localeCompare(b.name));
  }, [students, search, batchId, teamId, status, sort]);

  const totals = useMemo(() => {
    return filtered.reduce(
      (acc, s) => {
        acc.target += s.target_amount;
        acc.cash += s.cash_paid;
        acc.upi += s.upi_paid;
        acc.paid += s.total_paid;
        acc.balance += s.balance;
        return acc;
      },
      { target: 0, cash: 0, upi: 0, paid: 0, balance: 0 }
    );
  }, [filtered]);

  async function handleDelete(student: StudentRecord) {
    if (
      !window.confirm(
        `Delete ${student.name}? This will also remove their ${student.payment_count} payment transaction(s).`
      )
    ) {
      return;
    }
    await api.deleteStudent(student.id);
    onRefresh();
  }

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-xl font-bold text-slate-900">
            Student Data &amp; Payment Status
          </h1>
          <p className="text-xs text-slate-500">
            Filter batch-wise and team-wise, track Paid / Partial / Unpaid status, and record Cash or UPI payments
          </p>
        </div>
        <div className="flex flex-wrap gap-2">
          <button
            type="button"
            onClick={onBulkImport}
            className="inline-flex items-center gap-1.5 rounded-lg border border-slate-300 bg-white px-3.5 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50"
          >
            <Upload className="h-3.5 w-3.5" />
            Bulk Import CSV/Excel
          </button>
          <button
            type="button"
            onClick={onAddStudent}
            className="inline-flex items-center gap-1.5 rounded-lg bg-blue-600 px-3.5 py-2 text-xs font-semibold text-white hover:bg-blue-700"
          >
            <Plus className="h-3.5 w-3.5" />
            Add Student
          </button>
        </div>
      </div>

      {/* Filter Bar */}
      <div className="card-modern grid grid-cols-2 gap-2.5 rounded-2xl p-3.5 sm:gap-3 sm:p-4 md:grid-cols-12">
        <div className="relative col-span-2 md:col-span-4">
          <Search className="pointer-events-none absolute left-3 top-2.5 h-4 w-4 text-slate-400" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search name or roll no..."
            className="w-full rounded-lg border border-slate-300 py-2 pl-9 pr-3 text-sm focus:border-blue-500 focus:outline-none"
          />
        </div>

        <select
          value={batchId}
          onChange={(e) => setBatchId(e.target.value)}
          className="rounded-lg border border-slate-300 bg-white px-2.5 py-2 text-xs sm:px-3 sm:text-sm md:col-span-2"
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
          className="rounded-lg border border-slate-300 bg-white px-2.5 py-2 text-xs sm:px-3 sm:text-sm md:col-span-2"
        >
          <option value="ALL">All Teams</option>
          {teams.map((t) => (
            <option key={t.id} value={t.id}>
              {t.name}
            </option>
          ))}
        </select>

        <select
          value={status}
          onChange={(e) => setStatus(e.target.value)}
          className="rounded-lg border border-slate-300 bg-white px-2.5 py-2 text-xs sm:px-3 sm:text-sm md:col-span-2"
        >
          <option value="ALL">All Statuses</option>
          <option value="PAID">Paid</option>
          <option value="PARTIAL">Partial</option>
          <option value="UNPAID">Unpaid</option>
        </select>

        <select
          value={sort}
          onChange={(e) =>
            setSort(e.target.value as 'name' | 'top_to_bottom' | 'bottom_to_top')
          }
          className="rounded-lg border border-slate-300 bg-white px-2.5 py-2 text-xs sm:px-3 sm:text-sm md:col-span-2"
        >
          <option value="name">Sort: Name (A–Z)</option>
          <option value="top_to_bottom">Top to Bottom</option>
          <option value="bottom_to_top">Bottom to Top</option>
        </select>
      </div>

      {/* Mobile Student Cards */}
      <div className="space-y-3 md:hidden">
        {filtered.length === 0 ? (
          <div className="card-modern rounded-2xl p-6 text-center text-sm text-slate-500">
            No students match the selected filters.
          </div>
        ) : (
          filtered.map((s) => (
            <div key={s.id} className="card-modern rounded-2xl p-4">
              <div className="flex items-start justify-between gap-2">
                <div className="min-w-0">
                  <div className="truncate text-sm font-bold text-slate-900">
                    {s.name}
                  </div>
                  <div className="mt-0.5 flex flex-wrap items-center gap-1.5 text-xs text-slate-500">
                    {s.roll_no && (
                      <span className="font-mono-num font-medium text-slate-600">
                        {s.roll_no} ·
                      </span>
                    )}
                    <span>{s.batch_name}</span>
                    <span>·</span>
                    <span className="inline-flex items-center gap-1 font-medium text-slate-700">
                      <span
                        className="h-2 w-2 rounded-full"
                        style={{ backgroundColor: s.team_color }}
                      />
                      {s.team_name}
                    </span>
                  </div>
                </div>
                <StatusBadge status={s.status} />
              </div>

              <div className="mt-3 grid grid-cols-3 gap-2 rounded-xl bg-slate-50 p-2.5 text-center font-mono-num text-xs">
                <div>
                  <div className="text-[10px] font-medium text-slate-500">
                    Target
                  </div>
                  <div className="font-semibold text-slate-800">
                    {formatCurrency(s.target_amount)}
                  </div>
                </div>
                <div>
                  <div className="text-[10px] font-medium text-slate-500">
                    Paid
                  </div>
                  <div className="font-bold text-emerald-700">
                    {formatCurrency(s.total_paid)}
                  </div>
                </div>
                <div>
                  <div className="text-[10px] font-medium text-slate-500">
                    Balance
                  </div>
                  <div className="font-bold text-amber-700">
                    {formatCurrency(s.balance)}
                  </div>
                </div>
              </div>

              <div className="mt-2.5 flex items-center justify-between gap-2">
                <div className="font-mono-num text-[11px] text-slate-500">
                  Cash {formatCurrency(s.cash_paid)} · UPI{' '}
                  {formatCurrency(s.upi_paid)}
                </div>
                <div className="flex items-center gap-1.5">
                  <button
                    type="button"
                    onClick={() => onPayStudent(s)}
                    className="rounded-xl bg-blue-600 px-3.5 py-2 text-xs font-semibold text-white active:scale-95"
                  >
                    + Pay
                  </button>
                  <button
                    type="button"
                    onClick={() => onEditStudent(s)}
                    className="rounded-xl border border-slate-200 bg-white p-2 text-slate-600"
                    title="Edit Student"
                  >
                    <Edit2 className="h-3.5 w-3.5" />
                  </button>
                  <button
                    type="button"
                    onClick={() => handleDelete(s)}
                    className="rounded-xl border border-rose-200 bg-rose-50 p-2 text-rose-600"
                    title="Delete Student"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                  </button>
                </div>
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
                <th className="px-4 py-3">Student</th>
                <th className="px-4 py-3">Batch</th>
                <th className="px-4 py-3">Team</th>
                <th className="px-4 py-3 text-right">Target</th>
                <th className="px-4 py-3 text-right">Cash</th>
                <th className="px-4 py-3 text-right">UPI</th>
                <th className="px-4 py-3 text-right">Total Paid</th>
                <th className="px-4 py-3 text-right">Balance</th>
                <th className="px-4 py-3">Status</th>
                <th className="px-4 py-3 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {filtered.length === 0 ? (
                <tr>
                  <td colSpan={10} className="px-4 py-10 text-center text-sm text-slate-500">
                    No students match the selected filters.
                  </td>
                </tr>
              ) : (
                filtered.map((s) => (
                  <tr key={s.id} className="hover:bg-slate-50/80">
                    <td className="px-4 py-3">
                      <div className="font-semibold text-slate-900">{s.name}</div>
                      <div className="font-mono-num text-xs text-slate-500">
                        {s.roll_no || 'No Roll No'}
                      </div>
                    </td>
                    <td className="px-4 py-3 text-xs font-medium text-slate-700">
                      {s.batch_name}
                    </td>
                    <td className="px-4 py-3">
                      <span className="inline-flex items-center gap-1.5 text-xs font-medium text-slate-700">
                        <span
                          className="h-2 w-2 rounded-full"
                          style={{ backgroundColor: s.team_color }}
                        />
                        {s.team_name}
                      </span>
                    </td>
                    <td className="px-4 py-3 text-right font-mono-num text-slate-600">
                      {formatCurrency(s.target_amount)}
                    </td>
                    <td className="px-4 py-3 text-right font-mono-num text-emerald-700">
                      {formatCurrency(s.cash_paid)}
                    </td>
                    <td className="px-4 py-3 text-right font-mono-num text-violet-700">
                      {formatCurrency(s.upi_paid)}
                    </td>
                    <td className="px-4 py-3 text-right font-mono-num font-bold text-slate-900">
                      {formatCurrency(s.total_paid)}
                    </td>
                    <td className="px-4 py-3 text-right font-mono-num font-semibold text-amber-700">
                      {formatCurrency(s.balance)}
                    </td>
                    <td className="px-4 py-3">
                      <StatusBadge status={s.status} />
                    </td>
                    <td className="px-4 py-3 text-right">
                      <div className="inline-flex items-center gap-1">
                        <button
                          type="button"
                          onClick={() => onPayStudent(s)}
                          className="rounded-lg bg-blue-50 px-2.5 py-1 text-xs font-semibold text-blue-700 hover:bg-blue-100"
                        >
                          + Pay
                        </button>
                        <button
                          type="button"
                          onClick={() => onEditStudent(s)}
                          title="Edit Student"
                          className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-100 hover:text-slate-700"
                        >
                          <Edit2 className="h-3.5 w-3.5" />
                        </button>
                        <button
                          type="button"
                          onClick={() => handleDelete(s)}
                          title="Delete Student"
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
            {filtered.length > 0 && (
              <tfoot className="border-t-2 border-slate-200 bg-slate-50 font-mono-num text-xs font-bold text-slate-900">
                <tr>
                  <td className="px-4 py-3" colSpan={3}>
                    Filtered Total ({filtered.length} students)
                  </td>
                  <td className="px-4 py-3 text-right">
                    {formatCurrency(totals.target)}
                  </td>
                  <td className="px-4 py-3 text-right text-emerald-700">
                    {formatCurrency(totals.cash)}
                  </td>
                  <td className="px-4 py-3 text-right text-violet-700">
                    {formatCurrency(totals.upi)}
                  </td>
                  <td className="px-4 py-3 text-right">
                    {formatCurrency(totals.paid)}
                  </td>
                  <td className="px-4 py-3 text-right text-amber-700">
                    {formatCurrency(totals.balance)}
                  </td>
                  <td colSpan={2} />
                </tr>
              </tfoot>
            )}
          </table>
        </div>
      </div>
    </div>
  );
}

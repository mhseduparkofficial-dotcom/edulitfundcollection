import { useCallback, useEffect, useState } from 'react';
import {
  ArrowDownWideNarrow,
  ArrowUpNarrowWide,
  CheckCircle2,
  Clock,
  Download,
  FileSpreadsheet,
  FileText,
} from 'lucide-react';
import { api } from '../api/client';
import {
  DonutChart,
  HorizontalBarList,
  StackedCollectionBarChart,
} from '../components/Charts';
import { ModeBadge, StatusBadge } from '../components/StatusBadge';
import type {
  BatchSummary,
  ExpenseRecord,
  StudentRecord,
  TeamSummary,
} from '../types';
import {
  exportBatchPdf,
  exportExpensesPdf,
  exportIndividualPdf,
  exportTargetStatusPdf,
  exportTeamPdf,
} from '../utils/exportPdf';
import {
  downloadSpreadsheet,
  exportExpensesSpreadsheet,
  type SpreadsheetSheet,
} from '../utils/exportSpreadsheet';
import {
  formatCompactCurrency,
  formatCurrency,
  formatDateShort,
} from '../utils/format';

export type ReportTab =
  | 'batch'
  | 'team'
  | 'individual'
  | 'target_status'
  | 'expenses';

interface ReportsPageProps {
  festName: string;
  batches: BatchSummary[];
  teams: TeamSummary[];
  initialTab?: ReportTab | 'individual_bottom';
  refreshKey: number;
}

const EXPENSE_COLORS = [
  '#E11D48',
  '#F59E0B',
  '#7C3AED',
  '#0891B2',
  '#10B981',
  '#EC4899',
  '#64748B',
];

export function ReportsPage({
  festName,
  batches,
  teams,
  initialTab = 'batch',
  refreshKey,
}: ReportsPageProps) {
  const [tab, setTab] = useState<ReportTab>(
    initialTab === 'individual_bottom' ? 'individual' : initialTab
  );
  const [selectedBatchId, setSelectedBatchId] = useState('');
  const [selectedTeamId, setSelectedTeamId] = useState('');
  const [indOrder, setIndOrder] = useState<'desc' | 'asc'>(
    initialTab === 'individual_bottom' ? 'asc' : 'desc'
  );
  const [indBatchId, setIndBatchId] = useState('');
  const [indTeamId, setIndTeamId] = useState('');
  const [indStatus, setIndStatus] = useState('ALL');
  const [targetCompletion, setTargetCompletion] = useState<
    'ALL' | 'FINISHED' | 'NOT_FINISHED'
  >('ALL');
  const [targetBatchId, setTargetBatchId] = useState('');
  const [targetTeamId, setTargetTeamId] = useState('');

  const [batchData, setBatchData] = useState<{
    summaries: BatchSummary[];
    students: StudentRecord[];
  }>({ summaries: [], students: [] });
  const [teamData, setTeamData] = useState<{
    summaries: TeamSummary[];
    students: StudentRecord[];
  }>({ summaries: [], students: [] });
  const [indData, setIndData] = useState<{
    order: 'desc' | 'asc';
    students: StudentRecord[];
    totals: {
      count: number;
      totalTarget: number;
      cashCollected: number;
      upiCollected: number;
      totalCollected: number;
      pendingBalance: number;
    };
  }>({
    order: 'desc',
    students: [],
    totals: {
      count: 0,
      totalTarget: 0,
      cashCollected: 0,
      upiCollected: 0,
      totalCollected: 0,
      pendingBalance: 0,
    },
  });
  const [expData, setExpData] = useState<{
    expenses: ExpenseRecord[];
    treasury: {
      cashCollected: number;
      upiCollected: number;
      totalCollected: number;
      cashSpent: number;
      upiSpent: number;
      totalSpent: number;
      cashInHand: number;
      upiBalance: number;
      netBalance: number;
    };
  }>({
    expenses: [],
    treasury: {
      cashCollected: 0,
      upiCollected: 0,
      totalCollected: 0,
      cashSpent: 0,
      upiSpent: 0,
      totalSpent: 0,
      cashInHand: 0,
      upiBalance: 0,
      netBalance: 0,
    },
  });
  const [targetData, setTargetData] = useState<{
    completion: 'ALL' | 'FINISHED' | 'NOT_FINISHED';
    summary: {
      totalStudents: number;
      finishedCount: number;
      notFinishedCount: number;
      completionPct: number;
      finishedCollected: number;
      notFinishedCollected: number;
      notFinishedPending: number;
    };
    finished: StudentRecord[];
    notFinished: StudentRecord[];
    students: StudentRecord[];
    batchBreakdown: Array<{
      name: string;
      total: number;
      finishedCount: number;
      notFinishedCount: number;
      pendingBalance: number;
    }>;
    teamBreakdown: Array<{
      name: string;
      color: string;
      total: number;
      finishedCount: number;
      notFinishedCount: number;
      pendingBalance: number;
    }>;
  }>({
    completion: 'ALL',
    summary: {
      totalStudents: 0,
      finishedCount: 0,
      notFinishedCount: 0,
      completionPct: 0,
      finishedCollected: 0,
      notFinishedCollected: 0,
      notFinishedPending: 0,
    },
    finished: [],
    notFinished: [],
    students: [],
    batchBreakdown: [],
    teamBreakdown: [],
  });

  useEffect(() => {
    if (initialTab === 'individual_bottom') {
      setTab('individual');
      setIndOrder('asc');
    } else {
      setTab(initialTab);
      if (initialTab === 'individual') setIndOrder('desc');
    }
  }, [initialTab]);

  const loadTab = useCallback(async () => {
    if (tab === 'batch') {
      const res = await api.getBatchReport(selectedBatchId || undefined);
      setBatchData(res);
    } else if (tab === 'team') {
      const res = await api.getTeamReport(selectedTeamId || undefined);
      setTeamData(res);
    } else if (tab === 'individual') {
      const res = await api.getIndividualReport({
        order: indOrder,
        batchId: indBatchId || undefined,
        teamId: indTeamId || undefined,
        status: indStatus,
      });
      setIndData(res);
    } else if (tab === 'target_status') {
      const res = await api.getTargetStatusReport({
        completion: targetCompletion,
        batchId: targetBatchId || undefined,
        teamId: targetTeamId || undefined,
      });
      setTargetData(res);
    } else if (tab === 'expenses') {
      const res = await api.getExpensesReport();
      setExpData(res);
    }
  }, [
    tab,
    selectedBatchId,
    selectedTeamId,
    indOrder,
    indBatchId,
    indTeamId,
    indStatus,
    targetCompletion,
    targetBatchId,
    targetTeamId,
  ]);

  useEffect(() => {
    loadTab();
  }, [loadTab, refreshKey]);

  async function downloadBatch(format: 'csv' | 'xlsx') {
    const res = await api.getBatchReport(selectedBatchId || undefined);
    const summarySheet: SpreadsheetSheet = {
      name: 'Batch Summary',
      headers: [
        'Batch',
        'Students',
        'Paid',
        'Partial',
        'Unpaid',
        'Target (INR)',
        'Cash Collected (INR)',
        'UPI Collected (INR)',
        'Total Collected (INR)',
        'Pending Balance (INR)',
        'Completion %',
      ],
      rows: res.summaries.map((b) => [
        b.name,
        b.student_count,
        b.paid_count,
        b.partial_count,
        b.unpaid_count,
        b.total_target,
        b.cash_collected,
        b.upi_collected,
        b.total_collected,
        b.pending_balance,
        `${b.completion_pct}%`,
      ]),
    };
    const studentSheet: SpreadsheetSheet = {
      name: 'Batch Students',
      headers: [
        'Batch',
        'Roll No',
        'Student Name',
        'Team',
        'Target (INR)',
        'Cash (INR)',
        'UPI (INR)',
        'Total Paid (INR)',
        'Balance (INR)',
        'Status',
      ],
      rows: res.students.map((s) => [
        s.batch_name,
        s.roll_no || '-',
        s.name,
        s.team_name,
        s.target_amount,
        s.cash_paid,
        s.upi_paid,
        s.total_paid,
        s.balance,
        s.status,
      ]),
    };
    const sheets =
      format === 'csv' && selectedBatchId
        ? [studentSheet]
        : [summarySheet, studentSheet];
    const namePart =
      selectedBatchId && res.summaries[0]
        ? `edulit-batch-${res.summaries[0].name.toLowerCase().replace(/[^a-z0-9]+/g, '-')}`
        : 'edulit-batch-wise-report';
    downloadSpreadsheet(format, namePart, sheets);
  }

  async function downloadTeam(format: 'csv' | 'xlsx') {
    const res = await api.getTeamReport(selectedTeamId || undefined);
    const summarySheet: SpreadsheetSheet = {
      name: 'Team Summary',
      headers: [
        'Team',
        'Leader',
        'Students',
        'Paid',
        'Partial',
        'Unpaid',
        'Target (INR)',
        'Cash Collected (INR)',
        'UPI Collected (INR)',
        'Total Collected (INR)',
        'Pending Balance (INR)',
        'Team Expenses (INR)',
        'Completion %',
      ],
      rows: res.summaries.map((t) => [
        t.name,
        t.leader_name || '-',
        t.student_count,
        t.paid_count,
        t.partial_count,
        t.unpaid_count,
        t.total_target,
        t.cash_collected,
        t.upi_collected,
        t.total_collected,
        t.pending_balance,
        t.team_expenses,
        `${t.completion_pct}%`,
      ]),
    };
    const studentSheet: SpreadsheetSheet = {
      name: 'Team Students',
      headers: [
        'Team',
        'Roll No',
        'Student Name',
        'Batch',
        'Target (INR)',
        'Cash (INR)',
        'UPI (INR)',
        'Total Paid (INR)',
        'Balance (INR)',
        'Status',
      ],
      rows: res.students.map((s) => [
        s.team_name,
        s.roll_no || '-',
        s.name,
        s.batch_name,
        s.target_amount,
        s.cash_paid,
        s.upi_paid,
        s.total_paid,
        s.balance,
        s.status,
      ]),
    };
    const sheets =
      format === 'csv' && selectedTeamId
        ? [studentSheet]
        : [summarySheet, studentSheet];
    const namePart =
      selectedTeamId && res.summaries[0]
        ? `edulit-team-${res.summaries[0].name.toLowerCase().replace(/[^a-z0-9]+/g, '-')}`
        : 'edulit-team-wise-report';
    downloadSpreadsheet(format, namePart, sheets);
  }

  async function downloadIndividual(format: 'csv' | 'xlsx') {
    const res = await api.getIndividualReport({
      order: indOrder,
      batchId: indBatchId || undefined,
      teamId: indTeamId || undefined,
      status: indStatus !== 'ALL' ? indStatus : undefined,
    });
    const label = indOrder === 'desc' ? 'Top to Bottom' : 'Bottom to Top';
    const sheet: SpreadsheetSheet = {
      name: `Individual (${label})`,
      headers: [
        'Rank',
        'Roll No',
        'Student Name',
        'Batch',
        'Team',
        'Target (INR)',
        'Cash Paid (INR)',
        'UPI Paid (INR)',
        'Total Paid (INR)',
        'Balance (INR)',
        'Status',
      ],
      rows: res.students.map((s) => [
        s.rank,
        s.roll_no || '-',
        s.name,
        s.batch_name,
        s.team_name,
        s.target_amount,
        s.cash_paid,
        s.upi_paid,
        s.total_paid,
        s.balance,
        s.status,
      ]),
    };
    const filenameBase =
      indOrder === 'desc'
        ? 'edulit-individual-top-to-bottom'
        : 'edulit-individual-bottom-to-top';
    downloadSpreadsheet(format, filenameBase, [sheet]);
  }

  async function downloadExpenses(format: 'csv' | 'xlsx') {
    const res = await api.getExpensesReport();
    exportExpensesSpreadsheet(format, res.expenses, res.treasury);
  }

  async function downloadTargetStatus(format: 'csv' | 'xlsx') {
    const res = await api.getTargetStatusReport({
      completion: targetCompletion,
      batchId: targetBatchId || undefined,
      teamId: targetTeamId || undefined,
    });
    const toRow = (s: StudentRecord) => [
      s.status === 'PAID' ? 'Target Finished' : 'Target Not Finished',
      s.roll_no || '-',
      s.name,
      s.batch_name,
      s.team_name,
      s.target_amount,
      s.cash_paid,
      s.upi_paid,
      s.total_paid,
      s.balance,
      s.status,
    ];
    const headers = [
      'Target Status',
      'Roll No',
      'Student Name',
      'Batch',
      'Team',
      'Target (INR)',
      'Cash Paid (INR)',
      'UPI Paid (INR)',
      'Total Paid (INR)',
      'Pending Balance (INR)',
      'Payment Status',
    ];
    const primarySheet: SpreadsheetSheet = {
      name:
        targetCompletion === 'FINISHED'
          ? 'Target Finished'
          : targetCompletion === 'NOT_FINISHED'
            ? 'Target Not Finished'
            : 'All Target Status',
      headers,
      rows: res.students.map(toRow),
    };
    const finishedSheet: SpreadsheetSheet = {
      name: 'Target Finished',
      headers,
      rows: res.finished.map(toRow),
    };
    const notFinishedSheet: SpreadsheetSheet = {
      name: 'Target Not Finished',
      headers,
      rows: res.notFinished.map(toRow),
    };
    const sheets =
      targetCompletion === 'ALL'
        ? [primarySheet, notFinishedSheet, finishedSheet]
        : [primarySheet];
    const slug =
      targetCompletion === 'FINISHED'
        ? 'edulit-target-finished'
        : targetCompletion === 'NOT_FINISHED'
          ? 'edulit-target-not-finished'
          : 'edulit-target-status-report';
    downloadSpreadsheet(format, slug, sheets);
  }

  // Group expenses by category for visual donut in Expenses report tab
  const expCategoriesMap = new Map<string, number>();
  for (const e of expData.expenses) {
    expCategoriesMap.set(e.category, (expCategoriesMap.get(e.category) || 0) + e.amount);
  }
  const expCategorySegments = Array.from(expCategoriesMap.entries()).map(
    ([label, value], idx) => ({
      label,
      value,
      color: EXPENSE_COLORS[idx % EXPENSE_COLORS.length],
    })
  );

  return (
    <div className="space-y-5">
      <div>
        <h1 className="text-xl font-bold text-slate-900">
          Reports, Charts &amp; Exports
        </h1>
        <p className="text-xs text-slate-500">
          Visual analytics and downloadable Batch-wise, Team-wise, Individual (Top-to-Bottom &amp; Bottom-to-Top), and Expense reports
        </p>
      </div>

      {/* Report Tabs */}
      <div className="glass-tray flex w-full gap-1.5 overflow-x-auto rounded-2xl p-1.5 sm:inline-flex sm:w-auto sm:flex-wrap">
        {[
          { id: 'batch' as const, label: 'Batch-Wise Report' },
          { id: 'team' as const, label: 'Team-Wise Report' },
          { id: 'individual' as const, label: 'Individual Overall (Top / Bottom)' },
          { id: 'target_status' as const, label: 'Target Finished / Not Finished' },
          { id: 'expenses' as const, label: 'Expenses & Net Treasury' },
        ].map((item) => (
          <button
            key={item.id}
            type="button"
            onClick={() => setTab(item.id)}
            className={`shrink-0 rounded-xl px-3.5 py-2 text-xs font-semibold transition-all duration-300 ease-out active:scale-[0.98] sm:px-4 ${
              tab === item.id
                ? 'glass-tab-active text-blue-700'
                : 'glass-tab-idle text-slate-600 hover:text-slate-900'
            }`}
          >
            {item.label}
          </button>
        ))}
      </div>

      <div key={tab} className="animate-tab-slide space-y-4">
        {/* BATCH REPORT */}
        {tab === 'batch' && (
          <>
            <div className="card-modern flex flex-wrap items-center justify-between gap-3 rounded-2xl p-4">
              <div className="flex items-center gap-3">
                <label className="text-xs font-semibold text-slate-600">
                  Filter Batch:
                </label>
                <select
                  value={selectedBatchId}
                  onChange={(e) => setSelectedBatchId(e.target.value)}
                  className="rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-sm"
                >
                  <option value="">All Batches</option>
                  {batches.map((b) => (
                    <option key={b.id} value={b.id}>
                      {b.name}
                    </option>
                  ))}
                </select>
              </div>
              <div className="flex flex-wrap gap-2">
                <button
                  type="button"
                  onClick={() => downloadBatch('csv')}
                  className="inline-flex items-center gap-1.5 rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-50"
                >
                  <Download className="h-3.5 w-3.5" />
                  Download CSV
                </button>
                <button
                  type="button"
                  onClick={() => downloadBatch('xlsx')}
                  className="inline-flex items-center gap-1.5 rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-50"
                >
                  <FileSpreadsheet className="h-3.5 w-3.5 text-emerald-600" />
                  Download Excel
                </button>
                <button
                  type="button"
                  onClick={() =>
                    exportBatchPdf(
                      festName,
                      batchData.summaries,
                      batchData.students,
                      selectedBatchId ? batchData.summaries[0]?.name : undefined
                    )
                  }
                  className="inline-flex items-center gap-1.5 rounded-lg bg-blue-600 px-3 py-1.5 text-xs font-semibold text-white hover:bg-blue-700"
                >
                  <FileText className="h-3.5 w-3.5" />
                  Download PDF
                </button>
              </div>
            </div>

            <div className="card-modern rounded-2xl p-5">
              <h2 className="mb-3 text-xs font-bold uppercase tracking-wider text-slate-500">
                Batch-Wise Collection Graph
              </h2>
              <StackedCollectionBarChart
                data={batchData.summaries.map((b) => ({
                  label: b.name,
                  cash: b.cash_collected,
                  upi: b.upi_collected,
                  target: b.total_target,
                  sublabel: `${b.paid_count}/${b.student_count} Paid`,
                }))}
              />
            </div>

            <div className="card-modern overflow-hidden rounded-2xl">
              <div className="border-b border-slate-100 px-5 py-3 text-xs font-bold uppercase tracking-wider text-slate-500">
                Batch Summary
              </div>
              <div className="overflow-x-auto">
                <table className="w-full text-left text-sm">
                  <thead className="bg-slate-50 text-xs font-semibold text-slate-600">
                    <tr>
                      <th className="px-4 py-2.5">Batch</th>
                      <th className="px-4 py-2.5 text-right">Students</th>
                      <th className="px-4 py-2.5 text-right">Paid / Part / Unpaid</th>
                      <th className="px-4 py-2.5 text-right">Target</th>
                      <th className="px-4 py-2.5 text-right">Cash</th>
                      <th className="px-4 py-2.5 text-right">UPI</th>
                      <th className="px-4 py-2.5 text-right">Total Collected</th>
                      <th className="px-4 py-2.5 text-right">Pending</th>
                      <th className="px-4 py-2.5 text-right">%</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {batchData.summaries.map((b) => (
                      <tr key={b.id} className="hover:bg-slate-50/70">
                        <td className="px-4 py-2.5 font-semibold text-slate-900">
                          {b.name}
                        </td>
                        <td className="px-4 py-2.5 text-right font-mono-num">
                          {b.student_count}
                        </td>
                        <td className="px-4 py-2.5 text-right font-mono-num text-xs">
                          <span className="text-emerald-700">{b.paid_count}</span> /{' '}
                          <span className="text-amber-700">{b.partial_count}</span> /{' '}
                          <span className="text-rose-700">{b.unpaid_count}</span>
                        </td>
                        <td className="px-4 py-2.5 text-right font-mono-num">
                          {formatCurrency(b.total_target)}
                        </td>
                        <td className="px-4 py-2.5 text-right font-mono-num text-emerald-700">
                          {formatCurrency(b.cash_collected)}
                        </td>
                        <td className="px-4 py-2.5 text-right font-mono-num text-violet-700">
                          {formatCurrency(b.upi_collected)}
                        </td>
                        <td className="px-4 py-2.5 text-right font-mono-num font-bold text-slate-900">
                          {formatCurrency(b.total_collected)}
                        </td>
                        <td className="px-4 py-2.5 text-right font-mono-num text-amber-700">
                          {formatCurrency(b.pending_balance)}
                        </td>
                        <td className="px-4 py-2.5 text-right font-mono-num font-semibold">
                          {b.completion_pct}%
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>

            <StudentReportTable
              title={`Student Details (${batchData.students.length})`}
              students={batchData.students}
            />
          </>
        )}

        {/* TEAM REPORT */}
        {tab === 'team' && (
          <>
            <div className="card-modern flex flex-wrap items-center justify-between gap-3 rounded-2xl p-4">
              <div className="flex items-center gap-3">
                <label className="text-xs font-semibold text-slate-600">
                  Filter Team:
                </label>
                <select
                  value={selectedTeamId}
                  onChange={(e) => setSelectedTeamId(e.target.value)}
                  className="rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-sm"
                >
                  <option value="">All Teams</option>
                  {teams.map((t) => (
                    <option key={t.id} value={t.id}>
                      {t.name}
                    </option>
                  ))}
                </select>
              </div>
              <div className="flex flex-wrap gap-2">
                <button
                  type="button"
                  onClick={() => downloadTeam('csv')}
                  className="inline-flex items-center gap-1.5 rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-50"
                >
                  <Download className="h-3.5 w-3.5" />
                  Download CSV
                </button>
                <button
                  type="button"
                  onClick={() => downloadTeam('xlsx')}
                  className="inline-flex items-center gap-1.5 rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-50"
                >
                  <FileSpreadsheet className="h-3.5 w-3.5 text-emerald-600" />
                  Download Excel
                </button>
                <button
                  type="button"
                  onClick={() =>
                    exportTeamPdf(
                      festName,
                      teamData.summaries,
                      teamData.students,
                      selectedTeamId ? teamData.summaries[0]?.name : undefined
                    )
                  }
                  className="inline-flex items-center gap-1.5 rounded-lg bg-blue-600 px-3 py-1.5 text-xs font-semibold text-white hover:bg-blue-700"
                >
                  <FileText className="h-3.5 w-3.5" />
                  Download PDF
                </button>
              </div>
            </div>

            <div className="grid grid-cols-1 gap-6 xl:grid-cols-2">
              <div className="card-modern rounded-2xl p-5">
                <h2 className="mb-3 text-xs font-bold uppercase tracking-wider text-slate-500">
                  Team Cash vs UPI Graph
                </h2>
                <StackedCollectionBarChart
                  data={teamData.summaries.map((t) => ({
                    label: t.name,
                    cash: t.cash_collected,
                    upi: t.upi_collected,
                    target: t.total_target,
                    sublabel: `${t.paid_count}/${t.student_count} Paid`,
                  }))}
                />
              </div>
              <div className="card-modern rounded-2xl p-5">
                <h2 className="mb-3 text-xs font-bold uppercase tracking-wider text-slate-500">
                  Team Share Comparison
                </h2>
                <DonutChart
                  centerLabel="Teams Total"
                  centerValue={formatCompactCurrency(
                    teamData.summaries.reduce((a, t) => a + t.total_collected, 0)
                  )}
                  segments={teamData.summaries.map((t) => ({
                    label: t.name,
                    value: t.total_collected,
                    color: t.color || '#1D4ED8',
                  }))}
                />
              </div>
            </div>

            <div className="card-modern overflow-hidden rounded-2xl">
              <div className="border-b border-slate-100 px-5 py-3 text-xs font-bold uppercase tracking-wider text-slate-500">
                Team Summary
              </div>
              <div className="overflow-x-auto">
                <table className="w-full text-left text-sm">
                  <thead className="bg-slate-50 text-xs font-semibold text-slate-600">
                    <tr>
                      <th className="px-4 py-2.5">Team</th>
                      <th className="px-4 py-2.5">Leader</th>
                      <th className="px-4 py-2.5 text-right">Students</th>
                      <th className="px-4 py-2.5 text-right">Target</th>
                      <th className="px-4 py-2.5 text-right">Cash</th>
                      <th className="px-4 py-2.5 text-right">UPI</th>
                      <th className="px-4 py-2.5 text-right">Collected</th>
                      <th className="px-4 py-2.5 text-right">Pending</th>
                      <th className="px-4 py-2.5 text-right">Team Exp.</th>
                      <th className="px-4 py-2.5 text-right">%</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {teamData.summaries.map((t) => (
                      <tr key={t.id} className="hover:bg-slate-50/70">
                        <td className="px-4 py-2.5 font-semibold text-slate-900">
                          <span className="inline-flex items-center gap-2">
                            <span
                              className="h-2.5 w-2.5 rounded-full"
                              style={{ backgroundColor: t.color }}
                            />
                            {t.name}
                          </span>
                        </td>
                        <td className="px-4 py-2.5 text-xs text-slate-600">
                          {t.leader_name || '—'}
                        </td>
                        <td className="px-4 py-2.5 text-right font-mono-num">
                          {t.student_count}
                        </td>
                        <td className="px-4 py-2.5 text-right font-mono-num">
                          {formatCurrency(t.total_target)}
                        </td>
                        <td className="px-4 py-2.5 text-right font-mono-num text-emerald-700">
                          {formatCurrency(t.cash_collected)}
                        </td>
                        <td className="px-4 py-2.5 text-right font-mono-num text-violet-700">
                          {formatCurrency(t.upi_collected)}
                        </td>
                        <td className="px-4 py-2.5 text-right font-mono-num font-bold text-slate-900">
                          {formatCurrency(t.total_collected)}
                        </td>
                        <td className="px-4 py-2.5 text-right font-mono-num text-amber-700">
                          {formatCurrency(t.pending_balance)}
                        </td>
                        <td className="px-4 py-2.5 text-right font-mono-num text-rose-700">
                          {formatCurrency(t.team_expenses)}
                        </td>
                        <td className="px-4 py-2.5 text-right font-mono-num font-semibold">
                          {t.completion_pct}%
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>

            <StudentReportTable
              title={`Team Student Details (${teamData.students.length})`}
              students={teamData.students}
            />
          </>
        )}

        {/* INDIVIDUAL OVERALL REPORT */}
        {tab === 'individual' && (
          <>
            <div className="card-modern flex flex-wrap items-center justify-between gap-3 rounded-2xl p-4">
              <div className="flex flex-wrap items-center gap-2">
                <div className="glass-tray inline-flex rounded-xl p-1">
                  <button
                    type="button"
                    onClick={() => setIndOrder('desc')}
                    className={`inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-semibold transition-all duration-300 ${
                      indOrder === 'desc'
                        ? 'glass-tab-active text-blue-700'
                        : 'glass-tab-idle text-slate-600 hover:text-slate-900'
                    }`}
                  >
                    <ArrowDownWideNarrow className="h-3.5 w-3.5" />
                    Top to Bottom (Highest → Lowest)
                  </button>
                  <button
                    type="button"
                    onClick={() => setIndOrder('asc')}
                    className={`inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-semibold transition-all duration-300 ${
                      indOrder === 'asc'
                        ? 'glass-tab-active text-amber-700'
                        : 'glass-tab-idle text-slate-600 hover:text-slate-900'
                    }`}
                  >
                    <ArrowUpNarrowWide className="h-3.5 w-3.5" />
                    Bottom to Top (Lowest → Highest)
                  </button>
                </div>

                <select
                  value={indBatchId}
                  onChange={(e) => setIndBatchId(e.target.value)}
                  className="rounded-lg border border-slate-300 bg-white px-2.5 py-1.5 text-xs"
                >
                  <option value="">All Batches</option>
                  {batches.map((b) => (
                    <option key={b.id} value={b.id}>
                      {b.name}
                    </option>
                  ))}
                </select>

                <select
                  value={indTeamId}
                  onChange={(e) => setIndTeamId(e.target.value)}
                  className="rounded-lg border border-slate-300 bg-white px-2.5 py-1.5 text-xs"
                >
                  <option value="">All Teams</option>
                  {teams.map((t) => (
                    <option key={t.id} value={t.id}>
                      {t.name}
                    </option>
                  ))}
                </select>

                <select
                  value={indStatus}
                  onChange={(e) => setIndStatus(e.target.value)}
                  className="rounded-lg border border-slate-300 bg-white px-2.5 py-1.5 text-xs"
                >
                  <option value="ALL">All Statuses</option>
                  <option value="PAID">Paid</option>
                  <option value="PARTIAL">Partial</option>
                  <option value="UNPAID">Unpaid</option>
                </select>
              </div>

              <div className="flex flex-wrap gap-2">
                <button
                  type="button"
                  onClick={() => downloadIndividual('csv')}
                  className="inline-flex items-center gap-1.5 rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-50"
                >
                  <Download className="h-3.5 w-3.5" />
                  CSV
                </button>
                <button
                  type="button"
                  onClick={() => downloadIndividual('xlsx')}
                  className="inline-flex items-center gap-1.5 rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-50"
                >
                  <FileSpreadsheet className="h-3.5 w-3.5 text-emerald-600" />
                  Excel
                </button>
                <button
                  type="button"
                  onClick={() =>
                    exportIndividualPdf(
                      festName,
                      indOrder,
                      indData.students,
                      indData.totals
                    )
                  }
                  className="inline-flex items-center gap-1.5 rounded-lg bg-blue-600 px-3 py-1.5 text-xs font-semibold text-white hover:bg-blue-700"
                >
                  <FileText className="h-3.5 w-3.5" />
                  PDF
                </button>
              </div>
            </div>

            {indData.students.length > 0 && (
              <div className="card-modern rounded-2xl p-5">
                <h2 className="mb-3 text-xs font-bold uppercase tracking-wider text-slate-500">
                  {indOrder === 'desc'
                    ? 'Top 8 Students Visual Ranking'
                    : 'Bottom 8 Students (Pending Focus)'}
                </h2>
                <HorizontalBarList
                  items={indData.students.slice(0, 8).map((s) => ({
                    label: `#${s.rank} ${s.name}`,
                    value: indOrder === 'desc' ? s.total_paid : s.balance,
                    max: Math.max(
                      1,
                      ...indData.students
                        .slice(0, 8)
                        .map((x) =>
                          indOrder === 'desc' ? x.total_paid : x.balance
                        )
                    ),
                    color:
                      indOrder === 'desc'
                        ? s.team_color || '#2563EB'
                        : '#D97706',
                    rightText:
                      indOrder === 'desc'
                        ? formatCurrency(s.total_paid)
                        : `Due: ${formatCurrency(s.balance)}`,
                    subtext: `${s.batch_name} · ${s.team_name}`,
                  }))}
                />
              </div>
            )}

            <StudentReportTable
              title={
                indOrder === 'desc'
                  ? `Individual Overall — Top to Bottom (${indData.totals.count} Students)`
                  : `Individual Overall — Bottom to Top (${indData.totals.count} Students)`
              }
              students={indData.students}
              showRank
              totals={indData.totals}
            />
          </>
        )}

        {/* EXPENSES & TREASURY REPORT */}
        {tab === 'expenses' && (
          <>
            <div className="card-modern flex flex-wrap items-center justify-between gap-3 rounded-2xl p-4">
              <div className="text-sm font-semibold text-slate-800">
                Fest Collections vs Expenses &amp; Net Balance
              </div>
              <div className="flex flex-wrap gap-2">
                <button
                  type="button"
                  onClick={() => downloadExpenses('csv')}
                  className="inline-flex items-center gap-1.5 rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-50"
                >
                  <Download className="h-3.5 w-3.5" />
                  Download CSV
                </button>
                <button
                  type="button"
                  onClick={() => downloadExpenses('xlsx')}
                  className="inline-flex items-center gap-1.5 rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-50"
                >
                  <FileSpreadsheet className="h-3.5 w-3.5 text-emerald-600" />
                  Download Excel
                </button>
                <button
                  type="button"
                  onClick={() =>
                    exportExpensesPdf(festName, expData.expenses, expData.treasury)
                  }
                  className="inline-flex items-center gap-1.5 rounded-lg bg-rose-600 px-3 py-1.5 text-xs font-semibold text-white hover:bg-rose-700"
                >
                  <FileText className="h-3.5 w-3.5" />
                  Download PDF
                </button>
              </div>
            </div>

            <div className="grid grid-cols-1 gap-6 xl:grid-cols-2">
              <div className="card-modern rounded-2xl p-5">
                <h2 className="mb-3 text-xs font-bold uppercase tracking-wider text-slate-500">
                  Expenses by Category Graph
                </h2>
                <DonutChart
                  centerLabel="Spent"
                  centerValue={formatCompactCurrency(expData.treasury.totalSpent)}
                  segments={expCategorySegments}
                />
              </div>
              <div className="card-modern rounded-2xl p-5">
                <h2 className="mb-3 text-xs font-bold uppercase tracking-wider text-slate-500">
                  Inflow vs Outflow Comparison
                </h2>
                <HorizontalBarList
                  items={[
                    {
                      label: 'Cash Collected',
                      value: expData.treasury.cashCollected,
                      max: Math.max(1, expData.treasury.totalCollected, expData.treasury.totalSpent),
                      color: '#10B981',
                      rightText: formatCurrency(expData.treasury.cashCollected),
                    },
                    {
                      label: 'UPI Collected',
                      value: expData.treasury.upiCollected,
                      max: Math.max(1, expData.treasury.totalCollected, expData.treasury.totalSpent),
                      color: '#7C3AED',
                      rightText: formatCurrency(expData.treasury.upiCollected),
                    },
                    {
                      label: 'Cash Spent',
                      value: expData.treasury.cashSpent,
                      max: Math.max(1, expData.treasury.totalCollected, expData.treasury.totalSpent),
                      color: '#E11D48',
                      rightText: formatCurrency(expData.treasury.cashSpent),
                    },
                    {
                      label: 'UPI Spent',
                      value: expData.treasury.upiSpent,
                      max: Math.max(1, expData.treasury.totalCollected, expData.treasury.totalSpent),
                      color: '#F59E0B',
                      rightText: formatCurrency(expData.treasury.upiSpent),
                    },
                  ]}
                />
              </div>
            </div>

            <div className="card-modern overflow-hidden rounded-2xl">
              <table className="w-full text-left text-sm">
                <thead className="bg-slate-50 text-xs font-semibold text-slate-600">
                  <tr>
                    <th className="px-4 py-3">Treasury Summary</th>
                    <th className="px-4 py-3 text-right">Cash</th>
                    <th className="px-4 py-3 text-right">UPI</th>
                    <th className="px-4 py-3 text-right">Total</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 font-mono-num">
                  <tr>
                    <td className="px-4 py-3 font-sans font-semibold text-slate-800">
                      Total Fund Collected
                    </td>
                    <td className="px-4 py-3 text-right text-emerald-700">
                      {formatCurrency(expData.treasury.cashCollected)}
                    </td>
                    <td className="px-4 py-3 text-right text-violet-700">
                      {formatCurrency(expData.treasury.upiCollected)}
                    </td>
                    <td className="px-4 py-3 text-right font-bold text-slate-900">
                      {formatCurrency(expData.treasury.totalCollected)}
                    </td>
                  </tr>
                  <tr>
                    <td className="px-4 py-3 font-sans font-semibold text-slate-800">
                      Total Expenses Spent
                    </td>
                    <td className="px-4 py-3 text-right text-rose-700">
                      -{formatCurrency(expData.treasury.cashSpent)}
                    </td>
                    <td className="px-4 py-3 text-right text-rose-700">
                      -{formatCurrency(expData.treasury.upiSpent)}
                    </td>
                    <td className="px-4 py-3 text-right font-bold text-rose-700">
                      -{formatCurrency(expData.treasury.totalSpent)}
                    </td>
                  </tr>
                  <tr className="bg-slate-50 font-bold">
                    <td className="px-4 py-3 font-sans text-slate-900">
                      Net Remaining Balance
                    </td>
                    <td className="px-4 py-3 text-right text-emerald-800">
                      {formatCurrency(expData.treasury.cashInHand)}
                    </td>
                    <td className="px-4 py-3 text-right text-violet-800">
                      {formatCurrency(expData.treasury.upiBalance)}
                    </td>
                    <td className="px-4 py-3 text-right text-blue-700">
                      {formatCurrency(expData.treasury.netBalance)}
                    </td>
                  </tr>
                </tbody>
              </table>
            </div>

            <div className="card-modern overflow-hidden rounded-2xl">
              <div className="border-b border-slate-100 px-5 py-3 text-xs font-bold uppercase tracking-wider text-slate-500">
                Expenses ({expData.expenses.length})
              </div>
              <div className="overflow-x-auto">
                <table className="w-full text-left text-sm">
                  <thead className="bg-slate-50 text-xs font-semibold text-slate-600">
                    <tr>
                      <th className="px-4 py-2.5">Voucher</th>
                      <th className="px-4 py-2.5">Date</th>
                      <th className="px-4 py-2.5">Title</th>
                      <th className="px-4 py-2.5">Category</th>
                      <th className="px-4 py-2.5">Paid To</th>
                      <th className="px-4 py-2.5">Mode</th>
                      <th className="px-4 py-2.5 text-right">Amount</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {expData.expenses.map((e) => (
                      <tr key={e.id} className="hover:bg-slate-50/70">
                        <td className="px-4 py-2.5 font-mono-num text-xs font-semibold">
                          {e.expense_no}
                        </td>
                        <td className="px-4 py-2.5 text-xs text-slate-600">
                          {formatDateShort(e.spent_at)}
                        </td>
                        <td className="px-4 py-2.5 font-medium text-slate-900">
                          {e.title}
                        </td>
                        <td className="px-4 py-2.5 text-xs text-slate-600">
                          {e.category}
                        </td>
                        <td className="px-4 py-2.5 text-xs text-slate-600">
                          {e.paid_to || '—'}
                        </td>
                        <td className="px-4 py-2.5">
                          <ModeBadge mode={e.payment_mode} />
                        </td>
                        <td className="px-4 py-2.5 text-right font-mono-num font-bold text-rose-700">
                          {formatCurrency(e.amount)}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          </>
        )}

        {/* TARGET FINISHED / NOT FINISHED REPORT */}
        {tab === 'target_status' && (
          <>
            <div className="card-modern flex flex-wrap items-center justify-between gap-3 rounded-2xl p-4">
              <div className="flex flex-wrap items-center gap-2">
                <div className="glass-tray inline-flex rounded-xl p-1">
                  <button
                    type="button"
                    onClick={() => setTargetCompletion('ALL')}
                    className={`rounded-lg px-3 py-1.5 text-xs font-semibold transition-all duration-300 ${
                      targetCompletion === 'ALL'
                        ? 'glass-tab-active text-blue-700'
                        : 'glass-tab-idle text-slate-600 hover:text-slate-900'
                    }`}
                  >
                    Both ({targetData.summary.totalStudents})
                  </button>
                  <button
                    type="button"
                    onClick={() => setTargetCompletion('FINISHED')}
                    className={`inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-semibold transition-all duration-300 ${
                      targetCompletion === 'FINISHED'
                        ? 'glass-tab-active text-emerald-700'
                        : 'glass-tab-idle text-slate-600 hover:text-slate-900'
                    }`}
                  >
                    <CheckCircle2 className="h-3.5 w-3.5" />
                    Target Finished ({targetData.summary.finishedCount})
                  </button>
                  <button
                    type="button"
                    onClick={() => setTargetCompletion('NOT_FINISHED')}
                    className={`inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-semibold transition-all duration-300 ${
                      targetCompletion === 'NOT_FINISHED'
                        ? 'glass-tab-active text-amber-700'
                        : 'glass-tab-idle text-slate-600 hover:text-slate-900'
                    }`}
                  >
                    <Clock className="h-3.5 w-3.5" />
                    Target Not Finished ({targetData.summary.notFinishedCount})
                  </button>
                </div>

                <select
                  value={targetBatchId}
                  onChange={(e) => setTargetBatchId(e.target.value)}
                  className="rounded-lg border border-slate-300 bg-white px-2.5 py-1.5 text-xs"
                >
                  <option value="">All Batches</option>
                  {batches.map((b) => (
                    <option key={b.id} value={b.id}>
                      {b.name}
                    </option>
                  ))}
                </select>

                <select
                  value={targetTeamId}
                  onChange={(e) => setTargetTeamId(e.target.value)}
                  className="rounded-lg border border-slate-300 bg-white px-2.5 py-1.5 text-xs"
                >
                  <option value="">All Teams</option>
                  {teams.map((t) => (
                    <option key={t.id} value={t.id}>
                      {t.name}
                    </option>
                  ))}
                </select>
              </div>

              <div className="flex flex-wrap gap-2">
                <button
                  type="button"
                  onClick={() => downloadTargetStatus('csv')}
                  className="inline-flex items-center gap-1.5 rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-50"
                >
                  <Download className="h-3.5 w-3.5" />
                  CSV
                </button>
                <button
                  type="button"
                  onClick={() => downloadTargetStatus('xlsx')}
                  className="inline-flex items-center gap-1.5 rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-50"
                >
                  <FileSpreadsheet className="h-3.5 w-3.5 text-emerald-600" />
                  Excel
                </button>
                <button
                  type="button"
                  onClick={() =>
                    exportTargetStatusPdf(
                      festName,
                      targetCompletion,
                      targetData.summary,
                      targetData.finished,
                      targetData.notFinished
                    )
                  }
                  className="inline-flex items-center gap-1.5 rounded-lg bg-blue-600 px-3 py-1.5 text-xs font-semibold text-white hover:bg-blue-700"
                >
                  <FileText className="h-3.5 w-3.5" />
                  PDF
                </button>
              </div>
            </div>

            {/* KPIs */}
            <div className="grid grid-cols-2 gap-2.5 sm:gap-3 xl:grid-cols-4">
              <div className="card-modern rounded-xl p-4">
                <div className="text-xs font-semibold text-emerald-700">
                  Target Finished
                </div>
                <div className="mt-1 font-mono-num text-xl font-bold text-emerald-800">
                  {targetData.summary.finishedCount}{' '}
                  <span className="text-xs font-medium text-slate-500">
                    ({targetData.summary.completionPct}%)
                  </span>
                </div>
                <div className="mt-1 font-mono-num text-xs text-slate-500">
                  Collected: {formatCurrency(targetData.summary.finishedCollected)}
                </div>
              </div>
              <div className="card-modern rounded-xl p-4">
                <div className="text-xs font-semibold text-amber-700">
                  Target Not Finished
                </div>
                <div className="mt-1 font-mono-num text-xl font-bold text-amber-800">
                  {targetData.summary.notFinishedCount}{' '}
                  <span className="text-xs font-medium text-slate-500">
                    students
                  </span>
                </div>
                <div className="mt-1 font-mono-num text-xs text-slate-500">
                  Paid so far: {formatCurrency(targetData.summary.notFinishedCollected)}
                </div>
              </div>
              <div className="card-modern rounded-xl p-4">
                <div className="text-xs font-semibold text-rose-700">
                  Pending Target Balance
                </div>
                <div className="mt-1 font-mono-num text-xl font-bold text-rose-700">
                  {formatCurrency(targetData.summary.notFinishedPending)}
                </div>
                <div className="mt-1 text-xs text-slate-500">
                  Remaining to finish targets
                </div>
              </div>
              <div className="card-modern rounded-xl p-4">
                <div className="text-xs font-semibold text-slate-500">
                  Total Filtered Students
                </div>
                <div className="mt-1 font-mono-num text-xl font-bold text-slate-900">
                  {targetData.summary.totalStudents}
                </div>
                <div className="mt-1 text-xs text-slate-500">
                  Across filtered batches &amp; teams
                </div>
              </div>
            </div>

            {/* Charts */}
            <div className="grid grid-cols-1 gap-6 xl:grid-cols-2">
              <div className="card-modern rounded-2xl p-5">
                <h2 className="mb-3 text-xs font-bold uppercase tracking-wider text-slate-500">
                  Target Completion Share
                </h2>
                <DonutChart
                  centerLabel="Finished"
                  centerValue={`${targetData.summary.completionPct}%`}
                  formatAsCurrency={false}
                  segments={[
                    {
                      label: 'Target Finished',
                      value: targetData.summary.finishedCount,
                      color: '#10B981',
                    },
                    {
                      label: 'Target Not Finished',
                      value: targetData.summary.notFinishedCount,
                      color: '#F59E0B',
                    },
                  ]}
                />
              </div>

              <div className="card-modern rounded-2xl p-5">
                <h2 className="mb-3 text-xs font-bold uppercase tracking-wider text-slate-500">
                  Batch-Wise Target Completion Rate
                </h2>
                <HorizontalBarList
                  items={targetData.batchBreakdown.map((b) => ({
                    label: b.name,
                    value: b.finishedCount,
                    max: Math.max(1, b.total),
                    color: '#10B981',
                    rightText: `${b.finishedCount}/${b.total} finished`,
                    subtext:
                      b.pendingBalance > 0
                        ? `Due ${formatCompactCurrency(b.pendingBalance)}`
                        : 'All settled',
                  }))}
                />
              </div>
            </div>

            {targetCompletion !== 'FINISHED' && (
              <StudentReportTable
                title={`Target Not Finished (${targetData.notFinished.length} Students · Pending: ${formatCurrency(targetData.summary.notFinishedPending)})`}
                students={targetData.notFinished}
              />
            )}

            {targetCompletion !== 'NOT_FINISHED' && (
              <StudentReportTable
                title={`Target Finished (${targetData.finished.length} Students · Collected: ${formatCurrency(targetData.summary.finishedCollected)})`}
                students={targetData.finished}
              />
            )}
          </>
        )}
      </div>
    </div>
  );
}

function StudentReportTable({
  title,
  students,
  showRank = false,
  totals,
}: {
  title: string;
  students: StudentRecord[];
  showRank?: boolean;
  totals?: {
    count: number;
    totalTarget: number;
    cashCollected: number;
    upiCollected: number;
    totalCollected: number;
    pendingBalance: number;
  };
}) {
  return (
    <div className="card-modern overflow-hidden rounded-2xl">
      <div className="border-b border-slate-100 px-4 py-3 text-xs font-bold uppercase tracking-wider text-slate-500 sm:px-5">
        {title}
      </div>

      {/* Mobile Cards */}
      <div className="divide-y divide-slate-100 md:hidden">
        {students.length === 0 ? (
          <div className="px-4 py-8 text-center text-xs text-slate-500">
            No student records found.
          </div>
        ) : (
          students.map((s, idx) => (
            <div key={s.id} className="space-y-2 px-4 py-3">
              <div className="flex items-start justify-between gap-2">
                <div className="min-w-0">
                  <div className="flex items-center gap-1.5">
                    {showRank && (
                      <span className="font-mono-num text-xs font-bold text-blue-700">
                        #{s.rank ?? idx + 1}
                      </span>
                    )}
                    <span className="truncate text-sm font-bold text-slate-900">
                      {s.name}
                    </span>
                  </div>
                  <div className="text-xs text-slate-500">
                    {s.roll_no ? `${s.roll_no} · ` : ''}
                    {s.batch_name} · {s.team_name}
                  </div>
                </div>
                <StatusBadge status={s.status} />
              </div>
              <div className="grid grid-cols-3 gap-2 rounded-xl bg-slate-50 p-2 text-center font-mono-num text-xs">
                <div>
                  <div className="text-[10px] text-slate-500">Target</div>
                  <div className="font-semibold text-slate-800">
                    {formatCurrency(s.target_amount)}
                  </div>
                </div>
                <div>
                  <div className="text-[10px] text-slate-500">Paid</div>
                  <div className="font-bold text-emerald-700">
                    {formatCurrency(s.total_paid)}
                  </div>
                </div>
                <div>
                  <div className="text-[10px] text-slate-500">Balance</div>
                  <div className="font-bold text-amber-700">
                    {formatCurrency(s.balance)}
                  </div>
                </div>
              </div>
            </div>
          ))
        )}
        {totals && students.length > 0 && (
          <div className="bg-slate-50 px-4 py-3 font-mono-num text-xs font-bold text-slate-900">
            <div className="font-sans">Grand Total ({totals.count} students)</div>
            <div className="mt-1 flex justify-between text-[11px]">
              <span>Paid: {formatCurrency(totals.totalCollected)}</span>
              <span className="text-amber-700">
                Due: {formatCurrency(totals.pendingBalance)}
              </span>
            </div>
          </div>
        )}
      </div>

      {/* Desktop Table */}
      <div className="hidden overflow-x-auto md:block">
        <table className="w-full text-left text-sm">
          <thead className="bg-slate-50 text-xs font-semibold text-slate-600">
            <tr>
              {showRank && <th className="px-4 py-2.5">Rank</th>}
              <th className="px-4 py-2.5">Roll No</th>
              <th className="px-4 py-2.5">Student</th>
              <th className="px-4 py-2.5">Batch</th>
              <th className="px-4 py-2.5">Team</th>
              <th className="px-4 py-2.5 text-right">Target</th>
              <th className="px-4 py-2.5 text-right">Cash</th>
              <th className="px-4 py-2.5 text-right">UPI</th>
              <th className="px-4 py-2.5 text-right">Total Paid</th>
              <th className="px-4 py-2.5 text-right">Balance</th>
              <th className="px-4 py-2.5">Status</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100">
            {students.length === 0 ? (
              <tr>
                <td
                  colSpan={showRank ? 11 : 10}
                  className="px-4 py-8 text-center text-xs text-slate-500"
                >
                  No student records found.
                </td>
              </tr>
            ) : (
              students.map((s, idx) => (
                <tr key={s.id} className="hover:bg-slate-50/70">
                  {showRank && (
                    <td className="px-4 py-2.5 font-mono-num text-xs font-bold text-slate-500">
                      #{s.rank ?? idx + 1}
                    </td>
                  )}
                  <td className="whitespace-nowrap px-4 py-2.5 font-mono-num text-xs text-slate-600">
                    {s.roll_no || '—'}
                  </td>
                  <td className="px-4 py-2.5 font-semibold text-slate-900">
                    {s.name}
                  </td>
                  <td className="px-4 py-2.5 text-xs text-slate-600">
                    {s.batch_name}
                  </td>
                  <td className="px-4 py-2.5 text-xs text-slate-700">
                    {s.team_name}
                  </td>
                  <td className="px-4 py-2.5 text-right font-mono-num text-slate-600">
                    {formatCurrency(s.target_amount)}
                  </td>
                  <td className="px-4 py-2.5 text-right font-mono-num text-emerald-700">
                    {formatCurrency(s.cash_paid)}
                  </td>
                  <td className="px-4 py-2.5 text-right font-mono-num text-violet-700">
                    {formatCurrency(s.upi_paid)}
                  </td>
                  <td className="px-4 py-2.5 text-right font-mono-num font-bold text-slate-900">
                    {formatCurrency(s.total_paid)}
                  </td>
                  <td className="px-4 py-2.5 text-right font-mono-num text-amber-700">
                    {formatCurrency(s.balance)}
                  </td>
                  <td className="px-4 py-2.5">
                    <StatusBadge status={s.status} />
                  </td>
                </tr>
              ))
            )}
          </tbody>
          {totals && students.length > 0 && (
            <tfoot className="border-t-2 border-slate-200 bg-slate-50 font-mono-num text-xs font-bold text-slate-900">
              <tr>
                <td colSpan={showRank ? 5 : 4} className="px-4 py-3 font-sans">
                  Grand Total ({totals.count} students)
                </td>
                <td className="px-4 py-3 text-right">
                  {formatCurrency(totals.totalTarget)}
                </td>
                <td className="px-4 py-3 text-right text-emerald-700">
                  {formatCurrency(totals.cashCollected)}
                </td>
                <td className="px-4 py-3 text-right text-violet-700">
                  {formatCurrency(totals.upiCollected)}
                </td>
                <td className="px-4 py-3 text-right">
                  {formatCurrency(totals.totalCollected)}
                </td>
                <td className="px-4 py-3 text-right text-amber-700">
                  {formatCurrency(totals.pendingBalance)}
                </td>
                <td />
              </tr>
            </tfoot>
          )}
        </table>
      </div>
    </div>
  );
}

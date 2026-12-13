import {
  ArrowDownRight,
  ArrowUpRight,
  Award,
  BarChart2,
  Clock,
  Layers,
  PieChart,
  Receipt,
  TrendingUp,
  Users,
  Wallet,
} from 'lucide-react';
import {
  DailyCashflowChart,
  DonutChart,
  HorizontalBarList,
  StackedCollectionBarChart,
} from '../components/Charts';
import type { NavTab } from '../components/Sidebar';
import { ModeBadge, StatusBadge } from '../components/StatusBadge';
import type { DashboardPayload } from '../types';
import {
  formatCompactCurrency,
  formatCurrency,
  formatDateTime,
} from '../utils/format';

interface DashboardPageProps {
  data: DashboardPayload;
  onNavigate: (tab: NavTab) => void;
  onQuickPay: () => void;
  onQuickExpense: () => void;
  onOpenBatchReport: () => void;
  onOpenTeamReport: () => void;
  onOpenIndividualReport: (order: 'desc' | 'asc') => void;
  onOpenTargetStatusReport: () => void;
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

export function DashboardPage({
  data,
  onNavigate,
  onQuickPay,
  onQuickExpense,
  onOpenBatchReport,
  onOpenTeamReport,
  onOpenIndividualReport,
  onOpenTargetStatusReport,
}: DashboardPageProps) {
  const {
    kpis,
    batches,
    teams,
    expenseByCategory,
    dailyTrend,
    topContributors,
    pendingFollowups,
    recentTransactions,
    recentExpenses,
  } = data;

  const maxTeamCollected = Math.max(
    1,
    ...teams.map((t) => Math.max(t.total_collected, t.total_target))
  );

  return (
    <div className="space-y-6">
      {/* KPI Strip */}
      <div className="grid grid-cols-2 gap-3 sm:gap-4 xl:grid-cols-4">
        <div
          className="card-modern card-modern-hover animate-card rounded-2xl p-3.5 sm:p-5"
          style={{ animationDelay: '0ms' }}
        >
          <div className="flex items-center justify-between gap-1 text-[11px] font-semibold text-slate-500 sm:text-xs">
            <span className="truncate">Fund Collected</span>
            <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-lg bg-blue-50 text-blue-600 sm:h-7 sm:w-7">
              <ArrowUpRight className="h-3.5 w-3.5 sm:h-4 sm:w-4" />
            </span>
          </div>
          <div className="mt-1.5 truncate font-mono-num text-lg font-extrabold tracking-tight text-slate-900 sm:mt-2 sm:text-2xl">
            {formatCurrency(kpis.totalCollected)}
          </div>
          <div className="mt-2 h-2 w-full overflow-hidden rounded-full bg-slate-100">
            <div
              className="animate-bar-x h-full rounded-full bg-gradient-to-r from-blue-600 to-indigo-600"
              style={{ width: `${Math.min(kpis.collectionRate, 100)}%` }}
            />
          </div>
          <div className="mt-2 flex flex-wrap items-center justify-between gap-1 text-[11px] text-slate-500 sm:text-xs">
            <span>
              {Math.min(kpis.collectionRate, 999)}% of{' '}
              {formatCompactCurrency(kpis.totalTarget)}
            </span>
            <span className="font-mono-num font-semibold text-amber-700">
              Due: {formatCompactCurrency(kpis.pendingBalance)}
            </span>
          </div>
        </div>

        <div
          className="card-modern card-modern-hover animate-card rounded-2xl p-3.5 sm:p-5"
          style={{ animationDelay: '50ms' }}
        >
          <div className="flex items-center justify-between gap-1 text-[11px] font-semibold text-slate-500 sm:text-xs">
            <span className="truncate">Expenses Spent</span>
            <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-lg bg-rose-50 text-rose-600 sm:h-7 sm:w-7">
              <ArrowDownRight className="h-3.5 w-3.5 sm:h-4 sm:w-4" />
            </span>
          </div>
          <div className="mt-1.5 truncate font-mono-num text-lg font-extrabold tracking-tight text-rose-700 sm:mt-2 sm:text-2xl">
            {formatCurrency(kpis.totalExpenses)}
          </div>
          <div className="mt-2 flex flex-wrap items-center justify-between gap-1 text-[11px] text-slate-600 sm:mt-3 sm:text-xs">
            <span className="font-mono-num">
              Cash: {formatCompactCurrency(kpis.cashSpent)}
            </span>
            <span className="font-mono-num">
              UPI: {formatCompactCurrency(kpis.upiSpent)}
            </span>
          </div>
          <div className="mt-1 text-[11px] text-slate-500 sm:text-xs">
            {kpis.expenseCount} voucher(s)
          </div>
        </div>

        <div
          className="card-modern card-modern-hover animate-card rounded-2xl p-3.5 sm:p-5"
          style={{ animationDelay: '100ms' }}
        >
          <div className="flex items-center justify-between gap-1 text-[11px] font-semibold text-slate-500 sm:text-xs">
            <span className="truncate">Net Balance</span>
            <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-lg bg-emerald-50 text-emerald-600 sm:h-7 sm:w-7">
              <Wallet className="h-3.5 w-3.5 sm:h-4 sm:w-4" />
            </span>
          </div>
          <div
            className={`mt-1.5 truncate font-mono-num text-lg font-extrabold tracking-tight sm:mt-2 sm:text-2xl ${
              kpis.netBalance >= 0 ? 'text-emerald-700' : 'text-rose-700'
            }`}
          >
            {formatCurrency(kpis.netBalance)}
          </div>
          <div className="mt-2 grid grid-cols-2 gap-1.5 text-xs sm:mt-3 sm:gap-2">
            <div className="rounded-xl bg-emerald-50/90 px-2 py-1.5 ring-1 ring-emerald-200/70 sm:px-2.5">
              <div className="truncate text-[10px] font-medium text-emerald-700 sm:text-[11px]">
                <span className="sm:hidden">Cash</span>
                <span className="hidden sm:inline">Cash-in-Hand</span>
              </div>
              <div className="truncate font-mono-num text-xs font-bold text-emerald-900">
                {formatCompactCurrency(kpis.cashInHand)}
              </div>
            </div>
            <div className="rounded-xl bg-violet-50/90 px-2 py-1.5 ring-1 ring-violet-200/70 sm:px-2.5">
              <div className="truncate text-[10px] font-medium text-violet-700 sm:text-[11px]">
                <span className="sm:hidden">UPI</span>
                <span className="hidden sm:inline">UPI Balance</span>
              </div>
              <div className="truncate font-mono-num text-xs font-bold text-violet-900">
                {formatCompactCurrency(kpis.upiBalance)}
              </div>
            </div>
          </div>
        </div>

        <div
          className="card-modern card-modern-hover animate-card rounded-2xl p-3.5 sm:p-5"
          style={{ animationDelay: '150ms' }}
        >
          <div className="flex items-center justify-between gap-1 text-[11px] font-semibold text-slate-500 sm:text-xs">
            <span className="truncate">Student Status</span>
            <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-lg bg-slate-100 text-slate-600 sm:h-7 sm:w-7">
              <Users className="h-3.5 w-3.5 sm:h-4 sm:w-4" />
            </span>
          </div>
          <div className="mt-1.5 font-mono-num text-lg font-extrabold tracking-tight text-slate-900 sm:mt-2 sm:text-2xl">
            {kpis.studentCounts.total}{' '}
            <span className="text-xs font-medium text-slate-500 sm:text-sm">
              Students
            </span>
          </div>
          <div className="mt-2 grid grid-cols-3 gap-1 text-center text-xs sm:mt-3 sm:gap-1.5">
            <div className="rounded-xl bg-emerald-50 py-1.5 ring-1 ring-emerald-200/60">
              <div className="font-mono-num font-bold text-emerald-700">
                {kpis.studentCounts.paid}
              </div>
              <div className="text-[10px] text-emerald-700 sm:text-[11px]">Paid</div>
            </div>
            <div className="rounded-xl bg-amber-50 py-1.5 ring-1 ring-amber-200/60">
              <div className="font-mono-num font-bold text-amber-700">
                {kpis.studentCounts.partial}
              </div>
              <div className="text-[10px] text-amber-700 sm:text-[11px]">Part</div>
            </div>
            <div className="rounded-xl bg-rose-50 py-1.5 ring-1 ring-rose-200/60">
              <div className="font-mono-num font-bold text-rose-700">
                {kpis.studentCounts.unpaid}
              </div>
              <div className="text-[10px] text-rose-700 sm:text-[11px]">Unpaid</div>
            </div>
          </div>
        </div>
      </div>

      {kpis.studentCounts.total === 0 && (
        <div className="flex flex-wrap items-center justify-between gap-4 rounded-2xl border border-dashed border-blue-300 bg-blue-50/80 p-6">
          <div>
            <h3 className="text-base font-bold text-slate-900">
              Ready to set up {data.settings.festName} student &amp; fund data
            </h3>
            <p className="mt-1 text-sm text-slate-600">
              Add students manually, bulk-import a CSV/Excel sheet, or load sample fest data from Settings to preview all graphs and reports.
            </p>
          </div>
          <div className="flex flex-wrap gap-2">
            <button
              type="button"
              onClick={() => onNavigate('students')}
              className="rounded-xl bg-blue-600 px-4 py-2 text-sm font-semibold text-white hover:bg-blue-700"
            >
              Go to Students
            </button>
            <button
              type="button"
              onClick={() => onNavigate('settings')}
              className="rounded-xl border border-slate-300 bg-white px-4 py-2 text-sm font-semibold text-slate-700 hover:bg-slate-50"
            >
              Load Sample Data
            </button>
          </div>
        </div>
      )}

      {/* Primary Graphs Row: Batch Collection Stacked Bar Chart + Payment & Status Donuts */}
      <div className="grid grid-cols-1 gap-6 xl:grid-cols-12">
        <div className="card-modern rounded-2xl p-5 xl:col-span-7">
          <div className="mb-3 flex items-center justify-between">
            <div className="flex items-center gap-2">
              <BarChart2 className="h-4 w-4 text-blue-600" />
              <h2 className="text-sm font-bold text-slate-900">
                Batch-Wise Cash vs UPI Graph
              </h2>
            </div>
            <button
              type="button"
              onClick={onOpenBatchReport}
              className="text-xs font-semibold text-blue-600 hover:underline"
            >
              Full Batch Report →
            </button>
          </div>
          <StackedCollectionBarChart
            data={batches.map((b) => ({
              label: b.name,
              cash: b.cash_collected,
              upi: b.upi_collected,
              target: b.total_target,
              sublabel: `${b.paid_count}/${b.student_count} Paid`,
            }))}
          />
        </div>

        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:col-span-5 xl:grid-cols-1">
          <div className="card-modern rounded-2xl p-5">
            <div className="mb-3 flex items-center justify-between">
              <div className="flex items-center gap-2">
                <PieChart className="h-4 w-4 text-emerald-600" />
                <h2 className="text-sm font-bold text-slate-900">
                  Cash vs UPI Share
                </h2>
              </div>
              <span className="font-mono-num text-xs font-semibold text-slate-500">
                Gross Inflow
              </span>
            </div>
            <DonutChart
              centerLabel="Collected"
              centerValue={formatCompactCurrency(kpis.totalCollected)}
              segments={[
                { label: 'Cash', value: kpis.cashCollected, color: '#10B981' },
                { label: 'UPI', value: kpis.upiCollected, color: '#7C3AED' },
              ]}
            />
          </div>

          <div className="card-modern rounded-2xl p-5">
            <div className="mb-3 flex items-center justify-between">
              <div className="flex items-center gap-2">
                <Users className="h-4 w-4 text-blue-600" />
                <h2 className="text-sm font-bold text-slate-900">
                  Student Completion Breakdown
                </h2>
              </div>
              <button
                type="button"
                onClick={onOpenTargetStatusReport}
                className="text-xs font-semibold text-blue-600 hover:underline"
              >
                Target Report →
              </button>
            </div>
            <DonutChart
              centerLabel="Students"
              centerValue={String(kpis.studentCounts.total)}
              formatAsCurrency={false}
              segments={[
                { label: 'Paid', value: kpis.studentCounts.paid, color: '#10B981' },
                {
                  label: 'Partial',
                  value: kpis.studentCounts.partial,
                  color: '#F59E0B',
                },
                {
                  label: 'Unpaid',
                  value: kpis.studentCounts.unpaid,
                  color: '#EF4444',
                },
              ]}
            />
          </div>
        </div>
      </div>

      {/* Second Graphs Row: Team Performance Graph + Daily Cashflow & Expense Category Graph */}
      <div className="grid grid-cols-1 gap-6 xl:grid-cols-12">
        <div className="card-modern min-w-0 rounded-2xl p-5 xl:col-span-4">
          <div className="mb-4 flex items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <Layers className="h-4 w-4 shrink-0 text-violet-600" />
              <h2 className="text-sm font-bold text-slate-900">
                Team-Wise Collection Graph
              </h2>
            </div>
            <button
              type="button"
              onClick={onOpenTeamReport}
              className="shrink-0 text-xs font-semibold text-blue-600 hover:underline"
            >
              Team Report →
            </button>
          </div>
          <HorizontalBarList
            items={teams.map((t) => ({
              label: t.name,
              value: t.total_collected,
              max: maxTeamCollected,
              color: t.color || '#1D4ED8',
              rightText: formatCompactCurrency(t.total_collected),
              subtext: `${t.paid_count}/${t.student_count} paid`,
            }))}
          />
        </div>

        <div className="card-modern min-w-0 rounded-2xl p-5 xl:col-span-4">
          <div className="mb-3 flex items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <TrendingUp className="h-4 w-4 shrink-0 text-blue-600" />
              <h2 className="text-sm font-bold text-slate-900">
                Daily Collections vs Expenses
              </h2>
            </div>
          </div>
          <DailyCashflowChart data={dailyTrend} />
        </div>

        <div className="card-modern min-w-0 rounded-2xl p-5 xl:col-span-4">
          <div className="mb-3 flex items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <Receipt className="h-4 w-4 shrink-0 text-rose-600" />
              <h2 className="text-sm font-bold text-slate-900">
                Expense Categories
              </h2>
            </div>
            <button
              type="button"
              onClick={() => onNavigate('expenses')}
              className="shrink-0 text-xs font-semibold text-rose-600 hover:underline"
            >
              Tracker →
            </button>
          </div>
          {expenseByCategory.length === 0 ? (
            <div className="flex h-44 items-center justify-center text-xs text-slate-400">
              No expenses logged yet
            </div>
          ) : (
            <DonutChart
              stacked
              centerLabel="Spent"
              centerValue={formatCompactCurrency(kpis.totalExpenses)}
              segments={expenseByCategory.map((c, idx) => ({
                label: c.category,
                value: c.total_amount,
                color: EXPENSE_COLORS[idx % EXPENSE_COLORS.length],
              }))}
            />
          )}
        </div>
      </div>

      {/* Top Contributors & Bottom Follow-Up Spotlights */}
      <div className="grid grid-cols-1 gap-6 xl:grid-cols-2">
        <div className="card-modern overflow-hidden rounded-2xl">
          <div className="flex items-center justify-between border-b border-slate-100 px-5 py-4">
            <div className="flex items-center gap-2">
              <Award className="h-4 w-4 text-emerald-600" />
              <h2 className="text-sm font-bold text-slate-900">
                Top Contributors (Top to Bottom)
              </h2>
            </div>
            <button
              type="button"
              onClick={() => onOpenIndividualReport('desc')}
              className="text-xs font-semibold text-blue-600 hover:underline"
            >
              Full Top-to-Bottom Report →
            </button>
          </div>
          <div className="divide-y divide-slate-100">
            {topContributors.length === 0 ? (
              <div className="p-6 text-center text-xs text-slate-500">
                No student data yet
              </div>
            ) : (
              topContributors.map((s, idx) => (
                <div
                  key={s.id}
                  className="flex items-center justify-between px-5 py-3 text-sm transition hover:bg-slate-50/70"
                >
                  <div className="flex min-w-0 items-center gap-3">
                    <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-slate-100 font-mono-num text-xs font-bold text-slate-700">
                      #{idx + 1}
                    </span>
                    <div className="min-w-0">
                      <div className="truncate font-semibold text-slate-900">
                        {s.name}
                      </div>
                      <div className="text-xs text-slate-500">
                        {s.batch_name} · {s.team_name}
                      </div>
                    </div>
                  </div>
                  <div className="ml-3 flex items-center gap-2.5">
                    <StatusBadge status={s.status} />
                    <span className="font-mono-num font-bold text-emerald-700">
                      {formatCurrency(s.total_paid)}
                    </span>
                  </div>
                </div>
              ))
            )}
          </div>
        </div>

        <div className="card-modern overflow-hidden rounded-2xl">
          <div className="flex items-center justify-between border-b border-slate-100 px-5 py-4">
            <div className="flex items-center gap-2">
              <Clock className="h-4 w-4 text-amber-600" />
              <h2 className="text-sm font-bold text-slate-900">
                Follow-Up Spotlight (Bottom to Top)
              </h2>
            </div>
            <button
              type="button"
              onClick={() => onOpenIndividualReport('asc')}
              className="text-xs font-semibold text-amber-700 hover:underline"
            >
              Full Bottom-to-Top Report →
            </button>
          </div>
          <div className="divide-y divide-slate-100">
            {pendingFollowups.length === 0 ? (
              <div className="p-6 text-center text-xs text-slate-500">
                No student data yet
              </div>
            ) : (
              pendingFollowups.map((s) => (
                <div
                  key={s.id}
                  className="flex items-center justify-between px-5 py-3 text-sm transition hover:bg-slate-50/70"
                >
                  <div className="min-w-0">
                    <div className="truncate font-semibold text-slate-900">
                      {s.name}
                    </div>
                    <div className="text-xs text-slate-500">
                      {s.batch_name} · {s.team_name} · Paid:{' '}
                      <span className="font-mono-num">
                        {formatCurrency(s.total_paid)}
                      </span>
                    </div>
                  </div>
                  <div className="ml-3 flex items-center gap-2.5">
                    <StatusBadge status={s.status} />
                    <span className="font-mono-num text-xs font-bold text-amber-700">
                      Due: {formatCurrency(s.balance)}
                    </span>
                  </div>
                </div>
              ))
            )}
          </div>
        </div>
      </div>

      {/* Recent Collections & Expenses Ledger Feed */}
      <div className="grid grid-cols-1 gap-6 xl:grid-cols-2">
        <div className="card-modern overflow-hidden rounded-2xl">
          <div className="flex items-center justify-between border-b border-slate-100 px-5 py-4">
            <h2 className="text-sm font-bold text-slate-900">
              Recent Cash &amp; UPI Collections
            </h2>
            <div className="flex gap-3">
              <button
                type="button"
                onClick={onQuickPay}
                className="text-xs font-semibold text-blue-600 hover:underline"
              >
                + Record
              </button>
              <button
                type="button"
                onClick={() => onNavigate('transactions')}
                className="text-xs font-semibold text-slate-500 hover:text-slate-800"
              >
                View All
              </button>
            </div>
          </div>
          <div className="divide-y divide-slate-100">
            {recentTransactions.length === 0 ? (
              <div className="p-6 text-center text-xs text-slate-500">
                No collections recorded yet
              </div>
            ) : (
              recentTransactions.slice(0, 6).map((tr) => (
                <div
                  key={tr.id}
                  className="flex items-center justify-between px-5 py-3 text-sm transition hover:bg-slate-50/70"
                >
                  <div className="min-w-0">
                    <div className="truncate font-semibold text-slate-900">
                      {tr.student_name}{' '}
                      <span className="font-mono-num text-xs font-normal text-slate-400">
                        {tr.receipt_no}
                      </span>
                    </div>
                    <div className="text-xs text-slate-500">
                      {tr.batch_name} · {tr.team_name} ·{' '}
                      {formatDateTime(tr.paid_at)}
                    </div>
                  </div>
                  <div className="ml-3 flex items-center gap-2.5">
                    <ModeBadge mode={tr.payment_mode} />
                    <span className="font-mono-num font-bold text-emerald-700">
                      +{formatCurrency(tr.amount)}
                    </span>
                  </div>
                </div>
              ))
            )}
          </div>
        </div>

        <div className="card-modern overflow-hidden rounded-2xl">
          <div className="flex items-center justify-between border-b border-slate-100 px-5 py-4">
            <h2 className="text-sm font-bold text-slate-900">
              Recent Expenses
            </h2>
            <div className="flex gap-3">
              <button
                type="button"
                onClick={onQuickExpense}
                className="text-xs font-semibold text-rose-600 hover:underline"
              >
                + Add Expense
              </button>
              <button
                type="button"
                onClick={() => onNavigate('expenses')}
                className="text-xs font-semibold text-slate-500 hover:text-slate-800"
              >
                Tracker →
              </button>
            </div>
          </div>
          <div className="divide-y divide-slate-100">
            {recentExpenses.length === 0 ? (
              <div className="p-6 text-center text-xs text-slate-500">
                No expenses logged yet
              </div>
            ) : (
              recentExpenses.map((e) => (
                <div
                  key={e.id}
                  className="flex items-center justify-between px-5 py-3 text-sm transition hover:bg-slate-50/70"
                >
                  <div className="min-w-0">
                    <div className="truncate font-semibold text-slate-900">
                      {e.title}{' '}
                      <span className="font-mono-num text-xs font-normal text-slate-400">
                        {e.expense_no}
                      </span>
                    </div>
                    <div className="text-xs text-slate-500">
                      {e.category}
                      {e.paid_to ? ` · To: ${e.paid_to}` : ''}
                      {e.team_name ? ` · ${e.team_name}` : ''}
                    </div>
                  </div>
                  <div className="ml-3 flex items-center gap-2.5">
                    <ModeBadge mode={e.payment_mode} />
                    <span className="font-mono-num font-bold text-rose-700">
                      -{formatCurrency(e.amount)}
                    </span>
                  </div>
                </div>
              ))
            )}
          </div>
        </div>
      </div>
    </div>
  );
}

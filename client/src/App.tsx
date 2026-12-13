import { useCallback, useEffect, useState } from 'react';
import { BarChart3, Plus, Receipt } from 'lucide-react';
import { api } from './api/client';
import { BulkImportModal } from './components/BulkImportModal';
import { ExpenseModal } from './components/ExpenseModal';
import { PaymentModal } from './components/PaymentModal';
import { type NavTab, Sidebar } from './components/Sidebar';
import { StudentModal } from './components/StudentModal';
import { AuthProvider, useAuth } from './context/AuthContext';
import { supabaseConfigError } from './lib/supabase';
import { BatchesTeamsPage } from './pages/BatchesTeamsPage';
import { DashboardPage } from './pages/DashboardPage';
import { ExpensesPage } from './pages/ExpensesPage';
import { LoginPage } from './pages/LoginPage';
import { ReportsPage, type ReportTab } from './pages/ReportsPage';
import { SettingsPage } from './pages/SettingsPage';
import { StudentsPage } from './pages/StudentsPage';
import { TransactionsPage } from './pages/TransactionsPage';
import type {
  DashboardPayload,
  ExpenseRecord,
  StudentRecord,
} from './types';

function PortalShell() {
  const { loading, user, logout } = useAuth();
  const [activeTab, setActiveTab] = useState<NavTab>('dashboard');
  const [reportTab, setReportTab] = useState<
    ReportTab | 'individual_bottom'
  >('batch');
  const [dashboard, setDashboard] = useState<DashboardPayload | null>(null);
  const [students, setStudents] = useState<StudentRecord[]>([]);
  const [refreshKey, setRefreshKey] = useState(0);

  const [paymentModalOpen, setPaymentModalOpen] = useState(false);
  const [paymentStudent, setPaymentStudent] = useState<StudentRecord | null>(null);

  const [studentModalOpen, setStudentModalOpen] = useState(false);
  const [editingStudent, setEditingStudent] = useState<StudentRecord | null>(null);

  const [importModalOpen, setImportModalOpen] = useState(false);

  const [expenseModalOpen, setExpenseModalOpen] = useState(false);
  const [editingExpense, setEditingExpense] = useState<ExpenseRecord | null>(null);

  const loadCoreData = useCallback(async () => {
    if (!user) return;
    const [dashRes, studRes] = await Promise.all([
      api.getDashboard(),
      api.getStudents(),
    ]);
    setDashboard(dashRes);
    setStudents(studRes.students);
  }, [user]);

  useEffect(() => {
    loadCoreData();
  }, [loadCoreData, refreshKey]);

  function triggerRefresh() {
    setRefreshKey((k) => k + 1);
  }

  if (supabaseConfigError) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-slate-50 px-4">
        <div className="w-full max-w-lg rounded-2xl border border-rose-200 bg-white p-8 shadow-sm">
          <h1 className="text-lg font-bold text-slate-900">
            Supabase Configuration Missing
          </h1>
          <p className="mt-2 text-sm text-slate-600">{supabaseConfigError}</p>
          <p className="mt-3 text-xs text-slate-500">
            Add <code className="rounded bg-slate-100 px-1.5 py-0.5 font-mono">VITE_SUPABASE_URL</code> and{' '}
            <code className="rounded bg-slate-100 px-1.5 py-0.5 font-mono">VITE_SUPABASE_PUBLISHABLE_KEY</code> in
            your deployment environment variables and redeploy.
          </p>
        </div>
      </div>
    );
  }

  if (loading) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-slate-50 text-sm font-medium text-slate-500">
        Loading Edulit Treasury Portal...
      </div>
    );
  }

  if (!user) {
    return <LoginPage />;
  }

  if (user.role !== 'admin') {
    return (
      <div className="flex min-h-screen items-center justify-center bg-slate-50 px-4">
        <div className="w-full max-w-md rounded-2xl border border-slate-200 bg-white p-8 text-center shadow-sm">
          <h1 className="text-lg font-bold text-slate-900">
            Admin Approval Required
          </h1>
          <p className="mt-2 text-sm text-slate-600">
            Signed in as <span className="font-semibold">{user.email}</span>, but
            an admin account is already configured for this portal. Ask the
            project owner to grant admin access in Supabase, or sign out.
          </p>
          <button
            type="button"
            onClick={logout}
            className="mt-5 inline-flex items-center justify-center rounded-xl bg-slate-900 px-4 py-2 text-sm font-semibold text-white hover:bg-slate-800"
          >
            Sign Out
          </button>
        </div>
      </div>
    );
  }

  const festName = dashboard?.settings.festName || 'Edulit';
  const batches = dashboard?.batches || [];
  const teams = dashboard?.teams || [];

  return (
    <div className="flex min-h-screen flex-col bg-slate-50 lg:flex-row">
      <Sidebar
        festName={festName}
        activeTab={activeTab}
        onNavigate={setActiveTab}
        onAddCash={() => {
          setPaymentStudent(null);
          setPaymentModalOpen(true);
        }}
        user={user}
        onLogout={logout}
      />

      <div className="flex min-w-0 flex-1 flex-col">
        <header className="no-print sticky top-0 z-20 flex items-center justify-between gap-2 border-b border-slate-200/80 bg-white/85 px-4 py-3 backdrop-blur-md sm:px-5 sm:py-3.5">
          <div className="flex min-w-0 items-center gap-2.5">
            <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-gradient-to-br from-blue-600 to-indigo-600 text-white shadow-sm lg:hidden">
              <BarChart3 className="h-4 w-4" />
            </div>
            <div className="min-w-0">
              <div className="truncate text-sm font-extrabold tracking-tight text-slate-900">
                <span className="lg:hidden">{festName} Admin</span>
                <span className="hidden lg:inline">
                  {festName} Fund Collection &amp; Expense Portal
                </span>
              </div>
              <div className="hidden truncate text-xs text-slate-500 sm:block">
                Admin Desk · Signed in as {user.displayName}
              </div>
            </div>
          </div>

          <div className="flex shrink-0 items-center gap-1.5 sm:gap-2">
            <button
              type="button"
              onClick={() => {
                setPaymentStudent(null);
                setPaymentModalOpen(true);
              }}
              className="inline-flex items-center gap-1 rounded-xl bg-gradient-to-r from-blue-600 to-indigo-600 px-3 py-2 text-xs font-semibold text-white shadow-sm shadow-blue-600/20 transition hover:brightness-110 active:scale-[0.98] sm:px-3.5"
            >
              <Plus className="h-3.5 w-3.5" />
              <span className="sm:hidden">Pay</span>
              <span className="hidden sm:inline">Record Cash / UPI</span>
            </button>
            <button
              type="button"
              onClick={() => {
                setEditingExpense(null);
                setExpenseModalOpen(true);
              }}
              className="inline-flex items-center gap-1 rounded-xl border border-rose-200 bg-rose-50 px-3 py-2 text-xs font-semibold text-rose-700 transition hover:bg-rose-100 active:scale-[0.98] sm:px-3.5"
            >
              <Receipt className="h-3.5 w-3.5" />
              <span className="sm:hidden">Expense</span>
              <span className="hidden sm:inline">Add Expense</span>
            </button>
          </div>
        </header>

        <main className="mx-auto w-full max-w-7xl flex-1 p-4 pb-24 sm:p-6 lg:pb-6">
          <div key={activeTab} className="animate-page-enter">
            {activeTab === 'dashboard' && dashboard && (
              <DashboardPage
                data={dashboard}
                onNavigate={setActiveTab}
                onQuickPay={() => {
                  setPaymentStudent(null);
                  setPaymentModalOpen(true);
                }}
                onQuickExpense={() => {
                  setEditingExpense(null);
                  setExpenseModalOpen(true);
                }}
                onOpenBatchReport={() => {
                  setReportTab('batch');
                  setActiveTab('reports');
                }}
                onOpenTeamReport={() => {
                  setReportTab('team');
                  setActiveTab('reports');
                }}
                onOpenIndividualReport={(order) => {
                  setReportTab(order === 'asc' ? 'individual_bottom' : 'individual');
                  setActiveTab('reports');
                }}
                onOpenTargetStatusReport={() => {
                  setReportTab('target_status');
                  setActiveTab('reports');
                }}
              />
            )}

            {activeTab === 'students' && (
              <StudentsPage
                students={students}
                batches={batches}
                teams={teams}
                onRefresh={triggerRefresh}
                onAddStudent={() => {
                  setEditingStudent(null);
                  setStudentModalOpen(true);
                }}
                onEditStudent={(s) => {
                  setEditingStudent(s);
                  setStudentModalOpen(true);
                }}
                onBulkImport={() => setImportModalOpen(true)}
                onPayStudent={(s) => {
                  setPaymentStudent(s);
                  setPaymentModalOpen(true);
                }}
              />
            )}

            {activeTab === 'transactions' && (
              <TransactionsPage
                batches={batches}
                teams={teams}
                refreshKey={refreshKey}
                onQuickPay={() => {
                  setPaymentStudent(null);
                  setPaymentModalOpen(true);
                }}
                onChanged={triggerRefresh}
              />
            )}

            {activeTab === 'expenses' && (
              <ExpensesPage
                festName={festName}
                teams={teams}
                refreshKey={refreshKey}
                onAddExpense={() => {
                  setEditingExpense(null);
                  setExpenseModalOpen(true);
                }}
                onEditExpense={(exp) => {
                  setEditingExpense(exp);
                  setExpenseModalOpen(true);
                }}
                onChanged={triggerRefresh}
              />
            )}

            {activeTab === 'reports' && (
              <ReportsPage
                festName={festName}
                batches={batches}
                teams={teams}
                initialTab={reportTab}
                refreshKey={refreshKey}
              />
            )}

            {activeTab === 'batches_teams' && (
              <BatchesTeamsPage
                batches={batches}
                teams={teams}
                onRefresh={triggerRefresh}
              />
            )}

            {activeTab === 'settings' && dashboard && (
              <SettingsPage
                settings={dashboard.settings}
                onRefresh={triggerRefresh}
              />
            )}
          </div>
        </main>
      </div>

      <PaymentModal
        open={paymentModalOpen}
        initialStudent={paymentStudent}
        students={students}
        defaultCollector={user.displayName}
        onClose={() => setPaymentModalOpen(false)}
        onSaved={triggerRefresh}
      />

      <StudentModal
        open={studentModalOpen}
        editingStudent={editingStudent}
        batches={batches}
        teams={teams}
        onClose={() => setStudentModalOpen(false)}
        onSaved={triggerRefresh}
      />

      <BulkImportModal
        open={importModalOpen}
        onClose={() => setImportModalOpen(false)}
        onImported={triggerRefresh}
      />

      <ExpenseModal
        open={expenseModalOpen}
        editingExpense={editingExpense}
        categories={(dashboard?.expenseByCategory || []).map((c) => c.category)}
        teams={teams}
        onClose={() => setExpenseModalOpen(false)}
        onSaved={triggerRefresh}
      />
    </div>
  );
}

export default function App() {
  return (
    <AuthProvider>
      <PortalShell />
    </AuthProvider>
  );
}

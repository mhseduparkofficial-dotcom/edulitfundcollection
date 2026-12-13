export type PaymentMode = 'CASH' | 'UPI';
export type StudentStatus = 'PAID' | 'PARTIAL' | 'UNPAID';

export interface AdminUser {
  id: string;
  email: string;
  username: string;
  displayName: string;
  role: 'admin' | 'pending';
}

export interface FestSettings {
  festName: string;
  defaultTargetAmount: number;
  currencySymbol: string;
}

export interface BatchSummary {
  id: number;
  name: string;
  target_amount: number | null;
  created_at: string;
  student_count: number;
  paid_count: number;
  partial_count: number;
  unpaid_count: number;
  total_target: number;
  cash_collected: number;
  upi_collected: number;
  total_collected: number;
  pending_balance: number;
  completion_pct: number;
}

export interface TeamSummary {
  id: number;
  name: string;
  color: string;
  leader_name: string;
  created_at: string;
  student_count: number;
  paid_count: number;
  partial_count: number;
  unpaid_count: number;
  total_target: number;
  cash_collected: number;
  upi_collected: number;
  total_collected: number;
  pending_balance: number;
  team_expenses: number;
  completion_pct: number;
}

export interface StudentRecord {
  id: number;
  roll_no: string | null;
  name: string;
  batch_id: number;
  batch_name: string;
  team_id: number;
  team_name: string;
  team_color: string;
  phone: string;
  student_target_override: number | null;
  target_amount: number;
  cash_paid: number;
  upi_paid: number;
  total_paid: number;
  balance: number;
  completion_pct: number;
  status: StudentStatus;
  payment_count: number;
  last_paid_at: string | null;
  created_at: string;
  rank?: number;
}

export interface TransactionRecord {
  id: number;
  receipt_no: string;
  student_id: number;
  student_name: string;
  roll_no: string | null;
  batch_id?: number;
  batch_name: string;
  team_id?: number;
  team_name: string;
  team_color?: string;
  amount: number;
  payment_mode: PaymentMode;
  upi_ref: string;
  collected_by: string;
  notes: string;
  paid_at: string;
  created_at: string;
}

export interface ExpenseRecord {
  id: number;
  expense_no: string;
  title: string;
  category: string;
  amount: number;
  payment_mode: PaymentMode;
  paid_to: string;
  upi_ref: string;
  team_id: number | null;
  team_name: string | null;
  team_color: string | null;
  notes: string;
  spent_at: string;
  created_at: string;
}

export interface DashboardPayload {
  settings: FestSettings;
  kpis: {
    totalTarget: number;
    totalCollected: number;
    cashCollected: number;
    upiCollected: number;
    pendingBalance: number;
    collectionRate: number;
    totalExpenses: number;
    cashSpent: number;
    upiSpent: number;
    expenseCount: number;
    netBalance: number;
    cashInHand: number;
    upiBalance: number;
    studentCounts: {
      total: number;
      paid: number;
      partial: number;
      unpaid: number;
    };
  };
  batches: BatchSummary[];
  teams: TeamSummary[];
  expenseByCategory: Array<{
    category: string;
    total_amount: number;
    cash_amount: number;
    upi_amount: number;
    count: number;
  }>;
  dailyTrend: Array<{
    date: string;
    collected: number;
    spent: number;
  }>;
  topContributors: StudentRecord[];
  pendingFollowups: StudentRecord[];
  recentTransactions: TransactionRecord[];
  recentExpenses: ExpenseRecord[];
}

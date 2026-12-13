import type {
  AdminUser,
  BatchSummary,
  DashboardPayload,
  ExpenseRecord,
  FestSettings,
  PaymentMode,
  StudentRecord,
  TeamSummary,
  TransactionRecord,
} from '../types';

async function request<T>(url: string, options: RequestInit = {}): Promise<T> {
  const res = await fetch(url, {
    credentials: 'include',
    headers: {
      'Content-Type': 'application/json',
      ...(options.headers || {}),
    },
    ...options,
  });

  const data = await res.json().catch(() => ({}));
  if (!res.ok) {
    throw new Error(data?.error || `Request failed (${res.status})`);
  }
  return data as T;
}

export const api = {
  authStatus: () =>
    request<{ needsSetup: boolean; user: AdminUser | null }>('/api/auth/status'),
  setupAdmin: (payload: { username: string; displayName: string; password: string }) =>
    request<{ user: AdminUser }>('/api/auth/setup', {
      method: 'POST',
      body: JSON.stringify(payload),
    }),
  login: (payload: { username: string; password: string }) =>
    request<{ user: AdminUser }>('/api/auth/login', {
      method: 'POST',
      body: JSON.stringify(payload),
    }),
  logout: () => request<{ ok: boolean }>('/api/auth/logout', { method: 'POST' }),
  updatePassword: (payload: {
    currentPassword: string;
    newPassword?: string;
    displayName?: string;
  }) =>
    request<{ ok: boolean; user: AdminUser }>('/api/auth/password', {
      method: 'PUT',
      body: JSON.stringify(payload),
    }),

  getDashboard: () => request<DashboardPayload>('/api/dashboard'),

  getBatches: () => request<{ batches: BatchSummary[] }>('/api/batches'),
  createBatch: (payload: { name: string; targetAmount: number | null }) =>
    request<{ batch: BatchSummary }>('/api/batches', {
      method: 'POST',
      body: JSON.stringify(payload),
    }),
  updateBatch: (id: number, payload: { name?: string; targetAmount?: number | null }) =>
    request<{ batch: BatchSummary }>(`/api/batches/${id}`, {
      method: 'PATCH',
      body: JSON.stringify(payload),
    }),
  deleteBatch: (id: number) =>
    request<{ ok: boolean }>(`/api/batches/${id}`, { method: 'DELETE' }),

  getTeams: () => request<{ teams: TeamSummary[] }>('/api/teams'),
  createTeam: (payload: { name: string; color: string; leaderName: string }) =>
    request<{ team: TeamSummary }>('/api/teams', {
      method: 'POST',
      body: JSON.stringify(payload),
    }),
  updateTeam: (
    id: number,
    payload: { name?: string; color?: string; leaderName?: string }
  ) =>
    request<{ team: TeamSummary }>(`/api/teams/${id}`, {
      method: 'PATCH',
      body: JSON.stringify(payload),
    }),
  deleteTeam: (id: number) =>
    request<{ ok: boolean }>(`/api/teams/${id}`, { method: 'DELETE' }),

  getStudents: (params: Record<string, string | number | undefined> = {}) => {
    const qs = new URLSearchParams();
    for (const [k, v] of Object.entries(params)) {
      if (v !== undefined && v !== '' && v !== 'ALL') qs.set(k, String(v));
    }
    return request<{ students: StudentRecord[] }>(
      `/api/students${qs.toString() ? `?${qs}` : ''}`
    );
  },
  createStudent: (payload: {
    rollNo?: string;
    name: string;
    batchId?: number;
    batchName?: string;
    teamId?: number;
    teamName?: string;
    targetAmount?: number | null;
    phone?: string;
  }) =>
    request<{ student: StudentRecord }>('/api/students', {
      method: 'POST',
      body: JSON.stringify(payload),
    }),
  updateStudent: (
    id: number,
    payload: {
      rollNo?: string;
      name?: string;
      batchId?: number;
      teamId?: number;
      targetAmount?: number | null;
      phone?: string;
    }
  ) =>
    request<{ student: StudentRecord }>(`/api/students/${id}`, {
      method: 'PATCH',
      body: JSON.stringify(payload),
    }),
  deleteStudent: (id: number) =>
    request<{ ok: boolean }>(`/api/students/${id}`, { method: 'DELETE' }),
  importStudents: (rows: Array<Record<string, unknown>>) =>
    request<{ inserted: number; updated: number; errors: string[] }>(
      '/api/students/import',
      {
        method: 'POST',
        body: JSON.stringify({ rows }),
      }
    ),

  getTransactions: (params: Record<string, string | number | undefined> = {}) => {
    const qs = new URLSearchParams();
    for (const [k, v] of Object.entries(params)) {
      if (v !== undefined && v !== '' && v !== 'ALL') qs.set(k, String(v));
    }
    return request<{
      transactions: TransactionRecord[];
      summary: { total: number; cash: number; upi: number; count: number };
    }>(`/api/transactions${qs.toString() ? `?${qs}` : ''}`);
  },
  createTransaction: (payload: {
    studentId: number;
    amount: number;
    paymentMode: PaymentMode;
    upiRef?: string;
    collectedBy?: string;
    notes?: string;
    paidAt?: string;
  }) =>
    request<{ transaction: TransactionRecord; student: StudentRecord }>(
      '/api/transactions',
      {
        method: 'POST',
        body: JSON.stringify(payload),
      }
    ),
  deleteTransaction: (id: number) =>
    request<{ ok: boolean }>(`/api/transactions/${id}`, { method: 'DELETE' }),

  getExpenses: (params: Record<string, string | number | undefined> = {}) => {
    const qs = new URLSearchParams();
    for (const [k, v] of Object.entries(params)) {
      if (v !== undefined && v !== '' && v !== 'ALL') qs.set(k, String(v));
    }
    return request<{
      categories: string[];
      expenses: ExpenseRecord[];
      summary: {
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
      };
      treasury: {
        cashInHand: number;
        upiBalance: number;
        totalCollected: number;
        totalAllExpenses: number;
      };
    }>(`/api/expenses${qs.toString() ? `?${qs}` : ''}`);
  },
  createExpense: (payload: {
    title: string;
    category: string;
    amount: number;
    paymentMode: PaymentMode;
    paidTo?: string;
    upiRef?: string;
    teamId?: number | null;
    notes?: string;
    spentAt?: string;
  }) =>
    request<{ expense: ExpenseRecord }>('/api/expenses', {
      method: 'POST',
      body: JSON.stringify(payload),
    }),
  updateExpense: (
    id: number,
    payload: {
      title?: string;
      category?: string;
      amount?: number;
      paymentMode?: PaymentMode;
      paidTo?: string;
      upiRef?: string;
      teamId?: number | null;
      notes?: string;
      spentAt?: string;
    }
  ) =>
    request<{ expense: ExpenseRecord }>(`/api/expenses/${id}`, {
      method: 'PATCH',
      body: JSON.stringify(payload),
    }),
  deleteExpense: (id: number) =>
    request<{ ok: boolean }>(`/api/expenses/${id}`, { method: 'DELETE' }),

  getBatchReport: (batchId?: string | number) => {
    const qs = batchId ? `?batchId=${batchId}` : '';
    return request<{ summaries: BatchSummary[]; students: StudentRecord[] }>(
      `/api/reports/batch${qs}`
    );
  },
  getTeamReport: (teamId?: string | number) => {
    const qs = teamId ? `?teamId=${teamId}` : '';
    return request<{ summaries: TeamSummary[]; students: StudentRecord[] }>(
      `/api/reports/team${qs}`
    );
  },
  getIndividualReport: (params: {
    order: 'desc' | 'asc';
    batchId?: string | number;
    teamId?: string | number;
    status?: string;
  }) => {
    const qs = new URLSearchParams();
    qs.set('order', params.order);
    if (params.batchId) qs.set('batchId', String(params.batchId));
    if (params.teamId) qs.set('teamId', String(params.teamId));
    if (params.status && params.status !== 'ALL') qs.set('status', params.status);
    return request<{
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
    }>(`/api/reports/individual?${qs}`);
  },
  getExpensesReport: (params: Record<string, string | number | undefined> = {}) => {
    const qs = new URLSearchParams();
    for (const [k, v] of Object.entries(params)) {
      if (v !== undefined && v !== '' && v !== 'ALL') qs.set(k, String(v));
    }
    return request<{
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
    }>(`/api/reports/expenses${qs.toString() ? `?${qs}` : ''}`);
  },
  getTargetStatusReport: (params: {
    completion?: 'ALL' | 'FINISHED' | 'NOT_FINISHED';
    batchId?: string | number;
    teamId?: string | number;
  } = {}) => {
    const qs = new URLSearchParams();
    if (params.completion) qs.set('completion', params.completion);
    if (params.batchId) qs.set('batchId', String(params.batchId));
    if (params.teamId) qs.set('teamId', String(params.teamId));
    return request<{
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
    }>(`/api/reports/target-status${qs.toString() ? `?${qs}` : ''}`);
  },

  getSettings: () => request<{ settings: FestSettings }>('/api/settings'),
  updateSettings: (payload: { festName?: string; defaultTargetAmount?: number }) =>
    request<{ settings: FestSettings }>('/api/settings', {
      method: 'PUT',
      body: JSON.stringify(payload),
    }),
  seedSampleData: () =>
    request<{ ok: boolean }>('/api/settings/seed-sample', { method: 'POST' }),
  clearAllData: () =>
    request<{ ok: boolean }>('/api/settings/clear-data', { method: 'POST' }),
  ensureDefaultBatchesTeams: () =>
    request<{ ok: boolean }>('/api/settings/ensure-defaults', { method: 'POST' }),
};

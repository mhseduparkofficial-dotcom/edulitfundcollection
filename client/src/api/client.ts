import { supabase } from '../lib/supabase';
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

export const EXPENSE_CATEGORIES = [
  'Stage & Sound',
  'Decor & Printing',
  'Food & Refreshments',
  'Prizes & Mementos',
  'Travel & Logistics',
  'Hospitality & Guests',
  'Misc',
];

const TEAM_COLORS = [
  '#1D4ED8',
  '#059669',
  '#7C3AED',
  '#D97706',
  '#DC2626',
  '#0891B2',
  '#DB2777',
];

function throwIfError(error: { message: string; code?: string } | null, fallback?: string): void {
  if (!error) return;
  throw new Error(error.message || fallback || 'Supabase request failed');
}

async function fetchAllRows<T>(
  buildQuery: (from: number, to: number) => PromiseLike<{ data: T[] | null; error: { message: string } | null }>
): Promise<T[]> {
  const pageSize = 1000;
  const rows: T[] = [];
  let from = 0;

  while (true) {
    const { data, error } = await buildQuery(from, from + pageSize - 1);
    throwIfError(error);
    const batch = data || [];
    rows.push(...batch);
    if (batch.length < pageSize) break;
    from += pageSize;
  }

  return rows;
}

function normalizeStudent(row: Record<string, unknown>): StudentRecord {
  return {
    id: Number(row.id),
    roll_no: (row.roll_no as string | null) ?? null,
    name: String(row.name || ''),
    batch_id: Number(row.batch_id),
    batch_name: String(row.batch_name || ''),
    team_id: Number(row.team_id),
    team_name: String(row.team_name || ''),
    team_color: String(row.team_color || '#1D4ED8'),
    phone: String(row.phone || ''),
    student_target_override:
      row.student_target_override === null || row.student_target_override === undefined
        ? null
        : Number(row.student_target_override),
    target_amount: Number(row.target_amount || 0),
    cash_paid: Number(row.cash_paid || 0),
    upi_paid: Number(row.upi_paid || 0),
    total_paid: Number(row.total_paid || 0),
    balance: Number(row.balance || 0),
    completion_pct: Number(row.completion_pct || 0),
    status: (row.status as StudentRecord['status']) || 'UNPAID',
    payment_count: Number(row.payment_count || 0),
    last_paid_at: (row.last_paid_at as string | null) ?? null,
    created_at: String(row.created_at || ''),
  };
}

function normalizeBatch(row: Record<string, unknown>): BatchSummary {
  return {
    id: Number(row.id),
    name: String(row.name || ''),
    target_amount:
      row.target_amount === null || row.target_amount === undefined
        ? null
        : Number(row.target_amount),
    created_at: String(row.created_at || ''),
    student_count: Number(row.student_count || 0),
    paid_count: Number(row.paid_count || 0),
    partial_count: Number(row.partial_count || 0),
    unpaid_count: Number(row.unpaid_count || 0),
    total_target: Number(row.total_target || 0),
    cash_collected: Number(row.cash_collected || 0),
    upi_collected: Number(row.upi_collected || 0),
    total_collected: Number(row.total_collected || 0),
    pending_balance: Number(row.pending_balance || 0),
    completion_pct: Number(row.completion_pct || 0),
  };
}

function normalizeTeam(row: Record<string, unknown>): TeamSummary {
  return {
    id: Number(row.id),
    name: String(row.name || ''),
    color: String(row.color || '#1D4ED8'),
    leader_name: String(row.leader_name || ''),
    created_at: String(row.created_at || ''),
    student_count: Number(row.student_count || 0),
    paid_count: Number(row.paid_count || 0),
    partial_count: Number(row.partial_count || 0),
    unpaid_count: Number(row.unpaid_count || 0),
    total_target: Number(row.total_target || 0),
    cash_collected: Number(row.cash_collected || 0),
    upi_collected: Number(row.upi_collected || 0),
    total_collected: Number(row.total_collected || 0),
    pending_balance: Number(row.pending_balance || 0),
    team_expenses: Number(row.team_expenses || 0),
    completion_pct: Number(row.completion_pct || 0),
  };
}

function normalizeTransaction(row: Record<string, unknown>): TransactionRecord {
  return {
    id: Number(row.id),
    receipt_no: String(row.receipt_no || ''),
    student_id: Number(row.student_id),
    student_name: String(row.student_name || ''),
    roll_no: (row.roll_no as string | null) ?? null,
    batch_id: row.batch_id !== undefined ? Number(row.batch_id) : undefined,
    batch_name: String(row.batch_name || ''),
    team_id: row.team_id !== undefined ? Number(row.team_id) : undefined,
    team_name: String(row.team_name || ''),
    team_color: row.team_color !== undefined ? String(row.team_color) : undefined,
    amount: Number(row.amount || 0),
    payment_mode: (row.payment_mode as PaymentMode) || 'CASH',
    upi_ref: String(row.upi_ref || ''),
    collected_by: String(row.collected_by || ''),
    notes: String(row.notes || ''),
    paid_at: String(row.paid_at || ''),
    created_at: String(row.created_at || ''),
  };
}

function normalizeExpense(row: Record<string, unknown>): ExpenseRecord {
  return {
    id: Number(row.id),
    expense_no: String(row.expense_no || ''),
    title: String(row.title || ''),
    category: String(row.category || ''),
    amount: Number(row.amount || 0),
    payment_mode: (row.payment_mode as PaymentMode) || 'CASH',
    paid_to: String(row.paid_to || ''),
    upi_ref: String(row.upi_ref || ''),
    team_id:
      row.team_id === null || row.team_id === undefined
        ? null
        : Number(row.team_id),
    team_name: (row.team_name as string | null) ?? null,
    team_color: (row.team_color as string | null) ?? null,
    notes: String(row.notes || ''),
    spent_at: String(row.spent_at || ''),
    created_at: String(row.created_at || ''),
  };
}

function sortBatches(list: BatchSummary[]): BatchSummary[] {
  return [...list].sort((a, b) =>
    a.name.localeCompare(b.name, undefined, { numeric: true, sensitivity: 'base' })
  );
}

function sortTeams(list: TeamSummary[]): TeamSummary[] {
  return [...list].sort(
    (a, b) => b.total_collected - a.total_collected || a.name.localeCompare(b.name)
  );
}

function sortStudents(list: StudentRecord[], sort = 'name'): StudentRecord[] {
  const copy = [...list];
  if (sort === 'top_to_bottom' || sort === 'desc') {
    return copy.sort(
      (a, b) =>
        b.total_paid - a.total_paid ||
        b.completion_pct - a.completion_pct ||
        a.name.localeCompare(b.name)
    );
  }
  if (sort === 'bottom_to_top' || sort === 'asc') {
    return copy.sort(
      (a, b) =>
        a.total_paid - b.total_paid ||
        b.balance - a.balance ||
        a.name.localeCompare(b.name)
    );
  }
  if (sort === 'roll_no') {
    return copy.sort(
      (a, b) =>
        (a.roll_no || '').localeCompare(b.roll_no || '', undefined, {
          numeric: true,
          sensitivity: 'base',
        }) || a.name.localeCompare(b.name)
    );
  }
  return copy.sort((a, b) => a.name.localeCompare(b.name) || a.id - b.id);
}

async function fetchProfileForUser(
  userId: string,
  fallbackEmail = '',
  fallbackDisplayName = ''
): Promise<AdminUser> {
  const { data, error } = await supabase
    .from('profiles')
    .select('id, email, display_name, role')
    .eq('id', userId)
    .maybeSingle();

  throwIfError(error);

  const email = data?.email || fallbackEmail;
  const displayName =
    data?.display_name ||
    fallbackDisplayName ||
    email.split('@')[0] ||
    'Edulit Admin';

  return {
    id: userId,
    email,
    username: email.split('@')[0] || 'admin',
    displayName,
    role: data?.role === 'admin' ? 'admin' : 'pending',
  };
}

async function resolveBatchId(batchId?: number, batchName?: string): Promise<number | null> {
  if (batchId) {
    const { data, error } = await supabase
      .from('batches')
      .select('id')
      .eq('id', batchId)
      .maybeSingle();
    throwIfError(error);
    if (data) return Number(data.id);
  }

  const name = String(batchName || '').trim();
  if (!name) return null;

  const { data: existing, error: findErr } = await supabase
    .from('batches')
    .select('id')
    .ilike('name', name)
    .maybeSingle();
  throwIfError(findErr);
  if (existing) return Number(existing.id);

  const { data: created, error: createErr } = await supabase
    .from('batches')
    .insert({ name })
    .select('id')
    .single();
  throwIfError(createErr);
  if (!created) throw new Error('Failed to create batch');
  return Number(created.id);
}

async function resolveTeamId(teamId?: number, teamName?: string): Promise<number | null> {
  if (teamId) {
    const { data, error } = await supabase
      .from('teams')
      .select('id')
      .eq('id', teamId)
      .maybeSingle();
    throwIfError(error);
    if (data) return Number(data.id);
  }

  const name = String(teamName || '').trim();
  if (!name) return null;

  const { data: existing, error: findErr } = await supabase
    .from('teams')
    .select('id')
    .ilike('name', name)
    .maybeSingle();
  throwIfError(findErr);
  if (existing) return Number(existing.id);

  const { count, error: countErr } = await supabase
    .from('teams')
    .select('*', { count: 'exact', head: true });
  throwIfError(countErr);

  const color = TEAM_COLORS[(count || 0) % TEAM_COLORS.length];
  const { data: created, error: createErr } = await supabase
    .from('teams')
    .insert({ name, color })
    .select('id')
    .single();
  throwIfError(createErr);
  if (!created) throw new Error('Failed to create team');
  return Number(created.id);
}

async function fetchSettings(): Promise<FestSettings> {
  const { data, error } = await supabase.from('settings').select('key, value');
  throwIfError(error);
  const map: Record<string, string> = {};
  for (const row of data || []) {
    map[row.key] = row.value;
  }
  return {
    festName: map.fest_name || 'Edulit',
    defaultTargetAmount: Number(map.default_target_amount ?? 0) || 0,
    currencySymbol: map.currency_symbol || '₹',
  };
}

async function fetchStudentsInternal(
  params: Record<string, string | number | undefined> = {}
): Promise<StudentRecord[]> {
  const raw = await fetchAllRows<Record<string, unknown>>((from, to) => {
    let query = supabase.from('student_summaries').select('*').range(from, to);
    if (params.batchId) query = query.eq('batch_id', Number(params.batchId));
    if (params.teamId) query = query.eq('team_id', Number(params.teamId));
    if (
      params.status &&
      ['PAID', 'PARTIAL', 'UNPAID'].includes(String(params.status).toUpperCase())
    ) {
      query = query.eq('status', String(params.status).toUpperCase());
    }
    if (params.search && String(params.search).trim()) {
      const q = String(params.search).trim().replace(/,/g, ' ');
      query = query.or(
        `name.ilike.%${q}%,roll_no.ilike.%${q}%,batch_name.ilike.%${q}%,team_name.ilike.%${q}%`
      );
    }
    return query;
  });

  return sortStudents(
    raw.map(normalizeStudent),
    params.sort ? String(params.sort) : 'name'
  );
}

async function fetchBatchesInternal(): Promise<BatchSummary[]> {
  const raw = await fetchAllRows<Record<string, unknown>>((from, to) =>
    supabase.from('batch_summaries').select('*').range(from, to)
  );
  return sortBatches(raw.map(normalizeBatch));
}

async function fetchTeamsInternal(): Promise<TeamSummary[]> {
  const raw = await fetchAllRows<Record<string, unknown>>((from, to) =>
    supabase.from('team_summaries').select('*').range(from, to)
  );
  return sortTeams(raw.map(normalizeTeam));
}

async function fetchTransactionsInternal(
  params: Record<string, string | number | undefined> = {}
): Promise<TransactionRecord[]> {
  const raw = await fetchAllRows<Record<string, unknown>>((from, to) => {
    let query = supabase
      .from('transaction_details')
      .select('*')
      .order('paid_at', { ascending: false })
      .order('id', { ascending: false })
      .range(from, to);

    if (
      params.mode &&
      ['CASH', 'UPI'].includes(String(params.mode).toUpperCase())
    ) {
      query = query.eq('payment_mode', String(params.mode).toUpperCase());
    }
    if (params.batchId) query = query.eq('batch_id', Number(params.batchId));
    if (params.teamId) query = query.eq('team_id', Number(params.teamId));
    if (params.studentId) query = query.eq('student_id', Number(params.studentId));
    if (params.search && String(params.search).trim()) {
      const q = String(params.search).trim().replace(/,/g, ' ');
      query = query.or(
        `student_name.ilike.%${q}%,roll_no.ilike.%${q}%,receipt_no.ilike.%${q}%,upi_ref.ilike.%${q}%,collected_by.ilike.%${q}%`
      );
    }
    return query;
  });

  return raw.map(normalizeTransaction);
}

async function fetchExpensesInternal(
  params: Record<string, string | number | undefined> = {}
): Promise<ExpenseRecord[]> {
  const raw = await fetchAllRows<Record<string, unknown>>((from, to) => {
    let query = supabase
      .from('expense_details')
      .select('*')
      .order('spent_at', { ascending: false })
      .order('id', { ascending: false })
      .range(from, to);

    if (params.category && params.category !== 'ALL') {
      query = query.eq('category', String(params.category));
    }
    if (
      params.mode &&
      ['CASH', 'UPI'].includes(String(params.mode).toUpperCase())
    ) {
      query = query.eq('payment_mode', String(params.mode).toUpperCase());
    }
    if (params.teamId === 'GENERAL') {
      query = query.is('team_id', null);
    } else if (params.teamId) {
      query = query.eq('team_id', Number(params.teamId));
    }
    if (params.search && String(params.search).trim()) {
      const q = String(params.search).trim().replace(/,/g, ' ');
      query = query.or(
        `title.ilike.%${q}%,expense_no.ilike.%${q}%,paid_to.ilike.%${q}%,upi_ref.ilike.%${q}%,notes.ilike.%${q}%`
      );
    }
    return query;
  });

  return raw.map(normalizeExpense);
}

export const api = {
  async authStatus(): Promise<{ needsSetup: boolean; user: AdminUser | null }> {
    const [{ data: statusRow, error: statusErr }, { data: sessionData, error: sessionErr }] =
      await Promise.all([
        supabase.from('portal_status').select('has_admin').eq('id', 1).maybeSingle(),
        supabase.auth.getSession(),
      ]);

    throwIfError(statusErr);
    throwIfError(sessionErr);

    const needsSetup = !(statusRow?.has_admin ?? false);
    const sessionUser = sessionData.session?.user;
    if (!sessionUser) {
      return { needsSetup, user: null };
    }

    const user = await fetchProfileForUser(
      sessionUser.id,
      sessionUser.email || '',
      String(sessionUser.user_metadata?.display_name || '')
    );
    return { needsSetup, user };
  },

  async setupAdmin(payload: {
    email: string;
    displayName: string;
    password: string;
  }): Promise<{ user: AdminUser | null; needsEmailConfirmation: boolean }> {
    const email = payload.email.trim();
    const displayName = payload.displayName.trim() || email.split('@')[0] || 'Edulit Admin';

    if (!email || !email.includes('@')) {
      throw new Error('Please enter a valid email address');
    }
    if (payload.password.length < 6) {
      throw new Error('Password must be at least 6 characters');
    }

    const { error: fnErr } = await supabase.functions.invoke('setup-admin', {
      body: { email, displayName, password: payload.password },
    });
    if (fnErr) {
      let message = fnErr.message || 'Failed to create admin account';
      const ctx = (fnErr as { context?: Response }).context;
      if (ctx && typeof ctx.json === 'function') {
        const body = await ctx.json().catch(() => null);
        if (body?.error) message = String(body.error);
      }
      throw new Error(message);
    }

    const { data, error: signInErr } = await supabase.auth.signInWithPassword({
      email,
      password: payload.password,
    });
    throwIfError(signInErr);
    if (!data.user) {
      return { user: null, needsEmailConfirmation: false };
    }

    const user = await fetchProfileForUser(data.user.id, email, displayName);
    return { user, needsEmailConfirmation: false };
  },

  async login(payload: { email: string; password: string }): Promise<{ user: AdminUser }> {
    const email = payload.email.trim();
    const { data, error } = await supabase.auth.signInWithPassword({
      email,
      password: payload.password,
    });
    throwIfError(error);
    if (!data.user) throw new Error('Invalid email or password');

    const user = await fetchProfileForUser(
      data.user.id,
      data.user.email || email,
      String(data.user.user_metadata?.display_name || '')
    );
    return { user };
  },

  async logout(): Promise<{ ok: boolean }> {
    const { error } = await supabase.auth.signOut();
    throwIfError(error);
    return { ok: true };
  },

  async updatePassword(payload: {
    currentPassword: string;
    newPassword?: string;
    displayName?: string;
  }): Promise<{ ok: boolean; user: AdminUser }> {
    const {
      data: { user: authUser },
      error: userErr,
    } = await supabase.auth.getUser();
    throwIfError(userErr);
    if (!authUser || !authUser.email) {
      throw new Error('Not signed in');
    }

    const newPassword = payload.newPassword?.trim();
    if (newPassword && newPassword.length < 6) {
      throw new Error('New password must be at least 6 characters');
    }

    const { error: verifyErr } = await supabase.auth.signInWithPassword({
      email: authUser.email,
      password: payload.currentPassword,
    });
    if (verifyErr) throw new Error('Current password is incorrect');

    if (newPassword) {
      const { error: pwdErr } = await supabase.auth.updateUser({
        password: newPassword,
        current_password: payload.currentPassword,
      });
      throwIfError(pwdErr);
    }

    const nextDisplayName = payload.displayName?.trim();
    if (nextDisplayName) {
      const { error: profErr } = await supabase
        .from('profiles')
        .update({ display_name: nextDisplayName })
        .eq('id', authUser.id);
      throwIfError(profErr);

      const { error: metaErr } = await supabase.auth.updateUser({
        data: { display_name: nextDisplayName },
      });
      throwIfError(metaErr);
    }

    const updated = await fetchProfileForUser(
      authUser.id,
      authUser.email,
      nextDisplayName || ''
    );
    return { ok: true, user: updated };
  },

  async getDashboard(): Promise<DashboardPayload> {
    const [settings, students, batches, teams, allTransactions, allExpenses] =
      await Promise.all([
        fetchSettings(),
        fetchStudentsInternal(),
        fetchBatchesInternal(),
        fetchTeamsInternal(),
        fetchTransactionsInternal(),
        fetchExpensesInternal(),
      ]);

    let totalTarget = 0;
    let cashCollected = 0;
    let upiCollected = 0;
    let totalCollected = 0;
    let pendingBalance = 0;
    let paid = 0;
    let partial = 0;
    let unpaid = 0;

    for (const s of students) {
      totalTarget += s.target_amount;
      cashCollected += s.cash_paid;
      upiCollected += s.upi_paid;
      totalCollected += s.total_paid;
      pendingBalance += s.balance;
      if (s.status === 'PAID') paid += 1;
      else if (s.status === 'PARTIAL') partial += 1;
      else unpaid += 1;
    }

    let totalExpenses = 0;
    let cashSpent = 0;
    let upiSpent = 0;
    const catMap = new Map<
      string,
      { category: string; total_amount: number; cash_amount: number; upi_amount: number; count: number }
    >();
    const dayMap = new Map<string, { date: string; collected: number; spent: number }>();

    for (const tr of allTransactions) {
      const day = tr.paid_at ? tr.paid_at.slice(0, 10) : '';
      if (day) {
        const cur = dayMap.get(day) || { date: day, collected: 0, spent: 0 };
        cur.collected += tr.amount;
        dayMap.set(day, cur);
      }
    }

    for (const exp of allExpenses) {
      totalExpenses += exp.amount;
      if (exp.payment_mode === 'CASH') cashSpent += exp.amount;
      else upiSpent += exp.amount;

      const curCat = catMap.get(exp.category) || {
        category: exp.category,
        total_amount: 0,
        cash_amount: 0,
        upi_amount: 0,
        count: 0,
      };
      curCat.total_amount += exp.amount;
      if (exp.payment_mode === 'CASH') curCat.cash_amount += exp.amount;
      else curCat.upi_amount += exp.amount;
      curCat.count += 1;
      catMap.set(exp.category, curCat);

      const day = exp.spent_at ? exp.spent_at.slice(0, 10) : '';
      if (day) {
        const cur = dayMap.get(day) || { date: day, collected: 0, spent: 0 };
        cur.spent += exp.amount;
        dayMap.set(day, cur);
      }
    }

    const expenseByCategory = Array.from(catMap.values()).sort(
      (a, b) => b.total_amount - a.total_amount
    );
    const dailyTrend = Array.from(dayMap.values())
      .sort((a, b) => a.date.localeCompare(b.date))
      .slice(-14);

    const topContributors = [...students]
      .sort((a, b) => b.total_paid - a.total_paid || a.name.localeCompare(b.name))
      .slice(0, 5);
    const pendingFollowups = [...students]
      .sort(
        (a, b) =>
          a.total_paid - b.total_paid ||
          b.balance - a.balance ||
          a.name.localeCompare(b.name)
      )
      .slice(0, 5);

    return {
      settings,
      kpis: {
        totalTarget,
        totalCollected,
        cashCollected,
        upiCollected,
        pendingBalance,
        collectionRate:
          totalTarget > 0
            ? Number(((totalCollected * 100) / totalTarget).toFixed(1))
            : 0,
        totalExpenses,
        cashSpent,
        upiSpent,
        expenseCount: allExpenses.length,
        netBalance: totalCollected - totalExpenses,
        cashInHand: cashCollected - cashSpent,
        upiBalance: upiCollected - upiSpent,
        studentCounts: {
          total: students.length,
          paid,
          partial,
          unpaid,
        },
      },
      batches,
      teams,
      expenseByCategory,
      dailyTrend,
      topContributors,
      pendingFollowups,
      recentTransactions: allTransactions.slice(0, 10),
      recentExpenses: allExpenses.slice(0, 6),
    };
  },

  async getBatches(): Promise<{ batches: BatchSummary[] }> {
    return { batches: await fetchBatchesInternal() };
  },

  async createBatch(payload: {
    name: string;
    targetAmount: number | null;
  }): Promise<{ batch: BatchSummary }> {
    const name = payload.name.trim();
    if (!name) throw new Error('Batch name is required');
    if (
      payload.targetAmount !== null &&
      (!Number.isFinite(payload.targetAmount) || payload.targetAmount < 0)
    ) {
      throw new Error('Target amount must be 0 or greater');
    }

    const { data, error } = await supabase
      .from('batches')
      .insert({ name, target_amount: payload.targetAmount })
      .select('id')
      .single();

    if (error) {
      if (error.code === '23505') {
        throw new Error(`Batch "${name}" already exists`);
      }
      throw new Error(error.message);
    }

    const { data: summary, error: sumErr } = await supabase
      .from('batch_summaries')
      .select('*')
      .eq('id', data.id)
      .single();
    throwIfError(sumErr);

    return { batch: normalizeBatch(summary) };
  },

  async updateBatch(
    id: number,
    payload: { name?: string; targetAmount?: number | null }
  ): Promise<{ batch: BatchSummary }> {
    const patch: Record<string, unknown> = {};
    if (payload.name !== undefined) {
      const name = payload.name.trim();
      if (!name) throw new Error('Batch name is required');
      patch.name = name;
    }
    if (payload.targetAmount !== undefined) {
      if (
        payload.targetAmount !== null &&
        (!Number.isFinite(payload.targetAmount) || payload.targetAmount < 0)
      ) {
        throw new Error('Target amount must be 0 or greater');
      }
      patch.target_amount = payload.targetAmount;
    }

    const { error } = await supabase.from('batches').update(patch).eq('id', id);
    if (error) {
      if (error.code === '23505') {
        throw new Error(`Batch "${patch.name}" already exists`);
      }
      throw new Error(error.message);
    }

    const { data: summary, error: sumErr } = await supabase
      .from('batch_summaries')
      .select('*')
      .eq('id', id)
      .single();
    throwIfError(sumErr);

    return { batch: normalizeBatch(summary) };
  },

  async deleteBatch(id: number): Promise<{ ok: boolean }> {
    const { count, error: countErr } = await supabase
      .from('students')
      .select('*', { count: 'exact', head: true })
      .eq('batch_id', id);
    throwIfError(countErr);
    if ((count || 0) > 0) {
      throw new Error(
        `Cannot delete batch: ${count} student(s) are still assigned to it`
      );
    }

    const { error } = await supabase.from('batches').delete().eq('id', id);
    throwIfError(error);
    return { ok: true };
  },

  async getTeams(): Promise<{ teams: TeamSummary[] }> {
    return { teams: await fetchTeamsInternal() };
  },

  async createTeam(payload: {
    name: string;
    color: string;
    leaderName: string;
  }): Promise<{ team: TeamSummary }> {
    const name = payload.name.trim();
    if (!name) throw new Error('Team name is required');

    const { data, error } = await supabase
      .from('teams')
      .insert({
        name,
        color: payload.color.trim() || '#1D4ED8',
        leader_name: payload.leaderName.trim(),
      })
      .select('id')
      .single();

    if (error) {
      if (error.code === '23505') {
        throw new Error(`Team "${name}" already exists`);
      }
      throw new Error(error.message);
    }

    const { data: summary, error: sumErr } = await supabase
      .from('team_summaries')
      .select('*')
      .eq('id', data.id)
      .single();
    throwIfError(sumErr);

    return { team: normalizeTeam(summary) };
  },

  async updateTeam(
    id: number,
    payload: { name?: string; color?: string; leaderName?: string }
  ): Promise<{ team: TeamSummary }> {
    const patch: Record<string, unknown> = {};
    if (payload.name !== undefined) {
      const name = payload.name.trim();
      if (!name) throw new Error('Team name is required');
      patch.name = name;
    }
    if (payload.color !== undefined) {
      patch.color = payload.color.trim() || '#1D4ED8';
    }
    if (payload.leaderName !== undefined) {
      patch.leader_name = payload.leaderName.trim();
    }

    const { error } = await supabase.from('teams').update(patch).eq('id', id);
    if (error) {
      if (error.code === '23505') {
        throw new Error(`Team "${patch.name}" already exists`);
      }
      throw new Error(error.message);
    }

    const { data: summary, error: sumErr } = await supabase
      .from('team_summaries')
      .select('*')
      .eq('id', id)
      .single();
    throwIfError(sumErr);

    return { team: normalizeTeam(summary) };
  },

  async deleteTeam(id: number): Promise<{ ok: boolean }> {
    const { count, error: countErr } = await supabase
      .from('students')
      .select('*', { count: 'exact', head: true })
      .eq('team_id', id);
    throwIfError(countErr);
    if ((count || 0) > 0) {
      throw new Error(
        `Cannot delete team: ${count} student(s) are still assigned to it`
      );
    }

    const { error } = await supabase.from('teams').delete().eq('id', id);
    throwIfError(error);
    return { ok: true };
  },

  async getStudents(
    params: Record<string, string | number | undefined> = {}
  ): Promise<{ students: StudentRecord[] }> {
    return { students: await fetchStudentsInternal(params) };
  },

  async createStudent(payload: {
    rollNo?: string;
    name: string;
    batchId?: number;
    batchName?: string;
    teamId?: number;
    teamName?: string;
    targetAmount?: number | null;
    phone?: string;
  }): Promise<{ student: StudentRecord }> {
    const name = payload.name.trim();
    const rollNo = payload.rollNo?.trim() || null;
    const phone = payload.phone?.trim() || '';
    const targetAmount =
      payload.targetAmount === undefined ? null : payload.targetAmount;

    if (!name) throw new Error('Student name is required');
    if (
      targetAmount !== null &&
      (!Number.isFinite(targetAmount) || targetAmount < 0)
    ) {
      throw new Error('Target amount must be 0 or greater');
    }

    const [batchId, teamId] = await Promise.all([
      resolveBatchId(payload.batchId, payload.batchName),
      resolveTeamId(payload.teamId, payload.teamName),
    ]);

    if (!batchId) throw new Error('Batch is required');
    if (!teamId) throw new Error('Team is required');

    const { data, error } = await supabase
      .from('students')
      .insert({
        roll_no: rollNo,
        name,
        batch_id: batchId,
        team_id: teamId,
        target_amount: targetAmount,
        phone,
      })
      .select('id')
      .single();

    if (error) {
      if (error.code === '23505') {
        throw new Error(`Roll No "${rollNo}" is already registered`);
      }
      throw new Error(error.message);
    }

    const { data: summary, error: sumErr } = await supabase
      .from('student_summaries')
      .select('*')
      .eq('id', data.id)
      .single();
    throwIfError(sumErr);

    return { student: normalizeStudent(summary) };
  },

  async updateStudent(
    id: number,
    payload: {
      rollNo?: string;
      name?: string;
      batchId?: number;
      teamId?: number;
      targetAmount?: number | null;
      phone?: string;
    }
  ): Promise<{ student: StudentRecord }> {
    const patch: Record<string, unknown> = {};
    if (payload.name !== undefined) {
      const name = payload.name.trim();
      if (!name) throw new Error('Student name is required');
      patch.name = name;
    }
    if (payload.rollNo !== undefined) {
      patch.roll_no = payload.rollNo.trim() || null;
    }
    if (payload.phone !== undefined) {
      patch.phone = payload.phone.trim();
    }
    if (payload.targetAmount !== undefined) {
      if (
        payload.targetAmount !== null &&
        (!Number.isFinite(payload.targetAmount) || payload.targetAmount < 0)
      ) {
        throw new Error('Target amount must be 0 or greater');
      }
      patch.target_amount = payload.targetAmount;
    }
    if (payload.batchId !== undefined) patch.batch_id = payload.batchId;
    if (payload.teamId !== undefined) patch.team_id = payload.teamId;

    const { error } = await supabase.from('students').update(patch).eq('id', id);
    if (error) {
      if (error.code === '23505') {
        throw new Error(`Roll No "${patch.roll_no}" is already registered`);
      }
      throw new Error(error.message);
    }

    const { data: summary, error: sumErr } = await supabase
      .from('student_summaries')
      .select('*')
      .eq('id', id)
      .single();
    throwIfError(sumErr);

    return { student: normalizeStudent(summary) };
  },

  async deleteStudent(id: number): Promise<{ ok: boolean }> {
    const { error } = await supabase.from('students').delete().eq('id', id);
    throwIfError(error);
    return { ok: true };
  },

  async importStudents(
    rows: Array<Record<string, unknown>>
  ): Promise<{ inserted: number; updated: number; errors: string[] }> {
    const { data, error } = await supabase.rpc('import_students', {
      p_rows: rows,
    });
    throwIfError(error);
    return {
      inserted: Number(data?.inserted || 0),
      updated: Number(data?.updated || 0),
      errors: Array.isArray(data?.errors) ? data.errors.map(String) : [],
    };
  },

  async getTransactions(
    params: Record<string, string | number | undefined> = {}
  ): Promise<{
    transactions: TransactionRecord[];
    summary: { total: number; cash: number; upi: number; count: number };
  }> {
    const transactions = await fetchTransactionsInternal(params);
    const summary = transactions.reduce(
      (acc, tr) => {
        acc.total += tr.amount;
        if (tr.payment_mode === 'CASH') acc.cash += tr.amount;
        else acc.upi += tr.amount;
        return acc;
      },
      { total: 0, cash: 0, upi: 0, count: transactions.length }
    );
    return { transactions, summary };
  },

  async createTransaction(payload: {
    studentId: number;
    amount: number;
    paymentMode: PaymentMode;
    upiRef?: string;
    collectedBy?: string;
    notes?: string;
    paidAt?: string;
  }): Promise<{ transaction: TransactionRecord; student: StudentRecord }> {
    if (!payload.studentId) throw new Error('Student is required');
    if (!Number.isFinite(payload.amount) || payload.amount <= 0) {
      throw new Error('Amount must be greater than 0');
    }

    const paymentMode = payload.paymentMode;
    const { data: inserted, error } = await supabase
      .from('transactions')
      .insert({
        receipt_no: '',
        student_id: payload.studentId,
        amount: payload.amount,
        payment_mode: paymentMode,
        upi_ref: paymentMode === 'UPI' ? payload.upiRef?.trim() || '' : '',
        collected_by: payload.collectedBy?.trim() || 'Admin',
        notes: payload.notes?.trim() || '',
        paid_at: payload.paidAt
          ? new Date(payload.paidAt).toISOString()
          : new Date().toISOString(),
      })
      .select('id')
      .single();
    throwIfError(error);
    if (!inserted) throw new Error('Failed to record transaction');

    const [{ data: trRow, error: trErr }, { data: studRow, error: studErr }] =
      await Promise.all([
        supabase
          .from('transaction_details')
          .select('*')
          .eq('id', inserted.id)
          .single(),
        supabase
          .from('student_summaries')
          .select('*')
          .eq('id', payload.studentId)
          .single(),
      ]);
    throwIfError(trErr);
    throwIfError(studErr);

    return {
      transaction: normalizeTransaction(trRow),
      student: normalizeStudent(studRow),
    };
  },

  async deleteTransaction(id: number): Promise<{ ok: boolean }> {
    const { error } = await supabase.from('transactions').delete().eq('id', id);
    throwIfError(error);
    return { ok: true };
  },

  async getExpenses(
    params: Record<string, string | number | undefined> = {}
  ): Promise<{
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
  }> {
    const [expenses, allTransactions, allExpenses] = await Promise.all([
      fetchExpensesInternal(params),
      fetchTransactionsInternal(),
      fetchExpensesInternal(),
    ]);

    const byCategoryMap = new Map<
      string,
      { category: string; total: number; cash: number; upi: number; count: number }
    >();
    let total = 0;
    let cash = 0;
    let upi = 0;

    for (const exp of expenses) {
      total += exp.amount;
      if (exp.payment_mode === 'CASH') cash += exp.amount;
      else upi += exp.amount;

      const cur = byCategoryMap.get(exp.category) || {
        category: exp.category,
        total: 0,
        cash: 0,
        upi: 0,
        count: 0,
      };
      cur.total += exp.amount;
      if (exp.payment_mode === 'CASH') cur.cash += exp.amount;
      else cur.upi += exp.amount;
      cur.count += 1;
      byCategoryMap.set(exp.category, cur);
    }

    let cashCollected = 0;
    let upiCollected = 0;
    for (const tr of allTransactions) {
      if (tr.payment_mode === 'CASH') cashCollected += tr.amount;
      else upiCollected += tr.amount;
    }

    let cashSpent = 0;
    let upiSpent = 0;
    const customCatSet = new Set<string>();
    for (const exp of allExpenses) {
      if (exp.payment_mode === 'CASH') cashSpent += exp.amount;
      else upiSpent += exp.amount;
      if (exp.category && !EXPENSE_CATEGORIES.includes(exp.category)) {
        customCatSet.add(exp.category);
      }
    }

    return {
      categories: [
        ...EXPENSE_CATEGORIES,
        ...Array.from(customCatSet).sort((a, b) => a.localeCompare(b)),
      ],
      expenses,
      summary: {
        total,
        cash,
        upi,
        count: expenses.length,
        byCategory: Array.from(byCategoryMap.values()).sort(
          (a, b) => b.total - a.total
        ),
      },
      treasury: {
        cashInHand: cashCollected - cashSpent,
        upiBalance: upiCollected - upiSpent,
        totalCollected: cashCollected + upiCollected,
        totalAllExpenses: cashSpent + upiSpent,
      },
    };
  },

  async createExpense(payload: {
    title: string;
    category: string;
    amount: number;
    paymentMode: PaymentMode;
    paidTo?: string;
    upiRef?: string;
    teamId?: number | null;
    notes?: string;
    spentAt?: string;
  }): Promise<{ expense: ExpenseRecord }> {
    const title = payload.title.trim();
    if (!title) throw new Error('Expense title is required');
    if (!Number.isFinite(payload.amount) || payload.amount <= 0) {
      throw new Error('Amount must be greater than 0');
    }

    const { data: inserted, error } = await supabase
      .from('expenses')
      .insert({
        expense_no: '',
        title,
        category: payload.category.trim() || 'Misc',
        amount: payload.amount,
        payment_mode: payload.paymentMode,
        paid_to: payload.paidTo?.trim() || '',
        upi_ref: payload.paymentMode === 'UPI' ? payload.upiRef?.trim() || '' : '',
        team_id: payload.teamId ?? null,
        notes: payload.notes?.trim() || '',
        spent_at: payload.spentAt
          ? new Date(payload.spentAt).toISOString()
          : new Date().toISOString(),
      })
      .select('id')
      .single();
    throwIfError(error);
    if (!inserted) throw new Error('Failed to record expense');

    const { data: row, error: rowErr } = await supabase
      .from('expense_details')
      .select('*')
      .eq('id', inserted.id)
      .single();
    throwIfError(rowErr);

    return { expense: normalizeExpense(row) };
  },

  async updateExpense(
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
  ): Promise<{ expense: ExpenseRecord }> {
    const patch: Record<string, unknown> = {};
    if (payload.title !== undefined) {
      const title = payload.title.trim();
      if (!title) throw new Error('Expense title is required');
      patch.title = title;
    }
    if (payload.category !== undefined) {
      patch.category = payload.category.trim() || 'Misc';
    }
    if (payload.amount !== undefined) {
      if (!Number.isFinite(payload.amount) || payload.amount <= 0) {
        throw new Error('Amount must be greater than 0');
      }
      patch.amount = payload.amount;
    }
    if (payload.paymentMode !== undefined) {
      patch.payment_mode = payload.paymentMode;
      if (payload.paymentMode === 'CASH') patch.upi_ref = '';
    }
    if (payload.upiRef !== undefined && payload.paymentMode !== 'CASH') {
      patch.upi_ref = payload.upiRef.trim();
    }
    if (payload.paidTo !== undefined) patch.paid_to = payload.paidTo.trim();
    if (payload.teamId !== undefined) patch.team_id = payload.teamId ?? null;
    if (payload.notes !== undefined) patch.notes = payload.notes.trim();
    if (payload.spentAt !== undefined) {
      patch.spent_at = new Date(payload.spentAt).toISOString();
    }

    const { error } = await supabase.from('expenses').update(patch).eq('id', id);
    throwIfError(error);

    const { data: row, error: rowErr } = await supabase
      .from('expense_details')
      .select('*')
      .eq('id', id)
      .single();
    throwIfError(rowErr);

    return { expense: normalizeExpense(row) };
  },

  async deleteExpense(id: number): Promise<{ ok: boolean }> {
    const { error } = await supabase.from('expenses').delete().eq('id', id);
    throwIfError(error);
    return { ok: true };
  },

  async getBatchReport(
    batchId?: string | number
  ): Promise<{ summaries: BatchSummary[]; students: StudentRecord[] }> {
    const idNum = batchId ? Number(batchId) : null;
    const [allSummaries, students] = await Promise.all([
      fetchBatchesInternal(),
      fetchStudentsInternal({ batchId: idNum ?? undefined, sort: 'top_to_bottom' }),
    ]);
    const summaries = idNum
      ? allSummaries.filter((b) => b.id === idNum)
      : allSummaries;
    return { summaries, students };
  },

  async getTeamReport(
    teamId?: string | number
  ): Promise<{ summaries: TeamSummary[]; students: StudentRecord[] }> {
    const idNum = teamId ? Number(teamId) : null;
    const [allSummaries, students] = await Promise.all([
      fetchTeamsInternal(),
      fetchStudentsInternal({ teamId: idNum ?? undefined, sort: 'top_to_bottom' }),
    ]);
    const summaries = idNum
      ? allSummaries.filter((t) => t.id === idNum)
      : allSummaries;
    return { summaries, students };
  },

  async getIndividualReport(params: {
    order: 'desc' | 'asc';
    batchId?: string | number;
    teamId?: string | number;
    status?: string;
  }): Promise<{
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
  }> {
    const rawStudents = await fetchStudentsInternal({
      batchId: params.batchId,
      teamId: params.teamId,
      status: params.status,
      sort: params.order === 'asc' ? 'bottom_to_top' : 'top_to_bottom',
    });

    const students = rawStudents.map((s, idx) => ({
      rank: idx + 1,
      ...s,
    }));

    const totals = students.reduce(
      (acc, s) => {
        acc.totalTarget += s.target_amount;
        acc.cashCollected += s.cash_paid;
        acc.upiCollected += s.upi_paid;
        acc.totalCollected += s.total_paid;
        acc.pendingBalance += s.balance;
        return acc;
      },
      {
        count: students.length,
        totalTarget: 0,
        cashCollected: 0,
        upiCollected: 0,
        totalCollected: 0,
        pendingBalance: 0,
      }
    );

    return { order: params.order, students, totals };
  },

  async getExpensesReport(
    params: Record<string, string | number | undefined> = {}
  ): Promise<{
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
  }> {
    const [expenses, allTransactions, allExpenses] = await Promise.all([
      fetchExpensesInternal(params),
      fetchTransactionsInternal(),
      fetchExpensesInternal(),
    ]);

    let cashCollected = 0;
    let upiCollected = 0;
    for (const tr of allTransactions) {
      if (tr.payment_mode === 'CASH') cashCollected += tr.amount;
      else upiCollected += tr.amount;
    }

    let cashSpent = 0;
    let upiSpent = 0;
    for (const exp of allExpenses) {
      if (exp.payment_mode === 'CASH') cashSpent += exp.amount;
      else upiSpent += exp.amount;
    }

    const totalCollected = cashCollected + upiCollected;
    const totalSpent = cashSpent + upiSpent;

    return {
      expenses,
      treasury: {
        cashCollected,
        upiCollected,
        totalCollected,
        cashSpent,
        upiSpent,
        totalSpent,
        cashInHand: cashCollected - cashSpent,
        upiBalance: upiCollected - upiSpent,
        netBalance: totalCollected - totalSpent,
      },
    };
  },

  async getTargetStatusReport(
    params: {
      completion?: 'ALL' | 'FINISHED' | 'NOT_FINISHED';
      batchId?: string | number;
      teamId?: string | number;
    } = {}
  ): Promise<{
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
  }> {
    const completion = params.completion || 'ALL';
    const allStudents = await fetchStudentsInternal({
      batchId: params.batchId,
      teamId: params.teamId,
      sort: 'name',
    });

    const finished = allStudents
      .filter((s) => s.status === 'PAID')
      .sort((a, b) => b.total_paid - a.total_paid || a.name.localeCompare(b.name));

    const notFinished = allStudents
      .filter((s) => s.status !== 'PAID')
      .sort(
        (a, b) =>
          b.balance - a.balance ||
          a.total_paid - b.total_paid ||
          a.name.localeCompare(b.name)
      );

    const students =
      completion === 'FINISHED'
        ? finished
        : completion === 'NOT_FINISHED'
          ? notFinished
          : [...notFinished, ...finished];

    const summary = {
      totalStudents: allStudents.length,
      finishedCount: finished.length,
      notFinishedCount: notFinished.length,
      completionPct:
        allStudents.length > 0
          ? Number(((finished.length * 100) / allStudents.length).toFixed(1))
          : 0,
      finishedCollected: finished.reduce((sum, s) => sum + s.total_paid, 0),
      notFinishedCollected: notFinished.reduce((sum, s) => sum + s.total_paid, 0),
      notFinishedPending: notFinished.reduce((sum, s) => sum + s.balance, 0),
    };

    const byBatchMap = new Map<
      string,
      {
        name: string;
        total: number;
        finishedCount: number;
        notFinishedCount: number;
        pendingBalance: number;
      }
    >();
    const byTeamMap = new Map<
      string,
      {
        name: string;
        color: string;
        total: number;
        finishedCount: number;
        notFinishedCount: number;
        pendingBalance: number;
      }
    >();

    for (const s of allStudents) {
      const bEntry = byBatchMap.get(s.batch_name) || {
        name: s.batch_name,
        total: 0,
        finishedCount: 0,
        notFinishedCount: 0,
        pendingBalance: 0,
      };
      bEntry.total += 1;
      if (s.status === 'PAID') bEntry.finishedCount += 1;
      else {
        bEntry.notFinishedCount += 1;
        bEntry.pendingBalance += s.balance;
      }
      byBatchMap.set(s.batch_name, bEntry);

      const tEntry = byTeamMap.get(s.team_name) || {
        name: s.team_name,
        color: s.team_color,
        total: 0,
        finishedCount: 0,
        notFinishedCount: 0,
        pendingBalance: 0,
      };
      tEntry.total += 1;
      if (s.status === 'PAID') tEntry.finishedCount += 1;
      else {
        tEntry.notFinishedCount += 1;
        tEntry.pendingBalance += s.balance;
      }
      byTeamMap.set(s.team_name, tEntry);
    }

    const batchBreakdown = Array.from(byBatchMap.values()).sort((a, b) =>
      a.name.localeCompare(b.name, undefined, { numeric: true, sensitivity: 'base' })
    );
    const teamBreakdown = Array.from(byTeamMap.values()).sort(
      (a, b) => b.finishedCount - a.finishedCount || a.name.localeCompare(b.name)
    );

    return {
      completion,
      summary,
      finished,
      notFinished,
      students,
      batchBreakdown,
      teamBreakdown,
    };
  },

  async getSettings(): Promise<{ settings: FestSettings }> {
    return { settings: await fetchSettings() };
  },

  async updateSettings(payload: {
    festName?: string;
    defaultTargetAmount?: number;
  }): Promise<{ settings: FestSettings }> {
    const upserts: Array<{ key: string; value: string }> = [];
    if (payload.festName !== undefined) {
      const name = payload.festName.trim();
      if (!name) throw new Error('Fest name cannot be empty');
      upserts.push({ key: 'fest_name', value: name });
    }
    if (payload.defaultTargetAmount !== undefined) {
      if (
        !Number.isFinite(payload.defaultTargetAmount) ||
        payload.defaultTargetAmount < 0
      ) {
        throw new Error('Default target amount must be 0 or greater');
      }
      upserts.push({
        key: 'default_target_amount',
        value: String(payload.defaultTargetAmount),
      });
    }

    if (upserts.length > 0) {
      const { error } = await supabase
        .from('settings')
        .upsert(upserts, { onConflict: 'key' });
      throwIfError(error);
    }

    return { settings: await fetchSettings() };
  },

  async seedSampleData(): Promise<{ ok: boolean }> {
    const { error } = await supabase.rpc('seed_sample_data');
    throwIfError(error);
    return { ok: true };
  },

  async clearAllData(): Promise<{ ok: boolean }> {
    const { error } = await supabase.rpc('clear_all_data');
    throwIfError(error);
    return { ok: true };
  },

  async resetKeepStudents(): Promise<{ ok: boolean }> {
    const { error } = await supabase.rpc('reset_collections_keep_students');
    throwIfError(error);
    return { ok: true };
  },

  async ensureDefaultBatchesTeams(): Promise<{ ok: boolean }> {
    const { error } = await supabase.rpc('ensure_default_batches_teams');
    throwIfError(error);
    return { ok: true };
  },
};

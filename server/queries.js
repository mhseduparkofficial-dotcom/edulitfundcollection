import { getSettingsMap } from './db.js';

/**
 * Queries enriched student rows with computed cash, upi, total paid, target, balance, and status.
 */
export function queryStudents(db, filters = {}) {
  const { defaultTargetAmount } = getSettingsMap(db);
  const {
    batchId,
    teamId,
    status,
    search,
    sort = 'name',
  } = filters;

  const where = [];
  const params = [defaultTargetAmount];

  if (batchId) {
    where.push('s.batch_id = ?');
    params.push(Number(batchId));
  }
  if (teamId) {
    where.push('s.team_id = ?');
    params.push(Number(teamId));
  }
  if (search && search.trim()) {
    const q = `%${search.trim()}%`;
    where.push('(s.name LIKE ? OR COALESCE(s.roll_no, \'\') LIKE ? OR b.name LIKE ? OR tm.name LIKE ?)');
    params.push(q, q, q, q);
  }

  const outerWhere = [];
  if (status && ['PAID', 'PARTIAL', 'UNPAID'].includes(status.toUpperCase())) {
    outerWhere.push('status = ?');
    params.push(status.toUpperCase());
  }

  let orderBy = 'name COLLATE NOCASE ASC, id ASC';
  if (sort === 'top_to_bottom' || sort === 'desc') {
    orderBy = 'total_paid DESC, completion_pct DESC, name COLLATE NOCASE ASC';
  } else if (sort === 'bottom_to_top' || sort === 'asc') {
    orderBy = 'total_paid ASC, balance DESC, name COLLATE NOCASE ASC';
  } else if (sort === 'roll_no') {
    orderBy = 'COALESCE(roll_no, \'\') COLLATE NOCASE ASC, name COLLATE NOCASE ASC';
  }

  const innerWhereSql = where.length ? `WHERE ${where.join(' AND ')}` : '';
  const outerWhereSql = outerWhere.length ? `WHERE ${outerWhere.join(' AND ')}` : '';

  const sql = `
    WITH base AS (
      SELECT
        s.id,
        s.roll_no,
        s.name,
        s.batch_id,
        b.name AS batch_name,
        s.team_id,
        tm.name AS team_name,
        tm.color AS team_color,
        s.phone,
        s.target_amount AS student_target_override,
        COALESCE(s.target_amount, b.target_amount, ?) AS target_amount,
        COALESCE(SUM(CASE WHEN tr.payment_mode = 'CASH' THEN tr.amount ELSE 0 END), 0) AS cash_paid,
        COALESCE(SUM(CASE WHEN tr.payment_mode = 'UPI' THEN tr.amount ELSE 0 END), 0) AS upi_paid,
        COALESCE(SUM(tr.amount), 0) AS total_paid,
        COUNT(tr.id) AS payment_count,
        MAX(tr.paid_at) AS last_paid_at,
        s.created_at
      FROM students s
      JOIN batches b ON b.id = s.batch_id
      JOIN teams tm ON tm.id = s.team_id
      LEFT JOIN transactions tr ON tr.student_id = s.id
      ${innerWhereSql}
      GROUP BY s.id
    ),
    enriched AS (
      SELECT
        *,
        CASE WHEN target_amount - total_paid > 0 THEN target_amount - total_paid ELSE 0 END AS balance,
        CASE
          WHEN target_amount > 0 THEN ROUND((total_paid * 100.0) / target_amount, 1)
          WHEN total_paid > 0 THEN 100.0
          ELSE 0.0
        END AS completion_pct,
        CASE
          WHEN target_amount > 0 AND total_paid >= target_amount THEN 'PAID'
          WHEN target_amount = 0 AND total_paid > 0 THEN 'PAID'
          WHEN total_paid > 0 THEN 'PARTIAL'
          ELSE 'UNPAID'
        END AS status
      FROM base
    )
    SELECT * FROM enriched
    ${outerWhereSql}
    ORDER BY ${orderBy}
  `;

  return db.prepare(sql).all(...params);
}

export function queryStudentById(db, id) {
  const { defaultTargetAmount } = getSettingsMap(db);
  const row = db
    .prepare(`
      WITH base AS (
        SELECT
          s.id,
          s.roll_no,
          s.name,
          s.batch_id,
          b.name AS batch_name,
          s.team_id,
          tm.name AS team_name,
          tm.color AS team_color,
          s.phone,
          s.target_amount AS student_target_override,
          COALESCE(s.target_amount, b.target_amount, ?) AS target_amount,
          COALESCE(SUM(CASE WHEN tr.payment_mode = 'CASH' THEN tr.amount ELSE 0 END), 0) AS cash_paid,
          COALESCE(SUM(CASE WHEN tr.payment_mode = 'UPI' THEN tr.amount ELSE 0 END), 0) AS upi_paid,
          COALESCE(SUM(tr.amount), 0) AS total_paid,
          COUNT(tr.id) AS payment_count,
          MAX(tr.paid_at) AS last_paid_at,
          s.created_at
        FROM students s
        JOIN batches b ON b.id = s.batch_id
        JOIN teams tm ON tm.id = s.team_id
        LEFT JOIN transactions tr ON tr.student_id = s.id
        WHERE s.id = ?
        GROUP BY s.id
      )
      SELECT
        *,
        CASE WHEN target_amount - total_paid > 0 THEN target_amount - total_paid ELSE 0 END AS balance,
        CASE
          WHEN target_amount > 0 THEN ROUND((total_paid * 100.0) / target_amount, 1)
          WHEN total_paid > 0 THEN 100.0
          ELSE 0.0
        END AS completion_pct,
        CASE
          WHEN target_amount > 0 AND total_paid >= target_amount THEN 'PAID'
          WHEN target_amount = 0 AND total_paid > 0 THEN 'PAID'
          WHEN total_paid > 0 THEN 'PARTIAL'
          ELSE 'UNPAID'
        END AS status
      FROM base
    `)
    .get(defaultTargetAmount, Number(id));

  return row || null;
}

export function queryBatchSummaries(db) {
  const students = queryStudents(db);
  const batches = db.prepare('SELECT id, name, target_amount, created_at FROM batches ORDER BY name COLLATE NOCASE ASC').all();
  const byId = new Map();

  for (const b of batches) {
    byId.set(b.id, {
      id: b.id,
      name: b.name,
      target_amount: b.target_amount,
      created_at: b.created_at,
      student_count: 0,
      paid_count: 0,
      partial_count: 0,
      unpaid_count: 0,
      total_target: 0,
      cash_collected: 0,
      upi_collected: 0,
      total_collected: 0,
      pending_balance: 0,
      completion_pct: 0,
    });
  }

  for (const s of students) {
    const entry = byId.get(s.batch_id);
    if (!entry) continue;
    entry.student_count += 1;
    if (s.status === 'PAID') entry.paid_count += 1;
    else if (s.status === 'PARTIAL') entry.partial_count += 1;
    else entry.unpaid_count += 1;
    entry.total_target += s.target_amount;
    entry.cash_collected += s.cash_paid;
    entry.upi_collected += s.upi_paid;
    entry.total_collected += s.total_paid;
    entry.pending_balance += s.balance;
  }

  return Array.from(byId.values())
    .map((entry) => ({
      ...entry,
      completion_pct:
        entry.total_target > 0
          ? Number(((entry.total_collected * 100) / entry.total_target).toFixed(1))
          : 0,
    }))
    .sort((a, b) =>
      a.name.localeCompare(b.name, undefined, { numeric: true, sensitivity: 'base' })
    );
}

export function queryTeamSummaries(db) {
  const students = queryStudents(db);
  const teams = db.prepare('SELECT id, name, color, leader_name, created_at FROM teams ORDER BY name COLLATE NOCASE ASC').all();
  const expRows = db
    .prepare('SELECT team_id, COALESCE(SUM(amount), 0) AS team_expenses FROM expenses WHERE team_id IS NOT NULL GROUP BY team_id')
    .all();
  const expMap = new Map(expRows.map((r) => [r.team_id, r.team_expenses]));

  const byId = new Map();
  for (const t of teams) {
    byId.set(t.id, {
      id: t.id,
      name: t.name,
      color: t.color,
      leader_name: t.leader_name,
      created_at: t.created_at,
      student_count: 0,
      paid_count: 0,
      partial_count: 0,
      unpaid_count: 0,
      total_target: 0,
      cash_collected: 0,
      upi_collected: 0,
      total_collected: 0,
      pending_balance: 0,
      team_expenses: expMap.get(t.id) || 0,
      completion_pct: 0,
    });
  }

  for (const s of students) {
    const entry = byId.get(s.team_id);
    if (!entry) continue;
    entry.student_count += 1;
    if (s.status === 'PAID') entry.paid_count += 1;
    else if (s.status === 'PARTIAL') entry.partial_count += 1;
    else entry.unpaid_count += 1;
    entry.total_target += s.target_amount;
    entry.cash_collected += s.cash_paid;
    entry.upi_collected += s.upi_paid;
    entry.total_collected += s.total_paid;
    entry.pending_balance += s.balance;
  }

  return Array.from(byId.values())
    .map((entry) => ({
      ...entry,
      completion_pct:
        entry.total_target > 0
          ? Number(((entry.total_collected * 100) / entry.total_target).toFixed(1))
          : 0,
    }))
    .sort((a, b) => b.total_collected - a.total_collected || a.name.localeCompare(b.name));
}

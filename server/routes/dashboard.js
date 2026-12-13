import { Router } from 'express';
import { getSettingsMap } from '../db.js';
import {
  queryBatchSummaries,
  queryStudents,
  queryTeamSummaries,
} from '../queries.js';

export function createDashboardRouter(db) {
  const router = Router();

  router.get('/', (req, res) => {
    const settings = getSettingsMap(db);
    const students = queryStudents(db);
    const batches = queryBatchSummaries(db);
    const teams = queryTeamSummaries(db);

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

    const expTotals = db
      .prepare(
        `SELECT
           COALESCE(SUM(amount), 0) AS total_expenses,
           COALESCE(SUM(CASE WHEN payment_mode = 'CASH' THEN amount ELSE 0 END), 0) AS cash_spent,
           COALESCE(SUM(CASE WHEN payment_mode = 'UPI' THEN amount ELSE 0 END), 0) AS upi_spent,
           COUNT(*) AS expense_count
         FROM expenses`
      )
      .get();

    const expenseByCategory = db
      .prepare(
        `SELECT
           category,
           COALESCE(SUM(amount), 0) AS total_amount,
           COALESCE(SUM(CASE WHEN payment_mode = 'CASH' THEN amount ELSE 0 END), 0) AS cash_amount,
           COALESCE(SUM(CASE WHEN payment_mode = 'UPI' THEN amount ELSE 0 END), 0) AS upi_amount,
           COUNT(*) AS count
         FROM expenses
         GROUP BY category
         ORDER BY total_amount DESC`
      )
      .all();

    const recentTransactions = db
      .prepare(
        `SELECT
           tr.id, tr.receipt_no, tr.amount, tr.payment_mode, tr.upi_ref, tr.collected_by, tr.paid_at,
           s.id AS student_id, s.name AS student_name, s.roll_no,
           b.name AS batch_name, tm.name AS team_name
         FROM transactions tr
         JOIN students s ON s.id = tr.student_id
         JOIN batches b ON b.id = s.batch_id
         JOIN teams tm ON tm.id = s.team_id
         ORDER BY tr.paid_at DESC, tr.id DESC
         LIMIT 10`
      )
      .all();

    const recentExpenses = db
      .prepare(
        `SELECT
           e.id, e.expense_no, e.title, e.category, e.amount, e.payment_mode, e.paid_to, e.spent_at,
           tm.name AS team_name
         FROM expenses e
         LEFT JOIN teams tm ON tm.id = e.team_id
         ORDER BY e.spent_at DESC, e.id DESC
         LIMIT 6`
      )
      .all();

    const totalExpenses = expTotals.total_expenses || 0;
    const cashSpent = expTotals.cash_spent || 0;
    const upiSpent = expTotals.upi_spent || 0;

    // Chronological daily trend (collections vs expenses)
    const dailyIn = db
      .prepare(
        `SELECT substr(paid_at, 1, 10) AS day, COALESCE(SUM(amount), 0) AS collected
         FROM transactions
         GROUP BY day`
      )
      .all();
    const dailyOut = db
      .prepare(
        `SELECT substr(spent_at, 1, 10) AS day, COALESCE(SUM(amount), 0) AS spent
         FROM expenses
         GROUP BY day`
      )
      .all();

    const dayMap = new Map();
    for (const r of dailyIn) {
      if (!r.day) continue;
      dayMap.set(r.day, { date: r.day, collected: r.collected, spent: 0 });
    }
    for (const r of dailyOut) {
      if (!r.day) continue;
      const cur = dayMap.get(r.day) || { date: r.day, collected: 0, spent: 0 };
      cur.spent = r.spent;
      dayMap.set(r.day, cur);
    }
    const dailyTrend = Array.from(dayMap.values())
      .sort((a, b) => a.date.localeCompare(b.date))
      .slice(-14);

    const topContributors = [...students]
      .sort((a, b) => b.total_paid - a.total_paid || a.name.localeCompare(b.name))
      .slice(0, 5);

    const pendingFollowups = [...students]
      .sort((a, b) => a.total_paid - b.total_paid || b.balance - a.balance || a.name.localeCompare(b.name))
      .slice(0, 5);

    res.json({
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
        expenseCount: expTotals.expense_count || 0,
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
      recentTransactions,
      recentExpenses,
    });
  });

  return router;
}

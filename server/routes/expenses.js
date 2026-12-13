import { Router } from 'express';
import { nextCode } from '../db.js';

export const EXPENSE_CATEGORIES = [
  'Stage & Sound',
  'Decor & Printing',
  'Food & Refreshments',
  'Prizes & Mementos',
  'Travel & Logistics',
  'Hospitality & Guests',
  'Misc',
];

export function createExpensesRouter(db) {
  const router = Router();

  router.get('/', (req, res) => {
    const { category, mode, teamId, search } = req.query;
    const where = [];
    const params = [];

    if (category && category !== 'ALL') {
      where.push('e.category = ?');
      params.push(String(category));
    }
    if (mode && ['CASH', 'UPI'].includes(String(mode).toUpperCase())) {
      where.push('e.payment_mode = ?');
      params.push(String(mode).toUpperCase());
    }
    if (teamId === 'GENERAL') {
      where.push('e.team_id IS NULL');
    } else if (teamId) {
      where.push('e.team_id = ?');
      params.push(Number(teamId));
    }
    if (search && String(search).trim()) {
      const q = `%${String(search).trim()}%`;
      where.push(
        '(e.title LIKE ? OR e.expense_no LIKE ? OR e.paid_to LIKE ? OR e.upi_ref LIKE ? OR e.notes LIKE ?)'
      );
      params.push(q, q, q, q, q);
    }

    const whereSql = where.length ? `WHERE ${where.join(' AND ')}` : '';
    const expenses = db
      .prepare(
        `SELECT
           e.*,
           tm.name AS team_name,
           tm.color AS team_color
         FROM expenses e
         LEFT JOIN teams tm ON tm.id = e.team_id
         ${whereSql}
         ORDER BY e.spent_at DESC, e.id DESC`
      )
      .all(...params);

    const byCategoryMap = new Map();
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

    const byCategory = Array.from(byCategoryMap.values()).sort(
      (a, b) => b.total - a.total
    );

    // Overall treasury context so Expenses tab shows remaining Cash-in-Hand and UPI Balance
    const collected = db
      .prepare(
        `SELECT
           COALESCE(SUM(CASE WHEN payment_mode = 'CASH' THEN amount ELSE 0 END), 0) AS cash_collected,
           COALESCE(SUM(CASE WHEN payment_mode = 'UPI' THEN amount ELSE 0 END), 0) AS upi_collected
         FROM transactions`
      )
      .get();

    const allSpent = db
      .prepare(
        `SELECT
           COALESCE(SUM(CASE WHEN payment_mode = 'CASH' THEN amount ELSE 0 END), 0) AS cash_spent,
           COALESCE(SUM(CASE WHEN payment_mode = 'UPI' THEN amount ELSE 0 END), 0) AS upi_spent
         FROM expenses`
      )
      .get();

    const customCats = db
      .prepare('SELECT DISTINCT category FROM expenses ORDER BY category COLLATE NOCASE ASC')
      .all()
      .map((r) => r.category)
      .filter((c) => c && !EXPENSE_CATEGORIES.includes(c));

    res.json({
      categories: [...EXPENSE_CATEGORIES, ...customCats],
      expenses,
      summary: {
        total,
        cash,
        upi,
        count: expenses.length,
        byCategory,
      },
      treasury: {
        cashInHand: (collected.cash_collected || 0) - (allSpent.cash_spent || 0),
        upiBalance: (collected.upi_collected || 0) - (allSpent.upi_spent || 0),
        totalCollected:
          (collected.cash_collected || 0) + (collected.upi_collected || 0),
        totalAllExpenses: (allSpent.cash_spent || 0) + (allSpent.upi_spent || 0),
      },
    });
  });

  router.post('/', (req, res) => {
    const title = String(req.body?.title || '').trim();
    const category = String(req.body?.category || 'Misc').trim() || 'Misc';
    const amount = Number(req.body?.amount);
    const paymentMode = String(req.body?.paymentMode || '').toUpperCase();
    const paidTo = String(req.body?.paidTo || '').trim();
    const upiRef = String(req.body?.upiRef || '').trim();
    const notes = String(req.body?.notes || '').trim();
    const teamId =
      req.body?.teamId === null || req.body?.teamId === undefined || req.body?.teamId === ''
        ? null
        : Number(req.body.teamId);
    const spentAt = req.body?.spentAt
      ? new Date(req.body.spentAt).toISOString()
      : new Date().toISOString();

    if (!title) return res.status(400).json({ error: 'Expense title is required' });
    if (!Number.isFinite(amount) || amount <= 0) {
      return res.status(400).json({ error: 'Amount must be greater than 0' });
    }
    if (!['CASH', 'UPI'].includes(paymentMode)) {
      return res.status(400).json({ error: 'Payment mode must be CASH or UPI' });
    }

    const expenseNo = nextCode(db, 'expenses', 'expense_no', 'EXP');
    const result = db
      .prepare(
        `INSERT INTO expenses
          (expense_no, title, category, amount, payment_mode, paid_to, upi_ref, team_id, notes, spent_at)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`
      )
      .run(
        expenseNo,
        title,
        category,
        amount,
        paymentMode,
        paidTo,
        paymentMode === 'UPI' ? upiRef : '',
        teamId,
        notes,
        spentAt
      );

    const expense = db
      .prepare(
        `SELECT e.*, tm.name AS team_name, tm.color AS team_color
         FROM expenses e
         LEFT JOIN teams tm ON tm.id = e.team_id
         WHERE e.id = ?`
      )
      .get(Number(result.lastInsertRowid));

    return res.status(201).json({ expense });
  });

  router.patch('/:id', (req, res) => {
    const id = Number(req.params.id);
    const existing = db.prepare('SELECT * FROM expenses WHERE id = ?').get(id);
    if (!existing) return res.status(404).json({ error: 'Expense not found' });

    const title =
      req.body?.title !== undefined ? String(req.body.title).trim() : existing.title;
    const category =
      req.body?.category !== undefined
        ? String(req.body.category).trim()
        : existing.category;
    const amount =
      req.body?.amount !== undefined ? Number(req.body.amount) : existing.amount;
    const paymentMode =
      req.body?.paymentMode !== undefined
        ? String(req.body.paymentMode).toUpperCase()
        : existing.payment_mode;
    const paidTo =
      req.body?.paidTo !== undefined ? String(req.body.paidTo).trim() : existing.paid_to;
    const upiRef =
      req.body?.upiRef !== undefined ? String(req.body.upiRef).trim() : existing.upi_ref;
    const notes =
      req.body?.notes !== undefined ? String(req.body.notes).trim() : existing.notes;
    const teamId =
      req.body?.teamId !== undefined
        ? req.body.teamId === null || req.body.teamId === ''
          ? null
          : Number(req.body.teamId)
        : existing.team_id;
    const spentAt =
      req.body?.spentAt !== undefined
        ? new Date(req.body.spentAt).toISOString()
        : existing.spent_at;

    if (!title) return res.status(400).json({ error: 'Expense title is required' });
    if (!Number.isFinite(amount) || amount <= 0) {
      return res.status(400).json({ error: 'Amount must be greater than 0' });
    }
    if (!['CASH', 'UPI'].includes(paymentMode)) {
      return res.status(400).json({ error: 'Payment mode must be CASH or UPI' });
    }

    db.prepare(
      `UPDATE expenses
       SET title = ?, category = ?, amount = ?, payment_mode = ?, paid_to = ?, upi_ref = ?, team_id = ?, notes = ?, spent_at = ?
       WHERE id = ?`
    ).run(
      title,
      category,
      amount,
      paymentMode,
      paidTo,
      paymentMode === 'UPI' ? upiRef : '',
      teamId,
      notes,
      spentAt,
      id
    );

    const expense = db
      .prepare(
        `SELECT e.*, tm.name AS team_name, tm.color AS team_color
         FROM expenses e
         LEFT JOIN teams tm ON tm.id = e.team_id
         WHERE e.id = ?`
      )
      .get(id);

    return res.json({ expense });
  });

  router.delete('/:id', (req, res) => {
    const id = Number(req.params.id);
    const result = db.prepare('DELETE FROM expenses WHERE id = ?').run(id);
    if (result.changes === 0) {
      return res.status(404).json({ error: 'Expense not found' });
    }
    return res.json({ ok: true });
  });

  return router;
}

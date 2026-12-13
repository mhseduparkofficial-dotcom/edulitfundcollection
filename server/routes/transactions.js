import { Router } from 'express';
import { nextCode } from '../db.js';
import { queryStudentById } from '../queries.js';

export function createTransactionsRouter(db) {
  const router = Router();

  router.get('/', (req, res) => {
    const { mode, batchId, teamId, studentId, search } = req.query;
    const where = [];
    const params = [];

    if (mode && ['CASH', 'UPI'].includes(String(mode).toUpperCase())) {
      where.push('tr.payment_mode = ?');
      params.push(String(mode).toUpperCase());
    }
    if (batchId) {
      where.push('s.batch_id = ?');
      params.push(Number(batchId));
    }
    if (teamId) {
      where.push('s.team_id = ?');
      params.push(Number(teamId));
    }
    if (studentId) {
      where.push('tr.student_id = ?');
      params.push(Number(studentId));
    }
    if (search && String(search).trim()) {
      const q = `%${String(search).trim()}%`;
      where.push(
        '(s.name LIKE ? OR COALESCE(s.roll_no, \'\') LIKE ? OR tr.receipt_no LIKE ? OR tr.upi_ref LIKE ? OR tr.collected_by LIKE ?)'
      );
      params.push(q, q, q, q, q);
    }

    const whereSql = where.length ? `WHERE ${where.join(' AND ')}` : '';
    const transactions = db
      .prepare(
        `SELECT
           tr.*,
           s.name AS student_name,
           s.roll_no,
           b.id AS batch_id,
           b.name AS batch_name,
           tm.id AS team_id,
           tm.name AS team_name,
           tm.color AS team_color
         FROM transactions tr
         JOIN students s ON s.id = tr.student_id
         JOIN batches b ON b.id = s.batch_id
         JOIN teams tm ON tm.id = s.team_id
         ${whereSql}
         ORDER BY tr.paid_at DESC, tr.id DESC`
      )
      .all(...params);

    const summary = transactions.reduce(
      (acc, tr) => {
        acc.total += tr.amount;
        if (tr.payment_mode === 'CASH') acc.cash += tr.amount;
        else acc.upi += tr.amount;
        return acc;
      },
      { total: 0, cash: 0, upi: 0, count: transactions.length }
    );

    res.json({ transactions, summary });
  });

  router.post('/', (req, res) => {
    const studentId = Number(req.body?.studentId);
    const amount = Number(req.body?.amount);
    const paymentMode = String(req.body?.paymentMode || '').toUpperCase();
    const upiRef = String(req.body?.upiRef || '').trim();
    const collectedBy =
      String(req.body?.collectedBy || req.user?.displayName || 'Admin').trim();
    const notes = String(req.body?.notes || '').trim();
    const paidAt = req.body?.paidAt
      ? new Date(req.body.paidAt).toISOString()
      : new Date().toISOString();

    if (!studentId) {
      return res.status(400).json({ error: 'Student is required' });
    }
    const studentExists = db
      .prepare('SELECT id FROM students WHERE id = ?')
      .get(studentId);
    if (!studentExists) {
      return res.status(404).json({ error: 'Student not found' });
    }
    if (!Number.isFinite(amount) || amount <= 0) {
      return res.status(400).json({ error: 'Amount must be greater than 0' });
    }
    if (!['CASH', 'UPI'].includes(paymentMode)) {
      return res.status(400).json({ error: 'Payment mode must be CASH or UPI' });
    }

    const receiptNo = nextCode(db, 'transactions', 'receipt_no', 'EDU');
    const result = db
      .prepare(
        `INSERT INTO transactions
          (receipt_no, student_id, amount, payment_mode, upi_ref, collected_by, notes, paid_at)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?)`
      )
      .run(
        receiptNo,
        studentId,
        amount,
        paymentMode,
        paymentMode === 'UPI' ? upiRef : '',
        collectedBy,
        notes,
        paidAt
      );

    const transaction = db
      .prepare(
        `SELECT
           tr.*,
           s.name AS student_name,
           s.roll_no,
           b.name AS batch_name,
           tm.name AS team_name
         FROM transactions tr
         JOIN students s ON s.id = tr.student_id
         JOIN batches b ON b.id = s.batch_id
         JOIN teams tm ON tm.id = s.team_id
         WHERE tr.id = ?`
      )
      .get(Number(result.lastInsertRowid));

    const student = queryStudentById(db, studentId);

    return res.status(201).json({ transaction, student });
  });

  router.delete('/:id', (req, res) => {
    const id = Number(req.params.id);
    const result = db.prepare('DELETE FROM transactions WHERE id = ?').run(id);
    if (result.changes === 0) {
      return res.status(404).json({ error: 'Transaction not found' });
    }
    return res.json({ ok: true });
  });

  return router;
}

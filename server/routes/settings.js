import { Router } from 'express';
import {
  getSettingsMap,
  nextCode,
  seedDefaultBatchesAndTeams,
} from '../db.js';

export function createSettingsRouter(db) {
  const router = Router();

  router.get('/', (req, res) => {
    res.json({ settings: getSettingsMap(db) });
  });

  router.put('/', (req, res) => {
    const festName =
      req.body?.festName !== undefined ? String(req.body.festName).trim() : null;
    const defaultTargetAmount =
      req.body?.defaultTargetAmount !== undefined
        ? Number(req.body.defaultTargetAmount)
        : null;

    if (festName !== null && !festName) {
      return res.status(400).json({ error: 'Fest name cannot be empty' });
    }
    if (
      defaultTargetAmount !== null &&
      (!Number.isFinite(defaultTargetAmount) || defaultTargetAmount < 0)
    ) {
      return res
        .status(400)
        .json({ error: 'Default target amount must be 0 or greater' });
    }

    const upsert = db.prepare(
      'INSERT INTO settings (key, value) VALUES (?, ?) ON CONFLICT(key) DO UPDATE SET value = excluded.value'
    );
    if (festName !== null) upsert.run('fest_name', festName);
    if (defaultTargetAmount !== null) {
      upsert.run('default_target_amount', String(defaultTargetAmount));
    }

    res.json({ settings: getSettingsMap(db) });
  });

  router.post('/seed-sample', (req, res) => {
    const existingCount = db
      .prepare('SELECT COUNT(*) AS cnt FROM students')
      .get().cnt;
    if (existingCount > 0) {
      return res.status(409).json({
        error:
          'Database already has student records. Clear existing data first if you want to load sample data.',
      });
    }

    db.exec('BEGIN');
    try {
      seedDefaultBatchesAndTeams(db);

      const getBatchId = (name, target) => {
        db.prepare('UPDATE batches SET target_amount = COALESCE(target_amount, ?) WHERE name = ?').run(target, name);
        return db.prepare('SELECT id FROM batches WHERE name = ?').get(name).id;
      };
      const getTeamId = (name) =>
        db.prepare('SELECT id FROM teams WHERE name = ?').get(name).id;

      const b1 = getBatchId('Batch 1', 500);
      const b2 = getBatchId('Batch 2', 500);
      const b3 = getBatchId('Batch 3', 600);
      const b4 = getBatchId('Batch 4', 600);
      const b5 = getBatchId('Batch 5', 500);
      const b6 = getBatchId('Batch 6', 500);
      const b7 = getBatchId('Batch 7', 600);

      const t1 = getTeamId('Bulqain');
      const t2 = getTeamId('Juvain');
      const t3 = getTeamId("Sha'ran");
      const t4 = getTeamId('Qazween');
      const t5 = getTeamId("Ru'yan");

      const sampleStudents = [
        ['ED-101', 'Aarav Nair', b1, t1, null, '9847011101'],
        ['ED-102', 'Diya Krishnan', b1, t2, null, '9847011102'],
        ['ED-201', 'Karthik Pillai', b2, t3, null, '9847011103'],
        ['ED-202', 'Sneha Varghese', b2, t4, null, '9847011104'],
        ['ED-301', 'Meera Menon', b3, t5, null, '9847011201'],
        ['ED-302', 'Nikhil Raj', b3, t1, null, '9847011202'],
        ['ED-401', 'Ananya Joseph', b4, t2, null, '9847011203'],
        ['ED-402', 'Fathima Beevi', b4, t3, null, '9847011204'],
        ['ED-501', 'Rohan Das', b5, t4, null, '9847011301'],
        ['ED-502', 'Vishnu Prasad', b5, t5, null, '9847011302'],
        ['ED-601', 'Lakshmi Mohan', b6, t1, null, '9847011303'],
        ['ED-701', 'Gokul Suresh', b7, t2, null, '9847011304'],
      ];

      const insertStudent = db.prepare(
        'INSERT INTO students (roll_no, name, batch_id, team_id, target_amount, phone) VALUES (?, ?, ?, ?, ?, ?)'
      );
      const studentIds = sampleStudents.map((s) =>
        Number(insertStudent.run(...s).lastInsertRowid)
      );

      const insertTx = db.prepare(
        'INSERT INTO transactions (receipt_no, student_id, amount, payment_mode, upi_ref, collected_by, notes, paid_at) VALUES (?, ?, ?, ?, ?, ?, ?, ?)'
      );
      const now = new Date();
      const txSeeds = [
        [studentIds[0], 500, 'UPI', 'UPI43291001', 'Admin', 'Full fest fee'],
        [studentIds[1], 300, 'CASH', '', 'Admin', 'First installment'],
        [studentIds[1], 200, 'UPI', 'UPI43291002', 'Admin', 'Balance settled'],
        [studentIds[2], 250, 'CASH', '', 'Admin', 'Partial cash'],
        [studentIds[4], 500, 'UPI', 'UPI43291003', 'Admin', 'Full fee'],
        [studentIds[5], 500, 'CASH', '', 'Admin', 'Cash desk'],
        [studentIds[6], 200, 'UPI', 'UPI43291004', 'Admin', 'Advance'],
        [studentIds[8], 600, 'UPI', 'UPI43291005', 'Admin', 'Final year full'],
        [studentIds[9], 400, 'CASH', '', 'Admin', 'Part payment'],
        [studentIds[10], 750, 'UPI', 'UPI43291006', 'Admin', 'Fee + extra fest support'],
      ];

      txSeeds.forEach((tx, idx) => {
        const receiptNo = nextCode(db, 'transactions', 'receipt_no', 'EDU');
        const ts = new Date(now.getTime() - (txSeeds.length - idx) * 3600 * 1000).toISOString();
        insertTx.run(receiptNo, tx[0], tx[1], tx[2], tx[3], tx[4], tx[5], ts);
      });

      const insertExp = db.prepare(
        'INSERT INTO expenses (expense_no, title, category, amount, payment_mode, paid_to, upi_ref, team_id, notes, spent_at) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)'
      );
      const expSeeds = [
        ['Main Stage Backdrop & Flex', 'Decor & Printing', 1200, 'UPI', 'PrintCraft Studio', 'UPI88990011', null, 'Edulit main banner'],
        ['Sound & Mic Advance', 'Stage & Sound', 1000, 'CASH', 'Alpha Audio', '', null, 'Auditorium setup'],
        ['Quiz & Debate Refreshments', 'Food & Refreshments', 450, 'CASH', 'Campus Canteen', '', t1, 'Tea & snacks'],
        ['Winners Mementos Deposit', 'Prizes & Mementos', 800, 'UPI', 'Trophy House', 'UPI88990022', t2, '12 trophies'],
      ];

      expSeeds.forEach((exp, idx) => {
        const expNo = nextCode(db, 'expenses', 'expense_no', 'EXP');
        const ts = new Date(now.getTime() - (expSeeds.length - idx) * 2400 * 1000).toISOString();
        insertExp.run(expNo, exp[0], exp[1], exp[2], exp[3], exp[4], exp[5], exp[6], exp[7], ts);
      });

      db.exec('COMMIT');
    } catch (err) {
      db.exec('ROLLBACK');
      throw err;
    }

    res.json({ ok: true });
  });

  router.post('/clear-data', (req, res) => {
    db.exec('BEGIN');
    try {
      db.exec('DELETE FROM transactions;');
      db.exec('DELETE FROM expenses;');
      db.exec('DELETE FROM students;');
      db.exec('DELETE FROM batches;');
      db.exec('DELETE FROM teams;');
      seedDefaultBatchesAndTeams(db);
      db.exec('COMMIT');
    } catch (err) {
      db.exec('ROLLBACK');
      throw err;
    }
    res.json({ ok: true });
  });

  router.post('/ensure-defaults', (req, res) => {
    seedDefaultBatchesAndTeams(db);
    res.json({ ok: true });
  });

  return router;
}

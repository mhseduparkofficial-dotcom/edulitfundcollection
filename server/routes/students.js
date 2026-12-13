import { Router } from 'express';
import { queryStudentById, queryStudents } from '../queries.js';

const TEAM_COLORS = [
  '#1D4ED8',
  '#059669',
  '#7C3AED',
  '#D97706',
  '#DC2626',
  '#0891B2',
  '#DB2777',
];

function resolveBatchId(db, batchId, batchName) {
  if (batchId) {
    const row = db.prepare('SELECT id FROM batches WHERE id = ?').get(Number(batchId));
    if (row) return row.id;
  }
  const name = String(batchName || '').trim();
  if (!name) return null;
  const existing = db.prepare('SELECT id FROM batches WHERE name = ?').get(name);
  if (existing) return existing.id;
  const res = db.prepare('INSERT INTO batches (name) VALUES (?)').run(name);
  return Number(res.lastInsertRowid);
}

function resolveTeamId(db, teamId, teamName) {
  if (teamId) {
    const row = db.prepare('SELECT id FROM teams WHERE id = ?').get(Number(teamId));
    if (row) return row.id;
  }
  const name = String(teamName || '').trim();
  if (!name) return null;
  const existing = db.prepare('SELECT id FROM teams WHERE name = ?').get(name);
  if (existing) return existing.id;
  const count = db.prepare('SELECT COUNT(*) AS cnt FROM teams').get().cnt;
  const color = TEAM_COLORS[count % TEAM_COLORS.length];
  const res = db
    .prepare('INSERT INTO teams (name, color) VALUES (?, ?)')
    .run(name, color);
  return Number(res.lastInsertRowid);
}

export function createStudentsRouter(db) {
  const router = Router();

  router.get('/', (req, res) => {
    const students = queryStudents(db, {
      batchId: req.query.batchId,
      teamId: req.query.teamId,
      status: req.query.status,
      search: req.query.search,
      sort: req.query.sort,
    });
    res.json({ students });
  });

  router.post('/', (req, res) => {
    const name = String(req.body?.name || '').trim();
    const rollNoRaw = String(req.body?.rollNo || '').trim();
    const rollNo = rollNoRaw || null;
    const phone = String(req.body?.phone || '').trim();
    const rawTarget = req.body?.targetAmount;
    const targetAmount =
      rawTarget === null || rawTarget === undefined || rawTarget === ''
        ? null
        : Number(rawTarget);

    if (!name) return res.status(400).json({ error: 'Student name is required' });
    if (targetAmount !== null && (!Number.isFinite(targetAmount) || targetAmount < 0)) {
      return res.status(400).json({ error: 'Target amount must be 0 or greater' });
    }

    const batchId = resolveBatchId(db, req.body?.batchId, req.body?.batchName);
    const teamId = resolveTeamId(db, req.body?.teamId, req.body?.teamName);

    if (!batchId) return res.status(400).json({ error: 'Batch is required' });
    if (!teamId) return res.status(400).json({ error: 'Team is required' });

    try {
      const result = db
        .prepare(
          'INSERT INTO students (roll_no, name, batch_id, team_id, target_amount, phone) VALUES (?, ?, ?, ?, ?, ?)'
        )
        .run(rollNo, name, batchId, teamId, targetAmount, phone);
      const student = queryStudentById(db, Number(result.lastInsertRowid));
      return res.status(201).json({ student });
    } catch (err) {
      if (String(err.message).includes('UNIQUE')) {
        return res
          .status(409)
          .json({ error: `Roll No "${rollNo}" is already registered` });
      }
      throw err;
    }
  });

  router.post('/import', (req, res) => {
    const rows = Array.isArray(req.body?.rows) ? req.body.rows : [];
    if (rows.length === 0) {
      return res.status(400).json({ error: 'No student rows provided for import' });
    }

    let inserted = 0;
    let updated = 0;
    const errors = [];

    db.exec('BEGIN');
    try {
      const findByRoll = db.prepare('SELECT id FROM students WHERE roll_no = ?');
      const insertStmt = db.prepare(
        'INSERT INTO students (roll_no, name, batch_id, team_id, target_amount, phone) VALUES (?, ?, ?, ?, ?, ?)'
      );
      const updateStmt = db.prepare(
        'UPDATE students SET name = ?, batch_id = ?, team_id = ?, target_amount = ?, phone = ? WHERE id = ?'
      );

      rows.forEach((raw, idx) => {
        const lineNo = idx + 1;
        const name = String(raw?.name || '').trim();
        const batchName = String(raw?.batch || raw?.batchName || '').trim();
        const teamName = String(raw?.team || raw?.teamName || '').trim();
        const rollNoRaw = String(raw?.rollNo || raw?.roll_no || '').trim();
        const rollNo = rollNoRaw || null;
        const phone = String(raw?.phone || '').trim();
        const rawTarget = raw?.targetAmount ?? raw?.target_amount ?? raw?.target;
        const targetAmount =
          rawTarget === null || rawTarget === undefined || rawTarget === ''
            ? null
            : Number(rawTarget);

        if (!name || !batchName || !teamName) {
          errors.push(
            `Row ${lineNo}: Name, Batch, and Team are required`
          );
          return;
        }
        if (
          targetAmount !== null &&
          (!Number.isFinite(targetAmount) || targetAmount < 0)
        ) {
          errors.push(`Row ${lineNo}: Invalid target amount`);
          return;
        }

        const batchId = resolveBatchId(db, null, batchName);
        const teamId = resolveTeamId(db, null, teamName);

        if (rollNo) {
          const existing = findByRoll.get(rollNo);
          if (existing) {
            updateStmt.run(name, batchId, teamId, targetAmount, phone, existing.id);
            updated += 1;
            return;
          }
        }

        insertStmt.run(rollNo, name, batchId, teamId, targetAmount, phone);
        inserted += 1;
      });

      db.exec('COMMIT');
    } catch (err) {
      db.exec('ROLLBACK');
      return res.status(500).json({ error: err.message || 'Bulk import failed' });
    }

    return res.json({ inserted, updated, errors });
  });

  router.patch('/:id', (req, res) => {
    const id = Number(req.params.id);
    const existing = db.prepare('SELECT * FROM students WHERE id = ?').get(id);
    if (!existing) return res.status(404).json({ error: 'Student not found' });

    const name =
      req.body?.name !== undefined ? String(req.body.name).trim() : existing.name;
    const rollNo =
      req.body?.rollNo !== undefined
        ? String(req.body.rollNo || '').trim() || null
        : existing.roll_no;
    const phone =
      req.body?.phone !== undefined ? String(req.body.phone || '').trim() : existing.phone;

    let targetAmount = existing.target_amount;
    if (req.body?.targetAmount !== undefined) {
      targetAmount =
        req.body.targetAmount === null || req.body.targetAmount === ''
          ? null
          : Number(req.body.targetAmount);
    }

    const batchId =
      req.body?.batchId !== undefined || req.body?.batchName !== undefined
        ? resolveBatchId(db, req.body?.batchId, req.body?.batchName)
        : existing.batch_id;
    const teamId =
      req.body?.teamId !== undefined || req.body?.teamName !== undefined
        ? resolveTeamId(db, req.body?.teamId, req.body?.teamName)
        : existing.team_id;

    if (!name) return res.status(400).json({ error: 'Student name is required' });
    if (!batchId || !teamId) {
      return res.status(400).json({ error: 'Batch and Team are required' });
    }
    if (targetAmount !== null && (!Number.isFinite(targetAmount) || targetAmount < 0)) {
      return res.status(400).json({ error: 'Target amount must be 0 or greater' });
    }

    try {
      db.prepare(
        'UPDATE students SET roll_no = ?, name = ?, batch_id = ?, team_id = ?, target_amount = ?, phone = ? WHERE id = ?'
      ).run(rollNo, name, batchId, teamId, targetAmount, phone, id);
      const student = queryStudentById(db, id);
      return res.json({ student });
    } catch (err) {
      if (String(err.message).includes('UNIQUE')) {
        return res
          .status(409)
          .json({ error: `Roll No "${rollNo}" is already registered` });
      }
      throw err;
    }
  });

  router.delete('/:id', (req, res) => {
    const id = Number(req.params.id);
    const result = db.prepare('DELETE FROM students WHERE id = ?').run(id);
    if (result.changes === 0) {
      return res.status(404).json({ error: 'Student not found' });
    }
    return res.json({ ok: true });
  });

  return router;
}

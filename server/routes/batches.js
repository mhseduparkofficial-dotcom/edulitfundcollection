import { Router } from 'express';
import { queryBatchSummaries } from '../queries.js';

export function createBatchesRouter(db) {
  const router = Router();

  router.get('/', (req, res) => {
    res.json({ batches: queryBatchSummaries(db) });
  });

  router.post('/', (req, res) => {
    const name = String(req.body?.name || '').trim();
    const rawTarget = req.body?.targetAmount;
    const targetAmount =
      rawTarget === null || rawTarget === undefined || rawTarget === ''
        ? null
        : Number(rawTarget);

    if (!name) {
      return res.status(400).json({ error: 'Batch name is required' });
    }
    if (targetAmount !== null && (!Number.isFinite(targetAmount) || targetAmount < 0)) {
      return res.status(400).json({ error: 'Target amount must be 0 or greater' });
    }

    try {
      const result = db
        .prepare('INSERT INTO batches (name, target_amount) VALUES (?, ?)')
        .run(name, targetAmount);
      const batch = queryBatchSummaries(db).find(
        (b) => b.id === Number(result.lastInsertRowid)
      );
      return res.status(201).json({ batch });
    } catch (err) {
      if (String(err.message).includes('UNIQUE')) {
        return res.status(409).json({ error: `Batch "${name}" already exists` });
      }
      throw err;
    }
  });

  router.patch('/:id', (req, res) => {
    const id = Number(req.params.id);
    const existing = db.prepare('SELECT * FROM batches WHERE id = ?').get(id);
    if (!existing) return res.status(404).json({ error: 'Batch not found' });

    const name =
      req.body?.name !== undefined ? String(req.body.name).trim() : existing.name;
    let targetAmount = existing.target_amount;
    if (req.body?.targetAmount !== undefined) {
      targetAmount =
        req.body.targetAmount === null || req.body.targetAmount === ''
          ? null
          : Number(req.body.targetAmount);
    }

    if (!name) return res.status(400).json({ error: 'Batch name is required' });
    if (targetAmount !== null && (!Number.isFinite(targetAmount) || targetAmount < 0)) {
      return res.status(400).json({ error: 'Target amount must be 0 or greater' });
    }

    try {
      db.prepare('UPDATE batches SET name = ?, target_amount = ? WHERE id = ?').run(
        name,
        targetAmount,
        id
      );
      const batch = queryBatchSummaries(db).find((b) => b.id === id);
      return res.json({ batch });
    } catch (err) {
      if (String(err.message).includes('UNIQUE')) {
        return res.status(409).json({ error: `Batch "${name}" already exists` });
      }
      throw err;
    }
  });

  router.delete('/:id', (req, res) => {
    const id = Number(req.params.id);
    const count = db
      .prepare('SELECT COUNT(*) AS cnt FROM students WHERE batch_id = ?')
      .get(id).cnt;
    if (count > 0) {
      return res.status(409).json({
        error: `Cannot delete batch: ${count} student(s) are still assigned to it`,
      });
    }
    const result = db.prepare('DELETE FROM batches WHERE id = ?').run(id);
    if (result.changes === 0) return res.status(404).json({ error: 'Batch not found' });
    return res.json({ ok: true });
  });

  return router;
}

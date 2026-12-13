import { Router } from 'express';
import { queryTeamSummaries } from '../queries.js';

export function createTeamsRouter(db) {
  const router = Router();

  router.get('/', (req, res) => {
    res.json({ teams: queryTeamSummaries(db) });
  });

  router.post('/', (req, res) => {
    const name = String(req.body?.name || '').trim();
    const color = String(req.body?.color || '#1D4ED8').trim() || '#1D4ED8';
    const leaderName = String(req.body?.leaderName || '').trim();

    if (!name) {
      return res.status(400).json({ error: 'Team name is required' });
    }

    try {
      const result = db
        .prepare('INSERT INTO teams (name, color, leader_name) VALUES (?, ?, ?)')
        .run(name, color, leaderName);
      const team = queryTeamSummaries(db).find(
        (t) => t.id === Number(result.lastInsertRowid)
      );
      return res.status(201).json({ team });
    } catch (err) {
      if (String(err.message).includes('UNIQUE')) {
        return res.status(409).json({ error: `Team "${name}" already exists` });
      }
      throw err;
    }
  });

  router.patch('/:id', (req, res) => {
    const id = Number(req.params.id);
    const existing = db.prepare('SELECT * FROM teams WHERE id = ?').get(id);
    if (!existing) return res.status(404).json({ error: 'Team not found' });

    const name =
      req.body?.name !== undefined ? String(req.body.name).trim() : existing.name;
    const color =
      req.body?.color !== undefined ? String(req.body.color).trim() : existing.color;
    const leaderName =
      req.body?.leaderName !== undefined
        ? String(req.body.leaderName).trim()
        : existing.leader_name;

    if (!name) return res.status(400).json({ error: 'Team name is required' });

    try {
      db.prepare(
        'UPDATE teams SET name = ?, color = ?, leader_name = ? WHERE id = ?'
      ).run(name, color || '#1D4ED8', leaderName, id);
      const team = queryTeamSummaries(db).find((t) => t.id === id);
      return res.json({ team });
    } catch (err) {
      if (String(err.message).includes('UNIQUE')) {
        return res.status(409).json({ error: `Team "${name}" already exists` });
      }
      throw err;
    }
  });

  router.delete('/:id', (req, res) => {
    const id = Number(req.params.id);
    const count = db
      .prepare('SELECT COUNT(*) AS cnt FROM students WHERE team_id = ?')
      .get(id).cnt;
    if (count > 0) {
      return res.status(409).json({
        error: `Cannot delete team: ${count} student(s) are still assigned to it`,
      });
    }
    const result = db.prepare('DELETE FROM teams WHERE id = ?').run(id);
    if (result.changes === 0) return res.status(404).json({ error: 'Team not found' });
    return res.json({ ok: true });
  });

  return router;
}

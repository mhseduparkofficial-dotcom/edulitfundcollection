import { Router } from 'express';
import {
  clearSessionCookie,
  createSession,
  getSessionUser,
  hashPassword,
  requireAuth,
  setSessionCookie,
  verifyPassword,
} from '../middleware/auth.js';

export function createAuthRouter(db) {
  const router = Router();

  router.get('/status', (req, res) => {
    const countRow = db.prepare('SELECT COUNT(*) AS cnt FROM users').get();
    const needsSetup = countRow.cnt === 0;
    const user = needsSetup ? null : getSessionUser(db, req);
    res.json({
      needsSetup,
      user: user
        ? { id: user.id, username: user.username, displayName: user.displayName }
        : null,
    });
  });

  router.post('/setup', (req, res) => {
    const countRow = db.prepare('SELECT COUNT(*) AS cnt FROM users').get();
    if (countRow.cnt > 0) {
      return res.status(409).json({ error: 'Admin account is already configured' });
    }

    const username = String(req.body?.username || '').trim();
    const displayName = String(req.body?.displayName || username).trim();
    const password = String(req.body?.password || '');

    if (username.length < 3) {
      return res.status(400).json({ error: 'Username must be at least 3 characters' });
    }
    if (password.length < 4) {
      return res.status(400).json({ error: 'Password must be at least 4 characters' });
    }

    const passwordHash = hashPassword(password);
    const result = db
      .prepare(
        'INSERT INTO users (username, display_name, password_hash) VALUES (?, ?, ?)'
      )
      .run(username, displayName, passwordHash);

    const userId = Number(result.lastInsertRowid);
    const { token } = createSession(db, userId);
    setSessionCookie(res, token);

    return res.status(201).json({
      user: { id: userId, username, displayName },
    });
  });

  router.post('/login', (req, res) => {
    const username = String(req.body?.username || '').trim();
    const password = String(req.body?.password || '');

    const user = db
      .prepare('SELECT id, username, display_name, password_hash FROM users WHERE username = ?')
      .get(username);

    if (!user || !verifyPassword(password, user.password_hash)) {
      return res.status(401).json({ error: 'Invalid username or password' });
    }

    const { token } = createSession(db, user.id);
    setSessionCookie(res, token);

    return res.json({
      user: {
        id: user.id,
        username: user.username,
        displayName: user.display_name,
      },
    });
  });

  router.post('/logout', (req, res) => {
    const user = getSessionUser(db, req);
    if (user?.token) {
      db.prepare('DELETE FROM sessions WHERE token = ?').run(user.token);
    }
    clearSessionCookie(res);
    res.json({ ok: true });
  });

  router.get('/me', requireAuth(db), (req, res) => {
    res.json({
      user: {
        id: req.user.id,
        username: req.user.username,
        displayName: req.user.displayName,
      },
    });
  });

  router.put('/password', requireAuth(db), (req, res) => {
    const currentPassword = String(req.body?.currentPassword || '');
    const newPassword = String(req.body?.newPassword || '');
    const displayName = req.body?.displayName
      ? String(req.body.displayName).trim()
      : null;

    const user = db
      .prepare('SELECT id, password_hash, display_name FROM users WHERE id = ?')
      .get(req.user.id);

    if (!user || !verifyPassword(currentPassword, user.password_hash)) {
      return res.status(400).json({ error: 'Current password is incorrect' });
    }
    if (newPassword && newPassword.length < 4) {
      return res.status(400).json({ error: 'New password must be at least 4 characters' });
    }

    const nextHash = newPassword ? hashPassword(newPassword) : user.password_hash;
    const nextName = displayName || user.display_name;

    db.prepare('UPDATE users SET password_hash = ?, display_name = ? WHERE id = ?').run(
      nextHash,
      nextName,
      req.user.id
    );

    res.json({
      ok: true,
      user: {
        id: req.user.id,
        username: req.user.username,
        displayName: nextName,
      },
    });
  });

  return router;
}

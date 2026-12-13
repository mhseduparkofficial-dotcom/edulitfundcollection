import { DatabaseSync } from 'node:sqlite';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
export const DEFAULT_DB_PATH = path.join(__dirname, 'data', 'edulit.db');

export function createDb(dbPath = DEFAULT_DB_PATH) {
  if (dbPath !== ':memory:') {
    fs.mkdirSync(path.dirname(dbPath), { recursive: true });
  }

  const db = new DatabaseSync(dbPath);
  db.exec('PRAGMA foreign_keys = ON;');
  if (dbPath !== ':memory:') {
    db.exec('PRAGMA journal_mode = WAL;');
  }

  db.exec(`
    CREATE TABLE IF NOT EXISTS users (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      username TEXT NOT NULL UNIQUE COLLATE NOCASE,
      display_name TEXT NOT NULL,
      password_hash TEXT NOT NULL,
      created_at TEXT NOT NULL DEFAULT (datetime('now'))
    );

    CREATE TABLE IF NOT EXISTS sessions (
      token TEXT PRIMARY KEY,
      user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
      expires_at TEXT NOT NULL,
      created_at TEXT NOT NULL DEFAULT (datetime('now'))
    );

    CREATE TABLE IF NOT EXISTS settings (
      key TEXT PRIMARY KEY,
      value TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS batches (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      name TEXT NOT NULL UNIQUE COLLATE NOCASE,
      target_amount REAL,
      created_at TEXT NOT NULL DEFAULT (datetime('now'))
    );

    CREATE TABLE IF NOT EXISTS teams (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      name TEXT NOT NULL UNIQUE COLLATE NOCASE,
      color TEXT NOT NULL DEFAULT '#1D4ED8',
      leader_name TEXT NOT NULL DEFAULT '',
      created_at TEXT NOT NULL DEFAULT (datetime('now'))
    );

    CREATE TABLE IF NOT EXISTS students (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      roll_no TEXT UNIQUE COLLATE NOCASE,
      name TEXT NOT NULL,
      batch_id INTEGER NOT NULL REFERENCES batches(id) ON DELETE RESTRICT,
      team_id INTEGER NOT NULL REFERENCES teams(id) ON DELETE RESTRICT,
      target_amount REAL,
      phone TEXT NOT NULL DEFAULT '',
      created_at TEXT NOT NULL DEFAULT (datetime('now'))
    );

    CREATE TABLE IF NOT EXISTS transactions (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      receipt_no TEXT NOT NULL UNIQUE,
      student_id INTEGER NOT NULL REFERENCES students(id) ON DELETE CASCADE,
      amount REAL NOT NULL CHECK(amount > 0),
      payment_mode TEXT NOT NULL CHECK(payment_mode IN ('CASH', 'UPI')),
      upi_ref TEXT NOT NULL DEFAULT '',
      collected_by TEXT NOT NULL DEFAULT '',
      notes TEXT NOT NULL DEFAULT '',
      paid_at TEXT NOT NULL DEFAULT (datetime('now')),
      created_at TEXT NOT NULL DEFAULT (datetime('now'))
    );

    CREATE TABLE IF NOT EXISTS expenses (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      expense_no TEXT NOT NULL UNIQUE,
      title TEXT NOT NULL,
      category TEXT NOT NULL,
      amount REAL NOT NULL CHECK(amount > 0),
      payment_mode TEXT NOT NULL CHECK(payment_mode IN ('CASH', 'UPI')),
      paid_to TEXT NOT NULL DEFAULT '',
      upi_ref TEXT NOT NULL DEFAULT '',
      team_id INTEGER REFERENCES teams(id) ON DELETE SET NULL,
      notes TEXT NOT NULL DEFAULT '',
      spent_at TEXT NOT NULL DEFAULT (datetime('now')),
      created_at TEXT NOT NULL DEFAULT (datetime('now'))
    );

    CREATE INDEX IF NOT EXISTS idx_students_batch ON students(batch_id);
    CREATE INDEX IF NOT EXISTS idx_students_team ON students(team_id);
    CREATE INDEX IF NOT EXISTS idx_transactions_student ON transactions(student_id);
    CREATE INDEX IF NOT EXISTS idx_transactions_mode ON transactions(payment_mode);
    CREATE INDEX IF NOT EXISTS idx_expenses_category ON expenses(category);
    CREATE INDEX IF NOT EXISTS idx_expenses_mode ON expenses(payment_mode);
  `);

  const insertSetting = db.prepare(
    'INSERT OR IGNORE INTO settings (key, value) VALUES (?, ?)'
  );
  insertSetting.run('fest_name', 'Edulit');
  insertSetting.run('default_target_amount', '0');
  insertSetting.run('currency_symbol', '₹');

  seedDefaultBatchesAndTeams(db);

  return db;
}

export const EDULIT_BATCHES = [
  'Batch 1',
  'Batch 2',
  'Batch 3',
  'Batch 4',
  'Batch 5',
  'Batch 6',
  'Batch 7',
];

export const EDULIT_TEAMS = [
  { name: 'Bulqain', color: '#1D4ED8' },
  { name: 'Juvain', color: '#7C3AED' },
  { name: "Sha'ran", color: '#059669' },
  { name: 'Qazween', color: '#D97706' },
  { name: "Ru'yan", color: '#DC2626' },
];

export function seedDefaultBatchesAndTeams(db) {
  const insertBatch = db.prepare(
    'INSERT OR IGNORE INTO batches (name) VALUES (?)'
  );
  for (const name of EDULIT_BATCHES) {
    insertBatch.run(name);
  }

  const insertTeam = db.prepare(
    'INSERT OR IGNORE INTO teams (name, color) VALUES (?, ?)'
  );
  for (const team of EDULIT_TEAMS) {
    insertTeam.run(team.name, team.color);
  }
}

export function getSettingsMap(db) {
  const rows = db.prepare('SELECT key, value FROM settings').all();
  const map = {};
  for (const row of rows) {
    map[row.key] = row.value;
  }
  return {
    festName: map.fest_name || 'Edulit',
    defaultTargetAmount: Number(map.default_target_amount ?? 500) || 0,
    currencySymbol: map.currency_symbol || '₹',
  };
}

export function nextCode(db, table, column, prefix) {
  const row = db
    .prepare(`SELECT COALESCE(MAX(id), 0) AS max_id FROM ${table}`)
    .get();
  const nextNum = (row?.max_id || 0) + 1;
  return `${prefix}-${String(nextNum).padStart(4, '0')}`;
}

const Database = require('better-sqlite3');
const path = require('path');
const dbPath = path.join(__dirname, '..', 'engsoftware.db');
const db = new Database(dbPath);

// Initialize schema
db.exec(`
CREATE TABLE IF NOT EXISTS subjects (
  id TEXT PRIMARY KEY,
  name TEXT NOT NULL,
  notes TEXT DEFAULT ''
);

CREATE TABLE IF NOT EXISTS sessions (
  id TEXT PRIMARY KEY,
  subject_id TEXT NOT NULL,
  started_at INTEGER NOT NULL,
  finished_at INTEGER,
  persona TEXT,
  score REAL,
  FOREIGN KEY(subject_id) REFERENCES subjects(id)
);
`);

module.exports = db;

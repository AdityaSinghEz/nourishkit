import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import Database from 'better-sqlite3';

const schemaPath = path.join(path.dirname(fileURLToPath(import.meta.url)), 'schema.sql');

/**
 * Opens (and creates, if needed) the SQLite database and applies the schema.
 * Pass ':memory:' for a throwaway database, which is what the tests do.
 */
export function openDatabase(file) {
  const inMemory = file === ':memory:';
  if (!inMemory) {
    fs.mkdirSync(path.dirname(file), { recursive: true });
  }

  const db = new Database(file);
  // SQLite only enforces foreign keys when asked to.
  db.pragma('foreign_keys = ON');
  if (!inMemory) {
    // Write-ahead logging lets reads continue while a write is in progress.
    db.pragma('journal_mode = WAL');
  }
  db.exec(fs.readFileSync(schemaPath, 'utf8'));
  return db;
}

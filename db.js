const fs = require("fs");
const path = require("path");
const Database = require("better-sqlite3");

const DATA_DIR = path.join(__dirname, "data");
const DB_PATH =
  process.env.SQLITE_PATH ||
  path.join(DATA_DIR, process.env.SQLITE_FILE || "notes.sqlite");

const dirToEnsure = process.env.SQLITE_PATH
  ? path.dirname(path.resolve(DB_PATH))
  : DATA_DIR;
if (!fs.existsSync(dirToEnsure)) {
  fs.mkdirSync(dirToEnsure, { recursive: true });
}

const db = new Database(DB_PATH);

db.exec(`
  CREATE TABLE IF NOT EXISTS notes (
    id TEXT PRIMARY KEY NOT NULL,
    text TEXT NOT NULL,
    created_at TEXT NOT NULL
  );
`);

/**
 * @param {{ id: string; text: string; createdAt: string }} row
 */
function rowToNote(row) {
  return {
    id: row.id,
    text: row.text,
    createdAt: row.created_at,
  };
}

function listNotes() {
  const stmt = db.prepare(`
    SELECT id, text, created_at
    FROM notes
    ORDER BY created_at DESC
  `);
  return stmt.all().map(rowToNote);
}

/**
 * @param {{ id: string; text: string; createdAt: string }} note
 */
function insertNote(note) {
  const stmt = db.prepare(`
    INSERT INTO notes (id, text, created_at)
    VALUES (@id, @text, @createdAt)
  `);
  stmt.run({
    id: note.id,
    text: note.text,
    createdAt: note.createdAt,
  });
}

function deleteNoteById(id) {
  const stmt = db.prepare(`DELETE FROM notes WHERE id = ?`);
  const info = stmt.run(id);
  return info.changes > 0;
}

/** @returns {number} 删除的行数 */
function deleteAllNotes() {
  const info = db.prepare(`DELETE FROM notes`).run();
  return info.changes;
}

module.exports = {
  listNotes,
  insertNote,
  deleteNoteById,
  deleteAllNotes,
};

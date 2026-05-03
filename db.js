/* SQLite (via sql.js) stored in localStorage */

const DB_STORAGE_KEY = 'tarot_notes_db';
let _db = null;

async function dbInit() {
  const SQL = await initSqlJs({
    locateFile: file =>
      `https://cdnjs.cloudflare.com/ajax/libs/sql.js/1.10.3/${file}`
  });

  const saved = localStorage.getItem(DB_STORAGE_KEY);
  if (saved) {
    const bytes = Uint8Array.from(JSON.parse(saved));
    _db = new SQL.Database(bytes);
  } else {
    _db = new SQL.Database();
  }

  _db.run(`
    CREATE TABLE IF NOT EXISTS card_notes (
      card_id TEXT PRIMARY KEY,
      notes   TEXT NOT NULL DEFAULT ''
    )
  `);

  _dbSave();
}

function _dbSave() {
  const data = _db.export();
  localStorage.setItem(DB_STORAGE_KEY, JSON.stringify(Array.from(data)));
}

function dbGetNotes(cardId) {
  const res = _db.exec(
    'SELECT notes FROM card_notes WHERE card_id = ?',
    [cardId]
  );
  if (res.length && res[0].values.length) {
    return res[0].values[0][0] || '';
  }
  return '';
}

function dbAppendNote(cardId, noteText) {
  const existing = dbGetNotes(cardId);
  const timestamp = new Date().toLocaleString('en-US', {
    year: 'numeric', month: 'short', day: 'numeric',
    hour: '2-digit', minute: '2-digit'
  });
  const entry = `[${timestamp}]\n${noteText.trim()}`;
  const updated = existing ? `${existing}\n\n${entry}` : entry;
  _db.run(
    'INSERT OR REPLACE INTO card_notes (card_id, notes) VALUES (?, ?)',
    [cardId, updated]
  );
  _dbSave();
  return updated;
}

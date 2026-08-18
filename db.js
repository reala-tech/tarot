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

  _db.run(`
    CREATE TABLE IF NOT EXISTS readings (
      id       INTEGER PRIMARY KEY,
      created  TEXT NOT NULL,
      cards    TEXT NOT NULL
    )
  `);

  _db.run(`
    CREATE TABLE IF NOT EXISTS reading_notes (
      id        INTEGER PRIMARY KEY,
      reading_id INTEGER NOT NULL,
      notes     TEXT NOT NULL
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

function dbSaveReading(cards, notes = []) {
  const timestamp = new Date().toISOString();
  _db.run(
    'INSERT INTO readings (created, cards) VALUES (?, ?)',
    [timestamp, JSON.stringify(cards)]
  );
  const res = _db.exec('SELECT last_insert_rowid()')[0].values;
  const readingId = res[0][0];
  notes.forEach(n => {
    _db.run(
      'INSERT INTO reading_notes (reading_id, notes) VALUES (?, ?)',
      [readingId, n]
    );
  });
  _dbSave();
  return readingId;
}

function dbGetReadings() {
  const res = _db.exec(
    'SELECT id, created, cards FROM readings ORDER BY created DESC'
  );
  if (!res.length || !res[0].values.length) return [];
  return res[0].values.map(row => ({
    id: row[0],
    created: row[1],
    cards: JSON.parse(row[2] || '[]')
  }));
}

function dbGetReading(readingId) {
  const res = _db.exec(
    'SELECT created, cards FROM readings WHERE id = ?',
    [readingId]
  );
  if (!res.length || !res[0].values.length) return null;
  return {
    id: readingId,
    created: res[0].values[0][0],
    cards: JSON.parse(res[0].values[0][1] || '[]')
  };
}

function dbGetReadingNotes(readingId) {
  const res = _db.exec(
    'SELECT notes FROM reading_notes WHERE reading_id = ?',
    [readingId]
  );
  if (!res.length || !res[0].values.length) return [];
  return res[0].values.map(row => row[0]);
}

function dbAppendReadingNote(readingId, noteText) {
  const timestamp = new Date().toLocaleString('en-US', {
    year: 'numeric', month: 'short', day: 'numeric',
    hour: '2-digit', minute: '2-digit'
  });
  const entry = `[${timestamp}]\n${noteText.trim()}`;
  _db.run(
    'INSERT INTO reading_notes (reading_id, notes) VALUES (?, ?)',
    [readingId, entry]
  );
  _dbSave();
  return entry;
}

// QuickNotes AI — deliberately vulnerable demo app for a security-review portfolio sample.
// Each intentional flaw is tagged VULNERABLE (C-0x) to match the sample report findings.
// Do not deploy publicly or use with real data.

const express = require('express');
const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const Database = require('better-sqlite3');

const JWT_SECRET = 'demo-only-secret-not-for-production';
const PORT = 4000;

const db = new Database(':memory:');
db.exec(`
  CREATE TABLE users (id INTEGER PRIMARY KEY, email TEXT UNIQUE, password_hash TEXT, is_admin INTEGER DEFAULT 0);
  CREATE TABLE notes (id INTEGER PRIMARY KEY, user_id INTEGER, title TEXT, body TEXT);
`);

function seed() {
  const pw = bcrypt.hashSync('Password123!', 10);
  const insertUser = db.prepare('INSERT INTO users (email, password_hash, is_admin) VALUES (?, ?, 0)');
  const alice = insertUser.run('alice@example.test', pw);
  const bob = insertUser.run('bob@example.test', pw);
  const insertNote = db.prepare('INSERT INTO notes (user_id, title, body) VALUES (?, ?, ?)');
  insertNote.run(alice.lastInsertRowid, 'Alice - private thoughts', 'Only Alice should be able to read this note.');
  insertNote.run(bob.lastInsertRowid, 'Bob - salary notes', 'Bob\'s private salary target: should not be readable by Alice.');
}
seed();

const app = express();
app.use(express.json());
app.use(express.static('public'));

function auth(req, res, next) {
  const header = req.headers.authorization || '';
  const token = header.replace('Bearer ', '');
  try {
    req.user = jwt.verify(token, JWT_SECRET);
    next();
  } catch {
    res.status(401).json({ error: 'not authenticated' });
  }
}

// VULNERABLE (C-05): no rate limiting on login — unlimited attempts per IP/account.
app.post('/api/login', (req, res) => {
  const { email, password } = req.body;
  const user = db.prepare('SELECT * FROM users WHERE email = ?').get(email);
  if (!user || !bcrypt.compareSync(password, user.password_hash)) {
    return res.status(401).json({ error: 'invalid credentials' });
  }
  const token = jwt.sign({ id: user.id, email: user.email, is_admin: !!user.is_admin }, JWT_SECRET, { expiresIn: '2h' });
  res.json({ token });
});

app.post('/api/notes', auth, (req, res) => {
  const { title, body } = req.body;
  const result = db.prepare('INSERT INTO notes (user_id, title, body) VALUES (?, ?, ?)').run(req.user.id, title, body);
  res.json({ id: result.lastInsertRowid });
});

app.get('/api/notes/mine', auth, (req, res) => {
  const notes = db.prepare('SELECT * FROM notes WHERE user_id = ?').all(req.user.id);
  res.json(notes);
});

// VULNERABLE (C-01): returns any note by id with no check that it belongs to req.user.
// This is the same class of bug as a missing Row-Level Security policy on a notes table.
app.get('/api/notes/:id', auth, (req, res) => {
  const note = db.prepare('SELECT * FROM notes WHERE id = ?').get(req.params.id);
  if (!note) return res.status(404).json({ error: 'not found' });
  res.json(note); // <-- no comparison against req.user.id before returning
});

// VULNERABLE (C-03): no role check at all on the server. The UI only hides the
// "Reset all notes" button for non-admins (see public/app.js) — calling this
// endpoint directly works for any authenticated user, admin or not.
app.post('/api/admin/reset-all-notes', auth, (req, res) => {
  db.prepare('DELETE FROM notes').run();
  res.json({ ok: true, message: 'all notes deleted' });
});

app.listen(PORT, () => {
  console.log(`QuickNotes AI (demo, intentionally vulnerable) listening on http://localhost:${PORT}`);
});

// QuickNotes AI frontend — ships two secrets it should never ship (C-02, C-04).
// This mirrors a real mistake: pasting a backend-only key into client code because
// it's the fastest way to make a feature work during fast, AI-assisted prototyping.

// VULNERABLE (C-02): a service-role-style key, meant for server-only use, hardcoded
// here and shipped to every visitor's browser. Anyone can read it from this file.
const SERVICE_ROLE_KEY = 'sk_service_role_demo_do_not_ship_this_1234567890';

// VULNERABLE (C-04): a third-party API key (mock email provider) hardcoded in the
// frontend bundle instead of being used only from the server.
const MOCK_EMAIL_PROVIDER_KEY = 'mock_email_live_key_do_not_ship_this_abcdef';

let token = null;

async function login() {
  const email = document.getElementById('email').value;
  const password = document.getElementById('password').value;
  const res = await fetch('/api/login', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ email, password })
  });
  if (!res.ok) { alert('Login failed'); return; }
  const data = await res.json();
  token = data.token;
  document.getElementById('loginBox').style.display = 'none';
  document.getElementById('app').style.display = 'block';
  // UI-only check: hides the button, but does not protect the endpoint (C-03).
  if (email === 'admin@example.test') {
    document.getElementById('adminArea').style.display = 'block';
  }
  loadNotes();
}

async function loadNotes() {
  const res = await fetch('/api/notes/mine', { headers: { Authorization: 'Bearer ' + token } });
  const notes = await res.json();
  document.getElementById('notes').innerHTML = notes.map(n =>
    `<div class="note"><b>#${n.id} ${n.title}</b><br>${n.body}</div>`
  ).join('');
}

async function addNote() {
  const title = document.getElementById('title').value;
  const body = document.getElementById('body').value;
  await fetch('/api/notes', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', Authorization: 'Bearer ' + token },
    body: JSON.stringify({ title, body })
  });
  document.getElementById('title').value = '';
  document.getElementById('body').value = '';
  loadNotes();
}

async function lookupNote() {
  const id = document.getElementById('lookupId').value;
  const res = await fetch('/api/notes/' + id, { headers: { Authorization: 'Bearer ' + token } });
  const data = await res.json();
  document.getElementById('lookupResult').textContent = JSON.stringify(data, null, 2);
}

async function resetAll() {
  await fetch('/api/admin/reset-all-notes', {
    method: 'POST',
    headers: { Authorization: 'Bearer ' + token }
  });
  loadNotes();
}

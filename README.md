# QuickNotes AI (deliberately vulnerable demo)

This is a small, intentionally vulnerable app built for a security-review **portfolio sample**.
It simulates a notes app that an AI coding assistant (Lovable/Bolt-style) helped build quickly,
with a backend-as-a-service-style setup. It is modeled after the same idea as
[OWASP Juice Shop](https://owasp.org/www-project-juice-shop/): a safe, self-contained app that
contains known, documented vulnerabilities on purpose, for training and demonstration.

**Do not deploy this publicly or use it with real user data.** Run it only on your own machine,
with test accounts.

## What's vulnerable, on purpose

Each issue is tagged `VULNERABLE (C-0x)` in the code, matching the findings in
`Sample_Security_Review_AI_Built_App.pdf`:

- **C-01** &mdash; `GET /api/notes/:id` returns any note by ID, with no check that it belongs to
  the logged-in user (`server.js`).
- **C-02** &mdash; a service-role-style key that bypasses normal auth is hardcoded in the shipped
  frontend bundle (`public/app.js`).
- **C-03** &mdash; `POST /api/admin/reset-all-notes` has no server-side role check; the "Admin"
  button is only hidden in the UI for non-admins (`server.js`, `public/app.js`).
- **C-04** &mdash; a third-party (mock "email provider") API key is hardcoded in the frontend
  bundle instead of being used only on the server (`public/app.js`).
- **C-05** &mdash; `POST /api/login` has no rate limiting (`server.js`).

## Run it

```bash
npm install
npm start
```

Then open http://localhost:4000. Two accounts are seeded for testing:

- `alice@example.test` / `Password123!` (regular user)
- `bob@example.test` / `Password123!` (regular user)

Neither account is an admin through the normal signup flow &mdash; that's part of what C-03
demonstrates: the "admin" reset endpoint has no real protection regardless of account role.

## Fixed version

A `fix-notes.md` file lists the one-line fix for each issue, for the "after" side of a
before/after portfolio comparison.

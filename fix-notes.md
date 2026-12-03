# Fixes — one line per finding

- **C-01** (`GET /api/notes/:id`): add `if (note.user_id !== req.user.id) return res.status(403).json({error:'forbidden'})` before returning the note, or filter the query by `user_id = ?` directly.
- **C-02** (service-role key in `public/app.js`): delete `SERVICE_ROLE_KEY` from the frontend entirely; any code that needs it must live in `server.js` and never be sent to the browser.
- **C-03** (`POST /api/admin/reset-all-notes`): check `req.user.is_admin` on the server before running the delete, independent of what the UI shows.
- **C-04** (`MOCK_EMAIL_PROVIDER_KEY` in `public/app.js`): move any call that needs this key into a new server route (e.g. `POST /api/send-email`), and delete the key from the frontend.
- **C-05** (`POST /api/login`): add a rate limiter (e.g. `express-rate-limit`) keyed by IP and by email, capping attempts per minute.

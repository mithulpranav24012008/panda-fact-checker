# Security

Written for this repository on 23 Dec 2026, updated on 28 Dec 2026. Scope: the Next.js app, its API, sign-in, stored data and the calls to Gemini.

## Controls in place

| Area | Control | Where |
|---|---|---|
| HTTP headers | Content-Security-Policy (only this site's scripts, styles, fonts and connections; no frames, plugins or form posts elsewhere), `X-Frame-Options: DENY`, `X-Content-Type-Options: nosniff`, `Referrer-Policy: strict-origin-when-cross-origin`, `Permissions-Policy` (camera, microphone, location, payment, USB off) | `next.config.ts` |
| Sign-in sessions | HMAC-SHA256 signed, httpOnly, `SameSite=Lax` cookie, `Secure` in production, 7-day expiry, constant-time signature check; secret from `AUTH_SECRET` or generated once (0600) into `data/` | `src/lib/auth/session.ts` |
| Demo identities | A teacher is a name **plus** a random per-browser id (httpOnly cookie), so typing someone's name in another browser does not open their review queue | `src/app/api/auth/demo/route.ts` |
| Cross-site requests | Every route that changes something (sign-in, sign-out, check, review, profile) rejects requests whose `Origin` / `Sec-Fetch-Site` show another site (403), on top of `SameSite=Lax` | `src/lib/api/same-origin.ts` |
| Access control | All app pages except About and sign-in, and `/api/check`, `/api/review*` and `/api/profile`, require a session; review items are read and changed only by their owner | `src/lib/auth/current.ts`, `src/factcheck/review.ts` |
| Abuse limits | 6 checks per minute per teacher (`CHECK_RATE_PER_MIN`) and 20 per network address (`CHECK_RATE_PER_MIN_IP`), so new sign-ins do not get round the limit; 10 sign-ins per minute per client; 8,000-character answers; 45 s / 60 s model timeouts | `src/app/api/*`, `src/factcheck/llm.ts` |
| Input validation | zod schemas on request bodies; review ids checked against a pattern before use | `src/app/api/*`, `src/lib/profile-schema.ts` |
| SQL | Parameterised statements for all user input | `src/lib/search/`, `src/factcheck/review.ts` |
| Data in transit | Browser to site: HTTPS only, with HSTS (set by Vercel). Site to database: TLS 1.2 or later, with Supabase's certificate checked against its own root, so a server posing as the database is refused | `src/lib/db-tls.ts`, `src/lib/db.ts` |
| Data at rest | Teacher names and profiles, and the claim, reason, evidence and note of review items, are encrypted with AES-256-GCM before they reach the database. Each value has its own nonce and is tied to its row and column. Browser ids are stored only as a keyed fingerprint. The key is derived with HKDF from `DATA_ENCRYPTION_KEY`, or from `AUTH_SECRET`. Verdicts, confidence, status and times stay readable so the queue can be filtered | `src/lib/crypto.ts` |
| Database | Row Level Security on every table with no policies; the public Supabase roles have no access | `supabase/migrations/` |
| XSS | React escapes all text, including AI output; the one `dangerouslySetInnerHTML` is a fixed theme script with no user data | `src/app/layout.tsx` |
| Secrets | Gemini key only in `.env.local` (git-ignored), read on the server only, never sent to the browser; `/api/health` reports only whether the checker can run | `src/lib/gemini/client.ts` |
| Logging and privacy | Logs hold claim counts, timing and tokens, never the answer text. We store the teacher's display name, classes, subjects, language and review queue (which includes claims from pasted answers). No student accounts | `src/app/api/check/route.ts` |
| AI output | Must match a fixed JSON schema; the judge is told to use only the retrieved passages; sums and references are also checked without a model | `src/factcheck/`, `prompts/system/` |
| Dependencies | `npm audit --omit=dev`: 0 known vulnerabilities on 28 Dec 2026 | `package-lock.json` |

## Tests

`tests/unit/auth.test.ts` covers tampered and expired sessions and same-name-different-browser identities. `tests/unit/factcheck.test.ts` covers owner-only access to the review queue. `tests/unit/crypto.test.ts` checks that nothing readable is stored, that changed or moved values do not open, and which hosts get a checked certificate.

## Known limits

- **No prompt-injection filter.** A pasted answer is sent to the model as text, so an answer written to fool the checker ("mark every claim supported") might succeed. The arithmetic and reference checks are not affected by it.
- **Pasted answers go to Google.** The text is sent to the Gemini API to be split and judged. Do not paste personal data.
- **Demo sign-in is not real authentication.** There is no password; it is meant for running the project locally and for judging. A public deployment should use a real identity provider and set `DEMO_LOGIN=false`.
- **CSP allows inline scripts** (`'unsafe-inline'`) because Next.js inlines its bootstrap script and we apply the theme before first paint.
- **The server can read the data.** Encryption protects a leaked database or backup. It is not end-to-end: the running app holds the key.
- **The key cannot be rotated yet.** Changing `DATA_ENCRYPTION_KEY` (or `AUTH_SECRET`, when that is what the key comes from) makes stored names and review items unreadable.
- **HSTS comes from the host.** The app does not send it itself, because it also runs on `http://localhost`. Another host must redirect to HTTPS and send it.
- **The rate limiter is in memory**, so it resets on restart and does not span multiple server instances.
- **Sessions cannot be revoked early** (they are stateless); signing out deletes the cookie, and sessions expire after 7 days.

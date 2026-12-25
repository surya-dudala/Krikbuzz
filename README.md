# Krikbuzz Live

A real-time T20 cricket match centre built with **Node.js, Express, plain `ws` WebSockets, MySQL 8 / TiDB Cloud Starter, React, Vite, and Tailwind CSS** (plain JavaScript ES modules everywhere).

- **Live link:** https://krikbuzz-idfn.onrender.com
- **Repository:** https://github.com/surya-dudala/Krikbuzz
- **Architecture:** [ARCHITECTURE.md](ARCHITECTURE.md)
- **Walkthrough notes:** [docs/WALKTHROUGH.md](docs/WALKTHROUGH.md)

### Test Fan Account
*(Create a fresh fan account anytime via the **Sign in → Sign up** modal, or use a test fan created via `POST /api/auth/signup`. Admin credentials are **never** stored in this repo — they live only in environment variables.)*
- Signup URL: https://krikbuzz-idfn.onrender.com (click **Sign in → Sign up**)
- Example fan signup payload: `{ "name": "Demo Fan", "email": "demofan@example.com", "password": "<your-8+-char-password>" }`

---

## Feature Status (Honest Audit)

| Feature | Status | Notes |
|---|---|---|
| M1 Auth & roles (`signup`, `login`, bcrypt, JWT, DB role check, admin seed sync) | **Built** | Verified locally and on live URL |
| M2 Simulator (6 seeded T20 scripts, 2.5 s ticker, gap-free `seq`, `computeScorecard`, 6 h pruning, admin `simulate`) | **Built** | Verified locally and on live URL (admin `200` tested locally; fan `403` verified live) |
| M3 Realtime WS hub (`/ws`, buffer→replay→flush→live, 100-ball ring buffer, 60 s `matchCache`, heartbeat, backpressure) | **Built** | Verified locally (8/8 tests) and live contract test; deploy latest `main` to pick up `matchCache` |
| M4 Predictions & leaderboard (row-locked, `UNIQUE`, `409` dup/lock, idempotent 10/3/0 scoring, live WS push) | **Built** | Verified locally and on live URL |
| M5 Fan chat & moderation (5/10 s sliding window, max 300 chars, EN/HI/Hinglish local filter, Gemini→Groq 2 s check) | **Built** | Verified locally and on live URL (incl. TiDB `LIMIT` fix) |
| M6a Batch AI commentary (~25 balls/batch, `commentary_cache`, number validator, template fallback, WS upgrade) | **Built** | Confirmed live on TiDB (`commentary_cache` populated & `ai` balls stored) |
| M6b Ask the Match (11 fixed intents, code-computed stats, keyword router fallback, 10/min limit) | **Built** | Verified locally and on live URL |
| M7 Mobile-first UI (360 px–1280 px, 6 tabs, dark/light toggle, SVG chart, interactive This Over, commentary filters, expandable scorecard, countdown, `aria-live`, reduced motion) | **Built** | Build passes; automated Chrome DevTools check **not verified** (remote debugging disabled locally) |
| G1 Redis Pub/Sub & distributed ticker lock | **Not built** | Optional bonus (deferred) |
| G2 Innings summary with 3 highlights | **Not built** | Optional bonus (deferred) |
| Bonus: PWA offline scorecard, Voice Ask, Web Push | **Not built** | Optional bonus (deferred) |

---

## Local Setup

### Prerequisites
- Node.js 22+
- MySQL 8 (create two databases: `krikbuzz` and `krikbuzz_test`)

### Commands
```bash
npm install
cp .env.example .env      # fill in DATABASE_URL, TEST_DATABASE_URL, JWT_SECRET, ADMIN_*
npm run migrate           # applies server/migrations/001_init.sql
npm run build             # builds web/dist
npm test                  # runs Vitest + Supertest against TEST_DATABASE_URL
npm start                 # serves API, /ws, and web/dist on PORT (default 3000)
```

### Verification Scripts
```bash
# Public contract test against any local or deployed URL
BASE_URL=https://krikbuzz-idfn.onrender.com node --test tests/contract.test.js

# 50-client WebSocket load test (10 random disconnects + reconnects, 40 balls)
node scripts/loadtest.js --url https://krikbuzz-idfn.onrender.com
```

---

## Environment Variables

Names match `.env.example` and `server/src/config.js` (never commit real secrets):

| Variable | Required | Description |
|---|---|---|
| `NODE_ENV` | No | `development`, `test`, or `production` (default `development`) |
| `PORT` | No | HTTP server port (default `3000`; Render sets automatically) |
| `DATABASE_URL` | **Yes** | MySQL 8 / TiDB connection URL (`mysql://...`) |
| `DB_SSL` | No | `true` for TiDB Cloud Starter (TLS 1.2+); `false` for local MySQL |
| `TEST_DATABASE_URL` | Tests only | Separate MySQL 8 DB URL used by Vitest |
| `JWT_SECRET` | **Yes** | Secret for signing JWT tokens (≥ 16 chars; 32+ recommended) |
| `JWT_EXPIRES_IN` | No | JWT expiry duration (default `7d`) |
| `ADMIN_EMAIL` | **Yes** | Seeded admin account email (synced on boot) |
| `ADMIN_PASSWORD` | **Yes** | Seeded admin account password (≥ 8 chars, synced on boot) |
| `ADMIN_NAME` | No | Seeded admin display name (default `Match Admin`) |
| `GEMINI_API_KEY` | No | Primary LLM API key (falls back cleanly when empty) |
| `GEMINI_MODEL` | No | Primary Gemini model (default `gemini-3.5-flash-lite`) |
| `GROQ_API_KEY` | No | Fallback LLM API key (optional) |
| `GROQ_MODEL` | No | Fallback Groq model (default `openai/gpt-oss-20b`) |

---

## AI Usage Log

- **Tools used:** **Antigravity** and **Claude**
- **What they helped with:**
  - Drafting the architecture plan, MySQL 8 / TiDB schema, and phase breakdown from `AGENTS.md`.
  - Writing the Express/MySQL2 backend modules (auth, seeded T20 simulator, `computeScorecard`, plain `ws` hub with ring buffer, race-free predictions & leaderboard, EN/Hindi/Hinglish chat moderation, Gemini→Groq fallback provider, batch AI commentary, Ask the Match).
  - Writing the React/Vite/Tailwind UI (6 tabs, dark/light theme, SVG chart, interactive This Over, commentary filters, expandable scorecard, countdown).
  - Writing Vitest/Supertest integration tests, `tests/contract.test.js`, `scripts/loadtest.js`, and documentation (`ARCHITECTURE.md`, `README.md`, `docs/WALKTHROUGH.md`).
- **What I checked myself:**
  - *TODO (author to fill in before submission): e.g. created TiDB Cloud Starter & Render service, configured secrets/env vars, tested live signup/login/predictions/chat/Ask on mobile and desktop, reviewed key code paths for the walkthrough.*

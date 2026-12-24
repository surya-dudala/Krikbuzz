# Krikbuzz Live

A real-time T20 cricket match centre built with **Node.js, Express, plain `ws` WebSockets, MySQL 8 / TiDB Cloud Starter, React, Vite, and Tailwind CSS** (plain JavaScript ES modules everywhere).

- **Live URL:** https://krikbuzz-idfn.onrender.com
- **Repo:** https://github.com/surya-dudala/Krikbuzz

---

## Features

- **M1 Auth & Roles:** bcrypt password hashing, JWT Bearer tokens, forced `fan` role on signup (ignores body `role`), admin seeded/synced from env vars, role always verified from the database.
- **M2 Simulator & Live Feed:** Always-live `demo` match ticking every **2.5 s** across 6 deterministic seeded T20 scripts (`Coastal Royals` vs `Deccan Strikers`). Pure `computeScorecard(balls)` handles wides, no-balls, byes, leg byes, wickets, strike rotation, end-of-over swap, overs, run rate, and chases. Gap-free `seq` generated in code under `SELECT ... FOR UPDATE` (never relying on `AUTO_INCREMENT`). Last 6 hours of demo balls retained; users and predictions never pruned.
- **M3 Realtime WebSocket Hub:** Plain `ws` on `/ws?matchId=<id>&since=<seq>` (no token needed). Uses `buffer → replay (100-ball memory ring buffer or DB) → flush (skip sent seq) → live`, serialize-once broadcast, 30 s ping/pong heartbeat, and `bufferedAmount` slow-client termination.
- **M4 Predictions & Leaderboard:** Predict any not-yet-started over of the current cycle (`0-5`, `6-10`, `11+`). Locks on the first delivery (including wide/no-ball) inside the same `matches` row lock as the ticker. `UNIQUE(user_id, match_id, cycle, innings, over_num)` blocks duplicates (`409`). Idempotent scoring (exact `10`, neighbour `3`, else `0`) with unbowled overs marked `void`. Live leaderboard pushed over WebSocket.
- **M5 Fan Chat & Moderation:** `5 msgs / 10 s` atomic sliding window per user (`429`, blocked messages count). Max 300 chars, text-only rendering. Two-layer moderation: local EN/Hindi/Hinglish normaliser + blocklist, then Gemini → Groq LLM classifier inside a shared **2 s** timeout budget. Blocked (`422`) messages are never stored or broadcast.
- **M6a Batch AI Commentary:** Background batches of ~25 upcoming scripted balls cached in `commentary_cache` (~60 calls total to cache all 6 scripts forever). Validates ≤ 160 chars and rejects any invented number not in that ball's data. Template fallback immediately; live upgrade via `{ type: "commentary", seq, text }`.
- **M6b Ask the Match:** `POST /api/matches/:id/ask` (10/min/user). LLM only picks one of 11 fixed intents (or `unsupported`); code computes every number via `computeScorecard(balls)` and words the reply from templates. Keyword router fallback works when both providers are down.
- **M7 Mobile-First Web UI:** Dark broadcast look working cleanly from **360 px** to desktop with 6 tabs (`Live`, `Scorecard`, `Predict`, `Chat`, `Ask`, `Leaderboard`), loading/empty/error/offline/reconnecting states, keyboard navigation, labelled inputs, and `aria-live="polite"` on the score readout only.

---

## Architecture

```mermaid
flowchart LR
  subgraph Client["React SPA (web/)"]
    UI["Mobile-First UI (6 Tabs)"]
    WSClient["useLiveMatch<br/>(backoff + jitter + dedupe + gap fill)"]
  end

  subgraph Server["Single Node Service on Render (server/)"]
    Express["Express API<br/>(/api/* + static web/dist)"]
    Hub["Plain WS Hub (/ws)<br/>100-ball ring buffer + replay"]
    Ticker["Sim Ticker (2.5s)<br/>+ Admin /simulate"]
    Pred["Predictions & Leaderboard"]
    Chat["Chat + Rate Limit<br/>+ Local/LLM Mod"]
    Ask["Ask Router +<br/>Pure Compute"]
    BatchAI["Background Batch<br/>Commentary Worker"]
    LLM["LlmProvider Fallback<br/>(Gemini -> Groq)<br/>timeout + circuit breaker"]
  end

  DB[("MySQL 8 / TiDB Cloud Starter<br/>users, matches, balls,<br/>predictions, chat_messages,<br/>commentary_cache")]

  UI -- "REST + Bearer JWT" --> Express
  WSClient -- "WS /ws?matchId&since" --> Hub
  UI -- "Gap fill GET /balls?since" --> Express

  Ticker -- "1. build -> 2. INSERT (tx lock)" --> DB
  Ticker -- "3. broadcast ball" --> Hub
  Ticker -- "score finished over" --> Pred
  Pred -- "tx lock check / score" --> DB
  Pred -- "broadcast leaderboard" --> Hub

  Express --> Chat
  Chat -- "local filter + 2s check" --> LLM
  Chat -- "INSERT" --> DB
  Chat -- "broadcast chat" --> Hub

  Express --> Ask
  Ask -- "intent JSON only" --> LLM
  Ask -- "read cycle balls" --> DB

  BatchAI -- "25 balls/call" --> LLM
  BatchAI -- "cache" --> DB
  BatchAI -- "upgrade commentary" --> Hub
```

*(Note: Express writes accepted chat messages directly to MySQL/TiDB `chat_messages`.)*

---

## Local Setup

### Prerequisites
- Node.js 22+
- MySQL 8 (two databases: `krikbuzz` and `krikbuzz_test`)

### Steps
```bash
npm install
cp .env.example .env      # fill in DATABASE_URL, TEST_DATABASE_URL, JWT_SECRET, ADMIN_*
npm run migrate           # applies server/migrations/001_init.sql
npm run build             # builds web/dist
npm test                  # runs Vitest + Supertest against TEST_DATABASE_URL
npm start                 # serves API, WS, and web/dist on PORT (default 3000)
```

### Additional Verification Scripts
```bash
# Public contract test against any deployed or local URL
BASE_URL=https://krikbuzz-idfn.onrender.com node --test tests/contract.test.js

# 50-client WebSocket load test (10 random disconnects + reconnects, 40 balls)
node scripts/loadtest.js --url https://krikbuzz-idfn.onrender.com
```

---

## Environment Variable Names

| Variable | Purpose |
|---|---|
| `NODE_ENV` | `development`, `test`, or `production` |
| `PORT` | HTTP server port (Render injects this automatically) |
| `DATABASE_URL` | MySQL 8 / TiDB connection URL (`mysql://...`) |
| `TEST_DATABASE_URL` | Separate MySQL 8 DB URL for Vitest |
| `DB_SSL` | `true` for TiDB Cloud Starter (TLS 1.2+), `false` for local MySQL |
| `JWT_SECRET` | Signing secret for JWT Bearer tokens (≥ 16 chars) |
| `JWT_EXPIRES_IN` | JWT expiry duration (default `7d`) |
| `ADMIN_EMAIL` | Seeded admin account email (synced on boot) |
| `ADMIN_PASSWORD` | Seeded admin account password (synced on boot) |
| `ADMIN_NAME` | Seeded admin display name |
| `GEMINI_API_KEY` | Primary LLM key (optional; falls back cleanly when empty) |
| `GEMINI_MODEL` | Primary Gemini model (default `gemini-3.5-flash-lite`) |
| `GROQ_API_KEY` | Fallback LLM key (optional) |
| `GROQ_MODEL` | Fallback Groq model (default `openai/gpt-oss-20b`) |

---

## Design Decisions & Trade-offs

- **One deployable service:** Express serves `web/dist`, `/api/*`, and `/ws` from the same origin. Zero CORS friction, simple Render deployment.
- **Plain JavaScript (ES modules) + Zod:** Zero server compile step and every line is straightforward to inspect and explain, while Zod strictly validates every HTTP body, env var, and LLM JSON response at runtime.
- **Own `seq` counter instead of `AUTO_INCREMENT`:** TiDB Cloud allocates `AUTO_INCREMENT` IDs in batches, leaving gaps. Incrementing `matches.current_seq` under `SELECT ... FOR UPDATE` gives strictly contiguous, per-match, restart-safe `seq`.
- **100-ball in-memory ring buffer in the WS hub:** Fixes connect-storm DB queueing when 50 clients reconnect simultaneously with recent `since`, while falling back to the DB after restarts or for older `since`.
- **LLM never produces numbers or blocks the ticker:** Commentary is batched (~25 balls), cached permanently per script delivery, and number-validated. Ask only uses the LLM for intent classification; `computeScorecard(balls)` produces every figure.
- **6-hour demo ball pruning:** Keeps free-tier DB storage bounded (~8,640 rows at 2.5 s/ball). Users, `matches.current_seq`, and predictions are never pruned.

---

## What Breaks First at 100,000 Fans

1. **Single Node process / WebSocket fan-out:** 100k concurrent TCP/WS sockets exceed one instance's file descriptor limit, RAM, and event-loop send time. **Fix:** Run multiple stateless WS edge nodes behind a load balancer, connected via **Redis Pub/Sub** (G1) with a Redis leader lock so only one instance runs the ticker.
2. **In-memory rate limiter (`chat/rateLimit.js`, `ask.js`):** Per-process Maps don't share counts across multiple Node instances. **Fix:** Move sliding-window counters to Redis (Lua script or `INCR`/`ZADD`).
3. **Database connection pool & `matches` row lock:** Heavy `/scorecard` or `/predictions` reads/writes contending with the 2.5 s ticker on a single `matches` row and 10-connection pool. **Fix:** Cache the latest scorecard snapshot in memory/Redis updated per ball, serve reads from cache or read replicas, and scale write capacity / shard prediction ingestion.
4. **Slow LLM moderation during chat bursts:** Even a 2 s timeout stalls request workers when thousands chat at once. **Fix:** Rely primarily on local filtering + async/queued LLM moderation, and enforce per-IP + per-user rate limits at the edge CDN/WAF.
5. **Cold-start replay queries:** Thousands reconnecting simultaneously after a deploy with old `since`. **Fix:** CDN-cached REST replay snapshots, larger ring buffer in Redis, and client jittered backoff (already implemented).

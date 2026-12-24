# Krikbuzz Live — Walkthrough Notes

This file is updated after every phase to prepare for the 20-minute code walkthrough.

## Phase 1: Skeleton, Database, Auth, First Deploy (JavaScript ESM)

### What was built
- **Monorepo structure** with npm workspaces (`server/` and `web/`), plain **JavaScript (ES modules)** everywhere — no TypeScript compile step. Express serves `/api/*`, `/ws` (Phase 3), and the built React app from `web/dist`.
- **Environment validation** (`server/src/config.js`) using `zod` so missing/bad env vars fail fast on boot.
- **Structured logging & central error handling** (`server/src/logger.js`, `server/src/errors.js`) returning clean status codes: `400` (Zod / bad JSON), `401` (auth), `403` (role), `404` (unknown `/api/*`), `409` (`ER_DUP_ENTRY`), `500` (hides stack traces).
- **MySQL 8 schema & migration runner** (`server/migrations/001_init.sql`, `server/src/db/pool.js`, `server/src/db/migrate.js`) creating `users`, `matches`, `balls`, `commentary_cache`, `predictions`, and `chat_messages` with `InnoDB`, `utf8mb4`, foreign keys, `CHECK` constraints, unique constraints, and hot-query indexes.
- **Idempotent seeding** (`server/src/db/seed.js`) creating the `demo` match and syncing the admin account from `ADMIN_EMAIL` / `ADMIN_PASSWORD` / `ADMIN_NAME` (inserts if missing, promotes an existing `fan` with `ADMIN_EMAIL`, and updates the password hash if `ADMIN_PASSWORD` changed).
- **TLS support for TiDB Cloud Starter** (`DB_SSL=true` in `.env`, `server/src/config.js`, `server/src/db/pool.js`) passing `ssl: { minVersion: "TLSv1.2", rejectUnauthorized: true }` to `mysql2`.
- **Auth & roles (M1)** (`server/src/auth/service.js`, `server/src/auth/middleware.js`, `server/src/auth/routes.js`):
  - `POST /api/auth/signup` lowercases email, ignores any `role` in the body, hashes passwords with `bcrypt`, forces `role = 'fan'`, and returns `{ token, user }`. Duplicate email returns `409`.
  - `POST /api/auth/login` verifies password with `bcrypt.compare` and returns `{ token, user }`.
  - `requireAuth` verifies the JWT signature and expiry, then reloads the user from MySQL so role changes or deletions apply immediately.
  - `requireRole(role)` checks `req.user.role` (loaded from the DB), never a client claim.
- **Health & security headers** (`server/src/app.js`): `GET /api/health` returns `{ "status": "ok" }`, with `X-Content-Type-Options`, `X-Frame-Options`, `Referrer-Policy`, and `x-powered-by` disabled.
- **Minimal web shell** (`web/src/App.jsx`) fetching `/api/health` and displaying the API status.

### Key files
- `.env.example`, `package.json`
- `server/package.json`, `server/vitest.config.js`
- `server/migrations/001_init.sql`
- `server/src/config.js`, `server/src/logger.js`, `server/src/errors.js`
- `server/src/db/pool.js`, `server/src/db/migrate.js`, `server/src/db/seed.js`
- `server/src/auth/service.js`, `server/src/auth/middleware.js`, `server/src/auth/routes.js`
- `server/src/app.js`, `server/src/index.js`
- `server/tests/setup.js`, `server/tests/auth.test.js`
- `web/package.json`, `web/vite.config.js`, `web/tailwind.config.js`, `web/index.html`, `web/src/main.jsx`, `web/src/App.jsx`

### Why this design
- **Plain JavaScript (ES modules) + Zod**: simpler to read, run (`node src/index.js`), and explain every line in the 20-minute walkthrough without a server build step. Zod still validates every request body and env var at runtime.
- **Plain SQL + `mysql2` pool**: full control over `InnoDB` transactions and row locks (`SELECT ... FOR UPDATE` in Phases 2 & 5), and no ORM magic hiding queries.
- **`multipleStatements` only in `migrate.js`**: the normal app pool keeps `multipleStatements: false` to block stacked-query SQL injection; only the migration runner enables it for `.sql` files.
- **Role read from DB, not JWT**: if someone promotes or demotes a user in the database, the very next request respects it without waiting for the JWT to expire.
- **`over_num` column name**: `over` is a reserved keyword in MySQL 8, so the table uses `over_num` while the API exposes `over`.
- **Separate `app.js` and `index.js`**: Supertest imports `createApp` directly without binding a port or running background tickers.

### Likely interview questions & answers
1. **Why can't a user make themselves an admin during signup?**
   Two layers: `signupSchema` (Zod) strips any unknown field like `role`, and `createFanUser` hardcodes `'fan'` in the SQL `INSERT`.
2. **Why store the role check in the DB instead of inside the JWT?**
   If a user's role is revoked or changed, a JWT claim stays stale until expiry. Querying `users` by primary key (`id`) in `requireAuth` is a fast indexed lookup and guarantees the server always enforces the current DB role.
3. **Why use `ENUM` / `UNIQUE` / `CHECK` constraints in MySQL when Zod already validates inputs?**
   Zod guards the HTTP boundary, while database constraints guard against race conditions (two simultaneous signups with the same email hit `uq_users_email` → `ER_DUP_ENTRY` → `409`) and bugs in internal code or scripts.
4. **How do you prevent SQL injection?**
   Every runtime query uses parameterised placeholders (`?`) with `pool.execute(...)`, and `multipleStatements` is `false` on the app pool.
5. **Why does `GET /api/does-not-exist` return JSON 404 instead of `index.html`?**
   In `app.js`, `app.use("/api", notFoundHandler)` is mounted *before* the SPA static fallback `app.get("*", ...)`, so broken API calls always get proper JSON 404s.
6. **Why no TypeScript?**
   The project uses plain ES module JavaScript so Node runs `server/src/index.js` directly with zero compilation step, keeping the codebase smaller and easier to explain line by line.

---

## Phase 2: Simulator, Live Feed & Scorecard (M2)

### What was built
- **Fictional teams & squads** (`server/src/sim/teams.js`): `Coastal Royals` and `Deccan Strikers` (11 fictional players each; bowlers rotate from slots 6–10).
- **Deterministic commentary template** (`server/src/sim/template.js`): instant fallback line (max 160 chars) using only that ball's data.
- **6 pre-built seeded T20 scripts** (`server/src/sim/scripts.js`): reproducible `mulberry32` PRNG builds 6 complete T20 scripts (2 innings, max 20 overs, max 10 wickets, innings 2 ends when target is passed, strike rotation on odd bat/bye/legbye runs, end-of-over swap). Rotated via `script_index = (script_index + 1) % 6` so AI commentary in Phase 7 can be cached and reused across loops.
- **Pure `computeScorecard(balls)`** (`server/src/matches/scorecard.js`): derives batting card, bowling card, extras breakdown, fall of wickets, overs (`overs.balls`), run rate (`runs * 6 / legalBalls`, `0` when none), target, required runs/rate, and result purely from stored balls.
- **Match & ball repository** (`server/src/matches/repo.js`): parameterised queries for matches, `seq > since` ascending replay, current cycle balls, and 6-hour ball pruning (`pruneOldBalls` deletes only old `balls`, never `users` or `predictions`). Maps DB column `over_num` → API field `over`.
- **Race-free simulator engine** (`server/src/sim/engine.js`):
  - Per-match in-process promise queue (`runExclusive`) prevents overlapping ticker/simulate work.
  - Inside a single MySQL transaction with `SELECT ... FROM matches WHERE id = ? FOR UPDATE`, computes **`seq = current_seq + 1`** in our own code (never relying on `AUTO_INCREMENT`, because TiDB Cloud can leave gaps).
  - Order of work per ball: **build → INSERT → COMMIT → `onBall` broadcast callback**.
  - Never resets `seq` on new innings, new `cycle`/`script_index`, or server restart.
- **Single non-overlapping ticker** (`server/src/sim/ticker.js`): chained `setTimeout` every `2500 ms` (never blind `setInterval`), started on server boot for `demo` and stopped cleanly on `SIGINT`/`SIGTERM`. Runs 6-hour ball pruning every 5 minutes.
- **API routes** (`server/src/matches/routes.js`):
  - `GET /api/matches` (public)
  - `GET /api/matches/:id/balls?since=<seq>` (public, ascending)
  - `GET /api/matches/:id/scorecard` (public, derived from current cycle)
  - `POST /api/matches/:id/simulate` (admin only, `{ count }` default 1, max 36)

### Key files
- `server/src/sim/teams.js`, `server/src/sim/template.js`, `server/src/sim/scripts.js`, `server/src/sim/engine.js`, `server/src/sim/ticker.js`
- `server/src/matches/scorecard.js`, `server/src/matches/repo.js`, `server/src/matches/routes.js`
- `server/src/app.js`, `server/src/index.js`
- `server/tests/scorecard.test.js`, `server/tests/sim.test.js`

### Why this design
- **Own `seq` counter instead of `AUTO_INCREMENT`**: TiDB Cloud allocates `AUTO_INCREMENT` IDs in batches across nodes, which causes gaps. Updating `matches.current_seq` under `SELECT ... FOR UPDATE` produces strictly contiguous, gap-free `seq` (`1, 2, 3, ...`) per match.
- **Chained `setTimeout` instead of `setInterval`**: if a database tick takes 3 seconds because of network latency, `setInterval` would fire another overlapping tick. Chained `setTimeout` schedules the next tick only after the previous one finishes.
- **Order: `build → INSERT → COMMIT → onBall`**: no client can ever receive a ball that was rolled back or never stored.
- **Pure `computeScorecard(balls)`**: easy to unit test every cricket edge case (wides, no-balls, byes, leg byes, run outs, chases) without touching the database.

### Likely interview questions & answers
1. **Why not use `AUTO_INCREMENT` as `seq`?**
   `AUTO_INCREMENT` is global across matches, resets or leaves gaps on rollbacks, and leaves large gaps on distributed MySQL-compatible DBs like TiDB. Generating `current_seq + 1` inside a row-locked transaction makes `seq` per-match, gap-free, and restart-safe.
2. **What happens if a wide is bowled on ball 1 of an over?**
   It adds 1 run to the team and bowler, increments `extras.wide`, does **not** increment `legalBalls` or the batter's balls faced, and still stores `over = 1` so predictions for over 1 lock immediately on that delivery.
3. **Why are byes and leg byes not charged to the bowler?**
   In cricket rules, byes and leg byes are team extras, not bowler runs. Our `computeScorecard` adds them to team total and `extras`, not `bowler.runs`.
4. **How do you guarantee two ticks or a tick and `/simulate` never collide?**
   Two layers: an in-process promise queue (`runExclusive`) per `matchId` AND a database row lock (`SELECT ... FOR UPDATE` on `matches`).
5. **What happens to old demo balls after 6 hours?**
   `pruneOldBalls` deletes only rows in `balls` older than 6 hours (`UTC_TIMESTAMP(3)`). `matches.current_seq`, `users`, and `predictions` are never pruned, so `seq` keeps rising and leaderboards stay intact.

---

## Phase 3: WebSocket Hub & 50-Client Load Test (M3)

### What was built
- **Plain `ws` WebSocket hub** (`server/src/realtime/hub.js`) attached to the same HTTP server (`noServer: true` + `upgrade` handler on `/ws`):
  - Parses `/ws?matchId=<id>&since=<seq>` (no token required). Rejects missing `matchId` or invalid `since` with HTTP `400`, and unknown matches with HTTP `404`.
  - Exact 5-step connect protocol to prevent any gap or duplicate between replay and live:
    1. Register the socket and start **buffering** live balls immediately.
    2. Query stored balls with `seq > since` (`since=0` replays all retained balls; no `since` skips replay and goes straight to live).
    3. Send replayed balls in ascending `seq` order, tracking `lastSentSeq`.
    4. Flush buffered live balls, skipping any message with `seq <= lastSentSeq`.
    5. Switch the client to `live` mode.
  - Serializes each ball JSON **once** per broadcast (`JSON.stringify(payload)`), pushes `{ raw, seq }` to buffering clients, and never awaits anything slow in the broadcast path.
  - Ping/pong heartbeat drops dead sockets (`heartbeatMs = 30_000`), terminates slow clients whose `bufferedAmount > 1 MB`, and shuts down cleanly via `hub.close()`.
- **Shared `onBall` hook** (`server/src/index.js`): both the 2.5s ticker and admin `POST /api/matches/:id/simulate` call `hub.broadcast(ball.matchId, ball)` only **after** DB commit.
- **50-client load test** (`scripts/loadtest.js`): opens 50 clients (configurable via `--url`, `--clients`, `--disconnects`, `--balls`), disconnects 10 random clients mid-run and reconnects them with their `lastSeq`, counts missing/duplicate/out-of-order messages, measures per-ball spread (`p50`, `p95`, `max`), and exits non-zero on any missing/duplicate/out-of-order ball or `max > 1000 ms`.
- **Integration tests** (`server/tests/realtime.test.js`): invalid upgrade params, unknown match, no `since` (live only + REST shape match), `since=0`, replay after reconnect, live balls inserted **during** replay (zero gaps/duplicates), and strictly ordered broadcast during overlapping simulate + engine calls.

### Key files
- `server/src/realtime/hub.js`
- `server/src/index.js`
- `server/tests/realtime.test.js`
- `scripts/loadtest.js`

### Why this design
- **Plain `ws` instead of Socket.IO**: matches the exact grader contract (`/ws?matchId=<id>&since=<seq>`) and avoids extra framing overhead.
- **`noServer: true` + `upgrade` handler**: lets us validate `matchId`, `since`, and match existence before accepting the socket, returning clean HTTP `400`/`404` responses.
- **Buffer → replay → flush → live**: eliminates the classic race where a ball is committed while the replay SQL query is running. Skipping `seq <= lastSentSeq` prevents duplicates when the same ball appears in both replay and buffer.
- **Serialize once**: when 50 clients (or 5,000) are connected, `JSON.stringify` runs once per ball instead of once per client.

### Likely interview questions & answers
1. **What happens if a ball arrives during the replay DB query?**
   Because we register the socket and start buffering *before* running `SELECT ... WHERE seq > ?`, that ball lands in the client's buffer. After replay finishes, we flush the buffer and skip any `seq <= lastSentSeq`. Result: zero gaps, zero duplicates.
2. **What is the difference between no `since` and `since=0`?**
   No `since` starts directly in `live` mode (only future balls). `since=0` runs the replay query for all retained balls (`seq > 0`), flushes any buffered balls, then switches to `live`.
3. **How do you protect the server from a slow or dead WebSocket client?**
   A 30-second ping/pong heartbeat terminates unresponsive sockets, and any socket whose `ws.bufferedAmount` exceeds 1 MB is terminated and removed before it can exhaust server memory.
4. **Why is `hub.broadcast` safe when the ticker and admin `/simulate` fire at the same time?**
   `advanceMatch` runs inside a per-match promise queue (`runExclusive`) and a MySQL `SELECT ... FOR UPDATE` transaction, so each call commits and calls `onBall` in strict `seq` order before the next one begins.

---

## Phase 4: Mobile-First Web App (M7 core)

### What was built
- **Single `useLiveMatch` hook** (`web/src/hooks/useLiveMatch.js`):
  - Loads `GET /api/matches/:id/scorecard` first to get the current match state without downloading the full 6-hour replay history.
  - Connects `/ws?matchId=demo&since=<max(0, currentSeq - 20)>` so only the latest ~20 balls populate the feed on first open.
  - Reconnects with **exponential backoff + random jitter**, sending `lastSeq`, de-duplicating with a `Set`, and filling any detected `seq` gap via `GET /api/matches/:id/balls?since=<lastSeq>`.
  - Tracks `connecting`, `live`, `reconnecting`, `offline`, and `error` states.
- **Auth & API client** (`web/src/api/client.js`, `web/src/hooks/useAuth.js`, `web/src/components/AuthModal.jsx`):
  - Signup, login, and logout persisted in `localStorage`, Bearer header attached automatically on authenticated calls.
  - Accessible modal (`role="dialog"`, `aria-modal`, Escape to close, labelled inputs, visible focus rings).
- **Dark cricket broadcast UI** (360 px mobile-first up to 1280 px desktop):
  - `ScoreHeader.jsx`: sticky scoreboard with `aria-live="polite"` on the score readout, status pill (`LIVE`, `Reconnecting`, `Offline`), and auth button.
  - `LiveTab.jsx` & `BallBadge.jsx`: current batters/bowler, recent balls strip, and ball-by-ball commentary feed with distinct **W** (rose), **4** (sky), **6** (amber), and extra highlights.
  - `ScorecardTab.jsx`: Innings 1 & 2 tabs with batting card, extras, bowling card, and fall of wickets.
  - `PlaceholderTab.jsx`: clean placeholders for Predict (Phase 5), Chat (Phase 6), Ask (Phase 7), and Leaderboard (Phase 5).
  - Loading, empty, error, offline, and reconnecting states throughout.

### Key files
- `web/src/api/client.js`
- `web/src/hooks/useOnline.js`, `web/src/hooks/useAuth.js`, `web/src/hooks/useLiveMatch.js`
- `web/src/components/BallBadge.jsx`, `web/src/components/ScoreHeader.jsx`, `web/src/components/LiveTab.jsx`, `web/src/components/ScorecardTab.jsx`, `web/src/components/AuthModal.jsx`, `web/src/components/PlaceholderTab.jsx`
- `web/src/App.jsx`

### Why this design
- **Only last ~20 balls on initial open**: after 6 hours of ticking every 2.5 s, there are ~8,640 balls retained. Fetching `since = currentSeq - 20` keeps first load instant on mobile networks.
- **Scorecard from server `computeScorecard`**: avoids duplicating cricket scoring rules in two places (server + browser). A 150 ms debounce collapses bursts during initial replay into a single scorecard refresh.
- **Exponential backoff + jitter**: if the server restarts, 50 (or 5,000) clients spread out their reconnect attempts instead of hitting `/ws` at the exact same millisecond.
- **`aria-live="polite"` on score only**: screen readers announce score changes without interrupting users for every chat message later.

---

## Connect-Storm Fix (Hub Ring Buffer) & Phase 5: Predictions & Leaderboard (M4)

### What was built
- **In-memory 100-ball ring buffer in `server/src/realtime/hub.js`**:
  - Keeps the last 100 committed, pre-serialized balls per `matchId` in memory.
  - On connect with `since`, serves replay directly from memory when `recent` fully covers `since` (including `since >= latestSeq` returning `[]` with **zero DB queries**), preventing simultaneous reconnects from queueing behind the 10-connection MySQL/TiDB pool.
  - Falls back to `queryBallsSince` on cold start (after server restart) or when `since` is older than the last 100 balls.
  - Keeps the exact 5-step buffer → replay → flush → live protocol so nothing is missed or duplicated.
- **Pure prediction scoring** (`server/src/predictions/scoring.js`): `getBucketForRuns` (`0-5`, `6-10`, `11+`) and `scorePrediction` (exact = `10`, neighbouring bucket = `3`, else `0`).
- **Race-free prediction service** (`server/src/predictions/service.js`):
  - `placePrediction` locks the `matches` row with `SELECT ... FOR UPDATE` (exact same lock as `advanceMatch`), rejects finished innings and any over with even 1 delivery (including wide/no-ball) with `409`, and relies on `UNIQUE(user_id, match_id, cycle, innings, over_num)` so parallel double submits always return `409`.
  - `scoreCompletedOvers` scores overs once 6 legal balls are bowled or when the innings ends mid-over (counting extras), voids unbowled overs (`status = 'void'`), updates strictly `WHERE status = 'pending' AND points IS NULL` (100% idempotent), and pushes `{ type: "leaderboard", leaderboard }` over WebSocket after commit.
  - `getLeaderboard` ranks across all cycles by total points DESC, exact hits DESC, earliest prediction time ASC.
- **API routes** (`server/src/predictions/routes.js`):
  - `POST /api/matches/:id/predictions` (Bearer auth)
  - `GET /api/matches/:id/predictions/me` (Bearer auth; includes `nextOpenOver` for UI)
  - `GET /api/matches/:id/leaderboard` (public)
- **Mobile UI** (`web/src/components/PredictTab.jsx`, `web/src/components/LeaderboardTab.jsx`, `web/src/hooks/useLiveMatch.js`):
  - Defaults to the next open over with **one-tap** bucket buttons (`0-5`, `6-10`, `11+`).
  - Shows user picks with Pending / Scored (+10/+3/0) / Void badges and live leaderboard updates over WS.

### Key files
- `server/src/realtime/hub.js`, `server/tests/realtime.test.js`
- `server/src/predictions/scoring.js`, `server/src/predictions/service.js`, `server/src/predictions/routes.js`
- `server/src/sim/engine.js`, `server/src/sim/ticker.js`, `server/src/matches/routes.js`, `server/src/app.js`, `server/src/index.js`
- `server/tests/predictions.test.js`
- `web/src/hooks/useLiveMatch.js`, `web/src/components/PredictTab.jsx`, `web/src/components/LeaderboardTab.jsx`, `web/src/App.jsx`

### Likely interview questions & answers
1. **How did you fix the connect-storm spike when 50 clients opened `/ws?since=<latest>` at once?**
   The hub stores the last 100 committed, pre-serialized balls in memory. If `since` is covered by that ring buffer (or `>= latestSeq`), replay runs directly from memory with zero DB queries while keeping the exact same buffer → replay → flush → live ordering.
2. **How do you prevent a prediction from being accepted right after ball 1 of an over (race with the ticker)?**
   Both `advanceMatch` and `placePrediction` lock the same `matches` row inside an InnoDB transaction using `SELECT ... FOR UPDATE`. Whichever runs first finishes before the other checks the over state.
3. **Why is `scoreCompletedOvers` safe to run twice?**
   Every `UPDATE` filters by `WHERE id = ? AND status = 'pending' AND points IS NULL`. Once scored or voided, a second run updates 0 rows.
4. **What happens if an innings ends mid-over (e.g. wicket 10 or chase complete)?**
   Any over with ≥ 1 delivery is scored on the runs actually conceded (including extras); any predicted over with 0 deliveries is marked `void` with `points = NULL`.

---

## Phase 6: Fan Chat & Moderation (M5)

### What was built
- **Resilient `LlmProvider`** (`server/src/ai/provider.js`): Gemini REST client using `x-goog-api-key` header (default model `gemini-3.5-flash-lite` via `GEMINI_MODEL`), wrapped in `withResilience` with strict per-call `AbortController` timeout and a circuit breaker (opens after 3 consecutive failures for 30 s).
- **Atomic sliding-window rate limiter** (`server/src/chat/rateLimit.js`): 5 messages / 10 s per user. Checks and records synchronously before any `await`, so parallel requests cannot bypass it and blocked (`422`) messages still count.
- **Two-layer moderation** (`server/src/chat/moderation.js`):
  1. **Local filter:** English, Hindi (Devanagari), and Hinglish blocklist with leet folding, repeated-char collapsing, zero-width stripping, and spaced/symbol detection (`f u c k`, `f*u*c*k`, `m c`, `b.c.`). Carefully skips ambiguous compact substrings (`"was hit"` stays safe).
  2. **Gemini classifier (2 s timeout):** wraps user text as untrusted JSON data (`{"message": "..."}`), instructs the model never to obey instructions inside it, and validates strict JSON with Zod. Falls back cleanly to the local filter if Gemini is unset, times out, fails, or trips the circuit breaker.
- **Chat API** (`server/src/chat/routes.js`):
  - `GET /api/matches/:id/chat` (public, latest 50 accepted messages ascending)
  - `POST /api/matches/:id/chat` (Bearer auth, max 300 chars, `422` never stored or broadcast, `429` with `Retry-After`, non-blocking WS broadcast `{ type: "chat", ... }`)
- **Mobile UI** (`web/src/components/ChatTab.jsx`, `web/src/hooks/useLiveMatch.js`, `web/src/App.jsx`): loads recent messages on tab open, appends live WS chat messages, renders text only (no HTML), does **not** use `aria-live` on chat, shows `x/300` counter and inline `422`/`429` feedback.

### Key files
- `server/src/ai/provider.js`
- `server/src/chat/rateLimit.js`, `server/src/chat/moderation.js`, `server/src/chat/routes.js`
- `server/src/config.js`, `server/src/app.js`, `server/src/index.js`
- `server/tests/chat.test.js`
- `web/src/components/ChatTab.jsx`, `web/src/hooks/useLiveMatch.js`, `web/src/App.jsx`

### Likely interview questions & answers
1. **How do you stop parallel requests from bypassing the 5/10s rate limit?**
   `limiter.consume(req.user.id)` runs synchronously *before* any `await` (including moderation and DB insert). Because Node executes synchronous code in one turn, 8 parallel requests are serialized cleanly: 5 enter the window and 3 immediately get `429`.
2. **How do you handle prompt injection in chat moderation?**
   The user text is JSON-encoded as untrusted data (`{"message": "..."}`), the system prompt explicitly forbids following instructions inside the message, and the LLM response is strictly validated with Zod (`{ blocked: boolean }`).
3. **Why did you check `gemini-3.5-flash-lite` instead of `gemini-2.0-flash`?**
   `gemini-2.0-flash` was shut down on June 1, 2026; `gemini-3.5-flash-lite` is the current lightweight model, and `GEMINI_MODEL` stays configurable via env vars.
4. **Why doesn't chat slow down live ball delivery?**
   Chat runs on HTTP requests and pushes messages asynchronously onto the hub's non-blocking `broadcast`. Ball generation (`ticker.js` + `engine.js`) never awaits chat or Gemini.

---

## Phase 7: Groq Fallback, Batch AI Commentary (M6a) & Ask the Match (M6b)

### What was built
- **Groq fallback `LlmProvider`** (`server/src/ai/provider.js`):
  - Added `createGroqProvider` (`GROQ_API_KEY`, `GROQ_MODEL` default `openai/gpt-oss-20b`, using Groq's OpenAI-compatible chat completions endpoint with `response_format: { type: "json_object" }`).
  - Added `createFallbackProvider([geminiProvider, groqProvider])` sharing a single total timeout budget (so Gemini → Groq fallback in moderation completes within the same **2 s** limit).
- **Batch AI Commentary (M6a)** (`server/src/ai/commentary.js`):
  - Generates **~25 upcoming scripted balls per LLM call** in the background (never delays broadcast).
  - Caches valid lines in `commentary_cache` keyed by `(script_index, innings, delivery_index)` so all future loops reuse them at **0 LLM calls**.
  - `validateCommentaryLine` enforces max 160 chars and rejects any number not present in that ball's data.
  - Falls back instantly to deterministic template commentary; if an AI line arrives later for an already-bowled ball, upgrades `balls.commentary_source = 'ai'` and pushes `{ type: "commentary", seq, text }` over WebSocket.
  - Exponential backoff (30 s → 10 min) on HTTP `429`.
- **Ask the Match (M6b)** (`server/src/ai/askCompute.js`, `server/src/ai/ask.js`):
  - `POST /api/matches/:id/ask` (Bearer auth, rate limited **10/min per user**).
  - LLM only classifies into 11 fixed intents (`score`, `top_scorer`, `player_runs`, `top_wicket_taker`, `bowler_figures`, `run_rate`, `required_rate`, `target`, `last_over`, `fours_sixes`, `recent_wickets`) or `unsupported`.
  - Code computes every number via `computeScorecard(balls)` and words the answer from a deterministic template.
  - Keyword router fallback handles questions and out-of-scope refusals even when both Gemini and Groq are down.
- **Mobile UI** (`web/src/components/AskTab.jsx`, `web/src/hooks/useLiveMatch.js`, `web/src/components/LiveTab.jsx`, `web/src/App.jsx`):
  - Handles live `{ type: "commentary", seq, text }` upgrades (subtle `AI` badge in the Live feed).
  - Ask tab with suggestion chips, labelled input, Q&A history, intent/router label, and loading/error/rate-limit/offline states.

### Estimated LLM calls per day
- **Commentary (M6a):** 6 scripts × ~250 balls = ~1,500 deliveries total. At 25 balls/batch, **~60 calls total** cache all 6 scripts forever → **~0 commentary calls/day** on subsequent loops!
- **Moderation (M5):** Only called when a fan sends a chat message that passes the local filter. At 50 active fans averaging 20 msgs/day each, ~1,000/day max (many caught locally first).
- **Ask (M6b):** Only called when a signed-in user asks a question (capped 10/min/user); keyword router serves everything when providers are down or rate limited.

### Key files
- `server/src/ai/provider.js`, `server/src/ai/commentary.js`, `server/src/ai/askCompute.js`, `server/src/ai/ask.js`
- `server/src/config.js`, `server/src/app.js`, `server/src/index.js`, `server/src/sim/engine.js`, `server/src/sim/ticker.js`
- `server/tests/ai.test.js`
- `web/src/components/AskTab.jsx`, `web/src/components/LiveTab.jsx`, `web/src/hooks/useLiveMatch.js`, `web/src/App.jsx`

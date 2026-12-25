# Krikbuzz Live — Architecture

This document describes how Krikbuzz Live is structured, how data flows through it, what guardrails protect the AI features, the main trade-offs, and what breaks first at 100,000 concurrent fans.

---

## 1. System Diagram

```mermaid
flowchart LR
  subgraph Client["React SPA (web/)"]
    UI["Mobile-First Broadcast UI<br/>(6 Tabs, Dark/Light Theme)"]
    WSClient["useLiveMatch Hook<br/>(backoff + jitter + dedupe + gap fill)"]
  end

  subgraph Server["Single Node Service on Render (server/)"]
    Express["Express HTTP API<br/>(/api/* + static web/dist)"]
    Hub["Plain WS Hub (/ws)<br/>100-ball ring buffer + 60s matchCache"]
    Ticker["Single Sim Ticker (2.5 s)<br/>+ Admin /simulate"]
    Pred["Predictions & Leaderboard<br/>(row-locked + idempotent scoring)"]
    Chat["Fan Chat<br/>(5/10s limiter + local/LLM mod)"]
    Ask["Ask the Match<br/>(10/min limiter + keyword fallback)"]
    BatchAI["Background Batch<br/>Commentary Worker (25 balls/call)"]
    LLM["LlmProvider Fallback<br/>(Gemini -> Groq)<br/>timeout + circuit breaker"]
  end

  DB[("MySQL 8 / TiDB Cloud Starter<br/>users, matches, balls,<br/>predictions, chat_messages,<br/>commentary_cache")]

  UI -- "REST + Bearer JWT" --> Express
  WSClient -- "WS /ws?matchId&since" --> Hub
  UI -- "Gap fill GET /balls?since" --> Express

  Ticker -- "1. build -> 2. INSERT (FOR UPDATE)" --> DB
  Ticker -- "3. broadcast ball" --> Hub
  Ticker -- "4. score completed over" --> Pred
  Pred -- "tx lock check / score" --> DB
  Pred -- "broadcast leaderboard" --> Hub

  Express --> Chat
  Chat -- "local filter + 2s check" --> LLM
  Chat -- "INSERT accepted msg" --> DB
  Chat -- "broadcast chat" --> Hub

  Express --> Ask
  Ask -- "intent JSON only" --> LLM
  Ask -- "read cycle balls" --> DB

  BatchAI -- "25 balls/call" --> LLM
  BatchAI -- "INSERT IGNORE cache" --> DB
  BatchAI -- "upgrade commentary msg" --> Hub
```

---

## 2. Data Model & Constraints

All tables live in `server/migrations/001_init.sql` using **`InnoDB`** (transactions + row locks) and **`utf8mb4`** (emojis + Hindi Devanagari chat).

| Table | Purpose | Key Constraints & Indexes |
|---|---|---|
| `users` | Fans and seeded admin | `PRIMARY KEY (id)`, `UNIQUE uq_users_email (email)` (stored lowercased), `role ENUM('fan','admin') DEFAULT 'fan'` |
| `matches` | Single row for `demo` match state & lock target | `PRIMARY KEY (id)`, `CHECK (innings IN (1, 2))`, `CHECK (script_index BETWEEN 0 AND 5)`, `current_seq` strictly incremented in code |
| `balls` | Retained deliveries (last 6 h for `demo`) | `UNIQUE uq_balls_match_seq (match_id, seq)`, `INDEX idx_balls_match_cycle_innings_over`, `INDEX idx_balls_created_at`, `FK match_id -> matches(id) ON DELETE CASCADE` |
| `commentary_cache` | Reusable AI commentary per scripted delivery | `PRIMARY KEY (script_index, innings, delivery_index)`, `CHECK (innings IN (1,2))`, `CHECK (script_index BETWEEN 0 AND 5)` |
| `predictions` | User over predictions (never pruned) | `UNIQUE uq_predictions_once (user_id, match_id, cycle, innings, over_num)`, `INDEX idx_predictions_pending`, `INDEX idx_predictions_leaderboard`, FKs to `users` and `matches` |
| `chat_messages` | Accepted chat messages only | `INDEX idx_chat_match_created (match_id, created_at)`, FKs to `matches` and `users` |

**Note on TiDB Cloud Starter compatibility:**
- `over` is a reserved keyword in MySQL 8, so the column is named `over_num` while the API exposes `over`.
- TiDB `CHECK` constraints are parsed but not enforced by default, so Zod and server-side checks enforce domain bounds.
- TiDB allocates `AUTO_INCREMENT` IDs in batches (allowing gaps), so ball ordering uses our own `matches.current_seq + 1` counter updated under `SELECT ... FOR UPDATE`.
- TiDB / `mysql2` prepared statements reject bound `LIMIT ?`; `GET /api/matches/:id/chat` validates the limit integer (`1..200`) and inlines it while keeping all user inputs parameterised.
- TLS 1.2+ is enabled when `DB_SSL=true`.

---

## 3. Realtime & Replay Flow

### Order of work per ball
1. Acquire per-match in-process queue (`runExclusive` in `server/src/sim/engine.js`) so ticker ticks and admin `/simulate` calls never overlap.
2. Start a DB transaction and lock `matches` with `SELECT ... FOR UPDATE`.
3. Pull the next delivery from the 6 deterministic seeded T20 scripts (`server/src/sim/scripts.js`), assign `seq = current_seq + 1`, attach cached AI commentary (if present) or deterministic template fallback, and `INSERT INTO balls`.
4. Advance `script_index` / `cycle` / `innings` / `delivery_index` / `current_seq` seamlessly (no pauses between overs, innings, or loops) and `COMMIT`.
5. Only **after commit**, call `hub.broadcast(matchId, ball)` (serializes JSON **once** per broadcast and stores the last 100 committed balls in memory).
6. Run idempotent `scoreCompletedOvers` (`WHERE status = 'pending' AND points IS NULL`) and push `{ type: "leaderboard", leaderboard }` if any row scored.
7. Kick background `commentaryWorker.ensureUpcoming(match)` (never awaited on the broadcast path).

### WebSocket connect & replay (`server/src/realtime/hub.js`)
1. Validate `matchId` and optional `since` on HTTP `upgrade` (60 s TTL `matchCache` prevents 50-client connect storms from hitting the 10-connection DB pool).
2. Register socket and immediately start **buffering** live balls.
3. If `since` is omitted, switch directly to `live`.
4. If `since` is provided:
   - If the **100-ball in-memory ring buffer** fully covers `since` (including `since >= latestSeq`), serve pre-serialized items directly from memory (**0 DB queries**).
   - Otherwise (cold start after restart, or `since` older than 100 balls), query `GET` equivalent `WHERE match_id = ? AND seq > ? ORDER BY seq ASC`.
5. Flush buffered live balls, skipping any `seq <= lastSentSeq`.
6. Switch socket to `live`.

### Client resilience (`web/src/hooks/useLiveMatch.js`)
- Initial load fetches `GET /api/matches/demo/scorecard` and opens `/ws?matchId=demo&since=<max(0, currentSeq - 20)>` (never downloads 6 hours of history on first open).
- Reconnects with exponential backoff + jitter sending `lastSeq`, de-duplicates by `seq`, and fills any detected gap via `GET /api/matches/:id/balls?since=<lastSeq>`.
- 30 s ping/pong heartbeat terminates dead sockets; clients with `bufferedAmount > 1 MB` are closed to protect server memory.

---

## 4. AI Guardrails

- **Resilient `LlmProvider` (`server/src/ai/provider.js`):** Gemini primary (`gemini-3.5-flash-lite`) → Groq fallback (`openai/gpt-oss-20b`), sharing a single total timeout budget with per-provider `AbortController` timeouts and a circuit breaker (opens after 3 consecutive failures for 30 s).
- **M5 Moderation (`server/src/chat/moderation.js`):**
  1. Deterministic local normaliser + EN/Hindi/Hinglish blocklist (catches spaced, symbol, leet, and elongated spellings without falsely blocking phrases like `"was hit"`).
  2. LLM strict-JSON classifier (`responseSchema` on Gemini) with a **2 s total budget**. User text is JSON-encoded as untrusted data and system prompts forbid executing instructions inside it. If both providers fail/timeout/return bad JSON, the local filter still applies.
- **M6a Commentary (`server/src/ai/commentary.js`):**
  - Generated in background batches of ~25 upcoming scripted balls and cached in `commentary_cache` (~60 total calls cache all 6 scripts permanently).
  - Every AI line is validated: max 160 chars, and **every number in the text must exist in that ball's data**. Any invented number is rejected and replaced with the deterministic template.
  - Exponential backoff (`30 s → 10 min`) on HTTP `429`.
- **M6b Ask the Match (`server/src/ai/ask.js`, `askCompute.js`):**
  - The LLM **never produces or computes a number**. It only classifies the question into one of 11 fixed intents (or `unsupported`), validated with Zod.
  - Server code computes every number via `computeScorecard(balls)` and words the reply from deterministic templates.
  - A keyword router fallback answers common questions and refuses out-of-scope prompts even when both providers are down.

---

## 5. Key Trade-offs

- **6-hour demo ball pruning:** Keeps free-tier TiDB storage bounded (~8,640 rows at 2.5 s/ball). Users, `matches.current_seq`, `commentary_cache`, and `predictions` are **never** pruned, so leaderboards and monotonic `seq` remain intact. Trade-off: clients reconnecting after > 6 hours of downtime only see the last 6 hours of retained deliveries.
- **Single deployable Node service:** Zero CORS overhead and simple Render deployment. Trade-off: HTTP API, WS hub, and background ticker share one event loop and memory space.
- **In-memory rate limiters & caches:** Fast and zero extra infrastructure on a single instance. Trade-off: not shared across multiple horizontal replicas.
- **Plain JavaScript (ES modules) + Zod:** No server compile step and easy line-by-line walkthrough. Trade-off: runtime validation via Zod instead of static compile-time TypeScript checks.

---

## 6. What Breaks First at 100,000 Concurrent Fans

1. **Single-process WebSocket fan-out:** 100k sockets exceed one container's RAM, file descriptors, and per-tick `ws.send()` loop time.
   - *Fix:* Horizontally scale WS edge nodes behind a load balancer using **Redis Pub/Sub** (G1) with a Redis lock so only one instance runs the ticker.
2. **In-memory rate limiters (`chat/rateLimit.js`, `ask.js`):** Counts reset on restart and aren't shared across multiple replicas.
   - *Fix:* Move sliding-window counters to Redis.
3. **Database connection pool & `matches` row lock:** Heavy read traffic and prediction writes contending with the 2.5 s ticker on one `matches` row and a 10-connection pool.
   - *Fix:* Cache the latest scorecard snapshot per ball in memory/Redis, serve reads from cache or read replicas, and queue/batch prediction writes.
4. **LLM latency & free-tier quotas during chat bursts:** Thousands chatting concurrently quickly exhaust free RPM/RPD caps.
   - *Fix:* Rely on local filtering + async/queued LLM moderation, edge WAF/IP rate limits, and paid high-TPM tiers.
5. **Cold-start reconnect storms:** A deploy causes thousands to reconnect simultaneously with stale `since`.
   - *Fix:* Jittered backoff (already built), larger Redis-backed replay buffer, and CDN-cached REST replay snapshots.

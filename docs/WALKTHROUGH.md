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

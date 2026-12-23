import request from "supertest";
import { afterAll, beforeAll, beforeEach, describe, expect, it } from "vitest";
import { createApp } from "../src/app.js";
import { createPool } from "../src/db/pool.js";
import { getBallsSince, pruneOldBalls } from "../src/matches/repo.js";
import { advanceMatch } from "../src/sim/engine.js";
import { getScript } from "../src/sim/scripts.js";
import { resetTestDb, setupTestDb } from "./setup.js";

describe("Phase 2: Simulator, Balls API & Gap-Free Seq (M2)", () => {
  let pool;
  let config;
  let app;
  let adminToken;
  let fanToken;

  beforeAll(async () => {
    const setup = await setupTestDb();
    pool = setup.pool;
    config = setup.config;
    app = createApp({ pool, config });
  });

  beforeEach(async () => {
    await resetTestDb(pool, config);

    const adminLogin = await request(app).post("/api/auth/login").send({
      email: config.ADMIN_EMAIL,
      password: config.ADMIN_PASSWORD
    });
    adminToken = adminLogin.body.token;

    const fanSignup = await request(app).post("/api/auth/signup").send({
      email: "fan@test.krikbuzz.local",
      password: "FanPassword123!",
      name: "Test Fan"
    });
    fanToken = fanSignup.body.token;
  });

  afterAll(async () => {
    if (pool) await pool.end();
  });

  it("GET /api/matches and GET /api/matches/:id/balls?since= work without auth", async () => {
    const matchesRes = await request(app).get("/api/matches");
    expect(matchesRes.status).toBe(200);
    expect(matchesRes.body.matches).toHaveLength(1);
    expect(matchesRes.body.matches[0].id).toBe("demo");

    const emptyRes = await request(app).get("/api/matches/demo/balls?since=0");
    expect(emptyRes.status).toBe(200);
    expect(emptyRes.body).toEqual({ balls: [] });

    const missingRes = await request(app).get("/api/matches/unknown/balls?since=0");
    expect(missingRes.status).toBe(404);
  });

  it("POST /api/matches/:id/simulate enforces 401, 403, 400, 404 and max 36", async () => {
    const noAuth = await request(app).post("/api/matches/demo/simulate").send({ count: 1 });
    expect(noAuth.status).toBe(401);

    const fanDenied = await request(app)
      .post("/api/matches/demo/simulate")
      .set("Authorization", `Bearer ${fanToken}`)
      .send({ count: 1 });
    expect(fanDenied.status).toBe(403);

    const tooMany = await request(app)
      .post("/api/matches/demo/simulate")
      .set("Authorization", `Bearer ${adminToken}`)
      .send({ count: 37 });
    expect(tooMany.status).toBe(400);

    const zeroCount = await request(app)
      .post("/api/matches/demo/simulate")
      .set("Authorization", `Bearer ${adminToken}`)
      .send({ count: 0 });
    expect(zeroCount.status).toBe(400);

    const unknownMatch = await request(app)
      .post("/api/matches/nope/simulate")
      .set("Authorization", `Bearer ${adminToken}`)
      .send({ count: 1 });
    expect(unknownMatch.status).toBe(404);

    // Default count = 1
    const one = await request(app)
      .post("/api/matches/demo/simulate")
      .set("Authorization", `Bearer ${adminToken}`)
      .send({});
    expect(one.status).toBe(200);
    expect(one.body.balls).toHaveLength(1);
    expect(one.body.balls[0].seq).toBe(1);
    expect(one.body.balls[0].over).toBe(1);
    expect(one.body.balls[0].type).toBe("ball");

    // Max count = 36
    const batch = await request(app)
      .post("/api/matches/demo/simulate")
      .set("Authorization", `Bearer ${adminToken}`)
      .send({ count: 36 });
    expect(batch.status).toBe(200);
    expect(batch.body.balls).toHaveLength(36);
    expect(batch.body.balls[0].seq).toBe(2);
    expect(batch.body.balls[35].seq).toBe(37);

    // GET balls?since= returns ascending strictly greater seq.
    const sinceRes = await request(app).get("/api/matches/demo/balls?since=34");
    expect(sinceRes.status).toBe(200);
    expect(sinceRes.body.balls.map((b) => b.seq)).toEqual([35, 36, 37]);
  });

  it("keeps seq strictly increasing and gap-free across concurrent calls and restart", async () => {
    // Fire 5 overlapping advanceMatch calls.
    await Promise.all([
      advanceMatch(pool, "demo", 3),
      advanceMatch(pool, "demo", 2),
      advanceMatch(pool, "demo", 4),
      advanceMatch(pool, "demo", 1),
      advanceMatch(pool, "demo", 2)
    ]);

    // Simulate a server restart with a brand-new pool.
    const restartedPool = createPool(config.DATABASE_URL, { ssl: config.DB_SSL });
    try {
      await advanceMatch(restartedPool, "demo", 5);
      const balls = await getBallsSince(restartedPool, "demo", 0);
      expect(balls).toHaveLength(17);
      expect(balls.map((b) => b.seq)).toEqual(
        Array.from({ length: 17 }, (_, i) => i + 1)
      );
    } finally {
      await restartedPool.end();
    }
  });

  it("wraps from innings 2 to next cycle/script without resetting seq", async () => {
    const script0 = getScript(0);
    const totalDeliveries = script0.innings[1].length + script0.innings[2].length;

    // Advance straight through script 0 and 2 deliveries into script 1 (cycle 2).
    const res = await advanceMatch(pool, "demo", totalDeliveries + 2);
    expect(res.balls).toHaveLength(totalDeliveries + 2);
    expect(res.match.cycle).toBe(2);
    expect(res.match.scriptIndex).toBe(1);
    expect(res.match.innings).toBe(1);
    expect(res.match.currentSeq).toBe(totalDeliveries + 2);

    const lastBall = res.balls[res.balls.length - 1];
    expect(lastBall.cycle).toBe(2);
    expect(lastBall.seq).toBe(totalDeliveries + 2);
    expect(res.balls.map((b) => b.seq)).toEqual(
      Array.from({ length: totalDeliveries + 2 }, (_, i) => i + 1)
    );
  });

  it("invokes onBall only after the ball is committed in the database", async () => {
    const seen = [];
    await advanceMatch(pool, "demo", 2, {
      onBall: (ball) => {
        seen.push(ball.seq);
      }
    });
    expect(seen).toEqual([1, 2]);
    const stored = await getBallsSince(pool, "demo", 0);
    expect(stored.map((b) => b.seq)).toEqual([1, 2]);
  });

  it("prunes balls older than 6 hours while keeping recent balls", async () => {
    await advanceMatch(pool, "demo", 3);
    // Backdate seq 1 to 7 hours ago in UTC.
    await pool.execute(
      "UPDATE balls SET created_at = DATE_SUB(UTC_TIMESTAMP(3), INTERVAL 7 HOUR) WHERE match_id = 'demo' AND seq = 1"
    );

    const deleted = await pruneOldBalls(pool, "demo", 6);
    expect(deleted).toBe(1);

    const remaining = await getBallsSince(pool, "demo", 0);
    expect(remaining.map((b) => b.seq)).toEqual([2, 3]);
  });
});

import http from "node:http";
import request from "supertest";
import { afterAll, beforeAll, beforeEach, describe, expect, it } from "vitest";
import WebSocket from "ws";
import { createApp } from "../src/app.js";
import { getBucketForRuns, scorePrediction } from "../src/predictions/scoring.js";
import { getLeaderboard, scoreCompletedOvers } from "../src/predictions/service.js";
import { createRealtimeHub } from "../src/realtime/hub.js";
import { advanceMatch } from "../src/sim/engine.js";
import { resetTestDb, setupTestDb } from "./setup.js";

describe("Phase 5: Predictions & Leaderboard (M4)", () => {
  let pool;
  let config;
  let server;
  let hub;
  let baseUrl;
  let wsBaseUrl;
  let fan1Token;
  let fan2Token;
  let onBall;
  let onLeaderboard;

  beforeAll(async () => {
    const setup = await setupTestDb();
    pool = setup.pool;
    config = setup.config;

    onBall = (ball) => hub?.broadcast(ball.matchId, ball);
    onLeaderboard = (matchId, msg) => hub?.broadcast(matchId, msg);

    const app = createApp({ pool, config, onBall, onLeaderboard });
    server = http.createServer(app);
    hub = createRealtimeHub({ server, pool, heartbeatMs: 60_000 });
    await new Promise((resolve) => server.listen(0, "127.0.0.1", resolve));
    const { port } = server.address();
    baseUrl = `http://127.0.0.1:${port}`;
    wsBaseUrl = `ws://127.0.0.1:${port}/ws`;
  });

  beforeEach(async () => {
    hub.clearRecent();
    await resetTestDb(pool, config);

    const s1 = await request(baseUrl).post("/api/auth/signup").send({
      email: "fan1@test.krikbuzz.local",
      password: "Password123!",
      name: "Fan One"
    });
    fan1Token = s1.body.token;

    const s2 = await request(baseUrl).post("/api/auth/signup").send({
      email: "fan2@test.krikbuzz.local",
      password: "Password123!",
      name: "Fan Two"
    });
    fan2Token = s2.body.token;
  });

  afterAll(async () => {
    if (hub) await hub.close();
    if (server) await new Promise((resolve) => server.close(resolve));
    if (pool) await pool.end();
  });

  it("scores bucket edges accurately (exact 10, neighbour 3, miss 0)", () => {
    expect(getBucketForRuns(0)).toBe("0-5");
    expect(getBucketForRuns(5)).toBe("0-5");
    expect(getBucketForRuns(6)).toBe("6-10");
    expect(getBucketForRuns(10)).toBe("6-10");
    expect(getBucketForRuns(11)).toBe("11+");
    expect(getBucketForRuns(36)).toBe("11+");

    // Exact matches -> 10
    expect(scorePrediction("0-5", 0)).toBe(10);
    expect(scorePrediction("0-5", 5)).toBe(10);
    expect(scorePrediction("6-10", 6)).toBe(10);
    expect(scorePrediction("6-10", 10)).toBe(10);
    expect(scorePrediction("11+", 11)).toBe(10);

    // Neighbours -> 3
    expect(scorePrediction("0-5", 6)).toBe(3);
    expect(scorePrediction("6-10", 5)).toBe(3);
    expect(scorePrediction("6-10", 11)).toBe(3);
    expect(scorePrediction("11+", 10)).toBe(3);

    // Far misses -> 0
    expect(scorePrediction("0-5", 11)).toBe(0);
    expect(scorePrediction("11+", 5)).toBe(0);
  });

  it("prevents parallel double submits with 409", async () => {
    const [r1, r2] = await Promise.all([
      request(baseUrl)
        .post("/api/matches/demo/predictions")
        .set("Authorization", `Bearer ${fan1Token}`)
        .send({ innings: 1, over: 1, bucket: "6-10" }),
      request(baseUrl)
        .post("/api/matches/demo/predictions")
        .set("Authorization", `Bearer ${fan1Token}`)
        .send({ innings: 1, over: 1, bucket: "6-10" })
    ]);

    const statuses = [r1.status, r2.status].sort((a, b) => a - b);
    expect(statuses).toEqual([201, 409]);
  });

  it("locks over immediately on its first delivery, including a wide or no-ball", async () => {
    // Insert a single wide delivery on over 1, ball 1.
    await pool.execute(
      `INSERT INTO balls (
         match_id, seq, cycle, innings, over_num, ball_in_over, delivery_index,
         is_legal, batsman, non_striker, bowler, batting_team, bowling_team,
         runs_bat, runs_extra, extra_type, total_runs, is_wicket, commentary, commentary_source
       ) VALUES ('demo', 1, 1, 1, 1, 1, 0, 0, 'Aarav Nair', 'Rohan Kulkarni', 'Varun Choudhary',
                 'Coastal Royals', 'Deccan Strikers', 0, 1, 'wide', 1, 0, 'Wide ball.', 'template')`
    );
    await pool.execute("UPDATE matches SET current_seq = 1 WHERE id = 'demo'");

    const lockedOver1 = await request(baseUrl)
      .post("/api/matches/demo/predictions")
      .set("Authorization", `Bearer ${fan1Token}`)
      .send({ innings: 1, over: 1, bucket: "0-5" });
    expect(lockedOver1.status).toBe(409);

    // Over 2 has not started yet -> still open!
    const openOver2 = await request(baseUrl)
      .post("/api/matches/demo/predictions")
      .set("Authorization", `Bearer ${fan1Token}`)
      .send({ innings: 1, over: 2, bucket: "6-10" });
    expect(openOver2.status).toBe(201);
  });

  it("scores innings ending mid-over, voids unbowled overs, and scoring twice is idempotent", async () => {
    // Predict over 15 (will end mid-over with 7 runs) and over 16 (never bowled -> void).
    const p15 = await request(baseUrl)
      .post("/api/matches/demo/predictions")
      .set("Authorization", `Bearer ${fan1Token}`)
      .send({ innings: 1, over: 15, bucket: "6-10" });
    expect(p15.status).toBe(201);

    const p16 = await request(baseUrl)
      .post("/api/matches/demo/predictions")
      .set("Authorization", `Bearer ${fan1Token}`)
      .send({ innings: 1, over: 16, bucket: "0-5" });
    expect(p16.status).toBe(201);

    // Insert 2 deliveries in over 15 totaling 7 runs (including 1 wide), then move match to innings 2.
    await pool.execute(
      `INSERT INTO balls (
         match_id, seq, cycle, innings, over_num, ball_in_over, delivery_index,
         is_legal, batsman, non_striker, bowler, batting_team, bowling_team,
         runs_bat, runs_extra, extra_type, total_runs, is_wicket, commentary, commentary_source
       ) VALUES
         ('demo', 1, 1, 1, 15, 1, 0, 0, 'Aarav Nair', 'Rohan Kulkarni', 'Varun Choudhary',
          'Coastal Royals', 'Deccan Strikers', 0, 1, 'wide', 1, 0, 'Wide.', 'template'),
         ('demo', 2, 1, 1, 15, 2, 1, 1, 'Aarav Nair', 'Rohan Kulkarni', 'Varun Choudhary',
          'Coastal Royals', 'Deccan Strikers', 6, 0, NULL, 6, 0, 'Six!', 'template')`
    );
    await pool.execute("UPDATE matches SET innings = 2, current_seq = 2 WHERE id = 'demo'");

    const firstPass = await scoreCompletedOvers(pool, "demo");
    expect(firstPass).toBe(2);

    // Second pass must be a no-op (idempotent).
    const secondPass = await scoreCompletedOvers(pool, "demo");
    expect(secondPass).toBe(0);

    const mine = await request(baseUrl)
      .get("/api/matches/demo/predictions/me")
      .set("Authorization", `Bearer ${fan1Token}`);
    expect(mine.status).toBe(200);

    const byOver = Object.fromEntries(mine.body.predictions.map((p) => [p.over, p]));
    expect(byOver[15].status).toBe("scored");
    expect(byOver[15].actualRuns).toBe(7);
    expect(byOver[15].points).toBe(10);

    expect(byOver[16].status).toBe("void");
    expect(byOver[16].points).toBeNull();

    const lb = await getLeaderboard(pool, "demo");
    expect(lb).toHaveLength(1);
    expect(lb[0].points).toBe(10);
    expect(lb[0].exactHits).toBe(1);
  });

  it("pushes live leaderboard updates over WebSocket when an over finishes", async () => {
    // Both fans predict over 1 before any ball is bowled.
    await request(baseUrl)
      .post("/api/matches/demo/predictions")
      .set("Authorization", `Bearer ${fan1Token}`)
      .send({ innings: 1, over: 1, bucket: "0-5" });
    await request(baseUrl)
      .post("/api/matches/demo/predictions")
      .set("Authorization", `Bearer ${fan2Token}`)
      .send({ innings: 1, over: 1, bucket: "6-10" });

    const ws = new WebSocket(`${wsBaseUrl}?matchId=demo`);
    const lbMessages = [];
    ws.on("message", (buf) => {
      const msg = JSON.parse(buf.toString());
      if (msg.type === "leaderboard") lbMessages.push(msg);
    });
    await new Promise((resolve) => ws.once("open", resolve));

    try {
      // Advance enough balls to complete over 1 (wides/no-balls may require > 6 deliveries).
      for (let i = 0; i < 12; i += 1) {
        await advanceMatch(pool, "demo", 1, { onBall, onLeaderboard });
        if (lbMessages.length > 0) break;
      }

      expect(lbMessages.length).toBeGreaterThanOrEqual(1);
      const lb = lbMessages[0].leaderboard;
      expect(lb).toHaveLength(2);

      const res = await request(baseUrl).get("/api/matches/demo/leaderboard");
      expect(res.status).toBe(200);
      expect(res.body.leaderboard).toEqual(lb);
    } finally {
      ws.close();
    }
  });
});

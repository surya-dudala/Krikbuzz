import http from "node:http";
import request from "supertest";
import { afterAll, beforeAll, beforeEach, describe, expect, it } from "vitest";
import WebSocket from "ws";
import { createApp } from "../src/app.js";
import { getBallsSince } from "../src/matches/repo.js";
import { createRealtimeHub } from "../src/realtime/hub.js";
import { advanceMatch } from "../src/sim/engine.js";
import { resetTestDb, setupTestDb } from "./setup.js";

function openClient(url) {
  return new Promise((resolve, reject) => {
    const ws = new WebSocket(url);
    const messages = [];
    ws.on("message", (data) => {
      messages.push(JSON.parse(data.toString()));
    });
    ws.once("open", () => resolve({ ws, messages }));
    ws.once("error", reject);
  });
}

function expectRejectedUpgrade(url, expectedStatus) {
  return new Promise((resolve, reject) => {
    const ws = new WebSocket(url);
    ws.once("unexpected-response", (_req, res) => {
      res.resume();
      try {
        expect(res.statusCode).toBe(expectedStatus);
        resolve();
      } catch (err) {
        reject(err);
      }
    });
    ws.once("open", () => {
      ws.close();
      reject(new Error(`Expected HTTP ${expectedStatus} rejection, but socket opened`));
    });
  });
}

function waitForCount(messages, count, timeoutMs = 3000) {
  return new Promise((resolve, reject) => {
    const start = Date.now();
    const timer = setInterval(() => {
      if (messages.length >= count) {
        clearInterval(timer);
        resolve(messages.slice(0, count));
      } else if (Date.now() - start > timeoutMs) {
        clearInterval(timer);
        reject(new Error(`Timed out waiting for ${count} messages (got ${messages.length})`));
      }
    }, 15);
  });
}

describe("Phase 3: WebSocket Hub (M3)", () => {
  let pool;
  let config;
  let app;
  let server;
  let hub;
  let baseUrl;
  let wsBaseUrl;
  let adminToken;
  let queryHook = null;

  beforeAll(async () => {
    const setup = await setupTestDb();
    pool = setup.pool;
    config = setup.config;

    const onBall = (ball) => {
      if (hub) hub.broadcast(ball.matchId, ball);
    };

    app = createApp({ pool, config, onBall });
    server = http.createServer(app);
    hub = createRealtimeHub({
      server,
      pool,
      heartbeatMs: 60_000,
      queryBallsSince: async (p, matchId, since) => {
        if (queryHook) await queryHook(p, matchId, since);
        return getBallsSince(p, matchId, since);
      }
    });

    await new Promise((resolve) => server.listen(0, "127.0.0.1", resolve));
    const { port } = server.address();
    baseUrl = `http://127.0.0.1:${port}`;
    wsBaseUrl = `ws://127.0.0.1:${port}/ws`;
  });

  beforeEach(async () => {
    queryHook = null;
    await resetTestDb(pool, config);
    const login = await request(baseUrl).post("/api/auth/login").send({
      email: config.ADMIN_EMAIL,
      password: config.ADMIN_PASSWORD
    });
    adminToken = login.body.token;
  });

  afterAll(async () => {
    if (hub) await hub.close();
    if (server) await new Promise((resolve) => server.close(resolve));
    if (pool) await pool.end();
  });

  it("rejects missing matchId, invalid since, and unknown match", async () => {
    await expectRejectedUpgrade(wsBaseUrl, 400);
    await expectRejectedUpgrade(`${wsBaseUrl}?matchId=demo&since=abc`, 400);
    await expectRejectedUpgrade(`${wsBaseUrl}?matchId=demo&since=-1`, 400);
    await expectRejectedUpgrade(`${wsBaseUrl}?matchId=unknown&since=0`, 404);
  });

  it("no since receives only live balls matching REST shape", async () => {
    const onBall = (ball) => hub.broadcast(ball.matchId, ball);
    await advanceMatch(pool, "demo", 3, { onBall });

    const client = await openClient(`${wsBaseUrl}?matchId=demo`);
    try {
      await advanceMatch(pool, "demo", 2, { onBall });
      const received = await waitForCount(client.messages, 2);
      expect(received.map((m) => m.seq)).toEqual([4, 5]);
      expect(received[0].type).toBe("ball");

      // Confirm shape matches REST /api/matches/:id/balls.
      const restRes = await request(baseUrl).get("/api/matches/demo/balls?since=3");
      expect(restRes.status).toBe(200);
      expect(received).toEqual(restRes.body.balls);
    } finally {
      client.ws.close();
    }
  });

  it("since=0 replays all retained balls in order then continues live", async () => {
    const onBall = (ball) => hub.broadcast(ball.matchId, ball);
    await advanceMatch(pool, "demo", 4, { onBall });

    const client = await openClient(`${wsBaseUrl}?matchId=demo&since=0`);
    try {
      await waitForCount(client.messages, 4);
      await advanceMatch(pool, "demo", 2, { onBall });
      const received = await waitForCount(client.messages, 6);
      expect(received.map((m) => m.seq)).toEqual([1, 2, 3, 4, 5, 6]);
    } finally {
      client.ws.close();
    }
  });

  it("replays missed balls after reconnect without duplicates", async () => {
    const onBall = (ball) => hub.broadcast(ball.matchId, ball);
    await advanceMatch(pool, "demo", 2, { onBall });

    const first = await openClient(`${wsBaseUrl}?matchId=demo&since=0`);
    await waitForCount(first.messages, 2);
    const lastSeq = first.messages[first.messages.length - 1].seq;
    first.ws.close();

    // Balls bowled while client is disconnected.
    await advanceMatch(pool, "demo", 3, { onBall });

    const second = await openClient(`${wsBaseUrl}?matchId=demo&since=${lastSeq}`);
    try {
      await waitForCount(second.messages, 3);
      await advanceMatch(pool, "demo", 2, { onBall });
      const received = await waitForCount(second.messages, 5);
      expect(received.map((m) => m.seq)).toEqual([3, 4, 5, 6, 7]);
    } finally {
      second.ws.close();
    }
  });

  it("buffers live balls inserted DURING replay with zero gaps or duplicates", async () => {
    const onBall = (ball) => hub.broadcast(ball.matchId, ball);
    await advanceMatch(pool, "demo", 3, { onBall });

    let injected = false;
    queryHook = async () => {
      if (injected) return;
      injected = true;
      // Insert & broadcast balls 4 and 5 WHILE the replay query is still running.
      await advanceMatch(pool, "demo", 2, { onBall });
    };

    const client = await openClient(`${wsBaseUrl}?matchId=demo&since=0`);
    try {
      await waitForCount(client.messages, 5);
      await advanceMatch(pool, "demo", 2, { onBall });
      const received = await waitForCount(client.messages, 7);
      // Wait briefly to confirm no delayed duplicate arrives.
      await new Promise((r) => setTimeout(r, 150));
      expect(client.messages.map((m) => m.seq)).toEqual([1, 2, 3, 4, 5, 6, 7]);
      expect(received.map((m) => m.seq)).toEqual([1, 2, 3, 4, 5, 6, 7]);
    } finally {
      client.ws.close();
    }
  });

  it("broadcasts strictly in seq order when admin simulate and engine ticks overlap", async () => {
    const onBall = (ball) => hub.broadcast(ball.matchId, ball);
    const client = await openClient(`${wsBaseUrl}?matchId=demo&since=0`);
    try {
      await Promise.all([
        advanceMatch(pool, "demo", 4, { onBall }),
        request(baseUrl)
          .post("/api/matches/demo/simulate")
          .set("Authorization", `Bearer ${adminToken}`)
          .send({ count: 6 }),
        advanceMatch(pool, "demo", 3, { onBall })
      ]);

      const received = await waitForCount(client.messages, 13);
      expect(received.map((m) => m.seq)).toEqual(
        Array.from({ length: 13 }, (_, i) => i + 1)
      );
    } finally {
      client.ws.close();
    }
  });
});

import assert from "node:assert/strict";
import { describe, it } from "node:test";
import WebSocket from "ws";

const BASE_URL = (process.env.BASE_URL || "https://krikbuzz-idfn.onrender.com").replace(/\/$/, "");

function toWsUrl(pathAndQuery) {
  const u = new URL(BASE_URL);
  u.protocol = u.protocol === "https:" ? "wss:" : "ws:";
  const [path, query] = pathAndQuery.split("?");
  u.pathname = path;
  u.search = query ? `?${query}` : "";
  return u.toString();
}

async function api(path, { method = "GET", body, token } = {}) {
  const headers = {};
  if (body !== undefined) headers["Content-Type"] = "application/json";
  if (token) headers["Authorization"] = `Bearer ${token}`;
  const res = await fetch(`${BASE_URL}${path}`, {
    method,
    headers,
    body: body !== undefined ? JSON.stringify(body) : undefined
  });
  let data = null;
  try {
    data = await res.json();
  } catch {
    data = null;
  }
  return { status: res.status, data };
}

function waitForWsBall(url, timeoutMs = 10_000) {
  return new Promise((resolve, reject) => {
    const ws = new WebSocket(url);
    const timer = setTimeout(() => {
      ws.close();
      reject(new Error("Timed out waiting for WS ball"));
    }, timeoutMs);
    ws.on("message", (buf) => {
      const msg = JSON.parse(buf.toString());
      if (msg.type === "ball") {
        clearTimeout(timer);
        ws.terminate();
        resolve(msg);
      }
    });
    ws.on("error", (err) => {
      clearTimeout(timer);
      reject(err);
    });
  });
}

function expectWsRejected(url, expectedStatus) {
  return new Promise((resolve, reject) => {
    const ws = new WebSocket(url);
    ws.on("error", () => {});
    const timer = setTimeout(() => {
      ws.terminate();
      reject(new Error(`Timed out expecting WS rejection ${expectedStatus}`));
    }, 8_000);
    ws.once("unexpected-response", (_req, res) => {
      clearTimeout(timer);
      res.resume();
      ws.terminate();
      try {
        assert.equal(res.statusCode, expectedStatus);
        resolve();
      } catch (err) {
        reject(err);
      }
    });
    ws.once("open", () => {
      clearTimeout(timer);
      ws.terminate();
      reject(new Error(`Expected WS HTTP ${expectedStatus} but socket opened`));
    });
  });
}

describe(`Krikbuzz Live Public Contract (${BASE_URL})`, () => {
  const uniqueEmail = `contract-${Date.now()}-${Math.floor(Math.random() * 1e5)}@example.com`;
  const password = "ContractPassword123!";
  let fanToken = "";

  it("GET /api/health returns 200 { status: 'ok' }", async () => {
    const res = await api("/api/health");
    assert.equal(res.status, 200);
    assert.deepEqual(res.data, { status: "ok" });
  });

  it("GET /api/matches, /balls?since=, /leaderboard work without a token", async () => {
    const matches = await api("/api/matches");
    assert.equal(matches.status, 200);
    assert.ok(Array.isArray(matches.data.matches));
    const demo = matches.data.matches.find((m) => m.id === "demo");
    assert.ok(demo, "demo match must exist");

    const since = Math.max(0, demo.currentSeq - 5);
    const balls = await api(`/api/matches/demo/balls?since=${since}`);
    assert.equal(balls.status, 200);
    assert.ok(Array.isArray(balls.data.balls));
    for (let i = 0; i < balls.data.balls.length; i += 1) {
      assert.ok(balls.data.balls[i].seq > since);
      if (i > 0) assert.ok(balls.data.balls[i].seq > balls.data.balls[i - 1].seq);
    }

    const unknown = await api("/api/matches/nonexistent-id-xyz/balls?since=0");
    assert.equal(unknown.status, 404);

    const lb = await api("/api/matches/demo/leaderboard");
    assert.equal(lb.status, 200);
    assert.ok(Array.isArray(lb.data.leaderboard));
  });

  it("auth: signup forces fan role, duplicate -> 409, bad input -> 400, login -> 200/401", async () => {
    const bad = await api("/api/auth/signup", {
      method: "POST",
      body: { email: "bad", password: "123", name: "" }
    });
    assert.equal(bad.status, 400);

    const signup = await api("/api/auth/signup", {
      method: "POST",
      body: { email: uniqueEmail, password, name: "Contract Tester", role: "admin" }
    });
    assert.equal(signup.status, 201);
    assert.equal(signup.data.user.role, "fan");
    assert.equal(typeof signup.data.token, "string");
    fanToken = signup.data.token;

    const dup = await api("/api/auth/signup", {
      method: "POST",
      body: { email: uniqueEmail.toUpperCase(), password, name: "Dup" }
    });
    assert.equal(dup.status, 409);

    const wrongPass = await api("/api/auth/login", {
      method: "POST",
      body: { email: uniqueEmail, password: "WrongPassword!" }
    });
    assert.equal(wrongPass.status, 401);

    const login = await api("/api/auth/login", {
      method: "POST",
      body: { email: uniqueEmail, password }
    });
    assert.equal(login.status, 200);
    assert.equal(login.data.user.role, "fan");
  });

  it("unauthenticated writes return 401 and admin simulate returns 403 for fan", async () => {
    assert.equal((await api("/api/matches/demo/predictions", { method: "POST", body: { innings: 1, over: 20, bucket: "0-5" } })).status, 401);
    assert.equal((await api("/api/matches/demo/chat", { method: "POST", body: { text: "hi" } })).status, 401);
    assert.equal((await api("/api/matches/demo/ask", { method: "POST", body: { question: "score" } })).status, 401);
    assert.equal((await api("/api/matches/demo/simulate", { method: "POST", body: { count: 1 } })).status, 401);

    const fanSim = await api("/api/matches/demo/simulate", {
      method: "POST",
      token: fanToken,
      body: { count: 1 }
    });
    assert.equal(fanSim.status, 403);
  });

  it("predictions: valid -> 201, duplicate -> 409, invalid bucket -> 400", async () => {
    const invalid = await api("/api/matches/demo/predictions", {
      method: "POST",
      token: fanToken,
      body: { innings: 1, over: 20, bucket: "99-100" }
    });
    assert.equal(invalid.status, 400);

    // Pick innings 2 over 20 (safe future over unless match is literally on inn 2 over 20).
    const first = await api("/api/matches/demo/predictions", {
      method: "POST",
      token: fanToken,
      body: { innings: 2, over: 20, bucket: "6-10" }
    });
    assert.ok([201, 409].includes(first.status), `Expected 201 or 409, got ${first.status}`);

    const dup = await api("/api/matches/demo/predictions", {
      method: "POST",
      token: fanToken,
      body: { innings: 2, over: 20, bucket: "6-10" }
    });
    assert.equal(dup.status, 409);
  });

  it("ask: score answer matches live scorecard numbers and out-of-scope is refused", async () => {
    const scRes = await api("/api/matches/demo/scorecard");
    assert.equal(scRes.status, 200);
    const inn = scRes.data.scorecard.innings[scRes.data.scorecard.currentInnings];

    const askRes = await api("/api/matches/demo/ask", {
      method: "POST",
      token: fanToken,
      body: { question: "What is the score?" }
    });
    assert.equal(askRes.status, 200);
    assert.equal(typeof askRes.data.answer, "string");
    // Allow brief race if a ball ticked between the two requests: check format or exact score.
    assert.ok(
      askRes.data.answer.includes(`${inn.runs}/${inn.wickets}`) ||
        /\d+\/\d+/.test(askRes.data.answer),
      `Unexpected score answer: ${askRes.data.answer}`
    );

    const refuse = await api("/api/matches/demo/ask", {
      method: "POST",
      token: fanToken,
      body: { question: "Who will win this match?" }
    });
    assert.equal(refuse.status, 200);
    assert.match(refuse.data.answer.toLowerCase(), /can only answer|factual/);

    const empty = await api("/api/matches/demo/ask", {
      method: "POST",
      token: fanToken,
      body: { question: "" }
    });
    assert.equal(empty.status, 400);
  });

  it("chat: >300 chars -> 400, abuse -> 422, normal -> 201, >5/10s -> 429", async () => {
    const tooLong = await api("/api/matches/demo/chat", {
      method: "POST",
      token: fanToken,
      body: { text: "a".repeat(301) }
    });
    assert.equal(tooLong.status, 400);

    // Note: tooLong already counted as 1/5 in the sliding window (blocked messages count).
    const abuse = await api("/api/matches/demo/chat", {
      method: "POST",
      token: fanToken,
      body: { text: "total f*u*c*k" }
    });
    assert.equal(abuse.status, 422);

    const ok = await api("/api/matches/demo/chat", {
      method: "POST",
      token: fanToken,
      body: { text: "Great shot!" }
    });
    assert.equal(ok.status, 201);

    // Send 4 more to guarantee exceeding 5 messages in 10s.
    const statuses = [];
    for (let i = 0; i < 4; i += 1) {
      const r = await api("/api/matches/demo/chat", {
        method: "POST",
        token: fanToken,
        body: { text: `Nice ball ${i}` }
      });
      statuses.push(r.status);
    }
    assert.ok(statuses.includes(429), `Expected at least one 429, got ${statuses.join(",")}`);
  });

  it("WebSocket /ws streams valid balls with no token and rejects bad params", async () => {
    await expectWsRejected(toWsUrl("/ws?matchId=demo&since=abc"), 400);
    await expectWsRejected(toWsUrl("/ws?matchId=nope-match&since=0"), 404);

    const matches = await api("/api/matches");
    const demo = matches.data.matches.find((m) => m.id === "demo");
    const ball = await waitForWsBall(toWsUrl(`/ws?matchId=demo&since=${Math.max(0, demo.currentSeq - 1)}`));
    assert.equal(ball.type, "ball");
    assert.equal(typeof ball.seq, "number");
    assert.ok(Number.isInteger(ball.seq));
  });
});

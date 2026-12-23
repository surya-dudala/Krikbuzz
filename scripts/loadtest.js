import { performance } from "node:perf_hooks";
import WebSocket from "ws";

function parseArgs(argv) {
  const opts = {
    url: "http://127.0.0.1:3000",
    matchId: "demo",
    clients: 50,
    disconnects: 10,
    balls: 40,
    timeoutSec: null
  };

  for (let i = 0; i < argv.length; i += 1) {
    const arg = argv[i];
    const next = argv[i + 1];
    if (arg === "--url" && next) { opts.url = next; i += 1; }
    else if (arg === "--matchId" && next) { opts.matchId = next; i += 1; }
    else if (arg === "--clients" && next) { opts.clients = Number(next); i += 1; }
    else if (arg === "--disconnects" && next) { opts.disconnects = Number(next); i += 1; }
    else if (arg === "--balls" && next) { opts.balls = Number(next); i += 1; }
    else if (arg === "--timeout" && next) { opts.timeoutSec = Number(next); i += 1; }
  }
  if (opts.timeoutSec === null) {
    opts.timeoutSec = Math.max(60, opts.balls * 4 + 30);
  }
  return opts;
}

function toWsBase(httpUrl) {
  const u = new URL(httpUrl);
  u.protocol = u.protocol === "https:" ? "wss:" : "ws:";
  u.pathname = "/ws";
  u.search = "";
  return u.toString();
}

function percentile(sorted, p) {
  if (sorted.length === 0) return 0;
  const idx = Math.min(sorted.length - 1, Math.ceil((p / 100) * sorted.length) - 1);
  return sorted[Math.max(0, idx)];
}

async function run() {
  const opts = parseArgs(process.argv.slice(2));
  const wsBase = toWsBase(opts.url);

  // Grab the latest seq so every client starts from the same baseline.
  const startRes = await fetch(`${opts.url.replace(/\/$/, "")}/api/matches/${opts.matchId}/balls?since=0`);
  if (!startRes.ok) {
    throw new Error(`Failed to fetch initial balls: HTTP ${startRes.status}`);
  }
  const startData = await startRes.json();
  const baseSeq = startData.balls.length > 0
    ? startData.balls[startData.balls.length - 1].seq
    : 0;
  const targetEndSeq = baseSeq + opts.balls;

  console.log(`Load test: ${opts.clients} clients -> ${wsBase}?matchId=${opts.matchId}&since=${baseSeq}`);
  console.log(`Observing ${opts.balls} balls (${baseSeq + 1}..${targetEndSeq}), disconnecting ${opts.disconnects} random clients mid-run.`);

  const clients = [];
  // Track live arrival timestamps per seq (excludes replayed balls received after reconnect).
  const liveArrivals = new Map(); // seq -> number[]
  const deliveryDelays = []; // Date.now() - Date.parse(createdAt) for live receipts
  const ballCreatedAt = new Map(); // seq -> ms timestamp from server createdAt
  const reconnectingSet = new Set();

  // Pick random client indices to disconnect mid-run.
  const indices = Array.from({ length: opts.clients }, (_, i) => i);
  for (let i = indices.length - 1; i > 0; i -= 1) {
    const j = Math.floor(Math.random() * (i + 1));
    [indices[i], indices[j]] = [indices[j], indices[i]];
  }
  const toDisconnect = new Set(indices.slice(0, Math.min(opts.disconnects, opts.clients)));
  let didDisconnect = false;

  function connectClient(state, sinceSeq, isReconnect = false) {
    return new Promise((resolve, reject) => {
      const ws = new WebSocket(`${wsBase}?matchId=${encodeURIComponent(opts.matchId)}&since=${sinceSeq}`);
      state.ws = ws;
      let opened = false;
      if (isReconnect) reconnectingSet.add(state.id);

      ws.on("open", () => {
        opened = true;
        resolve();
      });

      ws.on("message", (buf) => {
        // Ignore stray frames from a socket we already chose to close/replace.
        if (state.ws !== ws || state.closing) return;
        const now = performance.now();
        const wallNow = Date.now();
        let msg;
        try {
          msg = JSON.parse(buf.toString());
        } catch {
          return;
        }
        if (msg.type !== "ball" || typeof msg.seq !== "number") return;
        const seq = msg.seq;
        if (seq <= baseSeq) return;

        if (state.seen.has(seq)) {
          state.duplicates += 1;
        } else {
          state.seen.add(seq);
        }

        if (seq < state.lastSeq) {
          state.outOfOrder += 1;
        }
        if (seq > state.lastSeq) {
          state.lastSeq = seq;
        }

        // Record server creation timestamp once per seq for inter-ball gap measurement.
        const createdMs = typeof msg.createdAt === "string" ? Date.parse(msg.createdAt) : NaN;
        if (!Number.isNaN(createdMs) && !ballCreatedAt.has(seq) && seq <= targetEndSeq) {
          ballCreatedAt.set(seq, createdMs);
        }

        // Only count live delivery spread (skip catch-up replays on reconnected clients).
        const isLiveBall = !isReconnect || seq > state.reconnectLiveThreshold;
        if (isLiveBall && seq <= targetEndSeq) {
          let arr = liveArrivals.get(seq);
          if (!arr) {
            arr = [];
            liveArrivals.set(seq, arr);
          }
          arr.push(now);
          if (!Number.isNaN(createdMs)) {
            deliveryDelays.push(wallNow - createdMs);
          }
        }

        // Trigger the random disconnect wave once roughly halfway through the run.
        if (!didDisconnect && seq >= baseSeq + Math.max(2, Math.floor(opts.balls / 2))) {
          didDisconnect = true;
          for (const c of clients) {
            if (!toDisconnect.has(c.id)) continue;
            const lastBeforeDrop = c.lastSeq;
            c.closing = true;
            c.ws.close();
            setTimeout(() => {
              c.closing = false;
              c.reconnectLiveThreshold = lastBeforeDrop + 1;
              connectClient(c, lastBeforeDrop, true).catch((err) => {
                console.error(`Reconnect failed for client ${c.id}:`, err.message);
              });
            }, 300);
          }
        }
      });

      ws.on("error", (err) => {
        if (!opened) reject(err);
      });
    });
  }

  for (let i = 0; i < opts.clients; i += 1) {
    const state = {
      id: i,
      ws: null,
      seen: new Set(),
      lastSeq: baseSeq,
      duplicates: 0,
      outOfOrder: 0,
      reconnectLiveThreshold: baseSeq,
      closing: false
    };
    clients.push(state);
  }

  await Promise.all(clients.map((c) => connectClient(c, baseSeq, false)));

  // Wait until every client has received all target balls or timeout hits.
  const deadline = Date.now() + opts.timeoutSec * 1000;
  while (Date.now() < deadline) {
    const allDone = clients.every((c) => {
      for (let s = baseSeq + 1; s <= targetEndSeq; s += 1) {
        if (!c.seen.has(s)) return false;
      }
      return true;
    });
    if (allDone) break;
    await new Promise((r) => setTimeout(r, 100));
  }

  for (const c of clients) {
    if (c.ws && c.ws.readyState === WebSocket.OPEN) c.ws.close();
  }

  // Compute summary metrics.
  let totalMissing = 0;
  let totalDuplicates = 0;
  let totalOutOfOrder = 0;
  for (const c of clients) {
    totalDuplicates += c.duplicates;
    totalOutOfOrder += c.outOfOrder;
    for (let s = baseSeq + 1; s <= targetEndSeq; s += 1) {
      if (!c.seen.has(s)) totalMissing += 1;
    }
  }

  const spreads = [];
  for (let s = baseSeq + 1; s <= targetEndSeq; s += 1) {
    const arr = liveArrivals.get(s) || [];
    if (arr.length < 2) continue;
    const min = Math.min(...arr);
    const max = Math.max(...arr);
    spreads.push(max - min);
  }
  spreads.sort((a, b) => a - b);

  const p50 = percentile(spreads, 50);
  const p95 = percentile(spreads, 95);
  const maxSpread = spreads.length > 0 ? spreads[spreads.length - 1] : 0;

  deliveryDelays.sort((a, b) => a - b);
  const delayP50 = percentile(deliveryDelays, 50);
  const delayP95 = percentile(deliveryDelays, 95);
  const delayMax = deliveryDelays.length > 0 ? deliveryDelays[deliveryDelays.length - 1] : 0;

  const ballGaps = [];
  for (let s = baseSeq + 2; s <= targetEndSeq; s += 1) {
    const prev = ballCreatedAt.get(s - 1);
    const curr = ballCreatedAt.get(s);
    if (prev !== undefined && curr !== undefined) {
      ballGaps.push(curr - prev);
    }
  }
  ballGaps.sort((a, b) => a - b);
  const gapP50 = percentile(ballGaps, 50);
  const gapMax = ballGaps.length > 0 ? ballGaps[ballGaps.length - 1] : 0;

  console.log("\n=== Load Test Report ===");
  console.log(`Clients:             ${opts.clients} (${toDisconnect.size} disconnected & reconnected)`);
  console.log(`Balls observed:      ${opts.balls} (seq ${baseSeq + 1}..${targetEndSeq})`);
  console.log(`Missing seqs:        ${totalMissing}`);
  console.log(`Duplicate seqs:      ${totalDuplicates}`);
  console.log(`Out-of-order msgs:   ${totalOutOfOrder}`);
  console.log(`Spread p50 (ms):     ${p50.toFixed(2)}`);
  console.log(`Spread p95 (ms):     ${p95.toFixed(2)}`);
  console.log(`Spread max (ms):     ${maxSpread.toFixed(2)}`);
  console.log(`Delay p50 (ms):      ${delayP50.toFixed(2)}  (createdAt -> receipt; affected by client/server clock skew)`);
  console.log(`Delay p95 (ms):      ${delayP95.toFixed(2)}  (createdAt -> receipt; affected by client/server clock skew)`);
  console.log(`Delay max (ms):      ${delayMax.toFixed(2)}  (createdAt -> receipt; affected by client/server clock skew)`);
  console.log(`Ball gap p50 (ms):   ${gapP50.toFixed(2)}  (server createdAt delta)`);
  console.log(`Ball gap max (ms):   ${gapMax.toFixed(2)}  (must be < 3000 ms)`);

  const failures = [];
  if (totalMissing > 0) failures.push(`missing=${totalMissing}`);
  if (totalDuplicates > 0) failures.push(`duplicates=${totalDuplicates}`);
  if (totalOutOfOrder > 0) failures.push(`outOfOrder=${totalOutOfOrder}`);
  if (maxSpread > 1000) failures.push(`maxSpread=${maxSpread.toFixed(2)}ms > 1000ms`);
  if (gapMax >= 3000) failures.push(`maxBallGap=${gapMax.toFixed(2)}ms >= 3000ms`);

  if (failures.length > 0) {
    console.error(`\nFAIL: load test thresholds violated (${failures.join(", ")}).`);
    process.exit(1);
  }
  console.log("\nPASS: zero missing/duplicate/out-of-order, max spread <= 1000 ms, max ball gap < 3000 ms.");
}

run().catch((err) => {
  console.error("Load test error:", err);
  process.exit(1);
});

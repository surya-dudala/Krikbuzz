import { WebSocket, WebSocketServer } from "ws";
import { logger } from "../logger.js";
import { getBallsSince, getMatchById } from "../matches/repo.js";

const DEFAULT_HEARTBEAT_MS = 30_000;
const DEFAULT_MAX_BUFFERED_BYTES = 1024 * 1024; // 1 MB

function rejectUpgrade(socket, statusCode, message) {
  const body = JSON.stringify({ error: message });
  socket.write(
    `HTTP/1.1 ${statusCode} ${statusCode === 404 ? "Not Found" : "Bad Request"}\r\n` +
      "Content-Type: application/json\r\n" +
      `Content-Length: ${Buffer.byteLength(body)}\r\n` +
      "Connection: close\r\n\r\n" +
      body
  );
  socket.destroy();
}

function parseSince(raw) {
  if (raw === null) return { ok: true, value: null };
  if (!/^\d+$/.test(raw)) return { ok: false };
  const value = Number(raw);
  if (!Number.isSafeInteger(value) || value < 0) return { ok: false };
  return { ok: true, value };
}

export function createRealtimeHub({
  server,
  pool,
  path = "/ws",
  heartbeatMs = DEFAULT_HEARTBEAT_MS,
  maxBufferedBytes = DEFAULT_MAX_BUFFERED_BYTES,
  // Injectable for tests so we can insert live balls while replay is in flight.
  queryBallsSince = getBallsSince,
  findMatch = getMatchById
}) {
  const wss = new WebSocketServer({ noServer: true });
  // Map<matchId, Set<ClientState>>
  const clientsByMatch = new Map();

  function addClient(client) {
    let set = clientsByMatch.get(client.matchId);
    if (!set) {
      set = new Set();
      clientsByMatch.set(client.matchId, set);
    }
    set.add(client);
  }

  function removeClient(client) {
    const set = clientsByMatch.get(client.matchId);
    if (!set) return;
    set.delete(client);
    if (set.size === 0) {
      clientsByMatch.delete(client.matchId);
    }
  }

  function sendRaw(client, raw) {
    const { ws } = client;
    if (ws.readyState !== WebSocket.OPEN) return false;
    if (ws.bufferedAmount > maxBufferedBytes) {
      logger.warn("Closing slow WebSocket client", {
        matchId: client.matchId,
        bufferedAmount: ws.bufferedAmount
      });
      removeClient(client);
      ws.terminate();
      return false;
    }
    ws.send(raw);
    return true;
  }

  // Broadcasts one message to all clients subscribed to `matchId`.
  // Serializes JSON exactly once and never awaits anything slow.
  function broadcast(matchId, payload) {
    const set = clientsByMatch.get(matchId);
    if (!set || set.size === 0) return;

    const raw = JSON.stringify(payload);
    const seq = typeof payload?.seq === "number" ? payload.seq : null;

    for (const client of set) {
      if (client.mode === "buffering") {
        client.buffer.push({ raw, seq });
      } else {
        if (!sendRaw(client, raw)) continue;
        if (seq !== null && seq > client.lastSentSeq) {
          client.lastSentSeq = seq;
        }
      }
    }
  }

  async function handleConnection(ws, matchId, since) {
    // Step 1: register the socket and start buffering live balls immediately.
    const client = {
      ws,
      matchId,
      mode: since === null ? "live" : "buffering",
      buffer: [],
      lastSentSeq: since === null ? -1 : since
    };
    ws.isAlive = true;
    addClient(client);

    ws.on("pong", () => {
      ws.isAlive = true;
    });
    ws.on("close", () => {
      removeClient(client);
    });
    ws.on("error", () => {
      removeClient(client);
    });

    if (since === null) {
      // No `since` means live balls only.
      return;
    }

    try {
      // Step 2: query stored balls with seq > since (live balls keep buffering).
      const replay = await queryBallsSince(pool, matchId, since);
      if (ws.readyState !== WebSocket.OPEN) {
        removeClient(client);
        return;
      }

      // Step 3: send replayed balls in ascending seq order.
      for (const ball of replay) {
        const raw = JSON.stringify(ball);
        if (!sendRaw(client, raw)) return;
        if (ball.seq > client.lastSentSeq) {
          client.lastSentSeq = ball.seq;
        }
      }

      // Step 4: flush buffered live balls, skipping any seq already sent.
      while (client.buffer.length > 0) {
        const item = client.buffer.shift();
        if (item.seq !== null && item.seq <= client.lastSentSeq) {
          continue;
        }
        if (!sendRaw(client, item.raw)) return;
        if (item.seq !== null && item.seq > client.lastSentSeq) {
          client.lastSentSeq = item.seq;
        }
      }

      // Step 5: switch to live mode.
      client.mode = "live";
    } catch (err) {
      logger.error("WebSocket replay failed", {
        matchId,
        since,
        error: err instanceof Error ? err.message : String(err)
      });
      removeClient(client);
      if (ws.readyState === WebSocket.OPEN) {
        ws.close(1011, "Replay failed");
      }
    }
  }

  async function onUpgrade(req, socket, head) {
    let url;
    try {
      url = new URL(req.url || "", "http://localhost");
    } catch {
      rejectUpgrade(socket, 400, "Invalid URL");
      return;
    }

    if (url.pathname !== path) {
      socket.destroy();
      return;
    }

    const matchId = (url.searchParams.get("matchId") || "").trim();
    if (!matchId) {
      rejectUpgrade(socket, 400, "matchId query parameter is required");
      return;
    }

    const parsedSince = parseSince(url.searchParams.get("since"));
    if (!parsedSince.ok) {
      rejectUpgrade(socket, 400, "since must be a non-negative integer");
      return;
    }

    try {
      const match = await findMatch(pool, matchId);
      if (!match) {
        rejectUpgrade(socket, 404, `Match not found: ${matchId}`);
        return;
      }
    } catch (err) {
      logger.error("WebSocket upgrade DB check failed", {
        matchId,
        error: err instanceof Error ? err.message : String(err)
      });
      rejectUpgrade(socket, 500, "Internal server error");
      return;
    }

    wss.handleUpgrade(req, socket, head, (ws) => {
      handleConnection(ws, matchId, parsedSince.value);
    });
  }

  server.on("upgrade", onUpgrade);

  const heartbeat = setInterval(() => {
    for (const set of clientsByMatch.values()) {
      for (const client of set) {
        if (!client.ws.isAlive) {
          removeClient(client);
          client.ws.terminate();
          continue;
        }
        client.ws.isAlive = false;
        client.ws.ping();
      }
    }
  }, heartbeatMs);
  if (typeof heartbeat.unref === "function") {
    heartbeat.unref();
  }

  return {
    broadcast,
    getClientCount(matchId) {
      if (matchId) return clientsByMatch.get(matchId)?.size ?? 0;
      let total = 0;
      for (const set of clientsByMatch.values()) total += set.size;
      return total;
    },
    close() {
      clearInterval(heartbeat);
      server.off("upgrade", onUpgrade);
      for (const set of clientsByMatch.values()) {
        for (const client of set) {
          client.ws.close(1001, "Server shutting down");
        }
      }
      clientsByMatch.clear();
      return new Promise((resolve) => wss.close(() => resolve()));
    }
  };
}

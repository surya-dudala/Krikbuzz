import http from "node:http";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { createCommentaryWorker } from "./ai/commentary.js";
import {
  createFallbackProvider,
  createGeminiProvider,
  createGroqProvider
} from "./ai/provider.js";
import { createApp } from "./app.js";
import { loadConfig } from "./config.js";
import { runMigrations } from "./db/migrate.js";
import { createPool } from "./db/pool.js";
import { seedDatabase } from "./db/seed.js";
import { logger } from "./logger.js";
import { getMatchById } from "./matches/repo.js";
import { createRealtimeHub } from "./realtime/hub.js";
import { startTicker } from "./sim/ticker.js";

const __dirname = path.dirname(fileURLToPath(import.meta.url));

async function main() {
  const config = loadConfig();

  await runMigrations(config.DATABASE_URL, { ssl: config.DB_SSL });
  const pool = createPool(config.DATABASE_URL, { ssl: config.DB_SSL });
  await seedDatabase(pool, config);

  // Lazy wrapper so /simulate, predictions, chat, commentary, and ticker share the same hub.
  let hub = null;
  const onBall = (ball) => {
    if (hub) hub.broadcast(ball.matchId, ball);
  };
  const onLeaderboard = (matchId, msg) => {
    if (hub) hub.broadcast(matchId, msg);
  };
  const onChat = (matchId, msg) => {
    if (hub) hub.broadcast(matchId, msg);
  };
  const onCommentary = (matchId, msg) => {
    if (hub) hub.broadcast(matchId, msg);
  };

  const geminiProvider = createGeminiProvider({
    apiKey: config.GEMINI_API_KEY,
    model: config.GEMINI_MODEL
  });
  const groqProvider = createGroqProvider({
    apiKey: config.GROQ_API_KEY,
    model: config.GROQ_MODEL
  });
  const llmProvider = createFallbackProvider([geminiProvider, groqProvider]);
  logger.info("LLM provider initialized", {
    chain: llmProvider ? llmProvider.name : "disabled",
    geminiModel: geminiProvider ? config.GEMINI_MODEL : null,
    groqModel: groqProvider ? config.GROQ_MODEL : null
  });

  const commentaryWorker = createCommentaryWorker({
    pool,
    llmProvider,
    onCommentary
  });

  const staticDir = path.resolve(__dirname, "../../web/dist");
  const app = createApp({ pool, config, staticDir, onBall, onLeaderboard, onChat, llmProvider });
  const server = http.createServer(app);
  hub = createRealtimeHub({ server, pool });

  // Warm the commentary cache for the current demo innings in the background (non-blocking).
  const initialDemo = await getMatchById(pool, "demo");
  if (initialDemo) {
    commentaryWorker
      .loadInningsCache(initialDemo.scriptIndex, initialDemo.innings)
      .then(() => commentaryWorker.ensureUpcoming(initialDemo))
      .catch(() => {});
  }

  const ticker = startTicker({
    pool,
    matchId: "demo",
    onBall,
    onLeaderboard,
    getCommentary: commentaryWorker.getCachedLine,
    onAfterCommit: (match) => commentaryWorker.ensureUpcoming(match)
  });

  server.listen(config.PORT, () => {
    logger.info("Server listening", { port: config.PORT, env: config.NODE_ENV });
  });

  const shutdown = (signal) => {
    logger.info("Shutting down", { signal });
    ticker.stop();
    hub.close().finally(() => {
      server.close(async () => {
        await pool.end();
        process.exit(0);
      });
    });
  };

  process.on("SIGINT", () => shutdown("SIGINT"));
  process.on("SIGTERM", () => shutdown("SIGTERM"));
}

main().catch((err) => {
  logger.error("Failed to start server", {
    error: err instanceof Error ? err.message : String(err)
  });
  process.exit(1);
});

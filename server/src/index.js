import http from "node:http";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { createGeminiProvider } from "./ai/provider.js";
import { createApp } from "./app.js";
import { loadConfig } from "./config.js";
import { runMigrations } from "./db/migrate.js";
import { createPool } from "./db/pool.js";
import { seedDatabase } from "./db/seed.js";
import { logger } from "./logger.js";
import { createRealtimeHub } from "./realtime/hub.js";
import { startTicker } from "./sim/ticker.js";

const __dirname = path.dirname(fileURLToPath(import.meta.url));

async function main() {
  const config = loadConfig();

  await runMigrations(config.DATABASE_URL, { ssl: config.DB_SSL });
  const pool = createPool(config.DATABASE_URL, { ssl: config.DB_SSL });
  await seedDatabase(pool, config);

  // Lazy wrapper so /simulate and the ticker share the same hub once the HTTP server exists.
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
  const llmProvider = createGeminiProvider({
    apiKey: config.GEMINI_API_KEY,
    model: config.GEMINI_MODEL
  });
  logger.info("LLM provider initialized", {
    enabled: Boolean(llmProvider),
    model: llmProvider ? config.GEMINI_MODEL : null
  });

  const staticDir = path.resolve(__dirname, "../../web/dist");
  const app = createApp({ pool, config, staticDir, onBall, onLeaderboard, onChat, llmProvider });
  const server = http.createServer(app);
  hub = createRealtimeHub({ server, pool });

  const ticker = startTicker({ pool, matchId: "demo", onBall, onLeaderboard });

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

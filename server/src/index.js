import http from "node:http";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { createApp } from "./app.js";
import { loadConfig } from "./config.js";
import { runMigrations } from "./db/migrate.js";
import { createPool } from "./db/pool.js";
import { seedDatabase } from "./db/seed.js";
import { logger } from "./logger.js";
import { startTicker } from "./sim/ticker.js";

const __dirname = path.dirname(fileURLToPath(import.meta.url));

async function main() {
  const config = loadConfig();

  await runMigrations(config.DATABASE_URL, { ssl: config.DB_SSL });
  const pool = createPool(config.DATABASE_URL, { ssl: config.DB_SSL });
  await seedDatabase(pool, config);

  const staticDir = path.resolve(__dirname, "../../web/dist");
  const app = createApp({ pool, config, staticDir });
  const server = http.createServer(app);

  const ticker = startTicker({ pool, matchId: "demo" });

  server.listen(config.PORT, () => {
    logger.info("Server listening", { port: config.PORT, env: config.NODE_ENV });
  });

  const shutdown = (signal) => {
    logger.info("Shutting down", { signal });
    ticker.stop();
    server.close(async () => {
      await pool.end();
      process.exit(0);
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

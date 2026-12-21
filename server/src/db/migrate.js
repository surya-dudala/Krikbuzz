import fs from "node:fs/promises";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { loadConfig } from "../config.js";
import { logger } from "../logger.js";
import { createPool } from "./pool.js";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const migrationsDir = path.resolve(__dirname, "../../migrations");

export async function runMigrations(databaseUrl, { ssl = false } = {}) {
  // Enable multipleStatements only on this short-lived pool for SQL migration files.
  const migrationPool = createPool(databaseUrl, { multipleStatements: true, ssl });
  try {
    await migrationPool.query(`
      CREATE TABLE IF NOT EXISTS schema_migrations (
        filename   VARCHAR(255) NOT NULL,
        applied_at DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
        PRIMARY KEY (filename)
      ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;
    `);

    const [rows] = await migrationPool.query("SELECT filename FROM schema_migrations");
    const applied = new Set(rows.map((r) => r.filename));

    const files = (await fs.readdir(migrationsDir))
      .filter((f) => f.endsWith(".sql"))
      .sort();

    const executed = [];
    for (const file of files) {
      if (applied.has(file)) continue;
      const sql = await fs.readFile(path.join(migrationsDir, file), "utf8");
      await migrationPool.query(sql);
      await migrationPool.execute(
        "INSERT INTO schema_migrations (filename) VALUES (?)",
        [file]
      );
      executed.push(file);
      logger.info("Applied migration", { file });
    }
    return executed;
  } finally {
    await migrationPool.end();
  }
}

const isDirectRun =
  process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url);

if (isDirectRun) {
  const config = loadConfig();
  runMigrations(config.DATABASE_URL, { ssl: config.DB_SSL })
    .then((executed) => {
      logger.info("Migrations complete", { count: executed.length });
    })
    .catch((err) => {
      logger.error("Migration failed", {
        error: err instanceof Error ? err.message : String(err)
      });
      process.exit(1);
    });
}

import dotenv from "dotenv";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { runMigrations } from "../src/db/migrate.js";
import { createPool } from "../src/db/pool.js";
import { seedDatabase } from "../src/db/seed.js";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
dotenv.config({ path: path.resolve(__dirname, "../../.env") });

export function getTestConfig() {
  const testDbUrl = process.env.TEST_DATABASE_URL;
  if (!testDbUrl) {
    throw new Error(
      "TEST_DATABASE_URL is required to run tests against a real MySQL 8 test database."
    );
  }

  return {
    NODE_ENV: "test",
    PORT: 0,
    DATABASE_URL: testDbUrl,
    DB_SSL: false,
    JWT_SECRET: "test-jwt-secret-must-be-at-least-16-chars",
    JWT_EXPIRES_IN: "1h",
    ADMIN_EMAIL: "admin@test.krikbuzz.local",
    ADMIN_PASSWORD: "AdminTestPassword123!",
    ADMIN_NAME: "Test Admin",
    GEMINI_API_KEY: "",
    GEMINI_MODEL: "gemini-2.0-flash"
  };
}

export async function setupTestDb() {
  const config = getTestConfig();
  await runMigrations(config.DATABASE_URL);
  const pool = createPool(config.DATABASE_URL);
  await resetTestDb(pool, config);
  return { pool, config };
}

export async function resetTestDb(pool, config) {
  await pool.query("DELETE FROM chat_messages");
  await pool.query("DELETE FROM predictions");
  await pool.query("DELETE FROM balls");
  await pool.query("DELETE FROM users");
  await pool.query("DELETE FROM matches");
  await seedDatabase(pool, config);
}

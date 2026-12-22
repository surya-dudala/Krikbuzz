import path from "node:path";
import { fileURLToPath } from "node:url";
import { hashPassword, verifyPassword } from "../auth/service.js";
import { loadConfig } from "../config.js";
import { logger } from "../logger.js";
import { createPool } from "./pool.js";

export async function seedDatabase(pool, config) {
  // Seed the always-live demo match if not already present.
  await pool.execute(
    `INSERT IGNORE INTO matches (id, title, team_a, team_b, status, script_index, cycle, innings, delivery_index, current_seq)
     VALUES (?, ?, ?, ?, 'live', 0, 1, 1, 0, 0)`,
    ["demo", "Coastal Royals vs Deccan Strikers", "Coastal Royals", "Deccan Strikers"]
  );

  const normalizedEmail = config.ADMIN_EMAIL.trim().toLowerCase();
  const adminName = config.ADMIN_NAME.trim();

  const [existingRows] = await pool.execute(
    "SELECT id, password_hash, name, role FROM users WHERE email = ? LIMIT 1",
    [normalizedEmail]
  );

  if (existingRows.length === 0) {
    const passwordHash = await hashPassword(config.ADMIN_PASSWORD);
    await pool.execute(
      `INSERT INTO users (email, password_hash, name, role)
       VALUES (?, ?, ?, 'admin')`,
      [normalizedEmail, passwordHash, adminName]
    );
    logger.info("Seeded admin user", { email: normalizedEmail });
    return;
  }

  // Promote an existing fan or sync name/password if ADMIN_PASSWORD changed.
  const existing = existingRows[0];
  const passwordMatches = await verifyPassword(config.ADMIN_PASSWORD, existing.password_hash);
  if (existing.role !== "admin" || existing.name !== adminName || !passwordMatches) {
    const newHash = passwordMatches ? existing.password_hash : await hashPassword(config.ADMIN_PASSWORD);
    await pool.execute(
      `UPDATE users
       SET password_hash = ?, name = ?, role = 'admin'
       WHERE id = ?`,
      [newHash, adminName, existing.id]
    );
    logger.info("Synced admin user", {
      email: normalizedEmail,
      promoted: existing.role !== "admin",
      passwordUpdated: !passwordMatches
    });
  }
}

const isDirectRun =
  process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url);

if (isDirectRun) {
  const config = loadConfig();
  const pool = createPool(config.DATABASE_URL, { ssl: config.DB_SSL });
  seedDatabase(pool, config)
    .then(() => {
      logger.info("Seed complete");
    })
    .catch((err) => {
      logger.error("Seed failed", {
        error: err instanceof Error ? err.message : String(err)
      });
      process.exitCode = 1;
    })
    .finally(() => pool.end());
}

import { hashPassword } from "../auth/service.js";
import { logger } from "../logger.js";

export async function seedDatabase(pool, config) {
  // Seed the always-live demo match if not already present.
  await pool.execute(
    `INSERT IGNORE INTO matches (id, title, team_a, team_b, status, script_index, cycle, innings, delivery_index, current_seq)
     VALUES (?, ?, ?, ?, 'live', 0, 1, 1, 0, 0)`,
    ["demo", "Coastal Royals vs Deccan Strikers", "Coastal Royals", "Deccan Strikers"]
  );

  // Seed admin account from environment variables without overwriting an existing user.
  const normalizedEmail = config.ADMIN_EMAIL.trim().toLowerCase();
  const passwordHash = await hashPassword(config.ADMIN_PASSWORD);
  const [result] = await pool.execute(
    `INSERT IGNORE INTO users (email, password_hash, name, role)
     VALUES (?, ?, ?, 'admin')`,
    [normalizedEmail, passwordHash, config.ADMIN_NAME.trim()]
  );

  if (result.affectedRows > 0) {
    logger.info("Seeded admin user", { email: normalizedEmail });
  }
}

import { hashPassword, verifyPassword } from "../auth/service.js";
import { logger } from "../logger.js";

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

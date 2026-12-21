import bcrypt from "bcrypt";
import jwt from "jsonwebtoken";

const BCRYPT_ROUNDS = 10;

export function normalizeEmail(email) {
  return email.trim().toLowerCase();
}

export async function hashPassword(password) {
  return bcrypt.hash(password, BCRYPT_ROUNDS);
}

export async function verifyPassword(password, hash) {
  return bcrypt.compare(password, hash);
}

export function signToken(user, config) {
  return jwt.sign(
    { sub: String(user.id), email: user.email },
    config.JWT_SECRET,
    { expiresIn: config.JWT_EXPIRES_IN }
  );
}

export function verifyToken(token, config) {
  const decoded = jwt.verify(token, config.JWT_SECRET);
  if (!decoded || typeof decoded === "string" || !decoded.sub || typeof decoded.email !== "string") {
    throw new Error("Invalid token payload");
  }
  return { sub: String(decoded.sub), email: decoded.email };
}

function toPublicUser(row) {
  return {
    id: Number(row.id),
    email: row.email,
    name: row.name,
    role: row.role,
    createdAt: row.created_at instanceof Date ? row.created_at.toISOString() : String(row.created_at)
  };
}

export async function createFanUser(pool, input) {
  const email = normalizeEmail(input.email);
  const passwordHash = await hashPassword(input.password);
  const name = input.name.trim();

  // Signup always forces role = 'fan' regardless of client input.
  const [result] = await pool.execute(
    `INSERT INTO users (email, password_hash, name, role)
     VALUES (?, ?, ?, 'fan')`,
    [email, passwordHash, name]
  );

  const user = await findUserById(pool, result.insertId);
  if (!user) {
    throw new Error("Failed to load newly created user");
  }
  return user;
}

export async function findUserByEmailWithPassword(pool, email) {
  const [rows] = await pool.execute(
    `SELECT id, email, password_hash, name, role, created_at
     FROM users
     WHERE email = ?
     LIMIT 1`,
    [normalizeEmail(email)]
  );
  const row = rows[0];
  if (!row) return null;
  return { user: toPublicUser(row), passwordHash: row.password_hash };
}

export async function findUserById(pool, id) {
  const [rows] = await pool.execute(
    `SELECT id, email, password_hash, name, role, created_at
     FROM users
     WHERE id = ?
     LIMIT 1`,
    [id]
  );
  const row = rows[0];
  return row ? toPublicUser(row) : null;
}

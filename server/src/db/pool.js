import mysql from "mysql2/promise";

export function createPool(databaseUrl, { multipleStatements = false, ssl = false } = {}) {
  return mysql.createPool({
    uri: databaseUrl,
    waitForConnections: true,
    connectionLimit: 10,
    queueLimit: 0,
    multipleStatements,
    timezone: "Z",
    ...(ssl ? { ssl: { minVersion: "TLSv1.2", rejectUnauthorized: true } } : {})
  });
}

export async function withTransaction(pool, fn) {
  const conn = await pool.getConnection();
  try {
    await conn.beginTransaction();
    const result = await fn(conn);
    await conn.commit();
    return result;
  } catch (err) {
    await conn.rollback();
    throw err;
  } finally {
    conn.release();
  }
}

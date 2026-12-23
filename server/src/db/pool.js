import mysql from "mysql2/promise";

function isLocalHost(databaseUrl) {
  try {
    const host = new URL(databaseUrl).hostname;
    return host === "127.0.0.1" || host === "localhost";
  } catch {
    return false;
  }
}

export function createPool(databaseUrl, { multipleStatements = false, ssl = false } = {}) {
  return mysql.createPool({
    uri: databaseUrl,
    waitForConnections: true,
    connectionLimit: 10,
    queueLimit: 0,
    multipleStatements,
    timezone: "Z",
    ...(ssl
      ? { ssl: { minVersion: "TLSv1.2", rejectUnauthorized: true } }
      : isLocalHost(databaseUrl)
        ? { allowPublicKeyRetrieval: true }
        : {})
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

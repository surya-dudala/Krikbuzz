import { withTransaction } from "../db/pool.js";
import { AppError } from "../errors.js";
import { getMatchById } from "../matches/repo.js";
import { scorePrediction } from "./scoring.js";

function mapPredictionRow(row) {
  return {
    id: Number(row.id),
    userId: Number(row.user_id),
    matchId: row.match_id,
    cycle: Number(row.cycle),
    innings: Number(row.innings),
    over: Number(row.over_num),
    bucket: row.bucket,
    actualRuns: row.actual_runs === null ? null : Number(row.actual_runs),
    points: row.points === null ? null : Number(row.points),
    status: row.status,
    createdAt: row.created_at instanceof Date ? row.created_at.toISOString() : String(row.created_at),
    scoredAt: row.scored_at
      ? row.scored_at instanceof Date
        ? row.scored_at.toISOString()
        : String(row.scored_at)
      : null
  };
}

export async function placePrediction(pool, { userId, matchId, innings, over, bucket }) {
  return withTransaction(pool, async (conn) => {
    // Same row lock as advanceMatch so lock checks and inserts never race with the ticker.
    const [matchRows] = await conn.execute(
      `SELECT id, cycle, innings
       FROM matches
       WHERE id = ?
       FOR UPDATE`,
      [matchId]
    );
    const match = matchRows[0];
    if (!match) {
      throw new AppError(404, `Match not found: ${matchId}`);
    }

    const currentCycle = Number(match.cycle);
    const currentInnings = Number(match.innings);

    if (innings < currentInnings) {
      throw new AppError(409, `Innings ${innings} has already ended and is locked`);
    }

    if (innings === currentInnings) {
      const [startedRows] = await conn.execute(
        `SELECT 1 AS started
         FROM balls
         WHERE match_id = ? AND cycle = ? AND innings = ? AND over_num = ?
         LIMIT 1`,
        [matchId, currentCycle, innings, over]
      );
      if (startedRows.length > 0) {
        throw new AppError(409, `Over ${over} has already started and is locked`);
      }
    }

    // UNIQUE(user_id, match_id, cycle, innings, over_num) rejects parallel double submits with 409.
    const [result] = await conn.execute(
      `INSERT INTO predictions (user_id, match_id, cycle, innings, over_num, bucket, status)
       VALUES (?, ?, ?, ?, ?, ?, 'pending')`,
      [userId, matchId, currentCycle, innings, over, bucket]
    );

    const [createdRows] = await conn.execute(
      `SELECT id, user_id, match_id, cycle, innings, over_num, bucket, actual_runs, points, status, created_at, scored_at
       FROM predictions
       WHERE id = ?
       LIMIT 1`,
      [result.insertId]
    );

    return mapPredictionRow(createdRows[0]);
  });
}

// Idempotently scores completed overs and voids overs that were never bowled when an innings ends.
export async function scoreCompletedOvers(pool, matchId, { onLeaderboard } = {}) {
  const scoredCount = await withTransaction(pool, async (conn) => {
    const [matchRows] = await conn.execute(
      `SELECT cycle, innings FROM matches WHERE id = ? FOR UPDATE`,
      [matchId]
    );
    const match = matchRows[0];
    if (!match) return 0;

    const currentCycle = Number(match.cycle);
    const currentInnings = Number(match.innings);

    const [pending] = await conn.execute(
      `SELECT id, cycle, innings, over_num, bucket
       FROM predictions
       WHERE match_id = ? AND status = 'pending' AND points IS NULL`,
      [matchId]
    );
    if (pending.length === 0) return 0;

    // Cache over stats within this scoring pass so multiple users on the same over run 1 query.
    const statsCache = new Map();
    let updated = 0;

    for (const row of pending) {
      const cycle = Number(row.cycle);
      const innings = Number(row.innings);
      const overNum = Number(row.over_num);
      const key = `${cycle}:${innings}:${overNum}`;

      let stats = statsCache.get(key);
      if (!stats) {
        const [statRows] = await conn.execute(
          `SELECT COUNT(*) AS deliveries,
                  COALESCE(SUM(CASE WHEN is_legal = 1 THEN 1 ELSE 0 END), 0) AS legal_balls,
                  COALESCE(SUM(total_runs), 0) AS total_runs
           FROM balls
           WHERE match_id = ? AND cycle = ? AND innings = ? AND over_num = ?`,
          [matchId, cycle, innings, overNum]
        );
        stats = {
          deliveries: Number(statRows[0].deliveries),
          legalBalls: Number(statRows[0].legal_balls),
          totalRuns: Number(statRows[0].total_runs)
        };
        statsCache.set(key, stats);
      }

      const inningsEnded =
        cycle < currentCycle || (cycle === currentCycle && innings < currentInnings);

      if (stats.legalBalls >= 6 || (inningsEnded && stats.deliveries > 0)) {
        const pts = scorePrediction(row.bucket, stats.totalRuns);
        const [res] = await conn.execute(
          `UPDATE predictions
           SET actual_runs = ?, points = ?, status = 'scored', scored_at = UTC_TIMESTAMP(3)
           WHERE id = ? AND status = 'pending' AND points IS NULL`,
          [stats.totalRuns, pts, row.id]
        );
        updated += res.affectedRows ?? 0;
      } else if (inningsEnded && stats.deliveries === 0) {
        const [res] = await conn.execute(
          `UPDATE predictions
           SET status = 'void', scored_at = UTC_TIMESTAMP(3)
           WHERE id = ? AND status = 'pending' AND points IS NULL`,
          [row.id]
        );
        updated += res.affectedRows ?? 0;
      }
    }

    return updated;
  });

  if (scoredCount > 0 && onLeaderboard) {
    const leaderboard = await getLeaderboard(pool, matchId);
    onLeaderboard(matchId, { type: "leaderboard", matchId, leaderboard });
  }

  return scoredCount;
}

export async function getLeaderboard(pool, matchId) {
  const [rows] = await pool.execute(
    `SELECT u.id AS user_id,
            u.name AS user_name,
            COALESCE(SUM(p.points), 0) AS total_points,
            SUM(CASE WHEN p.points = 10 THEN 1 ELSE 0 END) AS exact_hits,
            COUNT(p.id) AS scored_count,
            MIN(p.created_at) AS earliest_created_at
     FROM predictions p
     INNER JOIN users u ON u.id = p.user_id
     WHERE p.match_id = ? AND p.status = 'scored' AND p.points IS NOT NULL
     GROUP BY u.id, u.name
     ORDER BY total_points DESC, exact_hits DESC, earliest_created_at ASC, u.id ASC
     LIMIT 100`,
    [matchId]
  );

  return rows.map((row, idx) => ({
    rank: idx + 1,
    userId: Number(row.user_id),
    name: row.user_name,
    points: Number(row.total_points),
    exactHits: Number(row.exact_hits),
    predictions: Number(row.scored_count)
  }));
}

export async function getNextOpenOver(pool, match) {
  const [rows] = await pool.execute(
    `SELECT DISTINCT over_num
     FROM balls
     WHERE match_id = ? AND cycle = ? AND innings = ?`,
    [match.id, match.cycle, match.innings]
  );
  const started = new Set(rows.map((r) => Number(r.over_num)));

  for (let o = 1; o <= 20; o += 1) {
    if (!started.has(o)) {
      return { innings: match.innings, over: o, cycle: match.cycle };
    }
  }
  if (match.innings === 1) {
    return { innings: 2, over: 1, cycle: match.cycle };
  }
  return null;
}

export async function getUserPredictions(pool, matchId, userId) {
  const match = await getMatchById(pool, matchId);
  if (!match) {
    throw new AppError(404, `Match not found: ${matchId}`);
  }

  const nextOpenOver = await getNextOpenOver(pool, match);
  const [rows] = await pool.execute(
    `SELECT id, user_id, match_id, cycle, innings, over_num, bucket, actual_runs, points, status, created_at, scored_at
     FROM predictions
     WHERE match_id = ? AND user_id = ?
     ORDER BY created_at DESC
     LIMIT 50`,
    [matchId, userId]
  );

  return {
    cycle: match.cycle,
    currentInnings: match.innings,
    nextOpenOver,
    predictions: rows.map(mapPredictionRow)
  };
}

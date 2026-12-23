export const BALL_RETENTION_HOURS = 6;

export function mapMatchRow(row) {
  return {
    id: row.id,
    title: row.title,
    teamA: row.team_a,
    teamB: row.team_b,
    status: row.status,
    scriptIndex: Number(row.script_index),
    cycle: Number(row.cycle),
    innings: Number(row.innings),
    deliveryIndex: Number(row.delivery_index),
    currentSeq: Number(row.current_seq),
    updatedAt: row.updated_at instanceof Date ? row.updated_at.toISOString() : String(row.updated_at)
  };
}

export function mapBallRow(row) {
  return {
    type: "ball",
    matchId: row.match_id,
    seq: Number(row.seq),
    cycle: Number(row.cycle),
    innings: Number(row.innings),
    over: Number(row.over_num),
    ballInOver: Number(row.ball_in_over),
    deliveryIndex: Number(row.delivery_index),
    isLegal: Boolean(row.is_legal),
    batsman: row.batsman,
    nonStriker: row.non_striker,
    bowler: row.bowler,
    battingTeam: row.batting_team,
    bowlingTeam: row.bowling_team,
    runsBat: Number(row.runs_bat),
    runsExtra: Number(row.runs_extra),
    extraType: row.extra_type || null,
    totalRuns: Number(row.total_runs),
    isWicket: Boolean(row.is_wicket),
    wicketType: row.wicket_type || null,
    dismissedBatsman: row.dismissed_batsman || null,
    commentary: row.commentary,
    commentarySource: row.commentary_source,
    createdAt: row.created_at instanceof Date ? row.created_at.toISOString() : String(row.created_at)
  };
}

export async function listMatches(pool) {
  const [rows] = await pool.query(
    `SELECT id, title, team_a, team_b, status, script_index, cycle, innings, delivery_index, current_seq, updated_at
     FROM matches
     ORDER BY id ASC`
  );
  return rows.map(mapMatchRow);
}

export async function getMatchById(pool, matchId) {
  const [rows] = await pool.execute(
    `SELECT id, title, team_a, team_b, status, script_index, cycle, innings, delivery_index, current_seq, updated_at
     FROM matches
     WHERE id = ?
     LIMIT 1`,
    [matchId]
  );
  return rows[0] ? mapMatchRow(rows[0]) : null;
}

export async function getBallsSince(pool, matchId, sinceSeq = 0) {
  const [rows] = await pool.execute(
    `SELECT match_id, seq, cycle, innings, over_num, ball_in_over, delivery_index, is_legal,
            batsman, non_striker, bowler, batting_team, bowling_team,
            runs_bat, runs_extra, extra_type, total_runs,
            is_wicket, wicket_type, dismissed_batsman,
            commentary, commentary_source, created_at
     FROM balls
     WHERE match_id = ? AND seq > ?
     ORDER BY seq ASC`,
    [matchId, sinceSeq]
  );
  return rows.map(mapBallRow);
}

export async function getCycleBalls(pool, matchId, cycle) {
  const [rows] = await pool.execute(
    `SELECT match_id, seq, cycle, innings, over_num, ball_in_over, delivery_index, is_legal,
            batsman, non_striker, bowler, batting_team, bowling_team,
            runs_bat, runs_extra, extra_type, total_runs,
            is_wicket, wicket_type, dismissed_batsman,
            commentary, commentary_source, created_at
     FROM balls
     WHERE match_id = ? AND cycle = ?
     ORDER BY seq ASC`,
    [matchId, cycle]
  );
  return rows.map(mapBallRow);
}

// Retain the last 6 hours of demo balls. Never prune users or predictions.
export async function pruneOldBalls(pool, matchId, hours = BALL_RETENTION_HOURS) {
  const [result] = await pool.execute(
    `DELETE FROM balls
     WHERE match_id = ? AND created_at < DATE_SUB(UTC_TIMESTAMP(3), INTERVAL ? HOUR)`,
    [matchId, hours]
  );
  return result.affectedRows ?? 0;
}

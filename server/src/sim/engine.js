import { withTransaction } from "../db/pool.js";
import { AppError } from "../errors.js";
import { mapMatchRow } from "../matches/repo.js";
import { scoreCompletedOvers } from "../predictions/service.js";
import { SCRIPT_COUNT, getScript } from "./scripts.js";

// Simple in-process promise queue per matchId so ticker ticks and /simulate never overlap.
const matchLocks = new Map();

function runExclusive(matchId, task) {
  const prev = matchLocks.get(matchId) || Promise.resolve();
  const next = prev.then(task, task);
  // Keep the lock chain fulfilled so a rejected task never causes an unhandled rejection
  // or blocks later calls for the same matchId.
  const tail = next.catch(() => {});
  matchLocks.set(matchId, tail);
  tail.then(() => {
    if (matchLocks.get(matchId) === tail) {
      matchLocks.delete(matchId);
    }
  });
  return next;
}

// Advance the match by `count` scripted deliveries inside one DB transaction.
// `seq` is generated in our code (current_seq + 1) under SELECT ... FOR UPDATE
// so it stays strictly increasing and gap-free even when DB AUTO_INCREMENT has gaps.
export async function advanceMatch(
  pool,
  matchId,
  count = 1,
  { onBall, onLeaderboard, getCommentary, onAfterCommit } = {}
) {
  return runExclusive(matchId, async () => {
    const result = await withTransaction(pool, async (conn) => {
      const [rows] = await conn.execute(
        `SELECT id, title, team_a, team_b, status, script_index, cycle, innings, delivery_index, current_seq, updated_at
         FROM matches
         WHERE id = ?
         FOR UPDATE`,
        [matchId]
      );

      const matchRow = rows[0];
      if (!matchRow) {
        throw new AppError(404, `Match not found: ${matchId}`);
      }

      let scriptIndex = Number(matchRow.script_index);
      let cycle = Number(matchRow.cycle);
      let innings = Number(matchRow.innings);
      let deliveryIndex = Number(matchRow.delivery_index);
      let currentSeq = Number(matchRow.current_seq);

      const insertedBalls = [];

      for (let i = 0; i < count; i += 1) {
        let script = getScript(scriptIndex);
        let innDeliveries = script.innings[innings];

        // Wrap cleanly into next innings or next cycle/script with zero pause.
        if (deliveryIndex >= innDeliveries.length) {
          if (innings === 1) {
            innings = 2;
            deliveryIndex = 0;
          } else {
            cycle += 1;
            scriptIndex = (scriptIndex + 1) % SCRIPT_COUNT;
            innings = 1;
            deliveryIndex = 0;
            script = getScript(scriptIndex);
          }
          innDeliveries = script.innings[innings];
        }

        const scripted = innDeliveries[deliveryIndex];
        const cachedAi = getCommentary ? getCommentary(scriptIndex, innings, deliveryIndex) : null;
        const commentary = cachedAi || scripted.commentary;
        const commentarySource = cachedAi ? "ai" : scripted.commentarySource;
        currentSeq += 1;

        const now = new Date();
        await conn.execute(
          `INSERT INTO balls (
             match_id, seq, cycle, innings, over_num, ball_in_over, delivery_index,
             is_legal, batsman, non_striker, bowler, batting_team, bowling_team,
             runs_bat, runs_extra, extra_type, total_runs,
             is_wicket, wicket_type, dismissed_batsman,
             commentary, commentary_source, created_at
           ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
          [
            matchId,
            currentSeq,
            cycle,
            innings,
            scripted.over,
            scripted.ballInOver,
            deliveryIndex,
            scripted.isLegal ? 1 : 0,
            scripted.batsman,
            scripted.nonStriker,
            scripted.bowler,
            scripted.battingTeam,
            scripted.bowlingTeam,
            scripted.runsBat,
            scripted.runsExtra,
            scripted.extraType,
            scripted.totalRuns,
            scripted.isWicket ? 1 : 0,
            scripted.wicketType,
            scripted.dismissedBatsman,
            commentary,
            commentarySource,
            now
          ]
        );

        insertedBalls.push({
          type: "ball",
          matchId,
          seq: currentSeq,
          cycle,
          innings,
          over: scripted.over,
          ballInOver: scripted.ballInOver,
          deliveryIndex,
          isLegal: scripted.isLegal,
          batsman: scripted.batsman,
          nonStriker: scripted.nonStriker,
          bowler: scripted.bowler,
          battingTeam: scripted.battingTeam,
          bowlingTeam: scripted.bowlingTeam,
          runsBat: scripted.runsBat,
          runsExtra: scripted.runsExtra,
          extraType: scripted.extraType,
          totalRuns: scripted.totalRuns,
          isWicket: scripted.isWicket,
          wicketType: scripted.wicketType,
          dismissedBatsman: scripted.dismissedBatsman,
          commentary,
          commentarySource,
          createdAt: now.toISOString()
        });

        deliveryIndex += 1;

        // If this was the last ball of the innings/match, advance pointer right away
        // so match state reflects what comes next.
        if (deliveryIndex >= innDeliveries.length) {
          if (innings === 1) {
            innings = 2;
            deliveryIndex = 0;
          } else {
            cycle += 1;
            scriptIndex = (scriptIndex + 1) % SCRIPT_COUNT;
            innings = 1;
            deliveryIndex = 0;
          }
        }
      }

      await conn.execute(
        `UPDATE matches
         SET script_index = ?, cycle = ?, innings = ?, delivery_index = ?, current_seq = ?
         WHERE id = ?`,
        [scriptIndex, cycle, innings, deliveryIndex, currentSeq, matchId]
      );

      const updatedMatch = mapMatchRow({
        ...matchRow,
        script_index: scriptIndex,
        cycle,
        innings,
        delivery_index: deliveryIndex,
        current_seq: currentSeq,
        updated_at: new Date()
      });

      return { balls: insertedBalls, match: updatedMatch };
    });

    // Order of work: build -> INSERT -> COMMIT -> broadcast.
    if (onBall) {
      for (const ball of result.balls) {
        onBall(ball);
      }
    }

    // Idempotently score any overs/innings completed by these deliveries.
    await scoreCompletedOvers(pool, matchId, { onLeaderboard });

    if (onAfterCommit) {
      onAfterCommit(result.match);
    }

    return result;
  });
}

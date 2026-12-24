import { logger } from "../logger.js";
import { BALL_RETENTION_HOURS, pruneOldBalls } from "../matches/repo.js";
import { advanceMatch } from "./engine.js";

export const DEFAULT_TICK_MS = 2500;
const PRUNE_EVERY_MS = 5 * 60 * 1000;

// Chained setTimeout guarantees only one tick runs at a time (no overlapping ticks).
export function startTicker({
  pool,
  matchId = "demo",
  intervalMs = DEFAULT_TICK_MS,
  pruneIntervalMs = PRUNE_EVERY_MS,
  onBall,
  onLeaderboard,
  getCommentary,
  onAfterCommit
}) {
  let stopped = false;
  let timer = null;
  let lastPruneAt = 0;

  async function tick() {
    if (stopped) return;

    const start = Date.now();
    try {
      await advanceMatch(pool, matchId, 1, {
        onBall,
        onLeaderboard,
        getCommentary,
        onAfterCommit
      });

      if (Date.now() - lastPruneAt >= pruneIntervalMs) {
        const deleted = await pruneOldBalls(pool, matchId, BALL_RETENTION_HOURS);
        lastPruneAt = Date.now();
        if (deleted > 0) {
          logger.info("Pruned old balls", { matchId, deleted, retentionHours: BALL_RETENTION_HOURS });
        }
      }
    } catch (err) {
      logger.error("Ticker tick failed", {
        matchId,
        error: err instanceof Error ? err.message : String(err)
      });
    }

    if (stopped) return;
    const elapsed = Date.now() - start;
    const delay = Math.max(0, intervalMs - elapsed);
    timer = setTimeout(tick, delay);
  }

  timer = setTimeout(tick, intervalMs);
  logger.info("Match ticker started", { matchId, intervalMs });

  return {
    stop() {
      stopped = true;
      if (timer) {
        clearTimeout(timer);
        timer = null;
      }
    }
  };
}

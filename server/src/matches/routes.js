import { Router } from "express";
import { z } from "zod";
import { createRequireAuth, requireRole } from "../auth/middleware.js";
import { AppError } from "../errors.js";
import { advanceMatch } from "../sim/engine.js";
import { getBallsSince, getCycleBalls, getMatchById, listMatches } from "./repo.js";
import { computeScorecard } from "./scorecard.js";

const simulateSchema = z.object({
  count: z.coerce.number().int().min(1).max(36).default(1)
});

const sinceSchema = z.object({
  since: z.coerce.number().int().min(0).default(0)
});

export function createMatchesRouter(pool, config, { onBall, onLeaderboard } = {}) {
  const router = Router();
  const requireAuth = createRequireAuth(pool, config);

  router.get("/", async (_req, res, next) => {
    try {
      const matches = await listMatches(pool);
      res.json({ matches });
    } catch (err) {
      next(err);
    }
  });

  router.get("/:id/balls", async (req, res, next) => {
    try {
      const match = await getMatchById(pool, req.params.id);
      if (!match) {
        throw new AppError(404, `Match not found: ${req.params.id}`);
      }
      const { since } = sinceSchema.parse(req.query);
      const balls = await getBallsSince(pool, match.id, since);
      res.json({ balls });
    } catch (err) {
      next(err);
    }
  });

  router.get("/:id/scorecard", async (req, res, next) => {
    try {
      const match = await getMatchById(pool, req.params.id);
      if (!match) {
        throw new AppError(404, `Match not found: ${req.params.id}`);
      }
      const balls = await getCycleBalls(pool, match.id, match.cycle);
      res.json({ match, scorecard: computeScorecard(balls) });
    } catch (err) {
      next(err);
    }
  });

  router.post("/:id/simulate", requireAuth, requireRole("admin"), async (req, res, next) => {
    try {
      const body = req.body ?? {};
      const { count } = simulateSchema.parse(body);
      const result = await advanceMatch(pool, req.params.id, count, { onBall, onLeaderboard });
      res.status(200).json(result);
    } catch (err) {
      next(err);
    }
  });

  return router;
}

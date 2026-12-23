import { Router } from "express";
import { z } from "zod";
import { createRequireAuth } from "../auth/middleware.js";
import { AppError } from "../errors.js";
import { getMatchById } from "../matches/repo.js";
import {
  getLeaderboard,
  getUserPredictions,
  placePrediction
} from "./service.js";

const predictionSchema = z.object({
  innings: z.coerce.number().int().min(1).max(2),
  over: z.coerce.number().int().min(1).max(20),
  bucket: z.enum(["0-5", "6-10", "11+"])
});

export function createPredictionsRouter(pool, config) {
  const router = Router();
  const requireAuth = createRequireAuth(pool, config);

  router.post("/:id/predictions", requireAuth, async (req, res, next) => {
    try {
      const input = predictionSchema.parse(req.body);
      const prediction = await placePrediction(pool, {
        userId: req.user.id,
        matchId: req.params.id,
        innings: input.innings,
        over: input.over,
        bucket: input.bucket
      });
      res.status(201).json({ prediction });
    } catch (err) {
      next(err);
    }
  });

  router.get("/:id/predictions/me", requireAuth, async (req, res, next) => {
    try {
      const data = await getUserPredictions(pool, req.params.id, req.user.id);
      res.json(data);
    } catch (err) {
      next(err);
    }
  });

  router.get("/:id/leaderboard", async (req, res, next) => {
    try {
      const match = await getMatchById(pool, req.params.id);
      if (!match) {
        throw new AppError(404, `Match not found: ${req.params.id}`);
      }
      const leaderboard = await getLeaderboard(pool, match.id);
      res.json({ matchId: match.id, leaderboard });
    } catch (err) {
      next(err);
    }
  });

  return router;
}

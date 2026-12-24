import { Router } from "express";
import { z } from "zod";
import { createRequireAuth } from "../auth/middleware.js";
import { AppError } from "../errors.js";
import { getMatchById } from "../matches/repo.js";
import { moderateMessage } from "./moderation.js";
import { createSlidingWindowLimiter } from "./rateLimit.js";

const chatSchema = z.object({
  text: z
    .string({ required_error: "text is required" })
    .trim()
    .min(1, "Message cannot be empty")
    .max(300, "Message must be 300 characters or fewer")
});

const CHAT_MAX_REQUESTS = 5;
const CHAT_WINDOW_MS = 10_000;
const CHAT_HISTORY_LIMIT = 50;

function mapChatRow(row) {
  return {
    type: "chat",
    id: Number(row.id),
    matchId: row.match_id,
    userId: Number(row.user_id),
    userName: row.user_name,
    text: row.text,
    createdAt: row.created_at instanceof Date ? row.created_at.toISOString() : String(row.created_at)
  };
}

export function createChatRouter(pool, config, { llmProvider = null, onChat } = {}) {
  const router = Router();
  const requireAuth = createRequireAuth(pool, config);
  const limiter = createSlidingWindowLimiter({
    maxRequests: CHAT_MAX_REQUESTS,
    windowMs: CHAT_WINDOW_MS
  });

  // Public: load latest 50 accepted messages in ascending chronological order.
  router.get("/:id/chat", async (req, res, next) => {
    try {
      const match = await getMatchById(pool, req.params.id);
      if (!match) {
        throw new AppError(404, `Match not found: ${req.params.id}`);
      }

      // TiDB / mysql2 prepared statements reject bound `LIMIT ?`; validate integer range and inline it
      // while keeping all user input (`match.id`) parameterised.
      const safeLimit = Number.isInteger(CHAT_HISTORY_LIMIT) && CHAT_HISTORY_LIMIT > 0 && CHAT_HISTORY_LIMIT <= 200
        ? CHAT_HISTORY_LIMIT
        : 50;

      const [rows] = await pool.execute(
        `SELECT id, match_id, user_id, user_name, text, created_at
         FROM chat_messages
         WHERE match_id = ?
         ORDER BY created_at DESC, id DESC
         LIMIT ${safeLimit}`,
        [match.id]
      );

      res.json({ messages: rows.reverse().map(mapChatRow) });
    } catch (err) {
      next(err);
    }
  });

  // Authenticated: rate limit -> validate -> moderate -> store -> broadcast.
  router.post("/:id/chat", requireAuth, async (req, res, next) => {
    try {
      const match = await getMatchById(pool, req.params.id);
      if (!match) {
        throw new AppError(404, `Match not found: ${req.params.id}`);
      }

      // Synchronous check-and-record BEFORE any await so parallel requests cannot bypass 5/10s,
      // and blocked (422) messages still count toward the window.
      const limit = limiter.consume(req.user.id);
      if (!limit.allowed) {
        res.setHeader("Retry-After", String(Math.ceil(limit.retryAfterMs / 1000)));
        throw new AppError(429, "Rate limit exceeded: max 5 messages per 10 seconds");
      }

      const { text } = chatSchema.parse(req.body);

      const verdict = await moderateMessage(text, { llmProvider, timeoutMs: 2000 });
      if (verdict.blocked) {
        throw new AppError(422, verdict.reason || "Message blocked by moderation");
      }

      const now = new Date();
      const [result] = await pool.execute(
        `INSERT INTO chat_messages (match_id, user_id, user_name, text, created_at)
         VALUES (?, ?, ?, ?, ?)`,
        [match.id, req.user.id, req.user.name, text, now]
      );

      const message = {
        type: "chat",
        id: Number(result.insertId),
        matchId: match.id,
        userId: req.user.id,
        userName: req.user.name,
        text,
        createdAt: now.toISOString()
      };

      if (onChat) {
        onChat(match.id, message);
      }

      res.status(201).json({ message });
    } catch (err) {
      next(err);
    }
  });

  return router;
}

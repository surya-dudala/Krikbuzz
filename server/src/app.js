import express from "express";
import fs from "node:fs";
import path from "node:path";
import { createAskRouter } from "./ai/ask.js";
import { createAuthRouter } from "./auth/routes.js";
import { createChatRouter } from "./chat/routes.js";
import { errorHandler, notFoundHandler } from "./errors.js";
import { createMatchesRouter } from "./matches/routes.js";
import { createPredictionsRouter } from "./predictions/routes.js";

export function createApp({ pool, config, staticDir, onBall, onLeaderboard, onChat, llmProvider = null }) {
  const app = express();

  app.disable("x-powered-by");
  app.use((_req, res, next) => {
    res.setHeader("X-Content-Type-Options", "nosniff");
    res.setHeader("X-Frame-Options", "DENY");
    res.setHeader("Referrer-Policy", "no-referrer");
    next();
  });

  app.use(express.json({ limit: "64kb" }));

  app.get("/api/health", (_req, res) => {
    res.json({ status: "ok" });
  });

  app.use("/api/auth", createAuthRouter(pool, config));
  app.use("/api/matches", createMatchesRouter(pool, config, { onBall, onLeaderboard }));
  app.use("/api/matches", createPredictionsRouter(pool, config));
  app.use("/api/matches", createChatRouter(pool, config, { llmProvider, onChat }));
  app.use("/api/matches", createAskRouter(pool, config, { llmProvider }));

  // Unknown API routes return JSON 404 instead of the SPA HTML shell.
  app.use("/api", notFoundHandler);

  if (staticDir && fs.existsSync(staticDir)) {
    app.use(express.static(staticDir));
    app.get("*", (_req, res) => {
      res.sendFile(path.join(staticDir, "index.html"));
    });
  } else {
    app.use(notFoundHandler);
  }

  app.use(errorHandler);
  return app;
}

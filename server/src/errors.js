import { ZodError } from "zod";
import { logger } from "./logger.js";

export class AppError extends Error {
  constructor(status, message, code) {
    super(message);
    this.status = status;
    this.code = code;
  }
}

export function notFoundHandler(req, res) {
  res.status(404).json({ error: `Route not found: ${req.method} ${req.path}` });
}

export function errorHandler(err, req, res, _next) {
  if (err instanceof AppError) {
    res.status(err.status).json({ error: err.message, ...(err.code ? { code: err.code } : {}) });
    return;
  }

  if (err instanceof ZodError) {
    const details = err.issues.map((issue) => ({
      path: issue.path.join("."),
      message: issue.message
    }));
    res.status(400).json({ error: "Invalid input", details });
    return;
  }

  if (err && err.code === "ER_DUP_ENTRY") {
    res.status(409).json({ error: "Duplicate resource" });
    return;
  }

  // Handle malformed JSON bodies from express.json().
  if (err instanceof SyntaxError && "body" in err) {
    res.status(400).json({ error: "Invalid JSON body" });
    return;
  }

  logger.error("Unhandled request error", {
    method: req.method,
    path: req.path,
    error: err instanceof Error ? err.message : String(err)
  });
  res.status(500).json({ error: "Internal server error" });
}

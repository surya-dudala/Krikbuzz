import { AppError } from "../errors.js";
import { findUserById, verifyToken } from "./service.js";

export function createRequireAuth(pool, config) {
  return async function requireAuth(req, _res, next) {
    try {
      const header = req.header("authorization");
      if (!header || !header.startsWith("Bearer ")) {
        throw new AppError(401, "Missing or invalid Authorization header");
      }

      const token = header.slice("Bearer ".length).trim();
      if (!token) {
        throw new AppError(401, "Missing bearer token");
      }

      let payload;
      try {
        payload = verifyToken(token, config);
      } catch {
        throw new AppError(401, "Invalid or expired token");
      }

      const userId = Number(payload.sub);
      if (!Number.isInteger(userId) || userId <= 0) {
        throw new AppError(401, "Invalid token subject");
      }

      // Always fetch user (and role) from the database, never trusting client claims.
      const user = await findUserById(pool, userId);
      if (!user) {
        throw new AppError(401, "User not found");
      }

      req.user = user;
      next();
    } catch (err) {
      next(err);
    }
  };
}

export function requireRole(role) {
  return function checkRole(req, _res, next) {
    if (!req.user) {
      next(new AppError(401, "Authentication required"));
      return;
    }
    if (req.user.role !== role) {
      next(new AppError(403, `Requires ${role} role`));
      return;
    }
    next();
  };
}

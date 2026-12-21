import { Router } from "express";
import { z } from "zod";
import { AppError } from "../errors.js";
import {
  createFanUser,
  findUserByEmailWithPassword,
  signToken,
  verifyPassword
} from "./service.js";

const signupSchema = z.object({
  email: z.string().trim().email("Valid email is required").max(255),
  password: z.string().min(8, "Password must be at least 8 characters").max(128),
  name: z.string().trim().min(1, "Name is required").max(100)
});

const loginSchema = z.object({
  email: z.string().trim().email("Valid email is required").max(255),
  password: z.string().min(1, "Password is required").max(128)
});

export function createAuthRouter(pool, config) {
  const router = Router();

  router.post("/signup", async (req, res, next) => {
    try {
      // Zod strips unknown fields like `role`, and createFanUser always inserts 'fan'.
      const input = signupSchema.parse(req.body);
      const user = await createFanUser(pool, input);
      const token = signToken(user, config);
      res.status(201).json({ token, user });
    } catch (err) {
      next(err);
    }
  });

  router.post("/login", async (req, res, next) => {
    try {
      const input = loginSchema.parse(req.body);
      const record = await findUserByEmailWithPassword(pool, input.email);
      if (!record) {
        throw new AppError(401, "Invalid email or password");
      }

      const valid = await verifyPassword(input.password, record.passwordHash);
      if (!valid) {
        throw new AppError(401, "Invalid email or password");
      }

      const token = signToken(record.user, config);
      res.status(200).json({ token, user: record.user });
    } catch (err) {
      next(err);
    }
  });

  return router;
}

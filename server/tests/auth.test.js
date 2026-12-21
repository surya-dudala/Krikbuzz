import express from "express";
import request from "supertest";
import { afterAll, beforeAll, beforeEach, describe, expect, it } from "vitest";
import { createApp } from "../src/app.js";
import { createRequireAuth, requireRole } from "../src/auth/middleware.js";
import { seedDatabase } from "../src/db/seed.js";
import { errorHandler } from "../src/errors.js";
import { resetTestDb, setupTestDb } from "./setup.js";

describe("Phase 1: Health & Auth (M1)", () => {
  let pool;
  let config;
  let app;
  let roleApp;

  beforeAll(async () => {
    const setup = await setupTestDb();
    pool = setup.pool;
    config = setup.config;
    app = createApp({ pool, config });

    // Dedicated test app using the same auth middleware and error handler.
    roleApp = express();
    roleApp.get(
      "/test-admin-only",
      createRequireAuth(pool, config),
      requireRole("admin"),
      (_req, res) => {
        res.json({ ok: true });
      }
    );
    roleApp.use(errorHandler);
  });

  beforeEach(async () => {
    await resetTestDb(pool, config);
  });

  afterAll(async () => {
    if (pool) await pool.end();
  });

  it("GET /api/health returns { status: 'ok' } with security headers", async () => {
    const res = await request(app).get("/api/health");
    expect(res.status).toBe(200);
    expect(res.body).toEqual({ status: "ok" });
    expect(res.headers["x-content-type-options"]).toBe("nosniff");
    expect(res.headers["x-frame-options"]).toBe("DENY");
  });

  it("returns JSON 404 for unknown /api routes", async () => {
    const res = await request(app).get("/api/does-not-exist");
    expect(res.status).toBe(404);
    expect(res.body).toHaveProperty("error");
  });

  it("signup creates a fan, lowercases email, ignores body role, and bcrypt-hashes password", async () => {
    const res = await request(app).post("/api/auth/signup").send({
      email: "  FanOne@Example.COM ",
      password: "Password123!",
      name: "Fan One",
      role: "admin"
    });

    expect(res.status).toBe(201);
    expect(typeof res.body.token).toBe("string");
    expect(res.body.user.email).toBe("fanone@example.com");
    expect(res.body.user.name).toBe("Fan One");
    expect(res.body.user.role).toBe("fan");
    expect(res.body.user.password_hash).toBeUndefined();

    const [rows] = await pool.execute(
      "SELECT password_hash, role FROM users WHERE email = ?",
      ["fanone@example.com"]
    );
    expect(rows).toHaveLength(1);
    expect(rows[0].role).toBe("fan");
    expect(rows[0].password_hash).not.toBe("Password123!");
    expect(String(rows[0].password_hash)).toMatch(/^\$2[aby]\$/);
  });

  it("signup returns 409 for duplicate email regardless of casing", async () => {
    const first = await request(app).post("/api/auth/signup").send({
      email: "dup@example.com",
      password: "Password123!",
      name: "First"
    });
    expect(first.status).toBe(201);

    const second = await request(app).post("/api/auth/signup").send({
      email: "DUP@example.com",
      password: "Password123!",
      name: "Second"
    });
    expect(second.status).toBe(409);
  });

  it("signup returns 400 on invalid input", async () => {
    const res = await request(app).post("/api/auth/signup").send({
      email: "not-an-email",
      password: "short",
      name: ""
    });
    expect(res.status).toBe(400);
    expect(res.body.error).toBe("Invalid input");
  });

  it("login returns token for valid credentials and 401 for bad credentials", async () => {
    await request(app).post("/api/auth/signup").send({
      email: "login@example.com",
      password: "Password123!",
      name: "Login User"
    });

    const ok = await request(app).post("/api/auth/login").send({
      email: "LOGIN@example.com",
      password: "Password123!"
    });
    expect(ok.status).toBe(200);
    expect(typeof ok.body.token).toBe("string");
    expect(ok.body.user.email).toBe("login@example.com");

    const badPass = await request(app).post("/api/auth/login").send({
      email: "login@example.com",
      password: "WrongPassword!"
    });
    expect(badPass.status).toBe(401);

    const unknown = await request(app).post("/api/auth/login").send({
      email: "nobody@example.com",
      password: "Password123!"
    });
    expect(unknown.status).toBe(401);
  });

  it("seeded admin can log in and pass admin role check", async () => {
    const login = await request(app).post("/api/auth/login").send({
      email: config.ADMIN_EMAIL,
      password: config.ADMIN_PASSWORD
    });
    expect(login.status).toBe(200);
    expect(login.body.user.role).toBe("admin");

    const ok = await request(roleApp)
      .get("/test-admin-only")
      .set("Authorization", `Bearer ${login.body.token}`);
    expect(ok.status).toBe(200);
    expect(ok.body).toEqual({ ok: true });
  });

  it("requireAuth and requireRole enforce 401/403 from database role", async () => {
    const noToken = await request(roleApp).get("/test-admin-only");
    expect(noToken.status).toBe(401);

    const badToken = await request(roleApp)
      .get("/test-admin-only")
      .set("Authorization", "Bearer not-a-real-jwt");
    expect(badToken.status).toBe(401);

    const signup = await request(app).post("/api/auth/signup").send({
      email: "rolecheck@example.com",
      password: "Password123!",
      name: "Role Check"
    });
    const token = signup.body.token;

    const denied = await request(roleApp)
      .get("/test-admin-only")
      .set("Authorization", `Bearer ${token}`);
    expect(denied.status).toBe(403);

    // Promote user in DB without issuing a new token; server must read role from DB.
    await pool.execute("UPDATE users SET role = 'admin' WHERE email = ?", [
      "rolecheck@example.com"
    ]);
    const allowed = await request(roleApp)
      .get("/test-admin-only")
      .set("Authorization", `Bearer ${token}`);
    expect(allowed.status).toBe(200);
  });

  it("seed promotes an existing fan with ADMIN_EMAIL and updates password", async () => {
    await pool.query("DELETE FROM users WHERE email = ?", [config.ADMIN_EMAIL]);
    const fanSignup = await request(app).post("/api/auth/signup").send({
      email: config.ADMIN_EMAIL,
      password: "OldFanPassword123!",
      name: "Old Fan Name"
    });
    expect(fanSignup.status).toBe(201);
    expect(fanSignup.body.user.role).toBe("fan");

    await seedDatabase(pool, config);

    const oldLogin = await request(app).post("/api/auth/login").send({
      email: config.ADMIN_EMAIL,
      password: "OldFanPassword123!"
    });
    expect(oldLogin.status).toBe(401);

    const newLogin = await request(app).post("/api/auth/login").send({
      email: config.ADMIN_EMAIL,
      password: config.ADMIN_PASSWORD
    });
    expect(newLogin.status).toBe(200);
    expect(newLogin.body.user.role).toBe("admin");
    expect(newLogin.body.user.name).toBe(config.ADMIN_NAME);
  });

  it("seed syncs admin password when ADMIN_PASSWORD changes", async () => {
    const rotatedConfig = { ...config, ADMIN_PASSWORD: "NewAdminPassword456!" };
    await seedDatabase(pool, rotatedConfig);

    const oldLogin = await request(app).post("/api/auth/login").send({
      email: config.ADMIN_EMAIL,
      password: config.ADMIN_PASSWORD
    });
    expect(oldLogin.status).toBe(401);

    const newLogin = await request(app).post("/api/auth/login").send({
      email: config.ADMIN_EMAIL,
      password: "NewAdminPassword456!"
    });
    expect(newLogin.status).toBe(200);
    expect(newLogin.body.user.role).toBe("admin");
  });
});

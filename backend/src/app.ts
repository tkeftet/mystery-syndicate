import express from "express";
import cors from "cors";
import helmet from "helmet";
import morgan from "morgan";
import rateLimit from "express-rate-limit";
import { errorHandler } from "./middleware/errorHandler";
import { notFoundHandler } from "./middleware/notFoundHandler";

import { authRouter } from "./modules/auth";
import { casesRouter } from "./modules/cases";
import { investigationsRouter } from "./modules/investigations";
import { streaksRouter } from "./modules/streaks";
import { rankingsRouter } from "./modules/rankings";
import { usersRouter } from "./modules/users";
import { rewardsRouter } from "./modules/rewards";
import { notificationsRouter } from "./modules/notifications";
import { adsRouter } from "./modules/ads";
import { eventsRouter } from "./modules/events";
import { seasonsRouter } from "./modules/seasons";
import { friendsRouter } from "./modules/friends";
import { passRouter } from "./modules/pass";
import { challengesRouter } from "./modules/challenges";
import { achievementsRouter } from "./modules/achievements";
import { agenciesRouter } from "./modules/agencies";
import { dailyLoginRouter } from "./modules/dailyLogin";
import { cosmeticsRouter } from "./modules/cosmetics";
import { appVersionRouter } from "./modules/appVersion";

export function createApp() {
  const app = express();

  /**
   * Production runs behind a reverse proxy (nginx on the VPS, the platform
   * router on Render), so the socket address is always the proxy's — 127.0.0.1.
   * Without this, `req.ip` is that loopback address for EVERY request and the
   * rate limiter's IP fallback becomes one global bucket shared by all
   * signed-out traffic: every login and register on the planet, together.
   *
   * `1` = trust exactly one proxy hop, so `X-Forwarded-For` is read but a
   * client cannot spoof its own address by sending that header (which is what
   * `true` would allow).
   */
  app.set("trust proxy", Number(process.env.TRUST_PROXY ?? 1));

  app.use(helmet());
  app.use(
    cors({
      origin:
        process.env.NODE_ENV === "production" ? ["https://yourapp.com"] : "*",
      methods: ["GET", "POST", "PUT", "PATCH", "DELETE"],
      allowedHeaders: ["Content-Type", "Authorization"],
    }),
  );

  app.use(
    rateLimit({
      windowMs: Number(process.env.RATE_LIMIT_WINDOW_MS) || 15 * 60 * 1000,
      // Per USER, so this is a per-player budget, not a shared one. Home alone
      // fires ~7 queries per load; 600/15min leaves generous headroom for real
      // play while still stopping a runaway script.
      max: Number(process.env.RATE_LIMIT_MAX) || 600,
      standardHeaders: true,
      legacyHeaders: false,
      /**
       * Key by the authenticated user, falling back to IP.
       *
       * IP-keying is actively harmful for a mobile app: carriers put thousands
       * of subscribers behind a single CGNAT address, so one bucket is shared by
       * a whole region — a few active players would 429 everyone else on that
       * carrier, and the app would surface it as a generic error.
       *
       * This middleware runs before `authenticate`, so `req.user` isn't set yet.
       * We read `sub` out of the JWT payload WITHOUT verifying it: the signature
       * is checked later by the real auth middleware, and a forged token buys an
       * attacker nothing here except a different rate-limit bucket (which they
       * could get from a new IP anyway). Anything unparseable falls back to IP.
       */
      keyGenerator: (req) => {
        const auth = req.headers.authorization;
        if (auth?.startsWith("Bearer ")) {
          try {
            const payload = auth.split(".")[1];
            const sub = JSON.parse(
              Buffer.from(payload, "base64url").toString("utf8"),
            )?.sub;
            if (typeof sub === "string" && sub) return `u:${sub}`;
          } catch {
            /* malformed token → fall through to IP */
          }
        }
        return `ip:${req.ip ?? "unknown"}`;
      },
    }),
  );

  app.use(express.json({ limit: "10kb" }));
  app.use(express.urlencoded({ extended: true }));

  if (process.env.NODE_ENV !== "test") {
    app.use(morgan("combined"));
  }

  app.get("/health", (_req, res) => {
    res.json({ status: "ok", timestamp: new Date().toISOString() });
  });

  app.use("/api/v1/auth", authRouter);
  app.use("/api/v1/cases", casesRouter);
  app.use("/api/v1/investigations", investigationsRouter);
  app.use("/api/v1/streaks", streaksRouter);
  app.use("/api/v1/rankings", rankingsRouter);
  app.use("/api/v1/users", usersRouter);
  app.use("/api/v1/rewards", rewardsRouter);
  app.use("/api/v1/ads", adsRouter);
  app.use("/api/v1/events", eventsRouter);
  app.use("/api/v1/seasons", seasonsRouter);
  app.use("/api/v1/friends", friendsRouter);
  app.use("/api/v1/pass", passRouter);
  app.use("/api/v1/challenges", challengesRouter);
  app.use("/api/v1/achievements", achievementsRouter);
  app.use("/api/v1/agencies", agenciesRouter);
  app.use("/api/v1/daily-login", dailyLoginRouter);
  app.use("/api/v1/cosmetics", cosmeticsRouter);
  // Public: the update gate must reach signed-out / expired-token clients too.
  app.use("/api/v1/app", appVersionRouter);

  // Dev-only manual push trigger (GET http://<host>:4000/api/v1/notifications/test)
  if (process.env.NODE_ENV !== "production") {
    app.use("/api/v1/notifications", notificationsRouter);
  }

  app.use(notFoundHandler);
  app.use(errorHandler);

  return app;
}

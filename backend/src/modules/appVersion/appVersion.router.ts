import { Router } from "express";
import { getVersionController } from "./appVersion.controller";

export const appVersionRouter = Router();

/**
 * GET /api/v1/app/version?platform=android&version=1.6.0
 *
 * Deliberately PUBLIC (no `authenticate`): a forced update has to be able to
 * interrupt a user whose token has expired or who is sitting on the login
 * screen — exactly the people most likely to be on a stale build.
 */
appVersionRouter.get("/version", getVersionController);

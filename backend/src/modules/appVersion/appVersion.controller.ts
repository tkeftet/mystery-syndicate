import type { Request, Response, NextFunction } from "express";
import * as service from "./appVersion.service";

export async function getVersionController(
  req: Request,
  res: Response,
  next: NextFunction,
) {
  try {
    const version = (req.query.version ?? req.query.v) as string | undefined;
    const platform = req.query.platform as string | undefined;
    res.json({ success: true, data: service.getVersionVerdict(version, platform) });
  } catch (err) {
    next(err);
  }
}

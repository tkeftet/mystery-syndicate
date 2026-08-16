/**
 * ADDITIVE content extension — `yarn content:extend [days]` (default 92 ≈ 3 months).
 *
 * Appends a fresh block of calendar to whatever is already in the database and
 * **never deletes anything**. That is the whole point: `seed-launch-content.ts`
 * wipes cases/events/seasons plus participation and progress before rebuilding,
 * which is fine pre-launch but would destroy real players' solved history,
 * event placements and season progress once the app is live. This script is the
 * safe one to run against production.
 *
 * It writes STRAIGHT TO MONGO — no backend deploy, restart or downtime needed.
 * The running server reads the same database, so new content simply appears.
 *
 * Continuity: it finds where existing content ends and starts the day after, so
 * there is no gap and no overlap. Re-running it is safe — days that already have
 * a daily case are skipped, so a half-finished run can just be run again.
 *
 * All content is trilingual by construction ({ en, fr, ar }), reusing the exact
 * pools and reward configs from `seed-launch-content.ts` so the two can't drift.
 */
import mongoose from "mongoose";
import dotenv from "dotenv";
dotenv.config();

import { connectDatabase } from "../config/database";
import { logger } from "../utils/logger";
import { Case } from "../modules/cases/case.model";
import { Event } from "../modules/events/event.model";
import { Season } from "../modules/seasons/season.model";
import {
  buildDaily,
  buildMini,
  buildMega,
  buildChapter,
  DAILY_PACKS,
  MINI_PACKS,
  MEGA_PACKS,
  ARC_1,
  ARC_2,
  EVENT_REWARDS,
  SEASON_REWARDS,
  WEEK_WORD,
  make,
  ymd,
  type Difficulty,
  type Arc,
} from "./seed-launch-content";

const DAY_MS = 86400000;
const HOUR_MS = 3600000;

/** Days to append. `yarn content:extend 120` overrides the default. */
const DAYS = Math.max(1, Number(process.argv[2]) || 92);

const utcMidnight = (d: Date) =>
  new Date(Date.UTC(d.getUTCFullYear(), d.getUTCMonth(), d.getUTCDate()));

const addDays = (d: Date, n: number) => new Date(d.getTime() + n * DAY_MS);

/**
 * Where the existing calendar ends, per content type. Each returns the first
 * date the new block should occupy.
 */
async function findFrontiers() {
  const today = utcMidnight(new Date());

  // Daily/mini share the `availableDate` string calendar (YYYY-MM-DD).
  const lastDaily = await Case.find({ kind: { $in: ["daily", "mini"] } })
    .select("availableDate")
    .sort({ availableDate: -1 })
    .limit(1)
    .lean();
  const lastDate = (lastDaily[0] as any)?.availableDate as string | undefined;
  // If existing content already ran out, start today rather than in the past.
  const dailyStart =
    lastDate && lastDate >= ymd(today)
      ? addDays(new Date(`${lastDate}T00:00:00Z`), 1)
      : today;

  const lastEvent = await Event.find({}).select("endDate").sort({ endDate: -1 }).limit(1).lean();
  const evEnd = (lastEvent[0] as any)?.endDate as Date | undefined;
  const eventStart = evEnd && evEnd > new Date() ? new Date(evEnd) : new Date();

  const lastSeason = await Season.find({}).select("endDate").sort({ endDate: -1 }).limit(1).lean();
  const seEnd = (lastSeason[0] as any)?.endDate as Date | undefined;
  const seasonStart = seEnd && seEnd > new Date() ? utcMidnight(new Date(seEnd)) : today;

  return { dailyStart, eventStart, seasonStart };
}

async function run() {
  await connectDatabase();

  const { dailyStart, eventStart, seasonStart } = await findFrontiers();
  logger.info(
    `Extending content by ${DAYS} days — daily/mini from ${ymd(dailyStart)}, mega from ${ymd(eventStart)}, seasons from ${ymd(seasonStart)}.`,
  );

  // Dates that already have a daily case — so a re-run never double-inserts.
  const existing = new Set(
    (await Case.find({ kind: "daily" }).select("availableDate").lean()).map(
      (c: any) => c.availableDate,
    ),
  );

  // Continue the instance counter past the launch block so name rotation keeps
  // moving instead of restarting — a repeated pack gets a different cast.
  const dailyOffset = await Case.countDocuments({ kind: "daily" });
  const miniOffset = await Case.countDocuments({ kind: "mini" });

  // ── 1. Daily cases — one per day ──
  const docs: any[] = [];
  const difficultyCycle: Difficulty[] = [
    "medium", "hard", "medium", "expert", "hard", "easy", "medium", "hard",
  ];
  let dailyCount = 0;
  for (let i = 0; i < DAYS; i++) {
    const date = ymd(addDays(dailyStart, i));
    if (existing.has(date)) continue; // idempotent re-run
    const idx = dailyOffset + i;
    docs.push(
      buildDaily(
        DAILY_PACKS[idx % DAILY_PACKS.length],
        date,
        difficultyCycle[idx % difficultyCycle.length],
        idx,
      ),
    );
    dailyCount++;
  }

  // ── 2. Mini cases — three per day ──
  let miniCount = 0;
  for (let i = 0; i < DAYS; i++) {
    const date = ymd(addDays(dailyStart, i));
    if (existing.has(date)) continue;
    for (let j = 0; j < 3; j++) {
      const idx = miniOffset + i * 3 + j;
      docs.push(buildMini(MINI_PACKS[idx % MINI_PACKS.length], date, idx));
      miniCount++;
    }
  }

  if (docs.length) await Case.insertMany(docs);
  logger.info(`Inserted ${dailyCount} daily + ${miniCount} mini cases.`);

  // ── 3. Weekly mega events — continuous, starting when the last one ends ──
  const weeks = Math.ceil(DAYS / 7);
  const megaOffset = await Event.countDocuments({});
  let megaCount = 0;
  for (let w = 0; w < weeks; w++) {
    const idx = megaOffset + w;
    const start = new Date(eventStart.getTime() + w * 7 * DAY_MS);
    const end = new Date(start.getTime() + 7 * DAY_MS - HOUR_MS);
    const built = buildMega(MEGA_PACKS[idx % MEGA_PACKS.length], ymd(start), idx);
    const caseDoc = await Case.create(built.case_);
    const ev = await Event.create({
      title: make((l) => `${built.title[l]} — ${WEEK_WORD[l]} ${idx + 1}`),
      description: built.case_.description,
      image: "",
      caseId: caseDoc.id,
      startDate: start,
      endDate: end,
      // Everything appended here is in the future; the scheduler flips these to
      // active/completed on its own as the dates arrive.
      status: start.getTime() <= Date.now() && end.getTime() > Date.now() ? "active" : "upcoming",
      difficulty: built.difficulty,
      rewardConfig: EVENT_REWARDS,
      leaderboardEnabled: true,
      targetCompletionSec: 1800,
      createdBy: "extend-seed",
    });
    await Case.findByIdAndUpdate(caseDoc.id, { eventId: ev.id });
    megaCount++;
  }
  logger.info(`Created ${megaCount} weekly mega events.`);

  // ── 4. Story-arc seasons — back-to-back 31-day arcs ──
  const SEASON_LEN = 31;
  const cadence = 5;
  const arcs: Arc[] = [ARC_1, ARC_2];
  const seasonOffset = await Season.countDocuments({});
  const seasonsToAdd = Math.ceil(DAYS / SEASON_LEN);
  let chapterCount = 0;
  for (let s = 0; s < seasonsToAdd; s++) {
    const idx = seasonOffset + s;
    const arc = arcs[idx % arcs.length];
    const startDate = addDays(seasonStart, s * SEASON_LEN);
    const endDate = addDays(startDate, SEASON_LEN);
    const season = await Season.create({
      // Arcs cycle, so tag the run number to keep season titles distinguishable
      // in the UI and in leaderboards.
      title: make((l) => `${arc.title[l]} ${romanish(idx + 1)}`),
      subtitle: arc.subtitle,
      description: arc.description,
      difficulty: "hard",
      startDate,
      endDate,
      totalChapters: arc.chapters.length,
      status: startDate.getTime() <= Date.now() ? "active" : "upcoming",
      rewards: SEASON_REWARDS,
      unlockCadenceDays: cadence,
      leaderboardEnabled: true,
      createdBy: "extend-seed",
    });
    for (let c = 0; c < arc.chapters.length; c++) {
      const unlock = addDays(startDate, c * cadence);
      await Case.create(buildChapter(arc.chapters[c], season.id, c + 1, ymd(unlock)));
      chapterCount++;
    }
    logger.info(
      `Created season "${arc.title.en}" ${ymd(startDate)} → ${ymd(endDate)} (${arc.chapters.length} chapters).`,
    );
  }

  const lastDay = ymd(addDays(dailyStart, DAYS - 1));
  logger.info("──────────────────────────────────────────────");
  logger.info(
    `DONE (additive). Daily=${dailyCount}, Mini=${miniCount}, Mega=${megaCount}, Seasons=${seasonsToAdd} (${chapterCount} chapters).`,
  );
  logger.info(`Calendar now covers through ${lastDay}. Nothing was deleted.`);
  await mongoose.disconnect();
  process.exit(0);
}

/** Season numbering that stays readable past 10 (I, II, III … then plain digits). */
function romanish(n: number): string {
  const R = ["", "I", "II", "III", "IV", "V", "VI", "VII", "VIII", "IX", "X"];
  return n < R.length ? R[n] : String(n);
}

if (require.main === module) {
  run().catch((err) => {
    logger.error("Content extend failed:", err);
    process.exit(1);
  });
}

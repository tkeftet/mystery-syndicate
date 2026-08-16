/**
 * ADDITIVE Season-Pass extension — `yarn pass:extend [months]` (default 3).
 *
 * `seed-pass.ts` is a one-shot: it bails out if ANY pass already exists, so it
 * cannot top up a season that has ended. This script chains new monthly passes
 * onto the end of the existing schedule instead.
 *
 * Why chaining works: `processPassLifecycle` (pass.scheduler, every 15 min)
 * promotes `upcoming` → `active` once `startDate` passes, and `active` →
 * `completed` at `endDate`. So we can lay down several months in advance and the
 * server rolls them over on its own. Season XP resets per pass by design — a new
 * pass means new `PassProgress` — while claimed cosmetics persist in inventory.
 *
 * Writes straight to Mongo: no deploy, no restart, no downtime.
 * Never deletes; safe to run against production. Re-running only ever appends
 * beyond the current last pass.
 */
import "dotenv/config";
import mongoose from "mongoose";
import { connectDatabase } from "../config/database";
import { SeasonPass } from "../modules/pass/seasonPass.model";
import { logger } from "../utils/logger";
import { buildRewards, TOTAL_LEVELS } from "./seed-pass";

const DAY = 86400000;
const SEASON_DAYS = 30;

const MONTHS = Math.max(1, Number(process.argv[2]) || 3);

interface L { en: string; fr: string; ar: string }

/** Trilingual themes, cycled so each chained season reads differently. */
const THEMES: { theme: string; title: L; description: L }[] = [
  {
    theme: "crimson",
    title: {
      en: "The Crimson Conspiracy",
      fr: "La Conspiration écarlate",
      ar: "المؤامرة القرمزية",
    },
    description: {
      en: "A shadow network pulls the city's strings. Earn Season XP across every case to climb 100 levels of rewards before the trail goes cold.",
      fr: "Un réseau de l'ombre tire les ficelles de la ville. Gagnez de l'XP de saison sur chaque affaire pour gravir 100 niveaux de récompenses avant que la piste ne refroidisse.",
      ar: "شبكة خفية تحرّك خيوط المدينة. اجمع نقاط خبرة الموسم من كل قضية لتتسلق 100 مستوى من المكافآت قبل أن يبرد الأثر.",
    },
  },
  {
    theme: "midnight",
    title: {
      en: "The Midnight Ledger",
      fr: "Le Registre de minuit",
      ar: "دفتر منتصف الليل",
    },
    description: {
      en: "Every debt in the city is written in one book — and everyone named in it is running out of time. Climb the track before the ledger closes.",
      fr: "Toutes les dettes de la ville sont inscrites dans un seul registre — et ceux qui y figurent n'ont plus beaucoup de temps. Gravissez les niveaux avant sa fermeture.",
      ar: "كل ديون المدينة مكتوبة في دفتر واحد — وكل من ورد اسمه فيه ينفد وقته. تسلّق المستويات قبل أن يُغلق الدفتر.",
    },
  },
  {
    theme: "ashfall",
    title: {
      en: "The Ashfall Pact",
      fr: "Le Pacte des cendres",
      ar: "ميثاق الرماد",
    },
    description: {
      en: "Six families signed a truce in secret. One of them has already broken it. Work every case to uncover who struck first.",
      fr: "Six familles ont signé une trêve en secret. L'une d'elles l'a déjà rompue. Enquêtez sur chaque affaire pour découvrir qui a frappé en premier.",
      ar: "ست عائلات وقّعت هدنة سرية. إحداها نقضتها بالفعل. حقّق في كل قضية لتكشف من ضرب أولاً.",
    },
  },
];

const seasonLabel = (n: number): L => ({
  en: `Season ${n}`,
  fr: `Saison ${n}`,
  ar: `الموسم ${n}`,
});

async function run() {
  await connectDatabase();

  const last = await SeasonPass.find({}).sort({ endDate: -1 }).limit(1).lean();
  const lastEnd = (last[0] as any)?.endDate as Date | undefined;
  const existingCount = await SeasonPass.countDocuments({});

  // Start where the schedule currently ends. If the last pass already expired
  // (or there is none), start immediately so players aren't left without one —
  // an expired pass silently disables ALL Season-XP earning.
  const now = new Date();
  let cursor = lastEnd && lastEnd > now ? new Date(lastEnd) : new Date(now.getTime() - DAY);

  logger.info(
    `Extending Season Pass by ${MONTHS} month(s) from ${cursor.toISOString().slice(0, 10)} (${existingCount} pass(es) already in DB).`,
  );

  const created: string[] = [];
  for (let i = 0; i < MONTHS; i++) {
    const seasonNumber = existingCount + i + 1;
    const theme = THEMES[(seasonNumber - 1) % THEMES.length];
    const startDate = new Date(cursor);
    const endDate = new Date(startDate.getTime() + SEASON_DAYS * DAY);
    // Only the one covering "now" starts active; the scheduler promotes the rest.
    const status = startDate <= now && endDate > now ? "active" : "upcoming";

    await SeasonPass.create({
      title: theme.title,
      subtitle: seasonLabel(seasonNumber),
      description: theme.description,
      seasonTheme: theme.theme,
      startDate,
      endDate,
      status,
      totalLevels: TOTAL_LEVELS,
      xpPerLevel: 120,
      // Cosmetic ids are namespaced per season so each pass grants its own set
      // instead of re-issuing season 1's rewards forever.
      rewards: buildRewards().map((r) => ({
        ...r,
        ...(r.avatar ? { avatar: r.avatar.replace(/_s\d+_/, `_s${seasonNumber}_`) } : {}),
        ...(r.title ? { title: r.title.replace(/_s\d+_/, `_s${seasonNumber}_`) } : {}),
        ...(r.badge ? { badge: r.badge.replace(/_s\d+_/, `_s${seasonNumber}_`) } : {}),
      })),
      premiumEnabled: false,
      createdBy: "extend-seed",
    });

    created.push(
      `S${seasonNumber} "${theme.title.en}" ${startDate.toISOString().slice(0, 10)} → ${endDate.toISOString().slice(0, 10)} [${status}]`,
    );
    cursor = endDate;
  }

  logger.info("──────────────────────────────────────────────");
  for (const c of created) logger.info(`  ${c}`);
  logger.info(`DONE. ${created.length} pass(es) added. Nothing was deleted.`);
  await mongoose.disconnect();
  process.exit(0);
}

if (require.main === module) {
  run().catch((err) => {
    logger.error("Season pass extend failed:", err);
    process.exit(1);
  });
}

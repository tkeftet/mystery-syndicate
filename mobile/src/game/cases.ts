/**
 * Where cases come from: the daily case is generated from the local date, a
 * story chapter from its arc + chapter number. Generation is deterministic and
 * cheap, so results are memoized in memory only — nothing about a case itself
 * is ever stored; only the player's progress is.
 */
import { generateCase } from "./generator";
import { ARCS } from "./story";
import type { CaseFile, Difficulty } from "./types";

/** Local calendar date as "YYYY-MM-DD". */
export function dateKey(d = new Date()): string {
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, "0");
  const day = String(d.getDate()).padStart(2, "0");
  return `${y}-${m}-${day}`;
}

export function parseDateKey(key: string): Date {
  const [y, m, d] = key.split("-").map(Number);
  return new Date(y, m - 1, d);
}

export function addDays(key: string, days: number): string {
  const d = parseDateKey(key);
  d.setDate(d.getDate() + days);
  return dateKey(d);
}

/** Whole days from a to b (b - a). */
export function daysBetween(a: string, b: string): number {
  return Math.round((parseDateKey(b).getTime() - parseDateKey(a).getTime()) / 86400000);
}

/**
 * Difficulty follows the week, like a newspaper puzzle: Monday/Tuesday easy,
 * Wednesday–Friday medium, weekend hard.
 */
export function difficultyForDate(key: string): Difficulty {
  const dow = parseDateKey(key).getDay(); // 0 = Sunday
  if (dow === 1 || dow === 2) return 1;
  if (dow === 0 || dow === 6) return 3;
  return 2;
}

const cache = new Map<string, CaseFile>();

export const dailyCaseId = (key: string) => `daily-${key}`;
export const storyCaseId = (arcId: string, chapter: number) => `story-${arcId}-${chapter}`;

export function getDailyCase(key: string): CaseFile {
  const id = dailyCaseId(key);
  let c = cache.get(id);
  if (!c) {
    c = generateCase({ id, seed: id, kind: "daily", difficulty: difficultyForDate(key) });
    cache.set(id, c);
  }
  return c;
}

/** `chapter` is 0-based. */
export function getStoryCase(arcId: string, chapter: number): CaseFile {
  const id = storyCaseId(arcId, chapter);
  let c = cache.get(id);
  if (!c) {
    const arcIndex = ARCS.findIndex((a) => a.id === arcId);
    const arc = ARCS[arcIndex];
    const ch = arc.chapters[chapter];
    c = generateCase({
      id,
      seed: id,
      kind: "story",
      difficulty: ch.difficulty,
      crime: ch.crime,
      settingIndex: arcIndex * 3 + chapter,
      title: ch.title,
      storyText: ch.storyText,
      cliffhanger: ch.cliffhanger,
    });
    cache.set(id, c);
  }
  return c;
}

/** Resolve any case id produced above. */
export function getCaseById(id: string): CaseFile | undefined {
  if (id.startsWith("daily-")) return getDailyCase(id.slice("daily-".length));
  const m = /^story-(.+)-(\d+)$/.exec(id);
  if (m) return getStoryCase(m[1], Number(m[2]));
  return undefined;
}

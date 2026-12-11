import { dateKey, storyCaseId } from "./cases";
import { ARCS } from "./story";
import type { CaseProgress } from "./types";

export type ChapterState = "done" | "available" | "tomorrow" | "locked" | "arcLocked";

/**
 * Chapter N is playable once chapter N-1 has a result from an EARLIER day
 * (one chapter per day), and an arc opens once the previous arc is finished.
 */
export function chapterState(
  progress: Record<string, CaseProgress>,
  arcIndex: number,
  chapter: number,
): ChapterState {
  const arc = ARCS[arcIndex];
  if (progress[storyCaseId(arc.id, chapter)]?.result) return "done";
  if (arcIndex > 0) {
    const prevArc = ARCS[arcIndex - 1];
    const prevDone = prevArc.chapters.every((_, i) => progress[storyCaseId(prevArc.id, i)]?.result);
    if (!prevDone) return "arcLocked";
  }
  if (chapter === 0) return "available";
  const prev = progress[storyCaseId(arc.id, chapter - 1)]?.result;
  if (!prev) return "locked";
  return dateKey(new Date(prev.completedAt)) === dateKey() ? "tomorrow" : "available";
}

/** The chapter to surface on Home: first non-done chapter of the first unfinished arc. */
export function currentChapter(progress: Record<string, CaseProgress>) {
  for (let ai = 0; ai < ARCS.length; ai++) {
    const arc = ARCS[ai];
    for (let ci = 0; ci < arc.chapters.length; ci++) {
      const state = chapterState(progress, ai, ci);
      if (state !== "done") return { arcIndex: ai, chapter: ci, state };
    }
  }
  return null; // everything finished
}

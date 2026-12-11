/**
 * The whole player save, kept on the device (AsyncStorage) — there are no
 * accounts and no server. Every game rule that changes the save lives here, so
 * screens only call actions and read state.
 */
import { useEffect, useState } from "react";
import { create } from "zustand";
import { createJSONStorage, persist } from "zustand/middleware";
import AsyncStorage from "@react-native-async-storage/async-storage";
import { addDays, dateKey, getCaseById, storyCaseId } from "./cases";
import { ARCS } from "./story";
import {
  ACHIEVEMENTS,
  EMPTY_STATS,
  levelForXp,
  levelUpReward,
  scoreCase,
  shopItem,
  streakReward,
  type Stats,
} from "./catalog";
import type { CaseFile, CaseProgress, CaseResult, Contradiction } from "./types";

const NEW_PROGRESS: CaseProgress = { caught: [], mistakes: 0, hintsUsed: 0 };

export type PresentResult =
  | { kind: "caught"; contradiction: Contradiction }
  | { kind: "already" }
  | { kind: "wrong" };

export interface AccuseOutcome {
  result: CaseResult;
  levelUp?: { level: number; coins: number; hints: number };
  streak?: { value: number; reward: { coins: number; hints: number } | null };
  achievements: string[];
}

export type BuyResult = "ok" | "coins" | "level" | "owned";

interface PlayerState {
  name: string;
  xp: number;
  coins: number;
  hints: number;
  inventory: string[];
  avatar?: string;
  title?: string;
  streak: number;
  bestStreak: number;
  lastDailyDate?: string;
  progress: Record<string, CaseProgress>;
  stats: Stats;
  achievements: string[];
  onboarded: boolean;
  remindersAsked: boolean;

  present(caseId: string, statementId: string, evidenceId: string): PresentResult;
  takeHint(caseId: string): { kind: "hinted"; statementId: string } | { kind: "no-hints" } | { kind: "nothing" };
  addHints(n: number): void;
  accuse(caseId: string, accusedId: string, methodId: string): AccuseOutcome | null;
  doubleRewards(caseId: string): void;
  buy(itemId: string): BuyResult;
  equip(itemId: string): void;
  setName(name: string): void;
  completeOnboarding(): void;
  markRemindersAsked(): void;
  resetAll(): void;
}

const INITIAL = {
  name: "",
  xp: 0,
  coins: 100,
  hints: 3,
  inventory: [] as string[],
  avatar: undefined as string | undefined,
  title: undefined as string | undefined,
  streak: 0,
  bestStreak: 0,
  lastDailyDate: undefined as string | undefined,
  progress: {} as Record<string, CaseProgress>,
  stats: EMPTY_STATS,
  achievements: [] as string[],
  onboarded: false,
  remindersAsked: false,
};

/** Is a statement / evidence card visible given what has been caught? */
export const isUnlocked = (item: { unlockedBy?: string }, caught: string[]) =>
  !item.unlockedBy || caught.includes(item.unlockedBy);

/** Arcs whose every chapter has a result. */
export function completedArcs(progress: Record<string, CaseProgress>): string[] {
  return ARCS.filter((arc) =>
    arc.chapters.every((_, i) => progress[storyCaseId(arc.id, i)]?.result),
  ).map((arc) => arc.id);
}

/** The streak as it stands today: it is broken once a whole day is missed. */
export function liveStreak(streak: number, lastDailyDate?: string): number {
  if (!lastDailyDate) return 0;
  const today = dateKey();
  return lastDailyDate === today || lastDailyDate === addDays(today, -1) ? streak : 0;
}

export const usePlayer = create<PlayerState>()(
  persist(
    (set, get) => ({
      ...INITIAL,

      present(caseId, statementId, evidenceId) {
        const c = getCaseById(caseId);
        if (!c) return { kind: "wrong" };
        const prog = get().progress[caseId] ?? NEW_PROGRESS;
        if (prog.result) return { kind: "already" };
        const match = c.contradictions.find(
          (x) => x.statementIds.includes(statementId) && x.evidenceIds.includes(evidenceId),
        );
        if (match && prog.caught.includes(match.id)) return { kind: "already" };
        if (match) {
          const hintedStillOpen =
            prog.hinted && !match.statementIds.includes(prog.hinted) ? prog.hinted : undefined;
          set((s) => ({
            progress: {
              ...s.progress,
              [caseId]: { ...prog, caught: [...prog.caught, match.id], hinted: hintedStillOpen },
            },
            stats: { ...s.stats, liesCaught: s.stats.liesCaught + 1 },
          }));
          return { kind: "caught", contradiction: match };
        }
        set((s) => ({
          progress: { ...s.progress, [caseId]: { ...prog, mistakes: prog.mistakes + 1 } },
        }));
        return { kind: "wrong" };
      },

      takeHint(caseId) {
        const c = getCaseById(caseId);
        if (!c) return { kind: "nothing" };
        const prog = get().progress[caseId] ?? NEW_PROGRESS;
        if (prog.hinted) return { kind: "hinted", statementId: prog.hinted };
        const next = nextCatchable(c, prog.caught);
        if (!next) return { kind: "nothing" };
        if (get().hints <= 0) return { kind: "no-hints" };
        const statementId = next.statementIds.find((id) =>
          isUnlocked(c.statements.find((st) => st.id === id)!, prog.caught),
        )!;
        set((s) => ({
          hints: s.hints - 1,
          progress: {
            ...s.progress,
            [caseId]: { ...prog, hintsUsed: prog.hintsUsed + 1, hinted: statementId },
          },
        }));
        return { kind: "hinted", statementId };
      },

      addHints(n) {
        set((s) => ({ hints: s.hints + n }));
      },

      accuse(caseId, accusedId, methodId) {
        const c = getCaseById(caseId);
        const s = get();
        const prog = s.progress[caseId] ?? NEW_PROGRESS;
        if (!c || prog.result) return null;

        const scored = scoreCase(c, prog, accusedId, methodId);
        const result: CaseResult = { ...scored, completedAt: new Date().toISOString() };
        let xp = s.xp + result.xp;
        let coins = s.coins + result.coins;
        let hints = s.hints;

        const stats: Stats = {
          ...s.stats,
          solved: s.stats.solved + (result.solved ? 1 : 0),
          failed: s.stats.failed + (result.solved ? 0 : 1),
          perfect: s.stats.perfect + (result.stars === 3 ? 1 : 0),
          hardSolved: s.stats.hardSolved + (result.solved && c.difficulty === 3 ? 1 : 0),
          noHintSolved: s.stats.noHintSolved + (result.solved && prog.hintsUsed === 0 ? 1 : 0),
        };

        // Streak — only today's daily case counts, whatever the outcome.
        let { streak, bestStreak, lastDailyDate } = s;
        let streakOutcome: AccuseOutcome["streak"];
        const today = dateKey();
        if (caseId === `daily-${today}` && lastDailyDate !== today) {
          streak = lastDailyDate === addDays(today, -1) ? streak + 1 : 1;
          bestStreak = Math.max(bestStreak, streak);
          lastDailyDate = today;
          const reward = streakReward(streak);
          if (reward) {
            coins += reward.coins;
            hints += reward.hints;
          }
          streakOutcome = { value: streak, reward };
        }

        // Level-ups (summed across every level crossed).
        const oldLevel = levelForXp(s.xp);
        const newLevel = levelForXp(xp);
        let levelUp: AccuseOutcome["levelUp"];
        if (newLevel > oldLevel) {
          let lc = 0;
          let lh = 0;
          for (let l = oldLevel + 1; l <= newLevel; l++) {
            const r = levelUpReward(l);
            lc += r.coins;
            lh += r.hints;
          }
          coins += lc;
          hints += lh;
          levelUp = { level: newLevel, coins: lc, hints: lh };
        }

        const progress = { ...s.progress, [caseId]: { ...prog, hinted: undefined, result } };

        // Achievements unlocked by this case.
        const ctx = {
          stats,
          bestStreak,
          level: newLevel,
          arcsCompleted: completedArcs(progress),
        };
        const fresh = ACHIEVEMENTS.filter(
          (ach) => !s.achievements.includes(ach.id) && ach.value(ctx) >= ach.target,
        );
        coins += fresh.reduce((sum, ach) => sum + ach.reward, 0);

        set({
          xp,
          coins,
          hints,
          stats,
          streak,
          bestStreak,
          lastDailyDate,
          progress,
          achievements: [...s.achievements, ...fresh.map((f) => f.id)],
        });
        return { result, levelUp, streak: streakOutcome, achievements: fresh.map((f) => f.id) };
      },

      doubleRewards(caseId) {
        const prog = get().progress[caseId];
        if (!prog?.result || prog.result.doubled) return;
        const r = prog.result;
        set((s) => ({
          xp: s.xp + r.xp,
          coins: s.coins + r.coins,
          progress: { ...s.progress, [caseId]: { ...prog, result: { ...r, doubled: true } } },
        }));
      },

      buy(itemId) {
        const item = shopItem(itemId);
        const s = get();
        if (!item) return "owned";
        if (item.type !== "hint" && s.inventory.includes(item.id)) return "owned";
        if (item.requiredLevel && levelForXp(s.xp) < item.requiredLevel) return "level";
        if (s.coins < item.price) return "coins";
        set({
          coins: s.coins - item.price,
          hints: item.type === "hint" ? s.hints + (item.quantity ?? 1) : s.hints,
          inventory: item.type === "hint" ? s.inventory : [...s.inventory, item.id],
        });
        return "ok";
      },

      equip(itemId) {
        const item = shopItem(itemId);
        if (!item || !get().inventory.includes(itemId)) return;
        if (item.type === "avatar") set((s) => ({ avatar: s.avatar === itemId ? undefined : itemId }));
        if (item.type === "title") set((s) => ({ title: s.title === itemId ? undefined : itemId }));
      },

      setName(name) {
        set({ name: name.trim().slice(0, 20) });
      },
      completeOnboarding() {
        set({ onboarded: true });
      },
      markRemindersAsked() {
        set({ remindersAsked: true });
      },
      resetAll() {
        set({ ...INITIAL, onboarded: true });
      },
    }),
    {
      name: "mystery-syndicate.player.v1",
      storage: createJSONStorage(() => AsyncStorage),
      version: 1,
      partialize: (s) => {
        // Only data is saved — actions are rebuilt on load.
        const { present, takeHint, addHints, accuse, doubleRewards, buy, equip, setName, completeOnboarding, markRemindersAsked, resetAll, ...data } = s;
        return data;
      },
    },
  ),
);

/** First uncaught contradiction whose statement and evidence are both visible. */
export function nextCatchable(c: CaseFile, caught: string[]): Contradiction | undefined {
  return c.contradictions.find(
    (x) =>
      !caught.includes(x.id) &&
      x.statementIds.some((id) => isUnlocked(c.statements.find((st) => st.id === id)!, caught)) &&
      x.evidenceIds.some((id) => isUnlocked(c.evidence.find((e) => e.id === id)!, caught)),
  );
}

/** Progress for a case (a fresh, empty one if never opened). */
export const useCaseProgress = (caseId: string) =>
  usePlayer((s) => s.progress[caseId] ?? NEW_PROGRESS);

/** True once the save has been read from storage. */
export function usePlayerHydrated(): boolean {
  const [hydrated, setHydrated] = useState(usePlayer.persist.hasHydrated());
  useEffect(() => {
    const unsub = usePlayer.persist.onFinishHydration(() => setHydrated(true));
    if (usePlayer.persist.hasHydrated()) setHydrated(true);
    return unsub;
  }, []);
  return hydrated;
}

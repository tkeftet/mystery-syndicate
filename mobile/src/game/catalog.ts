/**
 * Static game data: shop items, achievements, scoring and level rewards.
 * Names and descriptions are translation keys (shop.items.<id>.*,
 * achievements.items.<id>.*), resolved in the UI.
 */
import type { IconName } from "../components/ui/Icon";
import type { CaseFile, CaseProgress, CaseResult } from "./types";

// ── Shop ───────────────────────────────────────────────────────────────────
export type ShopItemType = "hint" | "avatar" | "title";

export interface ShopItem {
  id: string;
  type: ShopItemType;
  price: number;
  icon: IconName;
  quantity?: number; // hints
  requiredLevel?: number;
}

export const SHOP_ITEMS: ShopItem[] = [
  { id: "hint_x1", type: "hint", price: 60, icon: "hint", quantity: 1 },
  { id: "hint_x3", type: "hint", price: 150, icon: "hint", quantity: 3 },
  { id: "hint_x5", type: "hint", price: 220, icon: "hint", quantity: 5 },
  { id: "avatar_detective", type: "avatar", price: 100, icon: "incognito" },
  { id: "avatar_masked", type: "avatar", price: 200, icon: "masks" },
  { id: "avatar_inspector", type: "avatar", price: 350, icon: "search" },
  { id: "avatar_prodigy", type: "avatar", price: 500, icon: "sparkles" },
  { id: "avatar_ace", type: "avatar", price: 750, icon: "star" },
  { id: "avatar_legend", type: "avatar", price: 1200, icon: "crown", requiredLevel: 10 },
  { id: "title_shadow", type: "title", price: 150, icon: "moon" },
  { id: "title_arbiter", type: "title", price: 300, icon: "scales" },
  { id: "title_mastermind", type: "title", price: 600, icon: "brain" },
  { id: "title_maverick", type: "title", price: 800, icon: "bolt" },
  { id: "title_decorated", type: "title", price: 1100, icon: "medal" },
  { id: "title_phantom", type: "title", price: 1600, icon: "ghost", requiredLevel: 15 },
];

export const shopItem = (id?: string) => SHOP_ITEMS.find((i) => i.id === id);

// ── Leveling ───────────────────────────────────────────────────────────────
// Cumulative XP to reach level L is 300·(L²−1): L2 = 900, L3 = 2400, L5 = 7200.
// A case pays roughly 200–450 XP, so level 2 takes ~3 cases and level 5 ~25.
export function levelForXp(xp: number): number {
  if (xp <= 0) return 1;
  return Math.floor(Math.sqrt(xp / 300 + 1));
}
export function totalXpForLevel(level: number): number {
  return level <= 1 ? 0 : 300 * (level * level - 1);
}
export function levelProgress(xp: number) {
  const level = levelForXp(xp);
  const start = totalXpForLevel(level);
  const end = totalXpForLevel(level + 1);
  return { level, into: xp - start, span: end - start };
}

/** Rewards for reaching `level`: coins every level, a hint every 5th. */
export function levelUpReward(level: number) {
  const milestone = level % 5 === 0;
  return { coins: level * 25 * (milestone ? 2 : 1), hints: milestone ? 1 : 0 };
}

// ── Scoring ────────────────────────────────────────────────────────────────
/**
 * Stars for a correct accusation start at 3 and lose one each for: the wrong
 * method, using a hint, 3+ wrong presentations, and accusing before every lie
 * was caught (guessing). A wrong suspect fails the case.
 */
export function scoreCase(
  c: CaseFile,
  p: CaseProgress,
  accusedId: string,
  methodId: string,
): Omit<CaseResult, "completedAt"> {
  const solved = accusedId === c.solution.suspectId;
  const methodCorrect = methodId === c.solution.methodId;
  if (!solved) return { solved, methodCorrect, accusedId, stars: 0, xp: 40, coins: 5 };
  let stars = 3;
  if (!methodCorrect) stars--;
  if (p.hintsUsed > 0) stars--;
  if (p.mistakes >= 3) stars--;
  if (p.caught.length < c.contradictions.length) stars--;
  stars = Math.max(1, stars);
  const mult = [1, 1, 1.25, 1.5][c.difficulty];
  return {
    solved,
    methodCorrect,
    accusedId,
    stars,
    xp: Math.round((100 + 50 * stars + 20 * p.caught.length) * mult),
    coins: Math.round((10 + 15 * stars) * mult),
  };
}

// ── Streak rewards ─────────────────────────────────────────────────────────
export function streakReward(streak: number): { coins: number; hints: number } | null {
  if (streak === 3) return { coins: 0, hints: 1 };
  if (streak === 7) return { coins: 100, hints: 1 };
  if (streak > 7 && streak % 7 === 0) return { coins: 100, hints: 0 };
  return null;
}

// ── Achievements ───────────────────────────────────────────────────────────
export interface Stats {
  solved: number;
  failed: number;
  perfect: number;
  liesCaught: number;
  hardSolved: number;
  noHintSolved: number;
}

export const EMPTY_STATS: Stats = {
  solved: 0,
  failed: 0,
  perfect: 0,
  liesCaught: 0,
  hardSolved: 0,
  noHintSolved: 0,
};

export interface AchievementContext {
  stats: Stats;
  bestStreak: number;
  level: number;
  arcsCompleted: string[];
}

export interface Achievement {
  id: string;
  icon: IconName;
  reward: number; // coins
  target: number;
  value: (ctx: AchievementContext) => number;
}

const a = (
  id: string,
  icon: IconName,
  target: number,
  reward: number,
  value: (ctx: AchievementContext) => number,
): Achievement => ({ id, icon, target, reward, value });

export const ACHIEVEMENTS: Achievement[] = [
  a("first_case", "checkCircle", 1, 50, (c) => c.stats.solved),
  a("solved_10", "folder", 10, 100, (c) => c.stats.solved),
  a("solved_50", "folder", 50, 300, (c) => c.stats.solved),
  a("solved_100", "trophy", 100, 600, (c) => c.stats.solved),
  a("perfect_1", "star", 1, 100, (c) => c.stats.perfect),
  a("perfect_10", "sparkles", 10, 300, (c) => c.stats.perfect),
  a("lies_25", "search", 25, 150, (c) => c.stats.liesCaught),
  a("lies_100", "incognito", 100, 400, (c) => c.stats.liesCaught),
  a("streak_3", "streak", 3, 50, (c) => c.bestStreak),
  a("streak_7", "streak", 7, 150, (c) => c.bestStreak),
  a("streak_30", "streak", 30, 500, (c) => c.bestStreak),
  a("hard_1", "bolt", 1, 150, (c) => c.stats.hardSolved),
  a("no_hint_10", "brain", 10, 200, (c) => c.stats.noHintSolved),
  a("level_5", "medal", 5, 200, (c) => c.level),
  a("level_10", "crown", 10, 500, (c) => c.level),
  a("arc1", "book", 1, 300, (c) => (c.arcsCompleted.includes("arc1") ? 1 : 0)),
  a("arc2", "book", 1, 300, (c) => (c.arcsCompleted.includes("arc2") ? 1 : 0)),
];

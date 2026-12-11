/**
 * Core data model of a case. Everything is generated on the device (see
 * generator.ts) — there is no server. Display text is trilingual (`L`) and
 * resolved to the current language at render time with `tx()`.
 */

export type Lang = "en" | "fr" | "ar";
/** A piece of display text in every supported language. */
export type L = Record<Lang, string>;

export type CrimeType = "murder" | "theft";
export type Difficulty = 1 | 2 | 3; // easy / medium / hard
export type CaseKind = "daily" | "story";

export interface Suspect {
  id: string;
  name: L;
  role: L;
  motive: L;
  /** Drives the generated portrait (hair styles, etc.). */
  gender: "m" | "f";
}

export interface Statement {
  id: string;
  suspectId: string;
  text: L;
  /** Id of the contradiction whose discovery reveals this statement. */
  unlockedBy?: string;
}

export type EvidenceKind = "report" | "document" | "physical" | "digital" | "testimony";

/** How an evidence card is drawn (a phone screen, a photo, a lab card...). */
export type EvidenceVisual = "report" | "photo" | "phone" | "lock" | "lab" | "witness" | "note" | "object";

export interface Evidence {
  id: string;
  title: L;
  text: L;
  kind: EvidenceKind;
  visual?: EvidenceVisual;
  unlockedBy?: string;
}

/**
 * A lie the player can catch: presenting any of `evidenceIds` against any of
 * `statementIds` counts. Catching it shows `reveal` and unlocks the statements
 * and evidence whose `unlockedBy` is this id.
 */
export interface Contradiction {
  id: string;
  statementIds: string[];
  evidenceIds: string[];
  /** The suspect caught lying. */
  suspectId: string;
  reveal: L;
}

export interface Method {
  id: string;
  label: L;
}

export interface CaseFile {
  id: string;
  kind: CaseKind;
  difficulty: Difficulty;
  crime: CrimeType;
  title: L;
  setting: L;
  /** One-paragraph briefing shown before the investigation. */
  briefing: L;
  /** Optional story-mode text shown above the briefing. */
  storyText?: L;
  /** Optional story-mode teaser revealed after the case is closed. */
  cliffhanger?: L;
  suspects: Suspect[];
  statements: Statement[];
  evidence: Evidence[];
  contradictions: Contradiction[];
  methods: Method[];
  solution: { suspectId: string; methodId: string };
  /** Full explanation revealed after the accusation. */
  explanation: L;
}

/** Saved state of a case the player has opened. */
export interface CaseProgress {
  caught: string[]; // contradiction ids
  mistakes: number;
  hintsUsed: number;
  /** Statement id currently flagged by a hint, if any. */
  hinted?: string;
  result?: CaseResult;
}

export interface CaseResult {
  solved: boolean;
  methodCorrect: boolean;
  accusedId: string;
  stars: number; // 0..3
  xp: number;
  coins: number;
  doubled?: boolean;
  completedAt: string; // ISO
}

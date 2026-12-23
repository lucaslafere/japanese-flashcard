import type { KanjiCard } from "./kanjiSets";

/** How many net correct answers make a card "dominado". */
export const masteryThreshold = 3;
const maxScore = 5;

export interface CardProgress {
  /** Net score: +1 per "Já sei"/correct answer, -1 per miss (0..maxScore). */
  score: number;
  correct: number;
  wrong: number;
}

export type ProgressMap = Record<string, CardProgress>;

export type MasteryLevel = "new" | "learning" | "mastered";

export function getMasteryLevel(progress: CardProgress | undefined): MasteryLevel {
  if (!progress || progress.score <= 0) {
    return "new";
  }
  return progress.score >= masteryThreshold ? "mastered" : "learning";
}

export function isMastered(progress: CardProgress | undefined): boolean {
  return getMasteryLevel(progress) === "mastered";
}

export function applyAnswer(
  progress: CardProgress | undefined,
  isCorrect: boolean,
): CardProgress {
  const current = progress ?? { score: 0, correct: 0, wrong: 0 };
  return isCorrect
    ? {
        score: Math.min(maxScore, current.score + 1),
        correct: current.correct + 1,
        wrong: current.wrong,
      }
    : {
        score: Math.max(0, current.score - 1),
        correct: current.correct,
        wrong: current.wrong + 1,
      };
}

export function countMastered(cards: KanjiCard[], progress: ProgressMap): number {
  return cards.filter((card) => isMastered(progress[card.id])).length;
}

/** Percent of the way to mastering every card; reaches 100 only when all are mastered. */
export function masteryPercent(cards: KanjiCard[], progress: ProgressMap): number {
  if (cards.length === 0) {
    return 0;
  }
  const points = cards.reduce(
    (sum, card) => sum + Math.min(masteryThreshold, progress[card.id]?.score ?? 0),
    0,
  );
  return Math.floor((points / (cards.length * masteryThreshold)) * 100);
}

export function hasStarted(cards: KanjiCard[], progress: ProgressMap): boolean {
  return cards.some((card) => {
    const entry = progress[card.id];
    return entry !== undefined && entry.correct + entry.wrong > 0;
  });
}

export function readStorage<T>(key: string, fallback: T, isValid: (value: unknown) => boolean): T {
  try {
    const raw = localStorage.getItem(key);
    if (!raw) {
      return fallback;
    }
    const parsed: unknown = JSON.parse(raw);
    return isValid(parsed) ? (parsed as T) : fallback;
  } catch {
    return fallback;
  }
}

export function writeStorage(key: string, value: unknown): boolean {
  try {
    localStorage.setItem(key, JSON.stringify(value));
    return true;
  } catch {
    return false;
  }
}

export const isPlainObject = (value: unknown) =>
  typeof value === "object" && value !== null && !Array.isArray(value);

/**
 * Guilt-free daily streak ("ofensiva"), all stored on the device.
 *
 * - A day counts after `dailyCardGoal` answered cards or one finished session.
 * - Streak freezes (start with 1, +1 every 7 streak days, max 2) are used
 *   automatically when a day is missed.
 * - With no freezes left, missing exactly yesterday offers a repair:
 *   finishing 2 sessions today saves the streak.
 * - 7 days in a row with no freeze or repair is a "semana perfeita".
 */

export const dailyCardGoal = 10;
export const repairSessionGoal = 2;
const maxFreezes = 2;

export interface DayActivity {
  cards: number;
  sessions: number;
}

export interface StreakState {
  days: Record<string, DayActivity>;
  /** Missed days covered by a freeze or a repair. */
  frozen: string[];
  freezes: number;
  /** Last day checked for automatic freezes. */
  processedThrough: string | null;
  repair: { missed: string; expires: string } | null;
  bestStreak: number;
  perfectWeeks: number;
}

export const initialStreakState: StreakState = {
  days: {},
  frozen: [],
  freezes: 1,
  processedThrough: null,
  repair: null,
  bestStreak: 0,
  perfectWeeks: 0,
};

export type StreakEvent = "freezeEarned" | "perfectWeek" | "repaired" | "dayComplete";

export function dateKey(date = new Date()): string {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, "0");
  const day = String(date.getDate()).padStart(2, "0");
  return `${year}-${month}-${day}`;
}

export function addDays(key: string, amount: number): string {
  const [year, month, day] = key.split("-").map(Number);
  return dateKey(new Date(year, month - 1, day + amount));
}

export function isDayComplete(state: StreakState, key: string): boolean {
  const day = state.days[key];
  return Boolean(day && (day.cards >= dailyCardGoal || day.sessions >= 1));
}

function countsForStreak(state: StreakState, key: string) {
  return isDayComplete(state, key) || state.frozen.includes(key);
}

function streakEndingAt(state: StreakState, key: string, clean = false): number {
  // Frozen days keep the streak alive but do not add to the count.
  let count = 0;
  let cursor = key;
  while (
    clean
      ? isDayComplete(state, cursor) && !state.frozen.includes(cursor)
      : countsForStreak(state, cursor)
  ) {
    if (isDayComplete(state, cursor)) {
      count += 1;
    }
    cursor = addDays(cursor, -1);
  }
  return count;
}

/** Current streak: includes today once it is done, otherwise ends yesterday. */
export function currentStreak(state: StreakState, today = dateKey()): number {
  return isDayComplete(state, today)
    ? streakEndingAt(state, today)
    : streakEndingAt(state, addDays(today, -1));
}

/** Days in a row with no freeze or repair. */
export function cleanStreak(state: StreakState, today = dateKey()): number {
  return isDayComplete(state, today)
    ? streakEndingAt(state, today, true)
    : streakEndingAt(state, addDays(today, -1), true);
}

export type FlameTier = "off" | "orange" | "sakura" | "gold";

export function flameTier(state: StreakState, today = dateKey()): FlameTier {
  if (currentStreak(state, today) === 0) {
    return "off";
  }
  const clean = cleanStreak(state, today);
  if (clean >= 30) {
    return "gold";
  }
  return clean >= 7 ? "sakura" : "orange";
}

/** Applies automatic freezes / repair offers for days that have passed. */
export function reconcile(state: StreakState, today = dateKey()): StreakState {
  const yesterday = addDays(today, -1);
  let next: StreakState = { ...state, frozen: [...state.frozen] };

  if (next.repair && next.repair.expires < today) {
    next.repair = null;
  }

  if (next.processedThrough === null) {
    return { ...next, processedThrough: yesterday };
  }

  let cursor = addDays(next.processedThrough, 1);
  while (cursor <= yesterday) {
    if (!countsForStreak(next, cursor)) {
      const streakBefore = streakEndingAt(next, addDays(cursor, -1));
      if (streakBefore > 0) {
        if (next.freezes > 0) {
          next.frozen.push(cursor);
          next.freezes -= 1;
        } else if (cursor === yesterday) {
          next.repair = { missed: cursor, expires: today };
        }
      }
    }
    cursor = addDays(cursor, 1);
  }

  next = { ...next, processedThrough: yesterday };
  return next;
}

export function recordActivity(
  state: StreakState,
  change: Partial<DayActivity>,
  today = dateKey(),
): { state: StreakState; events: StreakEvent[] } {
  const reconciled = reconcile(state, today);
  const wasComplete = isDayComplete(reconciled, today);
  const day = reconciled.days[today] ?? { cards: 0, sessions: 0 };
  let next: StreakState = {
    ...reconciled,
    days: {
      ...reconciled.days,
      [today]: {
        cards: day.cards + (change.cards ?? 0),
        sessions: day.sessions + (change.sessions ?? 0),
      },
    },
  };
  const events: StreakEvent[] = [];

  if (
    next.repair &&
    next.repair.expires === today &&
    next.days[today].sessions >= repairSessionGoal
  ) {
    next = {
      ...next,
      frozen: [...next.frozen, next.repair.missed],
      repair: null,
    };
    events.push("repaired");
  }

  if (!wasComplete && isDayComplete(next, today)) {
    events.push("dayComplete");
    const streak = currentStreak(next, today);
    if (streak % 7 === 0 && next.freezes < maxFreezes) {
      next = { ...next, freezes: next.freezes + 1 };
      events.push("freezeEarned");
    }
    const clean = cleanStreak(next, today);
    if (clean > 0 && clean % 7 === 0) {
      next = { ...next, perfectWeeks: next.perfectWeeks + 1 };
      events.push("perfectWeek");
    }
  }

  const streak = currentStreak(next, today);
  if (streak > next.bestStreak) {
    next = { ...next, bestStreak: streak };
  }

  return { state: next, events };
}

export type DayStatus = "done" | "frozen" | "today" | "missed" | "future";

/** Monday → Sunday of the current week, labelled S T Q Q S S D. */
export function weekStrip(
  state: StreakState,
  today = dateKey(),
): { key: string; label: string; status: DayStatus }[] {
  const [year, month, day] = today.split("-").map(Number);
  const weekday = (new Date(year, month - 1, day).getDay() + 6) % 7;
  const monday = addDays(today, -weekday);
  const labels = ["S", "T", "Q", "Q", "S", "S", "D"];
  return labels.map((label, index) => {
    const key = addDays(monday, index);
    let status: DayStatus;
    if (isDayComplete(state, key)) {
      status = "done";
    } else if (state.frozen.includes(key)) {
      status = "frozen";
    } else if (key === today) {
      status = "today";
    } else if (key > today) {
      status = "future";
    } else {
      status = "missed";
    }
    return { key, label, status };
  });
}

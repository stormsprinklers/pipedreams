// Each higher tier adds a complete field repair to the same invoice.
// Breakdowns are extra to scheduled service, rolled once per vehicle per day.
export const levels = {
  PVC: {
    label: "Easy",
    debt: 10000,
    payPercent: 125,
    pullSeconds: 7,
    clockRate: 0.8,
    rotorSpeed: 80,
    arcTolerance: 20,
    extra: 0,
    sickness: 1,
    breakdown: 0,
  },
  Galvanized: {
    label: "Medium",
    debt: 20000,
    payPercent: 100,
    pullSeconds: 11,
    clockRate: 1,
    rotorSpeed: 120,
    arcTolerance: 14,
    extra: 1,
    sickness: 1.5,
    breakdown: 1,
  },
  Brass: {
    label: "Hard",
    debt: 50000,
    payPercent: 80,
    pullSeconds: 15,
    clockRate: 1.125,
    rotorSpeed: 160,
    arcTolerance: 9,
    extra: 2,
    sickness: 2,
    breakdown: 2.5,
  },
} as const;
export type Difficulty = keyof typeof levels;
export const choices = Object.keys(levels) as Difficulty[];
export const validLevel = (value: unknown): value is Difficulty =>
  choices.includes(value as Difficulty);
// Wall-clock pacing only. Travel and billing already use game minutes.
export const minuteMs = (difficulty: Difficulty) =>
  1000 / levels[difficulty].clockRate;
export const sickChance = (base: number, difficulty: Difficulty) =>
  Math.min(100, Math.round(base * levels[difficulty].sickness * 10) / 10);

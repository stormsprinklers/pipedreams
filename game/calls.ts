import {
  adjustment,
  coverage,
  site,
  nozzleHeads,
  firstContract,
  venues,
  venueFor,
  systems,
} from "./layout";
import { levels, validLevel, type Difficulty } from "./difficulty";
import { cases } from "./cases";
import {
  activeUnit,
  atBase,
  changesToday,
  driver,
  emptyShop,
  managed,
  managerId,
  model,
  openShop,
  owned,
  renting,
  round,
  candidates,
  roster,
  roll,
  type Worker,
  type Run,
} from "./crew";
export const vehicles = [
  { name: "Old blue pickup", price: 0, slots: 16, age: 20 },
  { name: "City hatchback", price: 4250, slots: 12, age: 10 },
  { name: "Utility bed truck", price: 16500, slots: 32, age: 5 },
  { name: "Cargo van", price: 24500, slots: 48, age: 2 },
  { name: "Lamborghini Countach", price: 185000, slots: 6, age: 0 },
  { name: "Trail wagon", price: 8000, slots: 22, age: 14 },
];
export const interval = (id: number) => 40 - Math.min(20, vehicles[id].age);
// Side profiles for driving and vehicle thumbnails. Garage and sunrise use
// separate angled illustrations with their own tire anchors.
export function vehicleFrame(id: number) {
  const col = id % 2,
    row = Math.floor(id / 2);
  return {
    x: col * 627,
    y: row * 418,
    position: col * 100 + "% " + row * 50 + "%",
    baseline: [412, 404, 405, 404, 371, 371][id],
  };
}
export const certificate = (i: number) => i === 2 || i === 13;
export const reusable = (i: number) => i < 4 || i === 13 || i === 18;
export const goods = [
  {
    name: "Pipe wrench",
    price: 60,
    icon: "wrench" as const,
    use: "Open threaded risers for head repairs.",
  },
  {
    name: "Multimeter",
    price: 95,
    icon: "meter" as const,
    use: "Test solenoids for continuity.",
  },
  {
    name: "Valve certification",
    price: 140,
    icon: "valveClass" as const,
    use: "Qualify for valve rebuilds. Earn $30 extra per call.",
  },
  {
    name: "Pressure test kit",
    price: 180,
    icon: "gauge" as const,
    use: "Include a pressure report for $45 extra per call.",
  },
  {
    name: "PVC coupling",
    price: 10,
    icon: "coupling" as const,
    use: "Join a split lateral line.",
  },
  {
    name: "Sprinkler body",
    price: 20,
    icon: "spray" as const,
    use: "Replacement spray or rotor body, matched to the job.",
  },
  {
    name: "Solenoid",
    price: 25,
    icon: "solenoid" as const,
    use: "Replace a faulty solenoid.",
  },

  {
    name: "Waterproof splice pack",
    price: 8,
    icon: "splice" as const,
    use: "Seal field wiring.",
  },
  {
    name: "Controller service kit",
    price: 38,
    icon: "controller" as const,
    use: "Service power and station outputs.",
  },
  {
    name: "Rotary nozzle set",
    price: 35,
    icon: "nozzles" as const,
    use: "Reduce zone demand.",
  },
  {
    name: "Pressure regulator",
    price: 42,
    icon: "regulator" as const,
    use: "Limit downstream pressure.",
  },
  {
    name: "Check-valve head",
    price: 10,
    icon: "check" as const,
    use: "Replacement sprinkler with a built-in check valve to prevent low-head drainage.",
  },
  {
    name: "Valve rebuild kit",
    price: 30,
    icon: "diaphragm" as const,
    use: "Replace worn valve internals.",
  },
  {
    name: "Backflow certification",
    price: 320,
    icon: "backflowClass" as const,
    use: "Qualify for backflow calls.",
  },
  {
    name: "Backflow seal kit",
    price: 35,
    icon: "seals" as const,
    use: "Service check and housing seals.",
  },
  {
    name: "Approved ball valve",
    price: 80,
    icon: "ball" as const,
    use: "Replace a freeze-damaged shutoff.",
  },
  {
    name: "Valve bank kit",
    price: 95,
    icon: "bank" as const,
    use: "Rebuild on a Schedule 80 manifold.",
  },
  {
    name: "Stop and waste",
    price: 74,
    icon: "waste" as const,
    use: "Replace a buried shutoff.",
  },
  {
    name: "Valve locator",
    price: 125,
    icon: "locator" as const,
    use: "Trace buried station wires.",
  },
  {
    name: "Drip repair kit",
    price: 18,
    icon: "drip" as const,
    use: "Tube, plugs, barbs and closures.",
  },
];

const originals = [
  {
    title: "Low Pressure",
    client: "Mrs. Peterson",
    pay: 100,
    part: 4,
    tool: -1,
    spot: 0,
    note: "My sprinkler heads barely pop up. There’s a wet spot even on sunny days!",
  },
  coverage(0),
  {
    title: "Broken sprinkler",
    client: "Jo Williams",
    pay: 140,
    part: 5,
    tool: -1,
    spot: 1,
    note: "I heard a crunch under the mower. Now there’s a fountain in my yard!",
  },
  {
    title: "Front sprinklers won’t start",
    client: "Mr. Chen",
    pay: 180,
    part: 6,
    tool: 1,
    spot: 3,
    note: "The backyard gets water, but out front nothing comes on.",
  },
  {
    title: "Stuck Open",
    client: "Maya Brooks",
    pay: 210,
    part: -1,
    tool: 2,
    spot: 3,
    note: "The sprinklers never stop. Even unplugging the timer didn’t help.",
  },
  {
    title: "Mainline Leak",
    client: "Mrs. Peterson",
    pay: 230,
    part: 4,
    tool: 0,
    spot: 0,
    note: "The soggy spot is back. This time it bubbles even with the timer off!",
  },
];

const contracts = venues.map((v, n) =>
  v.order.map((kind, f) => {
    const property = site(firstContract + n);
    const head = f * 12 + (kind === 1 ? 1 : 6);
    const task =
      kind === 1 ? adjustment(property, head, "side head") : originals[kind];
    return {
      ...task,
      title: kind === 3 ? "Zone won’t start" : task.title,
      client: v.client,
      note: v.note,
      spot: kind === 2 ? 9 + head : task.spot,
      tile: 0,
      isolate: false,
      kind,
      area: v.areas[f],
      zone: f * 3 + (kind === 1 ? 1 : 2),
    };
  }),
);
export const winterization = firstContract + venues.length;
export const jobs = [
  ...originals.map((j, i) => ({ ...j, tile: 0, isolate: i === 4 || i === 5 })),
  ...cases,
  ...venues.map((v, i) => ({
    ...contracts[i][0],
    title: v.title,
    pay: contracts[i].reduce((total, t) => total + t.pay, 125),
  })),
  {
    title: "Winterization",
    client: originals[4].client,
    note: "Could you get the sprinklers ready for the first freeze?",
    spot: 3,
    tile: 6,
    tool: -1,
    part: -1,
    pay: 185,
    isolate: true,
  },
];
export const capacity = (s: Save) => vehicles[s.vehicle].slots;
export const gas = 8,
  closing = 720;
export const deadlines = [90, 270, 450, 630];
export type Mode =
  | "schedule"
  | "incoming"
  | "work"
  | "depart"
  | "shopping"
  | "supplier"
  | "restocking"
  | "garage";
export type Program = {
  // Additional start times for the slope program (station 1 only).
  repeats?: number[];
  // Legacy saves stored the delay instead of actual start times.
  soak?: number;
  start: number;
  days: boolean[];
  durations: number[];
  season: number;
};
export const defaultProgram: Program = {
  start: -1,
  days: Array(7).fill(true),
  durations: Array(Math.max(12, ...systems.map((s) => s.zones.length))).fill(
    15,
  ),
  season: 100,
};
export function startTimes(program: Program) {
  const { start, soak, durations } = program;
  const spacing = soak && start >= 0 ? durations[0] + soak : 0;
  return [
    start,
    ...(program.repeats ??
      (spacing ? [start + spacing, start + 2 * spacing] : [-1, -1])),
  ];
}
export function timerTime(minute: number) {
  if (minute < 0) return "OFF";
  const time = 480 + minute;
  return (
    (Math.floor(time / 60) % 12 || 12) +
    ":" +
    String(time % 60).padStart(2, "0") +
    (time < 720 ? " AM" : " PM")
  );
}
export const originalProfile = {
  company: "Pipe Dreams",
  name: "Alex",
  female: false,
  style: 0,
  color: "#18616a",
  mark: 2,
  skin: 0,
  hair: 0,
  beard: 0,
  outfit: 0,
  eyes: 0,
};
export type Profile = typeof originalProfile;
export type Chapter =
  | "legacy"
  | "company"
  | "technician"
  | "match"
  | "mail"
  | "will"
  | "inheritance"
  | "promise"
  | "pack"
  | "airport"
  | "flight"
  | "keys"
  | "ready";
export const initial = {
  town: {
    minute: 0,
    place: "" as "" | import("./town").Place,
    met: [] as string[],
    stories: [] as string[],
    mealDay: 0,
    wateringDay: 0,
    watered: 0,
    fullCan: false,
  },
  profile: originalProfile,
  chapter: "ready" as Chapter,
  revenue: 0,
  interestPaid: 0,
  loan: {
    original: 0,
    principal: 0,
    paid: 0,
    dueDay: 0,
    bankrupt: false,
    receipt: "",
  },
  greeted: false,
  mood: 0,
  canceled: false,
  leftEarly: false,
  difficulty: "PVC" as Difficulty,
  nextDifficulty: null as Difficulty | null,
  music: 35,
  repairVersion: 4,
  learnedRepairs: [] as number[],
  effects: 65,
  speed: 30,
  vehicle: 0,
  // Original saves index service dates by model. Extra fleet units get
  // individual keys from 6 onward, even for identical models.
  duplicate: -1,
  models: [] as number[],
  shop: emptyShop,
  due: [21, 0, 0, 0, 0, 0],
  profit: 0,
  training: "",
  appointments: deadlines,
  programs: {} as Record<number, Program>,
  passes: 0,
  until: 0,
  automatic: false,
  // Mechanical overrides stay open independently of the controller clock.
  bleeds: [] as number[],
  enabled: true,
  day: 1,
  cash: 50,
  rep: 0,
  completedJobs: 0,
  reviews: [] as number[],
  lastReview: 0,
  lastPayment: 0,
  garageTrip: false,
  work: { step: 0, values: {} as Record<string, number> },
  issue: 0,
  located: false,
  coverageRound: 0,
  inventory: goods.map((_, i) => Number(i === 4)),
  shelf: goods.map(() => 0),
  minute: 0,
  mode: "schedule" as Mode,
  route: [0, 1, 2, 3],
  call: 0,
  done: false,
  stage: 0,
  main: true,
  zone: 0,
  tested: false,
  late: 0,
  missed: 0,
  earned: 0,
  spent: 0,
  trips: 0,
  fuel: 0,
  results: [] as string[],
};
export type Save = typeof initial;
export function newStory(s: Save = initial): Save {
  return {
    ...s,
    chapter: "company",
    loan: {
      ...initial.loan,
      original: levels[s.difficulty].debt * 100,
      principal: levels[s.difficulty].debt * 100,
      dueDay: 30 * Math.ceil((s.day + 3) / 30),
    },
  };
}
// Ledger uses cents. One 30-day season is a quarter of the game's year.
const quarterly = 0.05 / 4;
export function statement(s: Save) {
  const { principal, paid, dueDay, original } = s.loan;
  const installment = Math.round(
    (original * quarterly) / (1 - (1 + quarterly) ** -12),
  );
  const remaining = dueDay - s.day;
  const interest = Math.round(principal * quarterly);
  const payment =
    paid === 11
      ? principal + interest
      : Math.min(installment, principal + interest);
  const payoff =
    principal +
    Math.round(
      (principal *
        quarterly *
        Math.max(0, 29 - remaining + s.minute / closing)) /
        30,
    );
  return {
    payment,
    interest,
    payoff,
    remaining,
    warning: principal > 0 && remaining <= 3,
  };
}
export const dollars = (cents: number) =>
  (cents / 100).toLocaleString("en-US", { style: "currency", currency: "USD" });
export function payOff(s: Save): Save {
  const { payoff } = statement(s);
  if (!payoff || s.loan.bankrupt || Math.round(s.cash * 100) < payoff) return s;
  const interest = (payoff - s.loan.principal) / 100;
  return {
    ...s,
    cash: (Math.round(s.cash * 100) - payoff) / 100,
    interestPaid: round(s.interestPaid + interest),
    spent: round(s.spent + interest),
    loan: {
      ...s.loan,
      principal: 0,
      receipt: "Paid in full · " + dollars(payoff),
    },
  };
}
function closeSeason(s: Save): Save {
  const { payment, interest, remaining } = statement(s);
  if (!payment || remaining > 0)
    return { ...s, loan: { ...s.loan, receipt: "" } };
  const cash = (Math.round(s.cash * 100) - payment) / 100;
  if (cash < 0)
    return {
      ...s,
      mode: "garage",
      loan: { ...s.loan, bankrupt: true, receipt: "" },
    };
  return {
    ...s,
    cash,
    spent: round(s.spent + interest / 100),
    interestPaid: round(s.interestPaid + interest / 100),
    loan: {
      original: s.loan.original,
      principal: s.loan.principal + interest - payment,
      paid: s.loan.paid + 1,
      dueDay: s.loan.dueDay + 30,
      bankrupt: false,
      receipt: "Auto-payment · " + dollars(payment),
    },
  };
}
export const resale = (id: number) => vehicles[id].price / 2;
export const current = (s: Save) => s.route[s.call] ?? 0; // Empty winter schedules still mount the hidden yard.
export const tasksFor = (id: number) => contracts[id - firstContract];
export function setDifficulty(s: Save, level: Difficulty): Save {
  if (s.mode === "schedule" || s.mode === "garage")
    return { ...s, difficulty: level, nextDifficulty: null };
  return { ...s, nextDifficulty: level === s.difficulty ? null : level };
}
export const repairCount = (s: Save, id = current(s)) =>
  (tasksFor(id)?.length ?? 1) + levels[s.difficulty].extra;

// Use the property's real head locations and zone assignments. Secondary
// faults use the basic kit, keeping a no-parts call viable with an empty wallet.
function makeExtras(
  id: number,
  property: number,
  round: number,
  variant: number,
) {
  const plan = systems[property],
    contract = tasksFor(id);
  const skip = new Set(
    contract?.map((t) => t.spot - 9) ?? [id === 1 ? coverage(round).index : 0],
  );
  const used = new Set(contract?.map((t) => t.zone) ?? [1]);
  const choices = [1, 32, 12].filter(
    (k) => k !== id && !contract?.some((t) => t.kind === k),
  );
  const indexes = plan.heads.flatMap((h, i) =>
    !skip.has(i) && (!contract || i < 36) && !(id === 8 && h.zone === 1)
      ? [i]
      : [],
  );
  return [0, 1].map((n) => {
    const fresh = indexes.filter((i) => !used.has(plan.heads[i].zone));
    const pool = fresh.length ? fresh : indexes;
    const index = pool[(variant + n * 7) % pool.length];
    indexes.splice(indexes.indexOf(index), 1);
    const head = plan.heads[index],
      zone = head.zone;
    used.add(zone);
    const kind = choices[(variant + n) % choices.length];
    const position =
      head.arc > 6.27
        ? "center head"
        : head.arc < 1.6
          ? "corner head"
          : "side head";
    const task =
      kind === 1 ? adjustment(property, index, position) : jobs[kind];
    const area =
      venueFor(id)?.areas[Math.floor(index / 12)] ?? "Sprinkler " + (index + 1);
    return {
      ...task,
      kind,
      spot: 9 + index,
      zone,
      area,
      client: jobs[id].client,
      note: jobs[id].note,
    };
  });
}
const extraCache = new Map<string, ReturnType<typeof makeExtras>>();
function extras(s: Save, id: number) {
  const property = site(id, s.coverageRound),
    variant = (s.day + id) % 36;
  const key = [id, property, s.coverageRound % 8, variant].join();
  let result = extraCache.get(key);
  if (!result) {
    result = makeExtras(id, property, s.coverageRound, variant);
    extraCache.set(key, result);
  }
  return result;
}
export function taskFor(s: Save) {
  const id = current(s),
    contract = tasksFor(id);
  const original = contract?.[s.issue];
  if (original) return original;
  // A winterization always ends with the blowout, after any live repairs.
  const offset = s.issue - (id === winterization ? 0 : (contract?.length ?? 1));
  if (offset >= 0 && offset < levels[s.difficulty].extra)
    return extras(s, id)[offset];
}
export function workOrder(s: Save, id = current(s)) {
  const original = tasksFor(id) ?? [
    {
      area: id === winterization ? "All zones" : "First call",
      zone: id === winterization ? 0 : 1,
      title: jobs[id].title,
    },
  ];
  const count = levels[s.difficulty].extra;
  if (!count) return original;
  const added = extras(s, id).slice(0, count);
  return id === winterization
    ? [...added, ...original]
    : [...original, ...added];
}
export const repairKind = (s: Save) => taskFor(s)?.kind ?? current(s);
export const testZone = (s: Save) => taskFor(s)?.zone ?? 1;
export const stationOpen = (s: Save, z: number) =>
  s.zone === z || s.bleeds.includes(z);
export function pipeKnock(previous: Save | null, next: Save) {
  if (!previous || next.mode !== "work" || previous.mode !== "work" ||
      previous.call !== next.call || previous.issue !== next.issue ||
      next.stage === 3 || previous.stage === 3 ||
      repairKind(next) !== 11 || repairKind(previous) !== 11) return false;
  const zones = [previous.zone, next.zone, ...previous.bleeds, ...next.bleeds];
  return zones.some(z => z > 0 && (previous.main && stationOpen(previous, z)) !==
    (next.main && stationOpen(next, z)));
}
export const hasNextIssue = (s: Save) => s.issue + 1 < repairCount(s);
export const activeJob = (
  s: Save,
): (typeof jobs)[number] | ReturnType<typeof coverage> =>
  repairKind(s) === 8
    ? { ...jobs[8], spot: 9 + (nozzleHeads[s.work.step] ?? nozzleHeads[0]) }
    : (taskFor(s) ??
      (current(s) === 1 ? coverage(s.coverageRound) : jobs[current(s)]));
export function canLogRepair(s: Save) {
  return (
    s.stage === 3 &&
    s.mode === "work" &&
    !s.done &&
    s.greeted &&
    s.tested &&
    !s.bleeds.length &&
    !s.zone &&
    s.main &&
    hasNextIssue(s) &&
    (!taskFor(s) || s.located) &&
    missing(s) < 0
  );
}
export function nextIssue(s: Save): Save {
  if (!canLogRepair(s)) return s;
  return {
    ...s,
    work: initial.work,
    issue: s.issue + 1,
    stage: 0,
    located: false,
    tested: false,
  };
}
export const reputationStars = (points: number) =>
  Math.min(100, Math.max(0, points)) / 20;
// Do not round a locked tier up to an apparently unlocked 3.0 or 4.0.
export function ratingLabel(points: number) {
  const stars = reputationStars(points);
  const rounded = stars.toFixed(1);
  return [3, 4, 5].includes(+rounded) && stars < +rounded
    ? (+rounded - 0.1).toFixed(1)
    : rounded;
}
export function reviewsToCommercial(s: Save) {
  // Each 5-star review adds one point above the four-star target.
  return Math.max(0, s.reviews.reduce((gap, stars) => gap + 4 - stars, 0));
}
const eligible = (rep: number, id: number) =>
  id === 7
    ? false
    : venueFor(id)
      ? reputationStars(rep) >= 4
      : !certificate(jobs[id].tool) || reputationStars(rep) >= 3;
const available = (rep: number) =>
  jobs
    .slice(0, firstContract)
    .map((_, id) => id)
    .filter((id) => eligible(rep, id));
export const load = (items: number[]) =>
  items.reduce((sum, n, i) => sum + (certificate(i) ? 0 : n), 0);
export function requirements(i: number) {
  const j = jobs[i];
  const tasks = tasksFor(i);
  if (tasks)
    return goods.map((_, k) =>
      reusable(k)
        ? Number(tasks.some((t) => t.tool === k))
        : tasks.filter((t) => t.part === k).length,
    );
  return goods.map((_, k) =>
    k === j.tool ? 1 : k === j.part ? (i === 5 ? 2 : 1) : 0,
  );
}
export function missing(s: Save) {
  return requirements(current(s)).findIndex((n, i) => n > s.inventory[i]);
}
export function reward(s: Save) {
  return rate(s, current(s));
}
export function rate(s: Save, id: number) {
  const standard =
    Math.round(jobs[id].pay * (1 + Math.min(100, Math.max(0, s.rep)) / 100)) +
    s.inventory[2] * 30 +
    s.inventory[3] * 45;
  return Math.round((standard * levels[s.difficulty].payPercent) / 100);
}
export function clock(time: number) {
  const m = 480 + Math.floor(time / 15) * 15,
    h = Math.floor(m / 60);
  return (
    (h % 12 || 12) +
    ":" +
    String(m % 60).padStart(2, "0") +
    (h >= 12 ? " PM" : " AM")
  );
}
const seasons = ["Spring", "Summer", "Fall", "Winter"] as const;
export function calendar(day: number) {
  const year = Math.floor((day - 1) / 120) + 1,
    date = ((day - 1) % 30) + 1;
  const season = seasons[Math.floor((day - 1) / 30) % 4];
  // Forecast is stable on reload. Offset the storm fronts each year.
  const front = ((date + 3 * (year - 1) - 1) % 30) + 1;
  const weather =
    season === "Fall" && date >= 15 && [1, 6].includes((date + year) % 9)
      ? "Snow"
      : season === "Winter" && front % 3 === 0
        ? "Snow"
        : (season === "Spring" || season === "Fall") &&
            [3, 4, 9, 13, 18, 22, 23, 29].includes(front)
          ? "Rain"
          : "Clear";
  return { season, date, year, weather };
}
export function nextOpening(s: Save) {
  let next = tomorrow(s);
  while (
    !next.route.length &&
    !statement(next).warning &&
    !next.loan.receipt &&
    !changesToday(next) &&
    !next.loan.bankrupt
  )
    next = tomorrow(next);
  return next;
}
export function tomorrow(s: Save) {
  if (s.loan.bankrupt) return s;
  s = closeSeason(s);
  if (s.loan.bankrupt) return s;
  const day = s.day + 1;
  const { season, date } = calendar(day);
  const pool = available(s.rep);
  const route = deadlines.map(
    (_, n) => pool[((day - 1) * deadlines.length + n) % pool.length],
  );
  if (
    !route.some((id) => jobs[id].tool < 0 && jobs[id].part < 0) &&
    route.every(
      (id) => certificate(jobs[id].tool) && !s.inventory[jobs[id].tool],
    )
  )
    route[3] = 1;
  if (reputationStars(s.rep) >= 4)
    route[2] = firstContract + ((day - 1) % venues.length);
  // Always offer a no-material call if the owner needs to rebuild cash.
  if (s.cash < 155 && !route.includes(1)) route[0] = 1;

  if (s.cash < 155 && route[0] !== 1) {
    const i = route.indexOf(1);
    route[i] = route[0];
    route[0] = 1;
  }
  if (
    current(s) !== winterization &&
    s.leftEarly &&
    !s.canceled &&
    eligible(s.rep, current(s)) &&
    !route.includes(current(s))
  )
    route[venueFor(current(s)) ? 2 : 3] = current(s);
  if (season === "Fall") route[1] = winterization;
  if (season === "Winter") {
    route.length = 0;
    if ((date - 3) % 7 === 0) route.push(date % 2 ? 5 : 0);
  }
  return openShop(
    {
      ...initial,
      town: { ...s.town, minute: 0, place: "", fullCan: false },
      chapter: s.chapter,
      profile: s.profile,
      loan: s.loan,
      revenue: s.revenue,
      vehicle: s.vehicle,
      models: s.models,
      duplicate: s.duplicate,
      due: s.due,
      difficulty: s.nextDifficulty ?? s.difficulty,
      music: s.music,
      learnedRepairs: s.learnedRepairs,
      effects: s.effects,
      speed: s.speed,
      profit: round(s.profit + net(s)),
      programs: s.programs,
      day,
      coverageRound:
        s.coverageRound +
        Number(s.route.slice(0, s.call + Number(s.done)).includes(1)),
      route,
      inventory: s.inventory,
      shelf: s.shelf,
      cash: s.cash,
      rep: s.rep,
      completedJobs: s.completedJobs,
      reviews: s.reviews,
    },
    s,
  );
}
export const net = (s: Save) =>
  round(s.earned + s.shop.sales - s.spent - s.fuel);
export const unfinished = (s: Save) =>
  s.mode === "schedule" || s.training
    ? 0
    : Math.max(0, s.route.length - s.call - Number(s.done));
// The customer uses the same review odds for owner and employee visits.
function customerReview(mood: number, chance: number) {
  return chance < [0.5, 0.6, 0.7][mood] ? [5, 3, 1][mood] : 0;
}
// Roll once per accepted call. Keep early reviews private until ten paid jobs.
function review(s: Save, mood: number, paid: boolean, random: () => number) {
  const lastReview = customerReview(mood, random());
  const reviews = lastReview ? [...s.reviews, lastReview] : s.reviews;
  const completedJobs = s.completedJobs + Number(paid);
  return {
    lastReview,
    reviews,
    completedJobs,
    rep: reviewScore(completedJobs, reviews),
  };
}
function reviewScore(count: number, ratings: number[]) {
  return count >= 10 && ratings.length
    ? (ratings.reduce((a, b) => a + b, 0) * 20) / ratings.length
    : 0;
}
export function finish(s: Save, cancel = false, random = Math.random): Save {
  if (s.mode === "garage") return s;
  s = settleRuns(s, closing);
  const missed = unfinished(s);
  let reviewed = s;
  for (let i = 0; i < missed; i++)
    reviewed = { ...reviewed, ...review(reviewed, 2, false, random) };
  const leftEarly = missed > 0 && !s.done && s.minute < closing;
  return {
    ...reviewed,
    leftEarly,
    canceled: leftEarly && cancel,
    mood: leftEarly ? 2 : s.mood,
    mode: "garage",
    missed,
    bleeds: [],
    zone: 0,
  };
}
export function tick(s: Save, delta: number): Save {
  if (s.mode === "schedule" || s.mode === "garage") return s;
  const minute = Math.min(closing, s.minute + delta);
  if (minute >= closing) return finish({ ...s, minute });
  const property = site(current(s), s.coverageRound);
  const program = s.programs[property] ?? defaultProgram;
  let { zone, until, automatic, passes } = s;
  const starts = startTimes(program);
  // Crossing any enabled start also works after a time jump or a saved pause.
  if (
    repairKind(s) !== winterization &&
    s.enabled &&
    program.days[(s.day - 1) % 7]
  ) {
    starts.forEach((start, i) => {
      if (start > s.minute && start <= minute) {
        zone = 0;
        until = start;
        automatic = true;
        passes = i;
      }
    });
  }
  while (until && until <= minute) {
    if (
      automatic &&
      zone === 1 &&
      starts.slice(passes + 1).some((start) => start >= until)
    ) {
      zone = 0;
      until = 0;
      automatic = false;
      break;
    }
    if (
      !automatic ||
      (property < 5 && zone >= program.durations.length) ||
      zone >= systems[property].zones.length
    ) {
      zone = 0;
      until = 0;
      automatic = false;
      break;
    }
    until += Math.max(
      1,
      Math.round(((program.durations[zone] ?? 15) * program.season) / 100),
    );
    zone++;
  }
  return settleRuns({ ...s, minute, zone, until, automatic, passes }, minute);
}
// RUN arms the clock. It never replays an earlier start or runs a selected
// manual station. Only a program due this minute can start immediately.
export function armTimer(s: Save): Save {
  if (s.enabled || s.mode !== "work") return s;
  return tick({ ...s, enabled: true, minute: s.minute - 1 }, 1);
}
const idle = { zone: 0, until: 0, automatic: false, passes: 0 };
export const driveMinutes = 30;
export const supplyCost = (s: Save) =>
  s.done ? { minutes: 30, price: 4 } : { minutes: 60, price: gas };
export const visitSupplier = (s: Save) => visit(s, false);
export const visitGarage = (s: Save) => visit(s, true);
function visit(s: Save, garageTrip: boolean): Save {
  const { price, minutes } = supplyCost(s);
  if (s.mode !== "work" || s.cash < price || s.minute + minutes >= closing)
    return s;
  // A crew member can finish during this drive. Charge fuel against the
  // settled balance, including their pay, parts, wages and resupply trips.
  const after = tick(s, minutes);
  return {
    ...after,
    mode: "shopping",
    garageTrip,
    cash: round(after.cash - price),
    trips: after.trips + 1,
    fuel: after.fuel + price,
  };
}
export function travel(s: Save): Save {
  const stop = s.mode === "supplier" || s.mode === "restocking";
  if (stop && !s.done) return { ...s, ...idle, mode: "incoming" };
  if (s.mode === "shopping")
    return { ...s, mode: s.garageTrip ? "restocking" : "supplier" };
  if (s.mode === "depart" || stop) {
    const call = s.call + 1;
    const route = s.route;
    if (call >= route.length) return finish(s);
    const minute = s.minute + driveMinutes;
    if (minute >= closing) return finish({ ...s, minute: closing });
    return {
      ...settleRuns(s, minute),
      ...idle,
      bleeds: [],
      enabled: true,
      minute,
      call,
      greeted: false,
      mood: 0,
      route,
      stage: 0,
      issue: 0,
      work: initial.work,
      located: false,
      done: false,
      main: true,
      tested: false,
      mode: "incoming",
    };
  }
  if (s.mode !== "incoming") return s;
  if (s.results.length > s.call) return { ...s, mode: "work" };
  const delay = s.minute - s.appointments[s.call];
  const late = Number(delay > 0);
  const property = site(current(s), s.coverageRound);
  const programs = { ...s.programs };
  if (current(s) === 13)
    programs[property] = { ...defaultProgram, start: 15, repeats: [-1, -1] };
  if (current(s) === 27 || current(s) === 26) {
    const durations = defaultProgram.durations.slice();
    if (current(s) === 27) durations[0] = 0;
    programs[property] = { ...defaultProgram, durations };
  }
  return {
    ...s,
    programs,
    mode: "work",
    ...idle,
    enabled: true,
    mood: delay > 240 ? 2 : late,
    results: [...s.results, late ? "Late" : "On time"],
    late: s.late + late,
  };
}
export function winterReady(s: Save) {
  return (
    !s.main &&
    !s.bleeds.length &&
    !s.zone &&
    !s.enabled &&
    !s.work.values.connected &&
    nextPurge(s) === 0
  );
}
export function nextPurge(s: Save) {
  const count = systems[site(winterization)].zones.length;
  for (let z = count; z > 0; z--) if (!s.work.values["clear" + z]) return z;
  return 0;
}
// The rental has a preset regulator. The timing challenge is stopping at mist.
export function airWindow(zone: number) {
  const mist = 1100 + ((zone * 389) % 1150);
  return { mist, limit: mist + 850 };
}
export function blowout(
  s: Save,
  action: "connect" | "purge" | "disconnect",
  ms = 0,
): Save {
  if (
    repairKind(s) !== winterization ||
    s.mode !== "work" ||
    s.stage === 3 ||
    !s.greeted ||
    s.main ||
    s.done
  )
    return s;
  const values = { ...s.work.values },
    z = nextPurge(s);
  if (action === "connect") {
    if (values.connected || s.zone || s.enabled || s.bleeds.length) return s;
    values.connected = 1;
  } else if (action === "purge") {
    const { mist, limit } = airWindow(z);
    if (
      !values.connected ||
      !z ||
      s.zone !== z ||
      s.automatic ||
      ms < mist ||
      ms > limit
    )
      return s;
    values["clear" + z] = 1;
  } else {
    if (!values.connected || s.zone || s.enabled || z) return s;
    values.connected = 0;
  }
  const done = action === "disconnect";
  return {
    ...s,
    work: { step: s.work.step + 1, values },
    tested: done,
    stage: done ? 3 : 2,
    learnedRepairs:
      done && !s.learnedRepairs.includes(winterization)
        ? [...s.learnedRepairs, winterization]
        : s.learnedRepairs,
  };
}
export function collect(s: Save, random = Math.random): Save {
  if (
    s.mode !== "work" ||
    !s.greeted ||
    hasNextIssue(s) ||
    (taskFor(s) && !s.located) ||
    s.done ||
    !s.tested ||
    s.stage !== 3 ||
    missing(s) >= 0 ||
    (current(s) === winterization ? !winterReady(s) : !s.main || !s.enabled) ||
    s.zone !== 0 ||
    s.bleeds.length
  )
    return s;
  const req = requirements(current(s)),
    pay = reward(s);
  return {
    ...s,
    cash: Math.round((s.cash + pay) * 100) / 100,
    revenue: s.revenue + pay,
    earned: s.earned + pay,
    ...review(s, s.mood, true, random),
    lastPayment: pay,
    done: true,
    inventory: s.inventory.map((n, i) => (reusable(i) ? n : n - req[i])),
  };
}
// Before dispatch the player can buy stock without starting a trip or the shift clock.
export const beforeRoute = (s: Save) =>
  s.mode === "schedule" &&
  !s.town.place &&
  !s.shop.covering &&
  !s.loan.bankrupt;
export function buy(s: Save, i: number): Save {
  if (
    (s.mode !== "supplier" && !beforeRoute(s)) ||
    goods[i].price > s.cash ||
    certificate(i) ||
    (reusable(i) && (s.inventory[i] || s.shelf[i]))
  )
    return s;
  const price = goods[i].price;
  const store =
    i !== 2 && load(s.inventory) >= capacity(s) ? "shelf" : "inventory";
  const items = s[store].slice();
  items[i]++;
  return {
    ...s,
    [store]: items,
    cash: Math.round((s.cash - price) * 100) / 100,
    spent: round(s.spent + price),
  };
}
export function shift(s: Save, i: number, n: number) {
  if (
    !goods[i] ||
    (n !== 1 && n !== -1) ||
    !["schedule", "garage", "supplier", "restocking"].includes(s.mode) ||
    certificate(i)
  )
    return s;
  if (n > 0 ? load(s.inventory) >= capacity(s) || !s.shelf[i] : !s.inventory[i])
    return s;
  const inventory = s.inventory.slice(),
    shelf = s.shelf.slice();
  inventory[i] += n;
  shelf[i] -= n;
  return { ...s, inventory, shelf };
}
export const dueNow = (s: Save, unit = activeUnit(s)) =>
  !!s.due[unit] && s.day >= s.due[unit];
export const bill = (s: Save, unit = activeUnit(s)) =>
  60 + vehicles[model(s, unit)].age * 3;
export function service(s: Save, unit = activeUnit(s)) {
  if (!atBase(s) || !dueNow(s, unit)) return s;
  const due = s.due.slice();
  due[unit] = s.day + interval(model(s, unit));
  return {
    ...s,
    due,
    cash: round(s.cash - bill(s, unit)),
    spent: round(s.spent + bill(s, unit)),
  };
}
export function buyUnit(s: Save, id: number): Save {
  if (
    !atBase(s) ||
    id === 0 ||
    !vehicles[id] ||
    s.cash < vehicles[id].price ||
    owned(s).length >= renting(s).bays
  )
    return s;
  const unit = !s.due[id] ? id : s.due.length;
  const due = s.due.slice(),
    models = s.models.slice();
  due[unit] = s.day + interval(id);
  if (unit >= 6) models[unit - 6] = id;
  const price = vehicles[id].price;
  return {
    ...s,
    due,
    models,
    cash: round(s.cash - price),
    spent: round(s.spent + price),
  };
}
export function driveUnit(s: Save, unit: number): Save {
  if (!atBase(s) || !s.due[unit] || unit === activeUnit(s) || driver(s, unit))
    return s;
  const vehicle = model(s, unit);
  return {
    ...s,
    vehicle,
    duplicate: unit >= 6 ? unit : -1,
    ...fitStock(s, vehicle),
  };
}
export function sellUnit(s: Save, unit: number): Save {
  if (!s.due[unit] || unit === 0 || !atBase(s)) return s;
  const type = model(s, unit),
    price = resale(type),
    due = s.due.slice();
  due[unit] = 0;
  const active = activeUnit(s) === unit ? 0 : activeUnit(s);
  const people = s.shop.people.map((w) =>
    w.unit === unit || w.unit === active ? { ...w, unit: -1 } : w,
  );
  return {
    ...s,
    due,
    vehicle: model(s, active),
    duplicate: active >= 6 ? active : -1,
    ...fitStock(s, model(s, active)),
    cash: round(s.cash + price),
    shop: {
      ...s.shop,
      people,
      sales: s.shop.sales + price,
      message:
        "Sold " + vehicles[type].name + " for $" + price.toLocaleString(),
    },
  };
}
export function vehicleChange(s: Save, id: number) {
  return driveUnit(s.due[id] ? s : buyUnit(s, id), id);
}
function fitStock(s: Save, id: number) {
  const inventory = s.inventory.slice();
  const shelf = s.shelf.slice();
  let excess = load(inventory) - vehicles[id].slots;
  // Store duplicate parts first, then single parts, then tools.
  for (const pass of ["duplicates", "parts", "tools"]) {
    for (let i = inventory.length - 1; i >= 0 && excess > 0; i--) {
      if (certificate(i) || reusable(i) !== (pass === "tools")) continue;
      const keep = pass === "duplicates" ? 1 : 0;
      const moved = Math.min(excess, Math.max(0, inventory[i] - keep));
      inventory[i] -= moved;
      shelf[i] += moved;
      excess -= moved;
    }
  }
  return { inventory, shelf };
}
export function train(s: Save, i: number): Save {
  if (
    s.mode !== "schedule" ||
    !certificate(i) ||
    s.inventory[i] ||
    s.cash < goods[i].price
  )
    return s;
  const inventory = s.inventory.slice();
  inventory[i] = 1;
  return {
    ...s,
    inventory,
    cash: Math.round((s.cash - goods[i].price) * 100) / 100,
    spent: round(s.spent + goods[i].price),
    training: goods[i].name,
    mode: "garage",
    minute: closing,
  };
}
export function book(s: Save, selected: number[]): Save {
  const slots = s.route.map((_, n) => n).filter((n) => selected.includes(n));
  if (
    s.mode !== "schedule" ||
    s.loan.bankrupt ||
    !!s.town.place ||
    !slots.length ||
    dueNow(s) ||
    slots.some((n) => {
      if (s.appointments[n] < s.minute) return true;
      return !qualified(s, s.route[n]);
    })
  )
    return s;
  return {
    ...s,
    mode: "incoming",
    ...idle,
    enabled: true,
    route: slots.map((n) => s.route[n]),
    appointments: slots.map((n) => s.appointments[n]),
  };
}

// Dispatch uses offer indexes, since two separate customers can need the
// same repair. An unselected stop is never part of an accepted route.
export const OWNER = -1,
  PASS = -2;
export function offers(s: Save) {
  const list = s.route.map((job, i) => ({ job, time: s.appointments[i] }));
  const pool = available(s.rep),
    season = calendar(s.day).season;
  if (!list.length || season === "Winter") return list;
  const count = roster(s).length * 2;
  for (let i = 0; i < count; i++) {
    let job = pool[(s.day * 7 + i) % pool.length];
    if (season === "Fall" && i % 4 === 1) job = winterization;
    if (s.rep >= 80 && i % 5 === 2)
      job = firstContract + ((s.day + Math.floor(i / 5)) % venues.length);
    list.push({ job, time: deadlines[i % 4] });
  }
  return list.filter((o) => o.time >= s.minute).sort((a, b) => a.time - b.time);
}
export function readyWorkers(s: Save) {
  return roster(s).filter(
    (w) =>
      w.unit >= 0 &&
      s.due[w.unit] > s.day &&
      w.unit !== activeUnit(s) &&
      (!w.ask || managed(s)),
  );
}
export function qualified(s: Save, id: number) {
  return (
    eligible(s.rep, id) &&
    requirements(id).every((q, i) => !certificate(i) || s.inventory[i] >= q)
  );
}
export function distribute(s: Save) {
  const crew = readyWorkers(s).map(w => ({
    id: w.id, calls: 0, elapsed: s.minute,
    slots: vehicles[model(s, w.unit)].slots,
    stock: vehicles[model(s, w.unit)].slots,
  }));
  return offers(s).map(({ job, time }) => {
    if (!qualified(s, job)) return PASS;
    // Budget for the work, driving and restocks, without peeking at the
    // day's random rolls. Leave unrealistic appointments open for the owner.
    const tasks = repairCount(s, job);
    const needed = kitSize(tasks, requirements(job));
    let best: typeof crew[number] | undefined, finish = Infinity;
    for (const tech of crew) {
      if (tech.calls >= 4 || (best && best.calls < tech.calls)) continue;
      const trips = resupplies(needed, tech.stock, tech.slots);
      const arrival = tech.elapsed + (tech.calls ? driveMinutes : 0) + trips * 60;
      const person = candidates[tech.id];
      const buffer = Math.ceil((105 * person.delay + 65 * person.mistake) / 100);
      const end = arrival + laborTime(tasks, tech.id, false) + buffer;
      if (arrival > time || end > closing) continue;
      if (!best || tech.calls < best.calls || end < finish) {
        best = tech;
        finish = end;
      }
    }
    if (!best) return PASS;
    best.calls++;
    best.elapsed = finish;
    best.stock += resupplies(needed, best.stock, best.slots) * best.slots - needed;
    return best.id;
  });
}
const kitSize = (tasks: number, supplies: number[]) => 5 + tasks * 3 + load(supplies);
const resupplies = (needed: number, stock: number, slots: number) =>
  Math.max(0, Math.ceil((needed - stock) / slots));
const laborTime = (tasks: number, id: number, mistake: boolean) =>
  Math.round((60 + tasks * 28 + candidates[id].mistake * 2 + (mistake ? 65 : 0)) / 5) * 5;
export function crewMood(missed: boolean, mistake: boolean, minutesLate: number) {
  if (missed || minutesLate > 240 || (mistake && minutesLate > 0)) return 2;
  return mistake || minutesLate > 0 ? 1 : 0;
}
function planRun(
  s: Save,
  w: Worker,
  job: number,
  time: number,
  index: number,
  elapsed: number,
  stock: number,
  first: boolean,
) {
  const person = candidates[w.id],
    slots = vehicles[model(s, w.unit)].slots;
  const chance = (n: number) =>
    roll(s.shop.seed, s.day, w.id, index * 5 + 2 + n) * 100;
  const mistake = chance(0) < person.mistake;
  const delayed = chance(1) < person.delay;
  const tasks = repairCount(s, job);
  const supplies = requirements(job);
  const parts = supplies.reduce(
    (sum, n, i) => sum + (reusable(i) ? 0 : n * goods[i].price),
    0,
  );
  // Allow for a work kit and a selection of fittings on each route.
  const needed = kitSize(tasks, supplies) + (mistake ? 4 : 0);
  const trips = resupplies(needed, stock, slots);
  const travelTime =
    (first ? 0 : driveMinutes) + trips * 60 + (delayed ? 105 : 0);
  const arrival = elapsed + travelTime;
  const late = arrival > time;
  const work = laborTime(tasks, w.id, mistake);
  const end = arrival + work,
    missed = end > closing;
  const finish = Math.min(closing, end),
    minutes = finish - elapsed;
  const wages = round((minutes * w.wage) / 60);
  const pay = missed
    ? 0
    : Math.round(rate(s, job) * (mistake ? 0.57 : 1) * (late ? 0.77 : 1));
  const mood = crewMood(missed, mistake, arrival - time);
  const stars = customerReview(mood, chance(2) / 100);
  const run: Run = {
    id: w.id,
    job,
    finish,
    minutes,
    wages,
    parts: minutes ? parts + (mistake ? 30 : 0) : 0,
    trips: minutes ? trips : 0,
    pay,
    late,
    mistake,
    missed,
    stars,
    settled: false,
  };
  return { stock: stock + trips * slots - needed, run };
}
export function dispatch(s: Save, choices: number[]): Save {
  const list = offers(s),
    workers = readyWorkers(s);
  if (
    s.mode !== "schedule" ||
    s.loan.bankrupt ||
    !!s.town.place ||
    choices.length !== list.length ||
    choices.every((id) => id === PASS) ||
    dueNow(s)
  )
    return s;
  const owner: number[] = [],
    appointments: number[] = [],
    callouts: string[] = [],
    runs: Run[] = [];
  const routes = new Map<
    number,
    { elapsed: number; stock: number; calls: number }
  >();
  for (const [index, id] of choices.entries()) {
    if (id === PASS) continue;
    const { job, time } = list[index];
    if (!qualified(s, job)) return s;
    const w = workers.find((worker) => worker.id === id);
    if (id !== OWNER && !w) return s;
    if (!w || (w.absent && !managed(s))) {
      if (w && !callouts.includes(candidates[id].name))
        callouts.push(candidates[id].name);
      owner.push(job);
      appointments.push(time);
      continue;
    }
    const previous = routes.get(id) ?? {
      elapsed: s.minute,
      stock: vehicles[model(s, w.unit)].slots,
      calls: 0,
    };
    if (previous.calls >= 4) return s;
    const { stock, run } = planRun(
      s,
      w,
      job,
      time,
      index,
      previous.elapsed,
      previous.stock,
      previous.calls === 0,
    );
    routes.set(id, { elapsed: run.finish, stock, calls: previous.calls + 1 });
    runs.push(run);
  }
  const admin = managed(s) && runs.length ? 8 * candidates[managerId].wage : 0;
  const next: Save = {
    ...s,
    ...idle,
    mode: "incoming",
    enabled: true,
    route: owner,
    appointments,
    spent: round(s.spent + admin),
    cash: round(s.cash - admin),
    shop: {
      ...s.shop,
      callouts,
      covering: callouts.length > 0,
      wages: round(s.shop.wages + admin),
      runs: runs.sort((a, b) => a.finish - b.finish),
    },
  };
  return owner.length ? next : finish({ ...next, minute: closing });
}
function settleRuns(s: Save, through: number): Save {
  if (!s.shop.runs.some((r) => !r.settled && r.finish <= through)) return s;
  let earned = 0,
    wages = 0,
    parts = 0,
    trips = 0,
    completedJobs = s.completedJobs;
  const reviews = s.reviews.slice();
  const runs = s.shop.runs.map((r) => {
    if (r.settled || r.finish > through) return r;
    earned += r.pay;
    wages += r.wages;
    parts += r.parts;
    trips += r.trips;
    if (!r.missed) completedJobs++;
    if (r.stars) reviews.push(r.stars);
    return { ...r, settled: true };
  });
  return {
    ...s,
    earned: s.earned + earned,
    revenue: s.revenue + earned,
    cash: round(s.cash + earned - wages - parts - trips * gas),
    spent: round(s.spent + wages + parts),
    fuel: s.fuel + trips * gas,
    reviews,
    completedJobs,
    rep: reviewScore(completedJobs, reviews),
    shop: { ...s.shop, runs, wages: round(s.shop.wages + wages) },
  };
}
export function restore(s: Partial<Save>): Save {
  const result = { ...initial, ...s, repairVersion: 4 };
  if (!validLevel(result.difficulty)) result.difficulty = "PVC";
  if (!validLevel(result.nextDifficulty)) result.nextDifficulty = null;
  result.town = { ...initial.town, ...s.town };
  if (
    !["schedule", "garage"].includes(result.mode) ||
    ![
      "home",
      "square",
      "diner",
      "garden",
      "willow",
      "orchard",
      "archives",
      "glasshouse",
    ].includes(result.town.place)
  )
    result.town.place = "";
  if (!result.due[0])
    result.due = [result.day + interval(0), ...result.due.slice(1)];
  result.profile = { ...originalProfile, ...s.profile };
  result.loan = { ...initial.loan, ...s.loan };
  // Pre-tier saves began with a $5,000 loan. Keep their original installment.
  if (result.loan.principal && !result.loan.original)
    result.loan.original = 500000;
  // An older save awaiting a forced sale already had its payment deducted.
  if ((s.loan as { saleRequired?: boolean })?.saleRequired)
    result.loan.bankrupt = true;
  // Legacy arrivals had an unbounded station running before the first knock.
  if (result.mode === "incoming" || (!result.greeted && !result.until))
    Object.assign(result, idle);
  // Keep job numbers stable for saves, contracts and existing gallery notes.
  if (result.route.includes(7)) {
    const replacement =
      [6, 5, 0, 1, 2].find((id) => !result.route.includes(id)) ?? 6;
    if (current(result) === 7 && !result.done) {
      result.work = initial.work;
      result.stage = 0;
      result.tested = false;
      result.greeted = false;
    }
    result.route = result.route.map((id) => (id === 7 ? replacement : id));
  }
  if (
    (s.repairVersion ?? 0) < 3 &&
    result.stage !== 3 &&
    [5, 6, 8, 9, 10].includes(repairKind(result))
  ) {
    result.work = initial.work;
    result.stage = 0;
  }
  if ((s.repairVersion ?? 0) < 4 && result.stage !== 3 && result.work.step) {
    // Retain completed installations when loading the old diagnostic sequences.
    const kind = repairKind(result), old = result.work.step;
    const steps: Record<number, number[]> = {
      10: [0, 1, 5], 11: [0, 0, 4, 4], 14: [0, 0, 2, 2, 3],
    };
    const step = steps[kind]?.[old];
    if (step !== undefined) {
      result.work = { step, values: {} };
      result.stage = step ? 2 : 0;
    }
  }
  if (
    (s.repairVersion ?? 0) < 2 &&
    result.stage !== 3 &&
    [0, 2, 3, 4, 31].includes(repairKind(result))
  ) {
    // Earlier versions used different step indices. Preserve the active job.
    const id = repairKind(result);
    const step = [0, 5, 31].includes(id)
      ? Math.min(result.work.step, id === 0 ? 2 : 3)
      : 0;
    result.work = { step, values: step ? { ...result.work.values } : {} };
    result.stage = step ? 2 : 0;
  }
  // Old saves earned one point per paid job, minus lateness and misses.
  // Only the current day's deductions are known. Credit the provable minimum.
  if (s.completedJobs === undefined) {
    result.completedJobs = Math.max(
      result.call + Number(result.done),
      result.rep + result.late + result.missed,
    );
  }
  result.rep = reviewScore(result.completedJobs, result.reviews);
  // Refresh locked offers on older saves without changing an accepted route.
  if (result.mode === "schedule") {
    const replacements = available(result.rep).filter(
      (id) => !result.route.includes(id),
    );
    result.route = result.route.map((id) =>
      eligible(result.rep, id) ? id : replacements.shift()!,
    );
  }
  result.fuel = s.fuel ?? result.trips * gas;
  for (const key of ["inventory", "shelf"] as const)
    result[key] = goods.map((_, i) => result[key][i] ?? 0);
  return result;
}

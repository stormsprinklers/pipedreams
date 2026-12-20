import { levels, sickChance } from "./difficulty";
import type { Save } from "./calls";

export const sites = [
  { name: "Home garage", rent: 0, people: 1, bays: 6 },
  { name: "Mill Street", rent: 2000, people: 5, bays: 6 },
  { name: "Rail Yard", rent: 5000, people: 14, bays: 15 },
  { name: "Summit Works", rent: 15000, people: 40, bays: 41 },
];
export const managerId = 5;
// IDs map to pairs of authored poses, ten people per sheet.
const talent: [string, number, string][] = [
  ["Skip Daly", 15, "I set three alarms. One of them is bound to work."],
  ["Dee Brooks", 28, "I can hear a leak over the sound of my own podcast."],
  ["Rusty Watts", 43, "Two things I trust. My meter and this mustache."],
  ["Mei Park", 67, "My spreadsheets have little spreadsheets of their own."],
  [
    "Earl Wells",
    100,
    "I’m 60. I installed half this town before you had teeth.",
  ],
  [
    "Ana Cruz",
    42,
    "You fix the sprinklers. I’ll cover sick days and handle pay talks.",
  ],
  ["Jax Bell", 19, "My skateboard fits in the cab. That’s my commute sorted."],
  [
    "Otis King",
    86,
    "Give me two minutes with that valve. And the rest of your pie.",
  ],
  [
    "Sunny Lane",
    36,
    "I collect ball caps from every supply house in the state.",
  ],
  ["Raj Singh", 58, "I keep a spare of my spare. Learned that on a Sunday."],
  ["Perry Penn", 39, "I alphabetize the nozzles. Yes, even the numbered ones."],
  ["Bea Banks", 62, "I bring donuts. You didn’t say how many had to arrive."],
  ["Chase Ford", 23, "Can I count digging as leg day?"],
  ["Nico Cruz", 47, "I do my best thinking three inches into a trench."],
  ["Poppy Reed", 31, "My truck has a name and a birthday."],
  [
    "Joy Winters",
    88,
    "Taught night school for twenty years. Nobody slept in my class.",
  ],
  ["Gus Baker", 71, "Used to run a bakery. I still get here at four."],
  ["Cleo Rivers", 52, "Can we get a dog for the shop? Asking for my dog."],
  ["Leon Clay", 44, "I know all the neighborhood dogs by their middle names."],
  ["Ash Snow", 21, "I can fix your Wi-Fi while the glue sets."],
  ["Miles Reed", 33, "I tune pumps by ear. My band says I’m flat."],
  [
    "Linh Tran",
    93,
    "I keep a garden on the roof. Please don’t tell the landlord.",
  ],
  ["Ezra Moss", 48, "Dry socks are a state of mind."],
  ["Lola Flores", 51, "I trade tomatoes for gate codes."],
  ["Hank West", 79, "I’ve unstuck valves that were older than the mayor."],
  ["Skye Hill", 55, "Bright vest. Bright future. Terrible tan lines."],
  ["Bo Stone", 45, "I’m gentle with fittings. Shovels, less so."],
  ["Faye Fox", 84, "I win the county fair every year. Even in a drought."],
  ["Dev Shah", 26, "I made a playlist for every zone."],
  ["Mina Yoon", 42, "I only race the clock when it starts it."],
  ["Red Oakley", 69, "I’ve never met a root I couldn’t negotiate with."],
  ["Kit Chan", 18, "I like the rain. It really hides the leaks."],
  ["Nia Brooks", 74, "I’ve got a map of every main shutoff on this street."],
  ["Finn Dale", 54, "I split my time between fishing and stopping water."],
  ["Violet Ray", 35, "I color-code my tools so I know who borrowed them."],
  ["Ivy Li", 24, "I brought snacks and a surprisingly detailed route map."],
  ["Bjorn Pike", 63, "Measure twice. Braid once."],
  [
    "Dot Silva",
    96,
    "I’ve got thirty years in the trade and a coupon for lunch.",
  ],
  ["Duke James", 57, "My shades are prescription. So is my coffee."],
  ["Frankie Hart", 29, "I work fast because the taco truck leaves at two."],
];
export const candidates = talent.map(([name, wage, line], id) => {
  const gap = (100 - wage) / 85;
  return {
    id,
    name,
    line,
    wage,
    mistake: Math.round(1 + gap * 26),
    delay: Math.round(1 + gap * 30),
    sick: Math.round(1 + gap * 10),
    ask: Math.round(1 + gap * 8),
  };
});
export type Worker = {
  id: number;
  unit: number;
  starts: number;
  wage: number;
  ask: number;
  lastTalk: number;
  absent: boolean;
};
export type Run = {
  id: number;
  job: number;
  finish: number;
  minutes: number;
  wages: number;
  parts: number;
  trips: number;
  pay: number;
  late: boolean;
  mistake: boolean;
  missed: boolean;
  stars: number;
  settled: boolean;
};
export const emptyShop = {
  tier: 0,
  rentDay: 0,
  lockedUntil: 0,
  people: [] as Worker[],
  runs: [] as Run[],
  notices: [] as string[],
  rent: 0,
  wages: 0,
  sales: 0,
  callouts: [] as string[],
  covering: false,
  message: "",
  seed: 1739,
};
export const round = (amount: number) => Math.round(amount * 100) / 100;
export const atBase = (s: Save) =>
  !s.loan.bankrupt && (s.mode === "garage" || s.mode === "schedule");
export const owned = (s: Save) => s.due.flatMap((due, i) => (due ? [i] : []));
export const activeUnit = (s: Save) =>
  s.duplicate >= 6 ? s.duplicate : s.vehicle;
export const model = (s: Save, unit: number) =>
  unit < 6 ? unit : s.models[unit - 6];
export const driver = (s: Save, unit: number) =>
  s.shop.people.find((w) => w.unit === unit);
export const spare = (s: Save) =>
  owned(s).filter((u) => u !== activeUnit(s) && !driver(s, u));
export const renting = (s: Save) => sites[s.shop.tier];
export const managed = (s: Save) =>
  s.shop.people.some(
    (w) =>
      w.id === managerId &&
      w.starts <= s.day &&
      w.unit >= 0 &&
      s.due[w.unit] > s.day,
  );
export const roster = (s: Save) =>
  s.shop.people.filter((w) => w.id !== managerId && w.starts <= s.day);
export const availableCandidates = (s: Save) =>
  candidates.filter((c) =>
    c.id === managerId ? s.shop.tier === 3 : c.id < [5, 5, 15, 40][s.shop.tier],
  );
export function canLease(s: Save, tier: number) {
  const site = sites[tier];
  return (
    !!site &&
    atBase(s) &&
    tier !== s.shop.tier &&
    s.cash >= site.rent &&
    owned(s).length <= site.bays &&
    s.shop.people.length < site.people &&
    (tier === 3 || !s.shop.people.some((w) => w.id === managerId))
  );
}
export function lease(s: Save, tier: number): Save {
  if (!canLease(s, tier)) return s;
  const rent = sites[tier].rent;
  return {
    ...s,
    cash: round(s.cash - rent),
    spent: round(s.spent + rent),
    shop: {
      ...s.shop,
      tier,
      rentDay: tier ? s.day + 30 : 0,
      rent: s.shop.rent + rent,
      message: tier ? "Lease signed · " + sites[tier].name : "Moved back home",
    },
  };
}
export function hire(s: Save, id: number, unit: number): Save {
  const c = candidates[id];
  if (
    !atBase(s) ||
    !s.shop.tier ||
    s.day < s.shop.lockedUntil ||
    s.shop.people.length + 1 >= renting(s).people ||
    !availableCandidates(s).includes(c) ||
    !spare(s).includes(unit) ||
    s.shop.people.some((w) => w.id === id)
  )
    return s;
  const worker = {
    id,
    unit,
    starts: s.day + 7,
    wage: c.wage,
    ask: 0,
    lastTalk: s.day + 7,
    absent: false,
  };
  return {
    ...s,
    shop: {
      ...s.shop,
      people: [...s.shop.people, worker],
      message: c.name + " starts on day " + worker.starts + ".",
    },
  };
}
export function assign(s: Save, id: number, unit: number): Save {
  if (
    !atBase(s) ||
    !spare(s).includes(unit) ||
    !s.shop.people.some((w) => w.id === id)
  )
    return s;
  return {
    ...s,
    shop: {
      ...s.shop,
      people: s.shop.people.map((w) => (w.id === id ? { ...w, unit } : w)),
    },
  };
}
export function fire(s: Save, id: number): Save {
  if (!atBase(s) || !s.shop.people.some((w) => w.id === id)) return s;
  return {
    ...s,
    shop: {
      ...s.shop,
      people: s.shop.people.filter((w) => w.id !== id),
      message: candidates[id].name + " left the company.",
    },
  };
}
export function respond(
  s: Save,
  id: number,
  accept: boolean,
  random = Math.random,
): Save {
  const worker = s.shop.people.find((w) => w.id === id);
  if (!atBase(s) || !worker?.ask || managed(s)) return s;
  if (!accept && random() < 0.5) {
    const after = fire(s, id);
    return {
      ...after,
      shop: {
        ...after.shop,
        lockedUntil: s.day + 7,
        message:
          candidates[id].name +
          " quit. Hiring reopens on day " +
          (s.day + 7) +
          ".",
      },
    };
  }
  return {
    ...s,
    shop: {
      ...s.shop,
      people: s.shop.people.map((w) =>
        w === worker
          ? {
              ...w,
              ask: 0,
              lastTalk: s.day,
              wage: w.wage + (accept ? w.ask : 0),
            }
          : w,
      ),
      message:
        candidates[id].name +
        (accept ? " accepted the raise." : " stayed at the current rate."),
    },
  };
}
// The garage previews tomorrow on every render. Make every roll repeatable
// across previews, tab switches and reloads, including winter skips.
export function roll(seed: number, day: number, id: number, event: number) {
  let n =
    seed ^
    Math.imul(day, 0x9e3779b9) ^
    Math.imul(id + 1, 0x85ebca6b) ^
    Math.imul(event + 7, 0xc2b2ae35);
  n = Math.imul(n ^ (n >>> 16), 0x7feb352d);
  n = Math.imul(n ^ (n >>> 15), 0x846ca68b);
  return ((n ^ (n >>> 16)) >>> 0) / 4294967296;
}
export function openShop(next: Save, previous: Save): Save {
  const { day } = next;
  const shop = {
    ...previous.shop,
    notices: [] as string[],
    runs: [] as Run[],
    callouts: [] as string[],
    covering: false,
    message: "",
    rent: 0,
    sales: 0,
    wages: 0,
  };
  let s = { ...next, shop };
  if (shop.tier && day >= shop.rentDay) {
    shop.rent = sites[shop.tier].rent;
    s = { ...s, cash: round(s.cash - shop.rent), spent: shop.rent };
    shop.rentDay += 30;
    shop.notices.push("Rent paid · $" + shop.rent.toLocaleString());
  }
  // Stable across garage previews and reloads. A breakdown brings the
  // existing mechanic bill forward, never stacking two bills on a unit.
  const risk = levels[s.difficulty].breakdown;
  if (risk) {
    s.due = s.due.map((due, unit) => {
      if (due <= day || roll(shop.seed, day, unit, 90) * 100 >= risk)
        return due;
      shop.notices.push(
        "Vehicle #" + (unit + 1) + " broke down. Visit the mechanic.",
      );
      return day;
    });
  }
  const covered = managed(s);
  shop.people = shop.people.map((w) => {
    const c = candidates[w.id];
    if (w.starts === day) shop.notices.push(c.name + " starts today.");
    if (w.starts > day || w.id === managerId) return w;
    if (covered) return { ...w, ask: 0, absent: false };
    const ask =
      w.ask ||
      (day - w.lastTalk >= 7 && roll(shop.seed, day, w.id, 0) * 100 < c.ask
        ? Math.ceil(w.wage * 0.08)
        : 0);
    const absent =
      roll(shop.seed, day, w.id, 1) * 100 < sickChance(c.sick, s.difficulty);
    return { ...w, absent, ask };
  });
  return s;
}
export const changesToday = (s: Save) =>
  s.shop.notices.length > 0 ||
  s.shop.people.some((w) => w.ask || s.due[w.unit] === s.day);

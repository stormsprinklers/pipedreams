import { closing, type Save } from "./calls";

import { cottages, routines, townTime } from "./village";
export type Place =
  | "home"
  | "square"
  | "diner"
  | "garden"
  | "willow"
  | "orchard"
  | "archives"
  | "glasshouse";
export type Point = [number, number];
type Way = "north" | "west" | "east" | "south";
export type Stop = {
  id: string;
  name: string;
  at: Point;
  // A door or prop can have a separate interaction point on the path.
  stand?: Point;
  resident?: number;
  owner?: string;
  exit?: Way;
  to?: Place;
};
type District = {
  inside?: Place;
  lane?: boolean;
  name: string;
  path: number;
  floor: number;
  blocks: [number, number, number, number][];
  stops: Stop[];
};
const road = (exit: Way, to: Place, y: number, x = 836): Stop => ({
  id: exit,
  exit,
  to,
  name: {
    home: "Home",
    square: "Square",
    garden: "Garden",
    diner: "Judy’s",
    willow: "Willow",
    orchard: "Orchard",
    archives: "Archives",
    glasshouse: "Glasshouse",
  }[to],
  at:
    exit === "north" || exit === "south"
      ? [x, y]
      : [exit === "west" ? 86 : 1586, y],
});
export const districts: Record<Place, District> = {
  home: {
    lane: true,
    name: "Home Lane",
    path: 633,
    floor: 417,
    blocks: [
      [0, 0, 560, 539],
      [970, 0, 1045, 460],
      [0, 700, 182, 941],
      [1400, 775, 1672, 941],
    ],
    stops: [
      { id: "door", name: "Go inside", at: [855, 344], stand: [855, 445] },
      { id: "mail", name: "Mailbox", at: [1006, 406], stand: [1006, 486] },
      road("south", "willow", 882, 574),
      road("east", "square", 633),
    ],
  },
  square: {
    name: "Town Square",
    path: 622,
    floor: 446,
    blocks: [
      [0, 0, 246, 510],
      [1410, 0, 1672, 510],
      [0, 670, 195, 941],
      [1490, 675, 1672, 941],
      [0, 840, 444, 941],
      [1230, 840, 1672, 941],
    ],
    stops: [
      {
        id: "enterArchives",
        to: "archives",
        name: "Town archives",
        at: [836, 349],
        stand: [836, 450],
      },
      {
        id: "board",
        name: "Notice board",
        at: [1426, 344],
        stand: [1350, 476],
      },
      road("west", "home", 622),
      road("east", "diner", 622),
      road("south", "garden", 884),
    ],
  },
  diner: {
    lane: true,
    name: "Judy’s Pancakes",
    path: 590,
    floor: 380,
    blocks: [
      [0, 0, 235, 413],
      [0, 676, 375, 941],
      [1280, 670, 1672, 941],
      [1560, 0, 1672, 517],
    ],
    stops: [
      { id: "judy", name: "Enter diner", at: [836, 303], stand: [836, 400] },
      road("south", "orchard", 882, 560),
      road("west", "square", 590),
    ],
  },
  garden: {
    lane: true,
    name: "Botanical Garden",
    path: 598,
    floor: 155,
    blocks: [
      [0, 0, 1433, 478],
      [1563, 0, 1672, 478],
      [0, 0, 243, 519],
      [0, 693, 611, 941],
      [1065, 693, 1672, 941],
    ],
    stops: [
      { id: "pump", name: "Hand pump", at: [119, 424], stand: [163, 546] },
      {
        id: "enterGlasshouse",
        to: "glasshouse",
        name: "Glasshouse",
        at: [835, 392],
        stand: [835, 488],
      },
      { id: "bed", name: "Dry bed", at: [426, 792], stand: [479, 674] },
      road("west", "willow", 598),
      road("east", "orchard", 598),
      road("north", "square", 165, 1498),
    ],
  },
  willow: {
    lane: true,
    name: "Willow Row",
    path: 633,
    floor: 155,
    blocks: [
      [0, 0, 517, 479],
      [647, 0, 1672, 479],
      [0, 770, 230, 941],
      [1410, 770, 1672, 941],
    ],
    stops: [
      ...cottages("willow"),
      road("east", "garden", 633),
      road("north", "home", 165, 582),
    ],
  },
  orchard: {
    lane: true,
    name: "Orchard Way",
    path: 633,
    floor: 155,
    blocks: [
      [0, 0, 505, 499],
      [635, 0, 1672, 499],
      [0, 770, 230, 941],
      [1410, 770, 1672, 941],
    ],
    stops: [
      ...cottages("orchard"),
      road("west", "garden", 633),
      road("north", "diner", 165, 570),
    ],
  },
  archives: {
    name: "Town Archives",
    inside: "square",
    path: 658,
    floor: 538,
    blocks: [
      [0, 770, 161, 941],
      [1495, 754, 1672, 941],
    ],
    stops: [
      {
        id: "catalog",
        name: "Card catalog",
        at: [329, 388],
        stand: [329, 564],
      },
      {
        id: "hall",
        name: "Waterworks plan",
        at: [837, 285],
        stand: [837, 558],
      },
      {
        id: "register",
        name: "Town register",
        at: [1320, 345],
        stand: [1320, 566],
      },
      road("south", "square", 878),
    ],
  },
  glasshouse: {
    name: "Glasshouse",
    inside: "garden",
    path: 630,
    floor: 499,
    blocks: [
      [0, 670, 186, 941],
      [1474, 670, 1672, 941],
    ],
    stops: [
      {
        id: "journal",
        name: "Garden journal",
        at: [366, 331],
        stand: [366, 528],
      },
      {
        id: "glass",
        name: "Fountain plaque",
        at: [836, 414],
        stand: [836, 544],
      },
      { id: "inlet", name: "Inlet valve", at: [1353, 301], stand: [1353, 524] },
      road("south", "garden", 878),
    ],
  },
};
export const whereabouts = routines(districts);
export const places = (Object.keys(districts) as Place[]).filter(
  (id) => !districts[id].inside,
);
export function visitTown(s: Save): Save {
  if (
    s.loan.bankrupt ||
    s.shop.covering ||
    !["garage", "schedule"].includes(s.mode)
  )
    return s;
  return { ...s, town: { ...s.town, place: "home" } };
}
export function goTo(s: Save, place: Place | ""): Save {
  if (!s.town.place || !["garage", "schedule"].includes(s.mode)) return s;
  const town = { ...s.town, place };
  if (place || s.mode === "garage") return { ...s, town };
  const minute = Math.min(closing, Math.floor(townTime(s)));
  // Only offers still open at the town clock survive. No missed-call reviews
  // for unbooked work, and no reset to 8 AM on a second trip.
  const open = s.route
    .map((_, i) => i)
    .filter((i) => s.appointments[i] >= minute);
  return {
    ...s,
    town,
    minute,
    mode: minute >= closing ? "garage" : "schedule",
    route: open.map((i) => s.route[i]),
    appointments: open.map((i) => s.appointments[i]),
  };
}
export const pancakeCost = 8;
export const bloomDays = 3;
export function townAction(s: Save, id: string): Save {
  const t = s.town;
  if (!t.place) return s;
  const stop = districts[t.place].stops.find((p) => p.id === id);
  const person = whereabouts(townTime(s)).find(
    (p) => p.id === id && p.place === t.place,
  );
  if (person) {
    if (t.met.includes(id)) return s;
    return { ...s, town: { ...t, met: [...t.met, id] } };
  }
  if (!stop) return s;
  if (id === "door") return goTo(s, "");
  if (stop.to) return goTo(s, stop.to);
  if (
    id === "pump" &&
    !t.fullCan &&
    t.wateringDay !== s.day &&
    t.watered < bloomDays
  )
    return { ...s, town: { ...t, fullCan: true } };
  if (
    id === "bed" &&
    t.fullCan &&
    t.wateringDay !== s.day &&
    t.watered < bloomDays
  )
    return {
      ...s,
      town: {
        ...t,
        fullCan: false,
        wateringDay: s.day,
        watered: t.watered + 1,
      },
    };
  if (
    [
      "hall",
      "glass",
      "mail",
      "catalog",
      "register",
      "journal",
      "inlet",
    ].includes(id) &&
    !t.stories.includes(id)
  )
    return { ...s, town: { ...t, stories: [...t.stories, id] } };
  return s;
}
export function eat(s: Save): Save {
  if (
    s.town.place !== "diner" ||
    !whereabouts(townTime(s)).some((n) => n.inside === "counter") ||
    s.cash < pancakeCost ||
    s.town.mealDay === s.day
  )
    return s;
  // A personal meal comes from the wallet, outside the company's expenses.
  return {
    ...s,
    cash: Math.round((s.cash - pancakeCost) * 100) / 100,
    town: { ...s.town, mealDay: s.day },
  };
}
export function landing(place: Place, from?: Place): Point {
  const area = districts[place];
  const gate = area.stops.find((p) => p.to && p.to === from);
  if (gate?.stand) return [...gate.stand];
  if (gate?.exit === "north") return [gate.at[0], 362];
  return gate?.exit === "south"
    ? [gate.at[0], 744]
    : gate
      ? [gate.exit === "east" ? 1470 : 202, area.path]
      : [836, area.path];
}

export function openGround(place: Place, [x, y]: Point) {
  const d = districts[place];
  return (
    x >= 44 &&
    x <= 1628 &&
    y >= d.floor &&
    y <= 898 &&
    !d.blocks.some(([a, b, c, e]) => x >= a && x <= c && y >= b && y <= e)
  );
}
export function approach(stop: Stop): Point {
  if (stop.stand) return stop.stand;
  const [x, y] = stop.at;
  return stop.resident !== undefined
    ? [x + (x > 836 ? -88 : 88), y + 16]
    : stop.at;
}
export const distance = (a: Point, b: Point) =>
  Math.hypot(a[0] - b[0], a[1] - b[1]);
// Test the whole segment against solid scenery, including corners that
// fall between two animation frames. The walkable map bounds are convex.
function clear(place: Place, a: Point, b: Point) {
  if (!openGround(place, b)) return false;
  function hits(x: number, y: number, right: number, bottom: number) {
    let start = 0,
      end = 1;
    for (const [axis, low, high] of [
      [0, x, right],
      [1, y, bottom],
    ]) {
      const delta = b[axis] - a[axis];
      if (delta === 0) {
        if (a[axis] < low || a[axis] > high) return false;
      } else {
        const near = (low - a[axis]) / delta,
          far = (high - a[axis]) / delta;
        start = Math.max(start, Math.min(near, far));
        end = Math.min(end, Math.max(near, far));
      }
    }
    return start <= end;
  }
  const d = districts[place];
  return !d.blocks.some((rect) => hits(...rect));
}
export function pathTo(place: Place, start: Point, goal: Point): Point[] {
  if (clear(place, start, goal)) return [goal];
  const queue: Point[] = [start],
    prev = [-1],
    seen = new Set([start.join()]);
  let best = 0;
  for (let i = 0; i < queue.length; i++) {
    const a = queue[i];
    if (distance(a, goal) < distance(queue[best], goal)) best = i;
    if (distance(a, goal) < 36 && clear(place, a, goal)) {
      best = queue.length;
      queue.push(goal);
      prev.push(i);
      break;
    }
    for (const [dx, dy] of [
      [24, 0],
      [-24, 0],
      [0, 24],
      [0, -24],
    ]) {
      const b: Point = [a[0] + dx, a[1] + dy];
      const k = b.join();
      if (seen.has(k) || !openGround(place, b)) continue;
      seen.add(k);
      queue.push(b);
      prev.push(i);
    }
  }
  const path: Point[] = [];
  while (best > 0) {
    path.unshift(queue[best]);
    let skip = prev[best];
    while (skip > 0 && clear(place, queue[best], queue[prev[skip]]))
      skip = prev[skip];
    best = skip;
  }
  return path;
}

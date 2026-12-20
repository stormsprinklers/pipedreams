import type { Place, Point, Stop } from "./town";

type Destination = Place | "inside" | "counter";
type Neighbor = {
  id: string;
  name: string;
  resident: number;
  street: "willow" | "orchard";
  lot: number;
  // Minutes after 8 AM, destination, favorite end of the path.
  day: [number, Destination, number][];
};
export const neighbors: Neighbor[] = [
  {
    id: "peterson",
    name: "Mrs. Peterson",
    resident: 0,
    street: "willow",
    lot: 0,
    day: [
      [0, "home", 1170],
      [105, "square", 430],
      [220, "diner", 365],
      [305, "willow", 620],
      [450, "garden", 450],
      [565, "home", 750],
      [660, "inside", 0],
    ],
  },
  {
    id: "sam",
    name: "Sam Rivera",
    resident: 1,
    street: "willow",
    lot: 1,
    day: [
      [0, "diner", 470],
      [130, "square", 1230],
      [235, "home", 580],
      [350, "orchard", 430],
      [490, "diner", 1140],
      [655, "square", 600],
      [780, "inside", 0],
    ],
  },
  {
    id: "jo",
    name: "Jo Williams",
    resident: 2,
    street: "willow",
    lot: 2,
    day: [
      [0, "square", 1200],
      [75, "garden", 1230],
      [210, "orchard", 930],
      [330, "diner", 610],
      [490, "square", 410],
      [605, "garden", 1240],
      [720, "willow", 950],
      [805, "inside", 0],
    ],
  },
  {
    id: "chen",
    name: "Mr. Chen",
    resident: 3,
    street: "orchard",
    lot: 2,
    day: [
      [0, "square", 380],
      [100, "diner", 1150],
      [200, "garden", 1120],
      [310, "square", 1050],
      [510, "orchard", 1080],
      [635, "inside", 0],
    ],
  },
  {
    id: "judy",
    name: "Judy",
    resident: 8,
    street: "orchard",
    lot: 1,
    day: [
      [0, "counter", 0],
      [270, "square", 570],
      [355, "counter", 0],
      [675, "garden", 420],
      [765, "inside", 0],
    ],
  },
  {
    id: "andres",
    name: "Andres",
    resident: 12,
    street: "orchard",
    lot: 0,
    day: [
      [0, "garden", 500],
      [175, "willow", 1190],
      [245, "diner", 1120],
      [320, "garden", 960],
      [545, "square", 1090],
      [710, "home", 470],
      [825, "inside", 0],
    ],
  },
];
export function cottages(street: Neighbor["street"]): Stop[] {
  return neighbors
    .filter((n) => n.street === street)
    .map((n) => {
      const x = (street === "willow" ? [330, 856, 1344] : [304, 850, 1340])[
        n.lot
      ];
      return {
        id: "house-" + n.id,
        owner: n.id,
        name: n.name + "’s house",
        at: [x, street === "willow" ? 385 : 404],
        stand: [x, 508],
      };
    });
}
export function townTime(s: { minute: number; town: { minute: number } }) {
  return Math.max(s.minute, s.town.minute);
}
export const lastMinute = 945;
type Area = Record<Place, { path: number; stops: Stop[] }>;
type Leg = {
  start: number;
  end: number;
  place: Place;
  from: Point;
  to: Point;
  indoors?: Destination;
};
function streets(areas: Area, start: Place, end: Place) {
  const queue: Place[][] = [[start]],
    seen = new Set([start]);
  for (const path of queue) {
    const here = path[path.length - 1];
    if (here === end) return path.slice(1);
    for (const { to } of areas[here].stops) {
      if (!to || seen.has(to)) continue;
      seen.add(to);
      queue.push([...path, to]);
    }
  }
  throw Error("Missing street to " + end);
}

// Precompute each journey once. Revisiting a screen or loading a save samples
// the same walk at the town clock, including any intermediate districts.
function plan(areas: Area, n: Neighbor, i: number) {
  const legs: Leg[] = [];
  const speed = [105, 146, 137, 108, 126, 144][i];
  const road = (p: Place) => areas[p].path + [-25, -5, 25, 8, -15, 39][i];
  const house = areas[n.street].stops.find((p) => p.owner === n.id)!.stand!;
  const door: Point = [836, 407];
  let place: Place =
    n.day[0][1] === "counter" ? "diner" : (n.day[0][1] as Place);
  let pos: Point =
      n.day[0][1] === "counter" ? door : [n.day[0][2], road(place)],
    time = 0;
  function travel(to: Point, until?: number, indoors?: Destination) {
    const end =
      until ?? time + Math.hypot(to[0] - pos[0], to[1] - pos[1]) / speed;
    if (end > time)
      legs.push({ place, from: pos, to, start: time, end, indoors });
    pos = to;
    time = end;
  }
  function gate(a: Place, b: Place): Point {
    const { exit, at } = areas[a].stops.find((s) => s.to === b)!;
    if (exit === "north") return at;
    return exit === "south"
      ? [at[0], 898]
      : [exit === "west" ? 44 : 1628, road(a)];
  }
  n.day.forEach(([, dest, x], k) => {
    const until = n.day[k + 1]?.[0] ?? lastMinute + 1;
    const goal =
      dest === "inside" ? n.street : dest === "counter" ? "diner" : dest;
    if (k && n.day[k - 1][1] === "counter") travel([690, road(place)]);
    for (const next of streets(areas, place, goal)) {
      const out = gate(place, next);
      if (out[1] !== road(place)) travel([out[0], road(place)]);
      travel(out);
      pos = gate(next, place);
      place = next;
      if (pos[1] !== road(place)) travel([pos[0], road(place)]);
    }
    if (dest === "inside" || dest === "counter") {
      const entry = dest === "inside" ? house : door;
      if (k) {
        travel([entry[0] + (pos[0] < entry[0] ? -132 : 132), road(place)]);
        travel(entry);
      }
      travel(entry, until, dest);
      return;
    }
    travel([x, road(place)]);
    // Stroll between landmarks, with longer visits at a favorite spot.
    const ends = [310, 1320, 535, 1125, 715, 975];
    const other = x + (x > 836 ? -1 : 1) * (445 + i * 42);
    let trip = 0;
    while (time < until) {
      const goal: Point = [
        trip % 3 === 2
          ? x
          : trip === 0
            ? other
            : ends[(i + k + trip) % ends.length],
        road(place) + (trip % 2 ? 0 : 13),
      ];
      if (Math.abs(goal[0] - pos[0]) < 180) goal[0] = pos[0] < 836 ? 1195 : 385;
      const duration = Math.hypot(goal[0] - pos[0], goal[1] - pos[1]) / speed;
      if (time + duration >= until) {
        travel(pos, until);
        break;
      }
      travel(goal);
      // Brief detours toward the shops or the south path, then rejoin the lane.
      if ((trip + i) % 2 === 0 && time + 4 < until) {
        const south = goal[0] > 630 && goal[0] < 1040 && trip % 3 === 0;
        travel([
          goal[0],
          south
            ? 806
            : Math.max(place === "home" ? 555 : 525, road(place) - 135),
        ]);
        travel(pos, time + 0.6);
        travel(goal);
      }
      travel(pos, Math.min(until, time + 2.8 + ((trip++ * 3 + i) % 5)));
    }
  });
  return legs;
}
export function routines(areas: Area) {
  const paths = neighbors.map((n, i) => plan(areas, n, i));
  return (minute: number) =>
    neighbors.map((n, i) => {
      const p =
        paths[i].find((l) => minute < l.end) ?? paths[i][paths[i].length - 1];
      const [x, y] = p.from,
        dx = p.to[0] - x,
        dy = p.to[1] - y;
      const fraction = Math.max(
        0,
        Math.min(1, (minute - p.start) / (p.end - p.start)),
      );
      const at: Point = [x + dx * fraction, y + dy * fraction];
      return {
        ...n,
        place: p.place,
        inside: p.indoors,
        at,
        vertical: Math.abs(dy) > Math.abs(dx) ? (dy < 0 ? -1 : 1) : 0,
        flip: dx < 0,
        walking: !!(dx || dy),
        step:
          Math.floor((Math.hypot(dx, dy) * fraction) / 18) %
          (Math.abs(dy) > Math.abs(dx) ? 4 : 6),
      };
    });
}

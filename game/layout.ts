import { perimeter } from "./perimeter";

type Point = [number, number];

// Pick along the visible facing axis, measured from the boots. A small
// dead zone keeps a lid underfoot from stealing the adjacent sprinkler.
export function facingFixture(
  spots: number[][],
  x: number,
  y: number,
  direction: number,
  left: boolean,
  visible: (i: number, range: number) => boolean = () => true,
) {
  const fx = direction === 1 ? (left ? -1 : 1) : 0,
    fy = direction === 1 ? 0 : direction === 2 ? -1 : 1;
  let target = -1,
    best = Infinity;
  spots.forEach(([a, b], i) => {
    const dx = a - x,
      dy = b - y,
      range = Math.hypot(dx, dy);
    const forward = dx * fx + dy * fy,
      side = Math.abs(dx * fy - dy * fx);
    if (
      range > 155 ||
      forward < 12 ||
      side > Math.min(74, forward * 0.7 + 15) ||
      !visible(i, range)
    )
      return;
    const score = side * 1.65 + Math.abs(forward - 62) * 0.65;
    if (score < best) {
      target = i;
      best = score;
    }
  });
  return target;
}
export type Head = {
  x: number;
  y: number;
  start: number;
  arc: number;
  radius: number;
  flow: number;
  zone: number;
};
const turn = 2 * Math.PI;
// A quarter turn takes three seconds. Partial arcs reverse at both stops.
export function rotorAngle(start: number, arc: number, ms: number) {
  if (arc <= 0) return start;
  const travel = (ms * turn) / 12000;
  if (arc >= turn) return start + (travel % turn);
  const phase = travel % (2 * arc);
  return start + (phase <= arc ? phase : 2 * arc - phase);
}
const angle = (a: Point, b: Point) => Math.atan2(b[1] - a[1], b[0] - a[0]);
const dist = (a: Point, b: Point) => Math.hypot(a[0] - b[0], a[1] - b[1]);
const oval = (x: number, y: number, w: number, h: number, n: number): Point[] =>
  Array.from({ length: n }, (_, i) => [
    x + w * Math.cos((i * turn) / n),
    y + h * Math.sin((i * turn) / n),
  ]);

// Clockwise turf boundaries. Angles use screen coordinates, increasing clockwise.
const lawns: {
  edges: Point[][];
  reach: number;
  fill: Point[];
  valve: Point;
}[] = [
  {
    edges: [
      [
        [492, 361],
        [1450, 361],
        [1450, 706],
        [144, 706],
        [144, 526],
        [492, 526],
      ],
    ],
    reach: 200,
    fill: [
      [655, 534],
      [846, 534],
      [1037, 534],
      [1228, 534],
    ],
    valve: [615, 423],
  },
  {
    edges: [
      [
        [459, 368],
        [1510, 368],
        [1510, 457],
        [839, 457],
        [839, 705],
        [760, 705],
        [760, 478],
        [459, 478],
      ],
    ],
    reach: 112,
    fill: [],
    valve: [779, 410],
  },
  {
    edges: [oval(935, 524, 505, 143, 16)],
    reach: 207,
    fill: [
      [640, 524],
      [835, 524],
      [1030, 524],
      [1225, 524],
    ],
    valve: [977, 450],
  },
  {
    edges: [oval(546, 550, 175, 151, 8), oval(1166, 519, 268, 180, 10)],
    reach: 180,
    fill: [
      [546, 550],
      [1060, 519],
      [1238, 519],
    ],
    valve: [1027, 441],
  },
  {
    edges: [
      [
        [501, 374],
        [790, 371],
        [1110, 357],
        [1330, 313],
        [1460, 402],
        [1222, 429],
        [1080, 482],
        [1010, 602],
        [819, 693],
        [631, 670],
        [436, 616],
        [220, 661],
        [100, 631],
        [135, 533],
        [473, 515],
      ],
    ],
    reach: 190,
    fill: [
      [601, 485],
      [776, 521],
      [945, 477],
    ],
    valve: [973, 547],
  },
];
export const maxHeads = 5,
  budget = 12;
function design(plan: (typeof lawns)[number], i: number) {
  const heads: Head[] = [];
  function add([x, y]: Point, start: number, arc: number, radius: number) {
    // Simplified matched precipitation nozzles, 4 GPM for a full circle.
    heads.push({
      x,
      y,
      start,
      arc,
      radius,
      flow: Math.ceil((arc / turn) * 8 - 0.001) / 2,
      zone: 0,
    });
  }
  for (const corners of plan.edges) {
    const ring: Point[] = [];
    corners.forEach((a, j) => {
      const b = corners[(j + 1) % corners.length];
      const count = Math.ceil(dist(a, b) / plan.reach);
      for (let k = 0; k < count; k++)
        ring.push([
          a[0] + ((b[0] - a[0]) * k) / count,
          a[1] + ((b[1] - a[1]) * k) / count,
        ]);
    });
    ring.forEach((a, j) => {
      const prev = ring[(j + ring.length - 1) % ring.length],
        next = ring[(j + 1) % ring.length];
      const start = angle(a, next);
      add(
        a,
        start,
        (angle(a, prev) - start + turn) % turn,
        Math.max(dist(a, prev), dist(a, next)),
      );
    });
  }
  for (const p of plan.fill) add(p, 0, turn, plan.reach);
  const fault: Point = (
    [
      [1060, 595],
      [1510, 457],
      [430, 524],
      [546, 550],
      [1010, 602],
    ] as Point[]
  )[i];
  heads.sort((a, b) => dist([a.x, a.y], fault) - dist([b.x, b.y], fault));
  let flow = 0,
    count = 0,
    zone = 1;
  for (const h of heads) {
    if (count === maxHeads || flow + h.flow > budget) {
      zone++;
      flow = 0;
      count = 0;
    }
    h.zone = zone;
    flow += h.flow;
    count++;
  }
  return {
    ...plan,
    heads,
    zones: Array.from({ length: zone }, (_, j) =>
      heads.filter((h) => h.zone === j + 1),
    ),
  };
}
// Residential job numbers are persisted in saves. Commercial IDs follow them.
export const firstContract = 34;
export const venues = [
  {
    title: "Short Stack Pancakes",
    valve: [600, 1460] as Point,
    client: "Judy",
    width: 3600,
    height: 2100,
    // Patio apron, upper drive-through and a long green beside the lot.
    greens: [
      ["round", 735, 1310, 375, 0],
      ["elbow", 2010, 890, 385, 0],
      ["oval", 3070, 1190, 398, 90],
    ] as Green[],
    order: [2, 0, 1],
    areas: ["Patio", "Drive-through", "East lot"],
    greeting: "Morning! The breakfast rush starts in ten. ",
    note: "The patio’s getting showered, the drive-through lawn is squishy and the grass by the east lot is going yellow.",
    thanks: "Dry tables and hot pancakes. Breakfast is on me!",
  },
  {
    title: "Orbit Tech HQ",
    valve: [664, 848] as Point,
    client: "Chad",
    width: 4050,
    height: 2340,
    greens: [
      ["angle", 760, 965, 390, 0],
      ["kite", 2025, 1610, 426, 0],
      ["angle", 3330, 945, 398, 180],
    ] as Green[],
    order: [1, 3, 2],
    areas: ["Lobby lawn", "Courtyard", "Bike racks"],
    greeting: "Hey! Want an energy drink? ",
    note: "The front grass is patchy, the courtyard won’t water and there’s a fountain by the bikes.",
    thanks: "That’s three bugs fixed before our next release. Nice!",
  },
  {
    title: "Sterling Consulting",
    valve: [945, 1300] as Point,
    client: "James",
    width: 3850,
    height: 2200,
    greens: [
      ["court", 790, 1300, 395, 90],
      ["round", 1925, 875, 414, 0],
      ["court", 3060, 1300, 395, 90],
    ] as Green[],
    order: [3, 2, 0],
    areas: ["Reception", "Terrace", "Executive lot"],
    greeting: "Good morning. James, managing partner. ",
    note: "The front lawn gets no water, the terrace is getting drenched and the grass by our parking lot is boggy.",
    thanks: "Excellent work. I’ve approved the full invoice.",
  },
  {
    title: "Bloom Birth Clinic",
    valve: [632, 1040] as Point,
    client: "Terri",
    width: 3750,
    height: 2150,
    greens: [
      ["oval", 755, 1120, 366, -21],
      ["oval", 1940, 1415, 355, 24],
      ["round", 3080, 990, 354, -16],
    ] as Green[],
    order: [0, 1, 3],
    areas: ["Welcome lawn", "Rose garden", "Quiet garden"],
    greeting: "Welcome to Bloom. Let’s keep things quiet for the families. ",
    note: "The lawn here is soggy, there’s a dry strip by the roses and the quiet garden never gets watered.",
    thanks: "The gardens feel peaceful again. Thank you.",
  },
  {
    title: "Willow City Park",
    valve: [904, 1328] as Point,
    client: "Andres",
    width: 4450,
    height: 2500,
    greens: [
      ["elbow", 790, 1430, 410, 180],
      ["kite", 2220, 1000, 425, -9],
      ["court", 3590, 1665, 460, 0],
    ] as Green[],
    order: [2, 3, 0],
    areas: ["Ranger lodge", "Picnic green", "Ball field"],
    greeting:
      "I’m Andres, the city’s landscaper. I’m subcontracting these repairs to you. ",
    note: "There’s a geyser here, no water by the picnic tables and a puddle by the ball field.",
    thanks: "I’ll put you on our subcontractor list for next season!",
  },
];
export const venueFor = (id: number) => venues[id - firstContract];

// The clickable arrow and its drawn sprite share a world-space anchor.
export function directionMarker(
  x: number,
  baseline: number,
  left: number,
  top: number,
  width: number,
) {
  const dx = x - left,
    dy = baseline - top - 23;
  if (dx >= 28 && dx <= width - 28 && dy >= 44 && dy <= 850) return null;
  const sideways = dx < 28 || dx > width - 28;
  const down = dy > 850;
  return sideways
    ? {
        x: left + (dx < 28 ? 53 : width - 53),
        y: top + Math.max(230, Math.min(670, dy)),
        icon: dx < 28 ? "◀" : "▶",
      }
    : {
        x: left + width / 2,
        y: top + (down ? 705 : 96),
        icon: down ? "▼" : "▲",
      };
}
// Clockwise perimeters in rotor throws. Each green keeps twelve head
// indices across three stations. The L has all twelve on its perimeter.
const outlines: Record<string, Point[]> = {
  court: [
    [-1.5, -1],
    [-0.5, -1],
    [0.5, -1],
    [1.5, -1],
    [1.5, 0],
    [1.5, 1],
    [0.5, 1],
    [-0.5, 1],
    [-1.5, 1],
    [-1.5, 0],
  ],
  round: [
    [-1.25, -1],
    [-0.5, -1],
    [0.5, -1],
    [1.25, -1],
    [1.52, 0],
    [1.12, 0.83],
    [0.46, 1],
    [-0.46, 1],
    [-1.12, 0.83],
    [-1.52, 0],
  ],
  oval: [
    [-1.23, -0.6],
    [-0.49, -0.95],
    [0.49, -0.95],
    [1.23, -0.6],
    [1.52, 0],
    [1.23, 0.6],
    [0.49, 0.95],
    [-0.49, 0.95],
    [-1.23, 0.6],
    [-1.52, 0],
  ],
  elbow: [
    [-1.5, -1],
    [-0.5, -1],
    [0.5, -1],
    [1.5, -1],
    [1.5, -0.18],
    [1.5, 0.6],
    [0.5, 0.6],
    [-0.35, 0.6],
    [-0.35, 1.32],
    [-1.5, 1.32],
    [-1.5, 0.54],
    [-1.5, -0.23],
  ],
  angle: [
    [-1.5, -1],
    [-0.5, -1],
    [0.5, -1],
    [1.5, -1],
    [1.5, -0.1],
    [0.85, 0.55],
    [0.3, 1],
    [-0.5, 1],
    [-1.5, 1],
    [-1.5, 0],
  ],
  kite: [
    [-1.18, -0.48],
    [-0.45, -1.05],
    [0.45, -1.05],
    [1.18, -0.48],
    [1.55, 0.15],
    [0.98, 0.67],
    [0.35, 1.13],
    [-0.35, 1.13],
    [-0.98, 0.67],
    [-1.55, 0.15],
  ],
};
type Green = [
  shape: string,
  x: number,
  y: number,
  pitch: number,
  degrees: number,
];

function campus(v: (typeof venues)[number]) {
  const heads: Head[] = [];
  const edges: Point[][] = [];
  const fill: Point[] = [];
  for (const [f, [shape, x, y, pitch, degrees]] of v.greens.entries()) {
    const a = (degrees * Math.PI) / 180;
    const place = ([u, t]: Point): Point => [
      Math.round(x + pitch * (u * Math.cos(a) - t * Math.sin(a))),
      Math.round(y + pitch * (u * Math.sin(a) + t * Math.cos(a))),
    ];
    const ring = outlines[shape].map(place);
    edges.push(ring);
    const inside =
      ring.length === 12 ? [] : [place([-0.5, 0]), place([0.5, 0])];
    fill.push(...inside);
    const order =
      ring.length === 12
        ? [
            ...ring.slice(0, 4),
            ring[11],
            ring[10],
            ring[5],
            ring[4],
            ...ring.slice(6, 10),
          ]
        : [
            ...ring.slice(0, 4),
            ring[9],
            ...inside,
            ring[4],
            ...ring.slice(5, 9),
          ];
    for (const [i, p] of order.entries()) {
      const j = ring.indexOf(p);
      const prev = ring[(j + ring.length - 1) % ring.length];
      const next = ring[(j + 1) % ring.length];
      const start = j < 0 ? 0 : angle(p, next);
      const arc = j < 0 ? turn : (angle(p, prev) - start + turn) % turn;
      heads.push({
        x: p[0],
        y: p[1],
        start,
        arc,
        radius: j < 0 ? pitch : Math.max(dist(p, prev), dist(p, next)),
        zone: f * 3 + Math.floor(i / 4) + 1,
        flow: (arc * 4) / turn,
      });
    }
  }
  return {
    edges,
    heads,
    fill,
    reach: v.greens[0][3],
    valve: v.valve,
    zones: Array.from({ length: 9 }, (_, i) => heads.slice(i * 4, i * 4 + 4)),
  };
}
// Commercial sites have a three-valve box for each primary lawn.
// Subsequent boxes serve up to four perimeter stations apiece.
const additionalBoxes: Point[][] = [
  [[232, 608]],
  [[698, 416]],
  [[328, 688]],
  [[1288, 432]],
  [[232, 576]],
  [
    [1880, 960],
    [2952, 1104],
    [648, 1040],
    [2356, 1076],
    [3160, 1680],
  ],
  [
    [1960, 1744],
    [3432, 1056],
    [996, 1172],
    [2788, 1052],
    [3352, 608],
  ],
  [
    [2024, 768],
    [2952, 1200],
    [1128, 1248],
    [2904, 752],
  ],
  [
    [2056, 1328],
    [2968, 896],
    [488, 1072],
    [2284, 1340],
    [3112, 848],
  ],
  [
    [2136, 1120],
    [3480, 1760],
    [1256, 1216],
    [2344, 1344],
    [3672, 1536],
  ],
];
// Keep the sprinkler spacing fixed. Place the service equipment in free
// patches of soil and check the complete footprints including the MAIN tag.
const residentialMains: Point[] = [
  [535, 427],
  [559, 514],
  [559, 460],
  [559, 436],
  [541, 427],
];
export const systems = [...lawns.map(design), ...venues.map(campus)].map(
  (plan, property) => {
    for (const station of perimeter[property]) {
      const zone = plan.zones.length + 1;
      const heads = station.map(([x, y, radius, start, sweep]) => ({
        x,
        y,
        radius,
        zone,
        start: (start * turn) / 360,
        arc: (sweep * turn) / 360,
        flow: Math.round((sweep / 90) * 100) / 100,
      }));
      plan.heads.push(...heads);
      plan.zones.push(heads);
    }
    let next = 1;
    const boxes = [plan.valve, ...additionalBoxes[property]].map((at, i) => {
      const capacity =
        (property >= lawns.length && i < 3) || property === 4 ? 3 : 4;
      const valves = plan.zones
        .slice(next - 1, next - 1 + capacity)
        .map((heads) => ({ zone: next++, heads }));
      // Existing head spots start at 9. Append new boxes after the last head.
      return {
        at,
        valves,
        number: i + 1,
        spot: i === 0 ? 3 : 8 + plan.heads.length + i,
      };
    });
    if (next !== plan.zones.length + 1 || boxes.some((b) => !b.valves.length))
      throw Error("Check valve layout for property " + property);
    const main: Point = residentialMains[property] ?? [559, 427];
    const fixtures = [
      { at: main, half: 40, top: 26, bottom: 44 },
      ...boxes.map(({ at }) => ({ at, half: 40, top: 32, bottom: 22 })),
      ...plan.heads.map(({ x, y }) => ({
        at: [x, y],
        half: 18,
        top: 33,
        bottom: 9,
      })),
    ];
    for (const [index, a] of fixtures.entries()) {
      for (const b of fixtures.slice(index + 1)) {
        if (
          Math.abs(a.at[0] - b.at[0]) < a.half + b.half &&
          a.at[1] - a.top < b.at[1] + b.bottom &&
          b.at[1] - b.top < a.at[1] + a.bottom
        )
          throw Error(
            "Overlapping irrigation equipment on property " +
              property +
              " at " +
              a.at +
              " and " +
              b.at,
          );
      }
    }
    return { ...plan, boxes, main };
  },
);

export function zoneBox(property: number, zone: number) {
  return systems[property].boxes.find((b) =>
    b.valves.some((v) => v.zone === zone),
  )!;
}

// Inspect the head that sprays this patch, falling back to the closest
// head at a dry edge. Clockwise sweeps can wrap through zero.
export function turfHead(property: number, x: number, y: number) {
  let score = Infinity,
    index = -1;
  systems[property].heads.forEach((h, i) => {
    const dx = x - h.x,
      dy = y - h.y,
      distance = Math.hypot(dx, dy);
    const delta = (Math.atan2(dy, dx) - h.start + 2 * turn) % turn;
    const reaches = distance <= h.radius && delta <= h.arc;
    const rank = distance + (reaches ? 0 : 10000);
    if (rank < score) {
      score = rank;
      index = i;
    }
  });
  return index;
}

// The same scale applies to every yard. Aim for the farthest adjacent
// head within the designed throw, including neighbors on another station.
export function adjustment(property: number, index: number, position: string) {
  const plan = systems[property];
  const head = plan.heads[index];
  const reach = Math.max(
    ...plan.heads.map((other) => {
      const d = Math.hypot(head.x - other.x, head.y - other.y);
      return d <= head.radius + 0.01 ? d : 0;
    }),
  );
  const feet = Math.round(reach / 13);
  const degrees = Math.round((head.arc * 180) / Math.PI);
  const corner = degrees === 90;
  const center = degrees === 360;
  const badArc = center || corner ? 180 : 90;
  return {
    degrees,
    feet,
    start: head.start,
    property,
    index,
    position,
    reach,
    badArc,
    title: "Patchy Coverage",
    client: "Sam Rivera",
    pay: 95,
    part: -1,
    tool: -1,
    tile: 0,
    isolate: false,
    spot: 9 + index,
    note: corner
      ? "Water keeps landing past the corner of my lawn."
      : center
        ? "Half the grass around that sprinkler in the middle is going brown."
        : "There's a dry strip along the edge of my grass. Can you take a look?",
  };
}

export const adjustments = [
  adjustment(1, 2, "side head"),
  adjustment(0, 0, "center head"),
  adjustment(1, 1, "corner head"),
  adjustment(0, 1, "side head"),
  adjustment(3, 0, "center head"),
  adjustment(1, 0, "corner head"),
  adjustment(4, 3, "center head"),
  adjustment(2, 3, "curved edge head"),
];
export const coverage = (round: number) =>
  adjustments[round % adjustments.length];
export const site = (id: number, round = 0) =>
  id === 1
    ? coverage(round).property
    : id === 2 && round % 2
      ? 0
      : venueFor(id)
        ? lawns.length + id - firstContract
        : id % lawns.length;

export const rotorProperty = (id: number, round: number) => {
  const property = site(id, round);
  return property === 0 || property === 4 || property >= 5;
};
export const nozzleHeads = systems[site(8)].heads.flatMap((head, i) =>
  head.zone === 1 ? [i] : [],
);

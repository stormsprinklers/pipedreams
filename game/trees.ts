import type { Footing } from "./footsteps";
import { systems, venues } from "./layout";

type Bed = [number, number, number, number];
// Keep the actual painted shrub bounds with their map. Green shrub pixels
// alone are indistinguishable from grass to the footstep sampler.
export const shrubBeds = new WeakMap<HTMLCanvasElement, Bed[]>();
const homeBeds: Bed[][] = [
  [
    [345, 300, 658, 365],
    [943, 300, 1245, 366],
  ],
  [[20, 506, 709, 717]],
  [
    [352, 285, 681, 350],
    [932, 285, 1240, 349],
  ],
  [
    [120, 525, 310, 718],
    [1400, 500, 1580, 708],
  ],
  [[1130, 532, 1515, 692]],
];
export const bedsFor = (map: HTMLCanvasElement, k: number) =>
  shrubBeds.get(map) ?? homeBeds[k] ?? [];
export function inBush(beds: Bed[], x: number, y: number) {
  return beds.some(
    ([l, t, r, b]) => x >= l + 10 && x <= r - 10 && y >= t + 14 && y <= b,
  );
}

type Point = [number, number];
// Test the player's boots against trunks, leaving space to pass beneath foliage.
export function walkingGround(
  grove: number[][],
  width: number,
  height: number,
) {
  const trunks = grove.map(([x, y, size]) => ({
    x,
    y: y - 9,
    r: 24 + size * 0.081,
  }));
  const open = ([x, y]: Point) =>
    x >= 115 &&
    x <= width - 120 &&
    y >= (x < 463 ? 481 : 358) &&
    y <= height - 122 &&
    trunks.every((t) => (x - t.x) ** 2 + (y - t.y) ** 2 >= t.r * t.r);
  function clear([x, y]: Point, [u, v]: Point) {
    const dx = u - x,
      dy = v - y;
    if (Math.min(x, u) < 463 && Math.min(y, v) < 481) {
      if (!dx || y + ((463 - x) * dy) / dx < 481) return false;
    }
    return trunks.every((t) => {
      const f = Math.max(
        0,
        Math.min(
          1,
          ((t.x - x) * dx + (t.y - y) * dy) / (dx * dx + dy * dy || 1),
        ),
      );
      return (x + f * dx - t.x) ** 2 + (y + f * dy - t.y) ** 2 >= t.r * t.r;
    });
  }
  // Only build a detour when a click actually crosses a trunk or truck.
  function route(start: Point, goal: Point) {
    if (open(goal) && clear(start, goal)) return [goal];
    const nodes: Point[] = [start, [465, 485]];
    for (const t of trunks)
      for (let i = 0; i < 8; i++) {
        const a = (i * Math.PI) / 4;
        const p: Point = [
          t.x + (t.r + 12) * Math.cos(a),
          t.y + (t.r + 12) * Math.sin(a),
        ];
        if (open(p)) nodes.push(p);
      }
    const distance = (a: Point, b: Point) =>
      Math.hypot(a[0] - b[0], a[1] - b[1]);
    if (!open(goal))
      goal = nodes
        .slice(1)
        .sort((a, b) => distance(a, goal) - distance(b, goal))[0];
    if (clear(start, goal)) return [goal];
    nodes.push(goal);
    const cost = nodes.map(() => Infinity),
      from = nodes.map(() => -1),
      seen = new Set<number>();
    cost[0] = 0;
    while (true) {
      let i = -1;
      for (let j = 0; j < nodes.length; j++)
        if (!seen.has(j) && cost[j] < (cost[i] ?? Infinity)) i = j;
      if (i < 0) return [];
      if (i === nodes.length - 1) {
        const path: Point[] = [];
        for (; i > 0; i = from[i]) path.unshift(nodes[i]);
        return path;
      }
      seen.add(i);
      for (const [j, p] of nodes.entries()) {
        const next = cost[i] + distance(nodes[i], p);
        if (next < cost[j] && clear(nodes[i], p)) {
          cost[j] = next;
          from[j] = i;
        }
      }
    }
  }
  return { open, clear, route };
}

// Trunk anchors in world coordinates. Keep the canopies clear of the house
// entrances and leave a view through the centre of each property.
const plantings: number[][][] = [
  [
    [1478, 557, 210, 0],
    [149, 583, 168, 0],
  ],
  [[1195, 434, 155, 1]],
  [
    [230, 655, 210, 2],
    [1515, 664, 180, 2],
  ],
  [],
  [[325, 608, 162, 1]],
  [
    [135, 809, 270, 0],
    [326, 764, 188, 0],
    [130, 1795, 280, 1],
    [348, 1844, 225, 0],
    [1190, 1870, 274, 0],
    [1730, 1874, 210, 1],
    [2350, 1420, 245, 0],
    [2180, 1420, 183, 0],
    [3200, 553, 211, 0],
    [3480, 640, 231, 1],
    [3470, 1840, 268, 0],
  ],
  [
    [160, 1560, 272, 0],
    [395, 1620, 220, 1],
    [625, 1890, 302, 0],
    [1240, 2060, 262, 1],
    [1580, 2140, 218, 0],
    [2040, 701, 244, 0],
    [2600, 850, 221, 1],
    [2800, 2050, 322, 0],
    [3040, 2120, 228, 1],
    [3870, 2080, 295, 0],
    [3760, 1620, 215, 0],
  ],
  [
    [195, 656, 246, 1],
    [188, 1170, 240, 1],
    [185, 1744, 260, 1],
    [3630, 671, 232, 1],
    [3630, 1165, 262, 1],
    [3650, 1744, 266, 1],
    [1490, 1920, 282, 0],
    [2310, 1920, 282, 0],
    [1340, 1340, 178, 1],
    [2510, 1340, 178, 1],
  ],
  [
    [190, 818, 264, 2],
    [245, 1490, 262, 2],
    [470, 1820, 238, 0],
    [1040, 1770, 272, 2],
    [1240, 1620, 195, 0],
    [1610, 520, 176, 2],
    [2190, 600, 245, 2],
    [2570, 980, 203, 2],
    [2940, 1900, 235, 0],
    [3550, 1650, 270, 2],
    [3620, 600, 196, 2],
  ],
  [
    [180, 817, 275, 1],
    [435, 805, 229, 0],
    [738, 1060, 338, 0],
    [935, 1100, 199, 1],
    [1600, 505, 202, 1],
    [1990, 563, 203, 0],
    [2540, 568, 238, 0],
    [2970, 860, 317, 0],
    [3320, 785, 270, 1],
    [4130, 1040, 315, 0],
    [4350, 895, 258, 1],
    [510, 2210, 331, 0],
    [230, 2160, 245, 1],
    [1260, 2220, 322, 0],
    [1490, 2210, 218, 1],
    [2220, 1640, 219, 0],
    [2480, 1630, 232, 1],
    [3900, 2260, 207, 0],
  ],
];

export function trees(
  k: number,
  ground: (x: number, y: number) => Footing,
  beds: Bed[],
  pixels: ImageData,
) {
  const list: number[][] = [];
  const plan = systems[k];
  const obstacles = [
    ...plan.heads.map((h) => [h.x, h.y]),
    ...plan.boxes.map((b) => b.at),
    plan.main,
    [800, 330],
    [950, 290],
    ...(venues[k - 5]?.greens.flatMap(([, x, y], i) =>
      venues[k - 5].order[i] === 0 ? [[x, y]] : [],
    ) ?? [[1060, 595]]),
  ];
  for (const [x, y, size, kind] of plantings[k]) {
    for (const [dx, dy] of [
      [0, 0],
      [0, -52],
      [65, 0],
      [-65, 0],
      [0, 66],
      [-90, -60],
      [90, -60],
      [145, 0],
      [-145, 0],
      [0, 155],
      [0, -155],
      [155, 105],
      [-155, 105],
    ]) {
      const a = x + dx,
        b = y + dy;
      if (
        a < size * 0.45 ||
        a + size * 0.45 > pixels.width ||
        b < 390 ||
        b > pixels.height - 198
      )
        continue;
      if (
        beds.some(
          ([l, t, r, bottom]) =>
            a + size * 0.5 > l &&
            a - size * 0.5 < r &&
            b + 24 > t &&
            b - size < bottom,
        )
      )
        continue;
      if (
        list.some(([u, v, s]) => Math.hypot(a - u, b - v) < 0.44 * (size + s))
      )
        continue;
      if (
        obstacles.some(
          ([u, v]) =>
            Math.abs(a - u) < size * 0.43 + 14 &&
            v > b - size - 12 &&
            v < b + 38,
        )
      )
        continue;
      let clear = true;
      for (let px = a - 42; px <= a + 42; px += 6)
        for (let py = b - 18; py <= b + 18; py += 6) {
          const i = (py * pixels.width + px) * 4,
            d = pixels.data;
          if (
            ground(px, py) !== "grass" ||
            d[i + 1] < 94 ||
            d[i + 1] <= d[i] ||
            d[i + 1] <= d[i + 2]
          )
            clear = false;
        }
      if (!clear) continue;
      list.push([a, b, size, kind]);
      break;
    }
  }
  return list.sort((a, b) => a[1] - b[1]);
}

export const treeCells = [
  [0, 0, 627, 627],
  [630, 0, 620, 627],
  [0, 632, 590, 618],
];
export function drawTrees(
  c: CanvasRenderingContext2D,
  art: HTMLImageElement,
  list: number[][],
) {
  for (const [x, y, size, kind] of list) {
    const [sx, sy, w, h] = treeCells[kind];
    c.save();
    c.translate(x, y);
    c.fillStyle = "rgba(28,58,24,.24)";
    c.beginPath();
    c.ellipse(10, -5, size * 0.37, size * 0.082, 0, 0, Math.PI * 2);
    c.fill();
    c.drawImage(art, sx, sy, w, h, -size * 0.5, -size, size, size);
    c.restore();
  }
}

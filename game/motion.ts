// Timings use the display clock, in milliseconds. Hold the top briefly and
// spend longer breathing out. Vary both phase and period across the cast.
const breath = [
  0, 0, 1, 2, 3, 4, 5, 6, 6, 6, 5, 5, 4, 4, 3, 3, 2, 2, 1, 1, 0, 0,
];
export function acting(t: number, seed: number) {
  const beat = t + seed * 733;
  const cycle = 3410 + ((seed * 137) % 830);
  const lift = breath[Math.floor(((beat % cycle) * breath.length) / cycle)];
  const glance = (beat + 980) % (7980 + ((seed * 217) % 1460));
  const dt = glance < 2150 ? glance - 1460 : glance - 5360;
  const lid = dt < 0 || dt >= 164 ? 0 : dt < 42 || dt >= 116 ? 1 : 2;
  const greeting = (beat % 5800) / 5800;
  return { lift, lid, wave: greeting >= 0.72 && greeting < 0.88 };
}

// Anticipate the greeting with a blink, then ease out of the smile.
export function staffBlink(ms: number, id: number) {
  const t = (ms + id * 733) % 5800;
  if (t >= 4080 && t < 4176) return t < 4125 ? 1 : 2;
  if (t >= 5104 && t < 5200) return t < 5150 ? 2 : 1;
  return acting(ms, id).lid;
}

// The indoor atlas starts with seven drawings per footfall in profile,
// then two stopping poses and three drawings per footfall in depth.
export function indoorPose(
  steps: number,
  direction: "side" | "front" | "back",
) {
  const cycle = steps % 2;
  if (direction === "side") return Math.floor(cycle * 7);
  return (direction === "front" ? 16 : 22) + Math.floor(cycle * 3);
}

export function garageArrival(ms: number) {
  const steps = Math.max(0, ms) / 395;
  const progress = Math.min(steps / 6, 1);
  return {
    left: 110 - 77 * progress,
    pose: steps >= 6 ? 15 : steps >= 5.8 ? 14 : indoorPose(steps, "side"),
    contact: Math.min(5, Math.floor(steps)),
    arrived: ms >= 2500,
  };
}

// Contact and recovery frames of the 4-column field sheet. The closed
// drawing is a quick blink, never a long pause at the top of the breath.
export function fieldPose(ms: number) {
  const t = ms % 3520;
  return t < 540
    ? 0
    : t < 1380
      ? 1
      : t < 1500
        ? 2
        : t < 1990
          ? 1
          : t < 2820
            ? 3
            : 0;
}

export function clerkPose(ms: number, talking: number) {
  if (ms < talking) {
    const loop = [3, 4, 5, 4, 6, 7, 6, 5, 4, 3, 8, 3, 4, 6, 5, 7, 6, 4, 3, 1];
    const end = talking - ms;
    return end < 100
      ? 8
      : end < 200
        ? 3
        : loop[Math.floor(ms / 106) % loop.length];
  }
  const t = (ms - talking) % 3940;
  return t < 940 ? 0 : t < 1950 ? 2 : t < 2070 ? 1 : t < 2570 ? 2 : 0;
}

// One engine cycle in three small pulses, with a softer middle stroke.
// The wheels stay registered to the road for the entire stroke.
const suspension = [0, 1, 2, 1, 0, 0, 1, 1, 0, 0, 1, 2, 1, 0];
export function rumble(t: number, model: number) {
  return suspension[
    Math.floor((t + model * 63) / (72 + model * 4)) % suspension.length
  ];
}

// Left, top, width, height of each eye inside its authored sprite.
// Side views use one eye. Sunglasses and smiling closed eyes use none.
export type Eye = [number, number, number, number];
export type Pose = {
  collar: number;
  fold: number;
  lift: number;
  eyes: Eye[];
  // Keep props such as the couch, luggage and bench registered.
  bounds?: [number, number];
};
export const shopPoses: Pose[] = [
  {
    collar: 267,
    fold: 443,
    lift: 6,
    eyes: [
      [218, 164, 25, 31],
      [271, 164, 35, 31],
    ],
  },
  {
    collar: 267,
    fold: 476,
    lift: 6,
    eyes: [
      [203, 164, 31, 31],
      [265, 164, 31, 31],
    ],
  },
  {
    collar: 271,
    fold: 476,
    lift: 6,
    eyes: [
      [200, 188, 35, 26],
      [258, 193, 22, 24],
    ],
  },
];
export const filmPoses: Pose[] = [
  { collar: 192, fold: 227, lift: 4, eyes: [] },
  { collar: 190, fold: 225, lift: 4, eyes: [[299, 121, 13, 21]] },
  {
    collar: 130,
    fold: 248,
    lift: 3,
    eyes: [
      [223, 81, 17, 16],
      [250, 88, 12, 12],
    ],
  },
  {
    collar: 197,
    fold: 237,
    lift: 4,
    eyes: [
      [239, 152, 18, 16],
      [266, 163, 12, 11],
    ],
    bounds: [112, 314],
  },
  {
    collar: 173,
    fold: 205,
    lift: 4,
    eyes: [[312, 106, 14, 20]],
    bounds: [202, 348],
  },
  { collar: 274, fold: 381, lift: 6, eyes: [[304, 139, 18, 40]] },
];

const staffEyes = [
  [115, 77, 139, 77],
  [323, 91, 347, 90],
  [501, 75, 525, 74],
  [700, 91, 727, 90],
  [897, 74, 922, 73],
  [118, 81, 144, 80],
  [303, 71, 327, 70],
  [500, 54, 526, 51],
  [704, 77, 730, 76],
  [907, 72, 930, 71],
  [118, 72, 141, 72],
  [325, 100, 350, 99],
  [511, 83, 534, 83],
  [710, 86, 735, 86],
  [925, 96, 949, 95],
  [119, 72, 143, 72],
  [310, 64, 335, 63],
  [514, 77, 539, 76],
  [709, 61, 733, 60],
  [914, 68, 938, 68],
  [120, 81, 144, 81],
  [316, 92, 342, 91],
  [506, 75, 532, 75],
  [706, 86, 732, 85],
  [914, 74, 940, 73],
  [112, 70, 138, 70],
  [310, 49, 334, 48],
  [511, 74, 537, 72],
  [707, 66, 732, 65],
  [912, 79, 938, 77],
  [121, 63, 145, 63],
  [315, 72, 341, 72],
  [514, 77, 541, 76],
  [708, 62, 733, 62],
  [912, 79, 939, 79],
  [106, 73, 133, 73],
  [311, 49, 336, 49],
  [506, 77, 533, 77],
  [],
  [913, 73, 939, 73],
];
export function staffPose(id: number, left: number, wave: boolean): Pose {
  const [a, b, c, d] = staffEyes[id];
  const glasses = [3, 10, 22, 25, 37].includes(id);
  const w = glasses ? 11 : 15,
    h = glasses ? 11 : 14;
  const eye = (x: number, y: number): Eye => [
    x - left - Math.floor(w / 2),
    y - Math.floor(h / 2),
    w,
    h,
  ];
  return {
    collar: (b || 65) + 33,
    fold: 174,
    lift: 3,
    eyes: wave || !a ? [] : [eye(a, b), eye(c, d)],
  };
}

// Client and resident coordinates are local to the door crops. The second
// residential sheet starts rows two and three a little above the grid.
const residents = [
  [[], [101, 98, 29, 16, 147, 83, 24, 21], [99, 119, 32, 18, 148, 113, 23, 19]],
  [
    [90, 89, 21, 18, 129, 84, 21, 17],
    [94, 82, 27, 14, 137, 70, 21, 18],
    [92, 113, 28, 17, 134, 105, 24, 20],
  ],
  [
    [84, 96, 20, 19, 122, 101, 23, 19],
    [90, 97, 26, 18, 133, 86, 23, 20],
    [88, 117, 25, 20, 133, 115, 21, 19],
  ],
  [[], [84, 86, 26, 11, 128, 79, 22, 11], [87, 114, 25, 14, 128, 116, 25, 14]],
  [
    [109, 72, 20, 15, 140, 64, 19, 14],
    [113, 61, 21, 13, 148, 53, 17, 14],
    [105, 70, 26, 15, 141, 67, 22, 15],
  ],
  [
    [96, 62, 17, 13, 126, 56, 17, 12],
    [90, 50, 21, 13, 122, 40, 18, 13],
    [93, 58, 19, 11, 126, 55, 17, 11],
  ],
  [
    [99, 71, 20, 16, 131, 64, 19, 15],
    [98, 63, 21, 12, 132, 52, 18, 13],
    [97, 73, 22, 13, 132, 65, 19, 13],
  ],
  [
    [87, 64, 18, 14, 114, 56, 17, 14],
    [83, 57, 21, 11, 114, 49, 16, 11],
    [89, 71, 23, 12, 124, 64, 19, 14],
  ],
];
const clients = [
  [[], [], []],
  [[], [92, 105, 34, 18, 141, 96, 26, 20], [86, 109, 36, 23, 137, 102, 30, 22]],
  [
    [],
    [83, 110, 33, 16, 137, 104, 29, 15],
    [76, 116, 33, 16, 131, 112, 30, 18],
  ],
  [
    [],
    [70, 109, 36, 20, 123, 100, 34, 22],
    [68, 115, 37, 22, 124, 108, 35, 24],
  ],
  [[], [81, 102, 36, 20, 137, 97, 27, 18], [85, 103, 36, 24, 141, 106, 31, 24]],
];
export function doorPose(commercial: boolean, id: number, mood: number): Pose {
  const [x, y, w, h, u, v, a, b] = (commercial ? clients : residents)[id][mood];
  return {
    collar: commercial ? 188 : 154,
    fold: commercial ? 246 : 236,
    lift: 4,
    eyes: w
      ? [
          [x, y, w, h],
          [u, v, a, b],
        ]
      : [],
  };
}

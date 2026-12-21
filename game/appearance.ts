import type { Profile } from "./calls";
import { drawTechnician, facesReady } from "./technician";
export type Sheet =
  | "indoor"
  | "fetch"
  | "hold"
  | "pack"
  | "bay"
  | "idle"
  | "walk"
  | "splash"
  | "story";
type Source = HTMLImageElement | HTMLCanvasElement;
const cache = new WeakMap<Source, { key: string; image: HTMLCanvasElement }>();
// Crown, jaw and pupils in atlas reference space. Keep warm light on props,
// wood and leather outside the actor masks. Back views have no face mask.
type Face = [number, number, number, number, ...number[]];
// Head centre, crown and planted sole, measured in each 384 × 512 cel.
export const indoorAnchors = [
  [208, 16, 475],
  [208, 16, 475],
  [209, 17, 479],
  [208, 16, 478],
  [199, 16, 477],
  [197, 16, 477],
  [198, 16, 477],
  [208, 16, 477],
  [207, 17, 479],
  [176, 17, 479],
  [208, 17, 479],
  [199, 17, 479],
  [198, 17, 479],
  [198, 17, 479],
  [206, 16, 479],
  [175, 16, 479],
  [188, 10, 502],
  [202, 10, 504],
  [183, 10, 502],
  [201, 10, 500],
  [176, 10, 502],
  [193, 10, 502],
  [190, 10, 502],
  [201, 10, 502],
  [194, 9, 502],
  [200, 9, 501],
  [175, 9, 501],
  [184, 10, 502],
];
const indoorFaces = indoorAnchors.map(([cx, top], n): Face => {
  const x = (n % 4) * 384 + cx,
    y = (n >> 2) * 512 + top;
  if (n < 16) return [x - 60, y, x + 60, y + 115, x + 20, y + 72];
  if (n < 22)
    return [x - 55, y, x + 55, y + 116, x - 15, y + 74, x + 16, y + 74];
  return [x - 56, y, x + 56, y + 103];
});
const portraits: Face[] = [
  [55, 13, 123, 85, 74, 58, 93, 58],
  [207, 13, 274, 85, 232, 58, 252, 58],
  [362, 14, 432, 89, 396, 64, 411, 66],
];
const film: Face[] = [
  [69, 19, 119, 66],
  [244, 16, 296, 67, 288, 45],
  [423, 1, 465, 48, 439, 30, 450, 32],
  [65, 198, 116, 251, 84, 232, 95, 237],
  [258, 194, 305, 239, 292, 220],
  [389, 192, 487, 285, 471, 236],
];
const accident: Face[] = [
  [30, 6, 62, 39, 54, 25],
  [164, 24, 197, 59, 184, 45],
  [289, 32, 322, 66, 310, 52],
  [413, 34, 445, 69, 432, 55],
  [14, 138, 47, 172, 37, 156],
  [124, 135, 158, 171, 146, 154],
  [242, 150, 276, 184, 264, 168],
  [368, 155, 400, 190, 388, 173],
  [25, 282, 58, 316, 36, 302, 45, 304],
  [146, 280, 181, 315, 159, 302],
  [287, 271, 321, 306, 307, 292],
  [394, 248, 426, 283, 413, 268],
];
// Packing uses native coordinates, two rows of three complete poses.
const packing: Face[] = [
  [195, 18, 350, 172, 267, 126, 294, 133],
  [729, 47, 885, 202, 799, 157, 824, 166],
  [1216, 21, 1376, 180, 1285, 134, 1309, 143],
  [211, 530, 369, 680, 282, 633, 308, 643],
  [764, 602, 928, 761, 838, 715, 862, 723],
  [1254, 563, 1412, 714, 1324, 671, 1350, 681],
];
const packPatches = [
  [229, 136, 70, 39],
  [763, 167, 67, 38],
  [1249, 146, 68, 36],
  [242, 645, 70, 38],
  [798, 727, 71, 39],
  [1285, 682, 70, 38],
];
function faces(kind: Sheet): Face[] {
  if (kind === "indoor") return indoorFaces;
  if (kind === "pack") return packing;
  if (kind === "story") return film;
  if (kind === "bay") return portraits;
  if (kind === "splash") return accident;
  const walk = kind === "walk",
    cols = walk ? 12 : 4;
  return Array.from({ length: cols * 3 }, (_, i) => {
    const row = Math.floor(i / cols),
      x = walk ? (i % cols) * 120 + 60 : (i % cols) * 122 + 63,
      y = walk ? row * 160 + 10 : row * 162 + 10;
    return [
      x - 20,
      y,
      x + 20,
      y + 41,
      ...(row === 2
        ? []
        : row === 1
          ? [x + 11, y + 25]
          : [x - 6, y + 25, x + 6, y + 25]),
    ] as Face;
  });
}
const uniforms = [
  [1, 1, 1],
  [0.36, 1, 0.71],
  [1.17, 0.44, 0.34],
  [0.81, 0.78, 0.84],
  [1.36, 0.87, 0.25],
  [0.65, 0.43, 1],
];
const complexions = [
  [1, 1, 1],
  [1.12, 1.19, 1.35],
  [0.84, 0.71, 0.61],
  [0.63, 0.46, 0.42],
  [0.43, 0.32, 0.34],
];
const hairTones = [
  [1, 1, 1],
  [0.36, 0.4, 0.6],
  [1.24, 1.53, 1.35],
  [0.85, 1.4, 2.3],
];
const iris = [
  [0, 0, 0],
  [36, 140, 225],
  [42, 151, 83],
  [135, 132, 148],
];
// Native atlas coordinates. The lit shoulder seams, belt and clipboard
// share colors with skin, so classify by pose before applying the palette.
type Mask = number[];
const baySkin: Mask[][] = [
  [
    [
      201, 174, 211, 171, 211, 151, 223, 118, 265, 118, 279, 138, 290, 124, 322,
      155, 322, 186, 330, 170, 364, 170, 357, 220, 319, 226, 312, 294, 284, 293,
      237, 258, 212, 238,
    ],
    [
      126, 456, 160, 451, 186, 468, 175, 553, 197, 601, 193, 657, 134, 634, 136,
      569,
    ],
    [
      345, 504, 391, 471, 396, 448, 422, 425, 450, 426, 447, 455, 398, 546, 365,
      549,
    ],
  ],
  [
    [
      670, 168, 703, 173, 705, 147, 719, 118, 768, 118, 779, 138, 790, 124, 818,
      147, 815, 180, 824, 168, 841, 169, 841, 217, 811, 225, 792, 260, 782, 293,
      754, 293, 718, 258, 703, 224, 674, 216,
    ],
    [
      651, 418, 671, 386, 694, 379, 673, 354, 706, 345, 728, 370, 804, 363, 825,
      388, 858, 386, 890, 416, 878, 455, 655, 454,
    ],
  ],
  [
    [
      1162, 164, 1199, 165, 1202, 191, 1213, 162, 1226, 146, 1231, 153, 1236,
      136, 1283, 143, 1290, 164, 1304, 149, 1318, 154, 1308, 224, 1254, 294,
      1230, 291, 1196, 252, 1192, 217, 1166, 211,
    ],
    [
      1110, 452, 1141, 423, 1223, 427, 1262, 389, 1279, 389, 1272, 405, 1307,
      404, 1292, 467, 1116, 490,
    ],
    [
      1340, 421, 1362, 420, 1357, 397, 1392, 399, 1404, 419, 1377, 470, 1339,
      461,
    ],
  ],
];
// Trace ears, hairlines and arms independently for every pose. Color alone
// cannot distinguish warm skin from sunlit hair or the brass belt buckle.
const packingSkin: Mask[][] = [
  [
    [
      217, 95, 245, 96, 272, 85, 292, 91, 308, 107, 317, 106, 302, 158, 254,
      193, 218, 142,
    ],
    [173, 275, 216, 271, 248, 343, 292, 369, 285, 411, 244, 410, 172, 304],
    [276, 282, 319, 270, 329, 341, 361, 373, 347, 408, 296, 402],
  ],
  [
    [
      751, 123, 777, 126, 803, 117, 823, 125, 837, 144, 849, 141, 828, 188, 771,
      218, 754, 161,
    ],
    [705, 299, 744, 292, 820, 398, 826, 451, 780, 451, 705, 345],
    [797, 300, 845, 288, 899, 403, 891, 446, 837, 445],
  ],
  [
    [
      1236, 98, 1264, 103, 1292, 91, 1316, 104, 1330, 117, 1341, 116, 1320, 164,
      1264, 200, 1235, 141,
    ],
    [
      1166, 253, 1258, 243, 1301, 212, 1369, 205, 1376, 271, 1323, 317, 1282,
      304, 1280, 275, 1216, 305, 1173, 307,
    ],
  ],
  [
    [
      233, 604, 261, 606, 289, 595, 316, 605, 326, 620, 334, 615, 312, 671, 265,
      698, 232, 649,
    ],
    [
      208, 732, 278, 726, 309, 740, 343, 702, 377, 719, 465, 688, 468, 760, 361,
      796, 205, 783,
    ],
  ],
  [
    [
      789, 681, 818, 683, 845, 677, 871, 691, 882, 707, 891, 701, 870, 745, 801,
      769, 785, 710,
    ],
    [
      759, 827, 799, 818, 843, 846, 879, 812, 974, 922, 980, 971, 854, 971, 762,
      872,
    ],
  ],
  [
    [
      1276, 637, 1301, 642, 1331, 630, 1350, 639, 1363, 658, 1377, 654, 1344,
      710, 1291, 733, 1273, 668,
    ],
    [1352, 718, 1432, 710, 1472, 676, 1512, 677, 1505, 752, 1353, 775],
    [1246, 826, 1289, 810, 1413, 918, 1403, 969, 1343, 966, 1250, 869],
  ],
];
const storySkin: Mask[][] = [
  [
    [148, 277, 180, 195, 212, 186, 233, 217, 169, 269],
    [306, 202, 341, 185, 375, 261, 357, 265, 318, 225],
    [212, 147, 226, 146, 239, 179, 233, 184, 213, 175],
    [313, 145, 326, 145, 324, 175, 304, 179],
    [243, 184, 256, 192, 289, 190, 297, 184, 297, 201, 242, 199],
  ],
  [
    [
      772, 135, 787, 134, 797, 149, 801, 96, 824, 92, 849, 144, 832, 197, 756,
      184, 780, 165, 768, 153,
    ],
    [863, 245, 891, 230, 912, 272, 875, 283],
  ],
  [
    [
      1214, 65, 1238, 69, 1254, 54, 1280, 62, 1286, 71, 1299, 68, 1273, 126,
      1250, 143, 1222, 107,
    ],
    [
      1175, 218, 1185, 197, 1244, 191, 1263, 174, 1294, 176, 1282, 216, 1193,
      242,
    ],
    [1292, 216, 1313, 175, 1352, 180, 1321, 241],
  ],
  [
    [
      201, 685, 202, 637, 222, 638, 226, 652, 254, 634, 289, 665, 255, 714, 218,
      721,
    ],
    [147, 803, 189, 788, 226, 848, 265, 874, 243, 917, 194, 906],
    [249, 790, 289, 774, 343, 861, 294, 891],
  ],
  [
    [
      784, 633, 795, 630, 810, 643, 814, 598, 843, 597, 861, 645, 850, 678, 825,
      682, 800, 708, 777, 668, 792, 659, 781, 649,
    ],
    [726, 783, 744, 753, 821, 769, 850, 755, 911, 781, 889, 817, 730, 798],
  ],
  [
    [
      1237, 788, 1273, 769, 1282, 746, 1266, 728, 1269, 700, 1280, 691, 1297,
      694, 1310, 714, 1320, 711, 1306, 676, 1301, 659, 1301, 606, 1333, 608,
      1354, 641, 1356, 675, 1388, 693, 1388, 788, 1322, 807,
    ],
  ],
];
// Keep the beard treatment below the cheek, clear of the ears and neck.
const profileBeards: Record<number, Mask> = {
  1: [794, 148, 819, 160, 837, 146, 833, 196, 794, 189],
  4: [806, 641, 844, 655, 854, 648, 851, 681, 804, 664],
  5: [1310, 713, 1342, 730, 1377, 709, 1385, 786, 1339, 789, 1308, 762],
};
const nape = [191, 182, 101, 666, 667, 791];
function within(path: Mask, x: number, y: number) {
  let inside = false;
  for (let i = 0, j = path.length - 2; i < path.length; j = i, i += 2) {
    const a = path[i + 1],
      b = path[j + 1];
    if (
      a > y !== b > y &&
      x < path[i] + ((path[j] - path[i]) * (y - a)) / (b - a)
    )
      inside = !inside;
  }
  return inside;
}
// The new clean-shaven cels share registration with the standing and film
// sheets. Retain original expressions, upper hair, costumes and props.
const cleanBay = [
  [202, 196, 162, 68],
  [675, 196, 165, 69],
  [1162, 217, 154, 60],
];
const cleanFilm = [
  [793, 145, 53, 53],
  [1229, 101, 63, 29],
  [215, 684, 65, 31],
  [805, 640, 54, 41],
  [1264, 689, 123, 101],
];
// Small field poses share anchors after registration. The visible ear
// moves to the edge in a back view and to the middle in profile.
function fieldSkin(
  x: number,
  y: number,
  back: boolean,
  profile: boolean,
  r: number,
  g: number,
  b: number,
) {
  if (y < 0.22) return false;
  const peach = r > 102 && g > 48 && b > 21;
  if (back) return (x < 0.25 || x > 0.75) && y > 0.42 && y < 0.92 && peach;
  if (profile)
    return (
      (x > 0.53 && (y > 0.36 || peach)) ||
      (x > 0.24 && y > 0.46 && y < 0.85 && peach) ||
      (x > 0.3 && y > 0.84)
    );
  return (y > 0.38 && x > 0.22 && x < 0.78) || (peach && y > 0.29);
}

// Hairpieces are authored in front, three-quarter, profile and rear views.
// Registration is per drawing, so the hair travels with the actor's head.
let styles: HTMLImageElement | undefined;
const hairstyles = new Map<number, HTMLCanvasElement>();
export async function loadHair() {
  if (!styles) {
    styles = new Image();
    styles.src = "/assets/tiles/haircuts.png";
  }
  await styles.decode();
}
type Crown = [number, number, number, number, number, number?];
const hairAnchors: Partial<Record<Sheet, Crown[]>> = {
  indoor: indoorAnchors.map(([cx, top], n) => [
    (n % 4) * 384 + cx,
    (n >> 2) * 512 + top,
    n < 16 ? 120 : 112,
    n < 16 ? 94 : n < 22 ? 75 : 103,
    n < 16 ? 2 : n < 22 ? 0 : 3,
  ]),
  bay: [
    [279, 43, 216, 141, 0, 1],
    [756, 43, 209, 142, 0],
    [1244, 50, 218, 155, 1],
  ],
  story: [
    [267, 55, 143, 137, 3],
    [767, 45, 153, 138, 2],
    [1261, 7, 125, 96, 1],
    [258, 565, 142, 106, 1],
    [799, 552, 124, 115, 2],
    [1231, 540, 264, 250, 2],
  ],
  pack: packing.map(([l, t, r, b]) => [
    (l + r) / 2,
    t,
    r - l,
    (b - t) * 0.73,
    1,
  ]),
  fetch: [
    [0, 0, 0, 0, 0],
    [802, 76, 118, 74, 3],
    [1280, 10, 119, 94, 3],
    [343, 581, 129, 99, 2],
    [840, 595, 136, 103, 2],
    [1266, 497, 128, 99, 2],
  ],
  hold: Array.from({ length: 12 }, (_, n) => [
    [235, 551, 905, 1360][n % 4],
    [16, 7, 8, 38][n % 4] + [0, 338, 681][Math.floor(n / 4)],
    119,
    88,
    1,
  ]),
};
function crownArt(color: number) {
  if (!styles?.complete || !styles.naturalWidth) return;
  let art = hairstyles.get(color);
  if (art) return art;
  art = document.createElement("canvas");
  art.width = 1536;
  art.height = 1024;
  const ctx = art.getContext("2d")!;
  ctx.drawImage(styles, 0, 0);
  const frame = ctx.getImageData(0, 0, 1536, 1024),
    d = frame.data;
  const tone = hairTones[color];
  for (let i = 0; i < d.length; i += 4) {
    if (d[i + 3] < 66) {
      d[i + 3] = 0;
      continue;
    }
    const r = d[i];
    for (let j = 0; j < 3; j++) d[i + j] *= tone[j];
    if (color === 3) d[i + 2] += r * 0.31;
  }
  ctx.putImageData(frame, 0, 0);
  hairstyles.set(color, art);
  return art;
}
function addHair(
  c: CanvasRenderingContext2D,
  kind: Sheet,
  p: Profile,
  src: Source,
) {
  if (!p.style && !p.female) return;
  const field = kind === "walk" || kind === "idle" || kind === "splash";
  const zoom = c.canvas.width / (kind === "walk" ? 1440 : 490);
  const layout =
    hairAnchors[kind] ??
    faces(kind).map(
      ([l, t, r, b, ...pupils]): Crown => [
        ((l + r) * zoom) / 2,
        t * zoom,
        (r - l) * zoom,
        (b - t) * zoom * (pupils.length === 4 ? 0.73 : 0.99),
        !pupils.length ? 3 : pupils.length === 2 ? 2 : 0,
      ],
    );
  if (p.female) {
    drawTechnician(
      c,
      kind,
      p,
      layout,
      {
        skin: complexions[p.skin],
        hair: hairTones[p.hair],
        iris: iris[p.eyes],
      },
      within,
      src,
    );
    return;
  }
  const art = crownArt(p.hair);
  if (!art) return;
  const row = p.style - 1,
    sy = [30, 346, 684][row],
    sh = [275, 292, 310][row];
  const sx = [
    [55, 438, 810, 1204],
    [25, 415, 799, 1180],
    [53, 427, 800, 1204],
  ][row];
  const sw = [
    [280, 290, 295, 275],
    [335, 330, 325, 330],
    [285, 312, 325, 275],
  ][row];
  layout.forEach(([x, y, w, h, view, flip]) => {
    if (!w) return;
    const width = w * (row === 1 ? 1.12 : 1.02);
    const rise = Math.min(
      kind === "hold"
        ? y - (y < 336 ? 0 : y < 676 ? 336 : 676)
        : y % (kind === "walk" ? 160 * zoom : kind === "idle" ? 418 : 512),
      h * (row === 0 ? 0 : 0.09),
    );
    c.save();
    c.translate(x, y - rise);
    if (flip) c.scale(-1, 1);
    c.imageSmoothingEnabled = !field;
    c.drawImage(
      art,
      sx[view],
      sy,
      sw[view],
      sh,
      -width / 2,
      0,
      width,
      h * (view === 0 && row === 0 ? 1.17 : 1) + rise,
    );
    c.restore();
  });
}

// New action cels include the item *in the hands*. Protect leather, metal,
// brass hardware, wax and paper from the actor's clothing palette.
function actionPalette(
  { data: d, width }: Pick<ImageData, "data" | "width">,
  kind: "hold" | "fetch",
  p: Profile,
) {
  const grip = kind === "hold",
    anchors = hairAnchors[kind]!;
  const tone = complexions[p.skin],
    locks = hairTones[p.hair],
    cloth = uniforms[p.outfit];
  for (let i = 0; i < d.length; i += 4) {
    if (d[i + 3] < 68) {
      d[i + 3] = 0;
      continue;
    }
    const x = (i / 4) % width,
      y = Math.floor(i / 4 / width),
      r = d[i],
      g = d[i + 1],
      b = d[i + 2];
    const col = Math.floor(x / (grip ? 384 : 512)),
      row = grip ? (y < 336 ? 0 : y < 676 ? 1 : 2) : Number(y >= 489);
    const n = row * (grip ? 4 : 3) + col;
    if (!grip && !n) continue;
    const [cx, top, w, h] = anchors[n];
    const u = (x - cx) / w,
      v = (y - top) / h;
    const head = Math.abs(u) < 0.54 && v >= -0.07 && v < 1.45;
    if (p.outfit && b > r * 1.26 && b > g * 1.13 && b > 30) {
      for (let j = 0; j < 3; j++) d[i + j] = cloth[j] * b;
      continue;
    }
    if (r < 30 || r < g || g < b || b > 195) continue;
    const peach = g > r * 0.46 && b > r * 0.21;
    const chin = head && v > 1.06 && u > -0.2 && u < 0.32;
    // The technician is leaning over the bag. Trace the angled fringe
    // down to the right temple instead of splitting it at a constant Y.
    const fringe = grip
      ? ([54, 51, 51, 56][col] + Math.min(14, Math.abs(x - cx + 2) * 0.46)) / h
      : row === 0
        ? 0.88
        : 0.54;
    const scalp = head && (v < fringe || (!peach && v < 1.03));
    if (scalp || (chin && !peach && p.beard !== 2)) {
      if (chin && p.beard === 1) {
        d[i] = 140 * tone[0];
        d[i + 1] = 80 * tone[1];
        d[i + 2] = 48 * tone[2];
        continue;
      }
      if (p.hair) {
        d[i] = r * locks[0];
        d[i + 1] = g * locks[1];
        d[i + 2] = b * locks[2] + (p.hair === 3 ? r * 0.31 : 0);
      }
      continue;
    }
    if (!p.skin) continue;
    const localY = y - [0, 338, 681][row];
    const arms = grip
      ? localY > 137 &&
        x % 384 > [154, 79, 118, 123][col] &&
        (row !== 1 || b > 63 || x % 384 < [207, 143, 174, 172][col])
      : n < 3
        ? y < 273
        : n === 3
          ? x > 285 && y < 955
          : n === 4
            ? y < 935 && x < 837
            : y < 745 && (x < 1284 || x > 1322 || y < 683);
    const skinLight = arms && r > 213 && b < g * 0.89 && g < r * 0.96;
    if (
      peach &&
      (skinLight || ((head || arms) && b < g * 0.85 && g < r * 0.88))
    )
      for (let j = 0; j < 3; j++) d[i + j] *= tone[j];
  }
}

export function dress(
  src: Source,
  kind: Sheet,
  p: Profile,
  clean?: HTMLImageElement,
): Source {
  const { skin, hair, beard, outfit, eyes } = p;
  if (
    (typeof HTMLImageElement !== "undefined" &&
      src instanceof HTMLImageElement &&
      !src.complete) ||
    !src.width ||
    !src.height ||
    (kind !== "pack" &&
      kind !== "fetch" &&
      kind !== "hold" &&
      !(p.female || skin || hair || beard || outfit || eyes || p.style))
  )
    return src;
  const shaved = !p.female && beard === 2 && clean;
  const key = [
    kind,
    p.female,
    p.female && facesReady(),
    p.style,
    !!styles?.complete && !!styles.naturalWidth,
    skin,
    hair,
    beard,
    outfit,
    eyes,
    !!shaved,
  ].join();
  const hit = cache.get(src);
  if (hit?.key === key) return hit.image;
  const canvas = document.createElement("canvas");
  const w = (canvas.width = src.width),
    h = (canvas.height = src.height);
  const c = canvas.getContext("2d")!;
  c.drawImage(src, 0, 0);
  const scene = kind === "fetch" || kind === "hold";
  if (shaved && kind === "hold") {
    // Reuse the original silhouette. The clean-shaven sheet includes
    // translucent spill outside the hands, item and body.
    c.save();
    c.globalCompositeOperation = "source-atop";
    for (const [x, y] of hairAnchors.hold!) {
      c.drawImage(shaved, x - 32, y + 78, 54, 36, x - 32, y + 78, 54, 36);
    }
    c.restore();
  }
  if (shaved && kind === "fetch") {
    for (const [x, y, w, h] of [
      [322, 677, 40, 35],
      [813, 700, 49, 34],
      [1249, 588, 42, 35],
    ]) {
      c.save();
      c.beginPath();
      c.globalCompositeOperation = "source-atop";
      c.ellipse(x + w / 2, y + h / 2, w / 2, h / 2, 0, 0, Math.PI * 2);
      c.clip();
      c.drawImage(shaved, x, y, w, h, x, y, w, h);
      c.restore();
    }
  }
  if (shaved && !scene) {
    for (const [x, y, width, height] of kind === "pack"
      ? packPatches
      : kind === "bay"
        ? cleanBay
        : cleanFilm) {
      c.clearRect(x, y, width, height);
      c.drawImage(shaved, x, y, width, height, x, y, width, height);
    }
  }
  const pixels = c.getImageData(0, 0, w, h);
  // Female head sprites have their own hair and iris masks. The worker's
  // original palette contributes only the exposed arms, neck and uniform.
  applyPalette(
    pixels,
    kind,
    p.female ? { ...p, hair: 0, eyes: 0, beard: 0 } : p,
    !!shaved,
  );
  c.putImageData(pixels, 0, 0);
  addHair(c, kind, p, src);
  cache.set(src, { image: canvas, key });
  return canvas;
}

// Face outline in coordinates relative to the crown. On side views the
// ear sits behind the sideburn. Keep the pouch, buckle and amber seams
// out of the hand regions even when an arm swings across the belt.
function indoorSkin(
  n: number,
  x: number,
  y: number,
  r: number,
  g: number,
  b: number,
) {
  const side = n < 16;
  if (y < 140) {
    if (n >= 22)
      return y >= 67 && y <= 103 && Math.abs(x) > 25 && Math.abs(x) <= 41;
    if (side)
      return (
        (y > 40 &&
          y <= 116 &&
          x > -8 &&
          x <= 42 &&
          (y > 61 || (x > 2 && x < 33))) ||
        (x >= -32 && x < -8 && y >= 65 && y < 91) ||
        (y >= 90 && y <= 126 && x >= -23 && x <= 9)
      );
    return (
      (y >= 42 && y <= 115 && Math.abs(x) <= 29) ||
      (y >= 69 && y <= 94 && Math.abs(x) <= 41) ||
      (y >= 108 && y <= 134 && Math.abs(x) < 18)
    );
  }
  if (
    y < 176 ||
    y > 326 ||
    r < 84 ||
    g < 42 ||
    b < 14 ||
    g < 0.36 * r ||
    b > g * 0.91
  )
    return false;
  if (!side) {
    const forwardFist =
      n === 16 || n === 17 ? x < -20 : (n === 19 || n === 20) && x > 26;
    return Math.abs(x) > 56 || (forwardFist && y < 252);
  }
  if (n >= 4 && n <= 9) {
    return x < -53 || (x >= -45 && y < 262 && y < 239 + 0.6 * x);
  }
  const wrist = [
    -48, -49, -41, -30, 0, 0, 0, 0, 0, 0, -22, -50, -54, -56, -33, -22,
  ][n];
  return x < wrist || x > 25;
}

export function applyPalette(
  {
    data: d,
    width: w,
    height: h,
  }: Pick<ImageData, "data" | "width" | "height">,
  kind: Sheet,
  profile: Profile,
  shaved: boolean,
) {
  if (kind === "hold" || kind === "fetch")
    return actionPalette({ data: d, width: w }, kind, profile);
  const { skin, hair, beard, outfit, eyes } = profile;
  const ref =
    kind === "pack" || kind === "indoor"
      ? 1536
      : kind === "walk"
        ? 1440
        : kind === "story"
          ? 540
          : 490;
  const rects = faces(kind),
    cols =
      kind === "walk"
        ? 12
        : kind === "bay" || kind === "story" || kind === "pack"
          ? 3
          : 4;
  const rows = rects.length / cols;
  const cloth = uniforms[outfit],
    tone = complexions[skin],
    locks = hairTones[hair];
  for (let py = 0; py < h; py++) {
    const y = (py * ref) / w,
      row = Math.floor((py * rows) / h);
    for (let px = 0; px < w; px++) {
      const i = 4 * (py * w + px);
      if (kind === "pack" && d[i + 3] < 66) d[i + 3] = 0;
      if (d[i + 3] < 28) continue;
      const r = d[i],
        g = d[i + 1],
        b = d[i + 2],
        x = (px * ref) / w;
      const n = row * cols + Math.floor((px * cols) / w);
      const f = rects[n],
        fx = (x - f[0]) / (f[2] - f[0]),
        fy = (y - f[1]) / (f[3] - f[1]);
      const face = fx >= 0 && fx < 1 && fy >= 0 && fy < 1;
      if (face && eyes && r < 128 && g < 90 && b < 85) {
        let eye = false;
        for (let a = 4; a < f.length; a += 2) {
          const dx = (x - f[a]) / (f[2] - f[0]),
            dy = (y - f[a + 1]) / (f[3] - f[1]);
          if (dx * dx + 0.55 * dy * dy < 0.0022) eye = true;
        }
        if (eye && r + g + b > 24) {
          const power = Math.min(1, (r + g + b) / 105);
          for (let j = 0; j < 3; j++) d[i + j] = iris[eyes][j] * power;
          continue;
        }
      }
      if (outfit && b > r * 1.26 && b > g * 1.13 && b > 30) {
        if (
          kind === "story" &&
          ((n === 4 && (x < 241 || x > 306 || y > 331)) || (n === 3 && x > 118))
        )
          continue;
        for (let j = 0; j < 3; j++) d[i + j] = cloth[j] * b;
        continue;
      }
      const mask =
        kind === "bay"
          ? baySkin[n]
          : kind === "story"
            ? storySkin[n]
            : kind === "pack"
              ? packingSkin[n]
              : undefined;
      if (r < 28 || r < g || g < b * 0.96) continue;
      // Keep the whites of the eyes, yet include pale gold reflected light.
      if (
        b > 178 &&
        r - b < 60 &&
        face &&
        f.length > 4 &&
        fy > 0.33 &&
        fy < 0.78 &&
        (Math.abs(x - f[4]) < (f[2] - f[0]) * 0.09 ||
          Math.abs(x - f[6]) < (f[2] - f[0]) * 0.09)
      )
        continue;
      if (
        kind !== "indoor" &&
        !mask &&
        !face &&
        (fy < 0.8 ||
          fy > 2.93 ||
          r < 96 ||
          g < 40 ||
          (kind !== "splash" &&
            fy > 1.97 &&
            (row === 1
              ? fx > 0.65 && fx < 0.91 && r < 155
              : fx > 0.2 && fx < 0.8)))
      )
        continue;
      const bare =
        kind === "indoor"
          ? indoorSkin(n, px - (f[0] + f[2]) / 2, py - f[1], r, g, b)
          : mask
            ? mask.some(
                (path) =>
                  within(path, px, py) ||
                  // Pick up peach pixels along the antialiased edges of the ears,
                  // sideburns, and fingers without tinting dark hair or sleeves.
                  (r > 186 &&
                    g > 103 &&
                    b > 53 &&
                    (within(path, px + 4, py) ||
                      within(path, px - 4, py) ||
                      within(path, px, py + 4) ||
                      within(path, px, py - 4))),
              )
            : !face ||
              fieldSkin(fx, fy, f.length === 4, f.length === 6, r, g, b);
      const jaw = kind === "story" && profileBeards[n];
      const facial =
        face &&
        f.length > 4 &&
        (jaw
          ? within(jaw, px, py)
          : fy > 0.73 && (f.length === 6 ? fx > 0.53 : fx > 0.17 && fx < 0.85));
      const whisker = !shaved && facial && bare && r < 191 && g < 106;
      // Leave collar and tool highlights intact below the nape.
      const crown =
        kind === "story"
          ? py < nape[n]
          : kind === "pack"
            ? fy < 0.74
            : kind === "bay"
              ? fy < 0.77
              : true;
      const head = face && !bare && crown;
      if (head || whisker) {
        if (bare && whisker && beard && r > 45 && (beard === 2 || fy < 0.91)) {
          const light =
            beard === 2
              ? (fy > 0.94 ? 0.64 : 0.86) + g * 0.001
              : 0.41 + g * 0.003;
          d[i] = 241 * tone[0] * light;
          d[i + 1] = 156 * tone[1] * light;
          d[i + 2] = 99 * tone[2] * light;
        } else if (hair) {
          d[i] = r * locks[0];
          d[i + 1] = g * locks[1];
          d[i + 2] = b * locks[2] + (hair === 3 ? r * 0.31 : 0);
        }
      } else if (skin && bare) {
        d[i] = r * tone[0];
        d[i + 1] = g * tone[1];
        d[i + 2] = b * tone[2];
      }
    }
  }
}

import type { Eye } from "./motion";
import type { Profile } from "./calls";
import type { Sheet } from "./appearance";

// Two indexed pixel cels following the field technician's closed drawing.
// Dot = keep the painted pixel. Sample the character's own palette after
// applying the saved complexion so the same cels work in every uniform.
const lids = [
  [
    "...sssssssssssssss...",
    ".ssmmmmmmmmmmmmmmmss.",
    "ssmmmhhhhhhhhhhmmmms.",
    "smmmmhhhhhhhhhhmmmms.",
    "ssmmmmmmmmmmmmmmmmms.",
    "s##smmmmmmmmmmmmms##s",
    ".####sssssssssss####.",
    "...###############...",
    "....ss.........ss....",
    ".....................",
    ".....................",
    ".....................",
    ".....................",
    ".....................",
    ".....................",
  ],
  [
    "...sssssssssssssss...",
    ".ssmmmmmmmmmmmmmmmss.",
    "smmmmmmmmmmmmmmmmmms.",
    "smmmmmhhhhhhhhmmmmms.",
    "smmmmhhhhhhhhhhmmmms.",
    "smmmmhhhhhhhhhhmmmms.",
    "smmmmmmmmmmmmmmmmmms.",
    "ms###smmmmmmmms###smm",
    "mm####sssssssss###smm",
    "mmmms############smmm",
    "mmmmms###########smmm",
    "mmmmms========ssmmmmm",
    ".mmmmmmmmmmmmmmmmmmm.",
    "..mmmmmmmmmmmmmmmmm..",
    "....mmmmmmmmmmmmm....",
  ],
];
export function eyelid(
  c: CanvasRenderingContext2D,
  [x, y, w, h]: Eye,
  phase: number,
) {
  const area = c.getImageData(x, y, w, h);
  const { data } = area;
  // A warm midtone from the margins excludes the pupil, highlight
  // and eyebrow. The upper lid catches less light than the cheek.
  const samples: number[] = [];
  for (let i = 0; i < data.length; i += 4) {
    const x = (i / 4) % w,
      y = Math.floor(i / 4 / w);
    if (x > w * 0.18 && x < w * 0.82 && y > h * 0.13 && y < h * 0.86) continue;
    if (
      data[i + 3] > 225 &&
      data[i] > 60 &&
      data[i] > 1.18 * data[i + 1] &&
      data[i + 1] > data[i + 2] * 1.06
    )
      samples.push(i);
  }
  if (!samples.length) return;
  samples.sort((a, b) => data[a] - data[b]);
  const mid = samples[Math.floor(samples.length * 0.75)];
  const skin = data.slice(mid, mid + 3);
  const cel = lids[phase - 1];
  for (let j = 0; j < h; j++)
    for (let i = 0; i < w; i++) {
      const k =
        cel[Math.floor((j * cel.length) / h)][
          Math.floor((i * cel[0].length) / w)
        ];
      if (k === ".") continue;
      const p = (w * j + i) * 4;
      const tint =
        k === "#"
          ? 0.105
          : k === "="
            ? 0.34
            : k === "s"
              ? 0.91
              : k === "h"
                ? 1.055
                : 1;
      // Retain the original modelling around the edges of the lids.
      if (
        k === "m" &&
        data[p] > skin[0] * 0.74 &&
        data[p] > data[p + 1] * 1.12 &&
        data[p + 1] > data[p + 2] * 1.06
      )
        continue;
      for (let n = 0; n < 3; n++) data[p + n] = skin[n] * tint;
    }
  c.putImageData(area, x, y);
}

// The four columns are front, three-quarter, right profile and rear.
// Keep the neck pivot separate from the crop centre (especially for the
// ponytail). Coordinates are native pixels on technician-faces.png.
type Head = {
  box: [number, number, number, number];
  neck: number;
  eyes: Eye[];
  // Trace the forehead and ears. Golden rim light has the same hue as skin.
  skin: number[];
};
const heads: Head[][] = [
  [
    {
      box: [52, 3, 242, 296],
      neck: 172,
      eyes: [
        [115, 183, 44, 40],
        [187, 183, 41, 40],
      ],
      skin: [
        74, 198, 104, 201, 109, 176, 151, 155, 173, 121, 206, 124, 240, 183,
        270, 206, 256, 259, 223, 262, 180, 301, 130, 284, 76, 241,
      ],
    },
    {
      box: [341, 6, 291, 293],
      neck: 478,
      eyes: [
        [492, 181, 44, 41],
        [561, 181, 25, 41],
      ],
      skin: [
        416, 194, 456, 188, 475, 214, 479, 174, 541, 148, 551, 124, 578, 124,
        595, 161, 584, 241, 553, 294, 465, 268, 458, 245, 421, 241,
      ],
    },
    {
      box: [636, 12, 303, 288],
      neck: 791,
      eyes: [[856, 181, 32, 40]],
      skin: [
        755, 188, 808, 187, 816, 214, 836, 174, 869, 153, 884, 119, 901, 144,
        903, 204, 926, 221, 887, 291, 821, 268, 767, 266,
      ],
    },
    {
      box: [974, 8, 236, 292],
      neck: 1093,
      eyes: [],
      skin: [
        988, 187, 1010, 190, 1034, 251, 1150, 251, 1175, 190, 1196, 191, 1199,
        260, 985, 260,
      ],
    },
  ],
  [
    {
      box: [26, 327, 285, 259],
      neck: 172,
      eyes: [
        [114, 458, 44, 40],
        [187, 458, 43, 40],
      ],
      skin: [
        76, 472, 107, 474, 109, 433, 134, 400, 165, 396, 196, 434, 235, 450,
        236, 487, 267, 470, 263, 520, 228, 526, 207, 563, 151, 574, 111, 522,
        81, 524,
      ],
    },
    {
      box: [341, 332, 292, 252],
      neck: 478,
      eyes: [
        [482, 453, 44, 41],
        [551, 452, 24, 42],
      ],
      skin: [
        406, 471, 442, 463, 459, 495, 466, 451, 502, 391, 533, 393, 579, 448,
        575, 517, 550, 572, 470, 543, 460, 518, 407, 524,
      ],
    },
    {
      box: [637, 331, 283, 255],
      neck: 782,
      eyes: [[837, 453, 31, 40]],
      skin: [
        749, 472, 785, 462, 804, 505, 809, 454, 836, 425, 849, 391, 878, 413,
        876, 481, 902, 498, 868, 562, 811, 546, 796, 519, 749, 523,
      ],
    },
    {
      box: [956, 329, 275, 256],
      neck: 1093,
      eyes: [],
      skin: [
        969, 493, 989, 491, 1015, 547, 1185, 546, 1195, 470, 1226, 475, 1212,
        551, 967, 553,
      ],
    },
  ],
  [
    {
      box: [50, 600, 244, 324],
      neck: 172,
      eyes: [
        [114, 792, 44, 42],
        [186, 792, 44, 42],
      ],
      skin: [
        90, 839, 103, 837, 105, 795, 152, 734, 202, 735, 235, 771, 237, 832,
        258, 813, 267, 847, 231, 868, 188, 913, 139, 906, 111, 864, 94, 861,
      ],
    },
    {
      box: [346, 604, 272, 315],
      neck: 478,
      eyes: [
        [484, 789, 45, 42],
        [555, 789, 23, 42],
      ],
      skin: [
        404, 808, 431, 799, 446, 830, 468, 807, 470, 782, 513, 751, 518, 730,
        565, 731, 585, 773, 577, 860, 544, 911, 466, 877, 451, 857, 405, 854,
      ],
    },
    {
      box: [635, 605, 290, 319],
      neck: 783,
      eyes: [[846, 791, 32, 41]],
      skin: [
        746, 803, 783, 798, 806, 821, 823, 790, 850, 756, 853, 728, 878, 730,
        888, 815, 910, 840, 874, 904, 808, 879, 760, 882,
      ],
    },
    {
      box: [972, 600, 247, 324],
      neck: 1093,
      eyes: [],
      skin: [
        995, 808, 1018, 804, 1041, 854, 1072, 884, 1124, 884, 1150, 853, 1176,
        804, 1190, 818, 1182, 863, 1140, 909, 1039, 912, 1001, 855,
      ],
    },
  ],
  [
    {
      box: [40, 940, 257, 280],
      neck: 172,
      eyes: [
        [114, 1090, 44, 42],
        [187, 1090, 43, 42],
      ],
      skin: [
        70, 1113, 103, 1109, 108, 1062, 132, 1029, 177, 1073, 183, 1054, 236,
        1081, 239, 1117, 271, 1103, 267, 1158, 231, 1164, 200, 1204, 142, 1205,
        110, 1163, 72, 1160,
      ],
    },
    {
      box: [348, 942, 274, 276],
      neck: 469,
      eyes: [
        [471, 1086, 45, 44],
        [545, 1087, 24, 43],
      ],
      skin: [
        395, 1102, 431, 1092, 448, 1129, 446, 1056, 479, 1039, 532, 1075, 540,
        1057, 575, 1077, 567, 1164, 536, 1210, 451, 1181, 395, 1153,
      ],
    },
    {
      box: [647, 940, 265, 277],
      neck: 775,
      eyes: [[837, 1088, 31, 42]],
      skin: [
        743, 1104, 786, 1095, 807, 1129, 809, 1094, 837, 1047, 845, 1027, 876,
        1052, 878, 1120, 901, 1138, 867, 1209, 766, 1181,
      ],
    },
    {
      box: [958, 942, 256, 276],
      neck: 1091,
      eyes: [],
      skin: [
        984, 1100, 1004, 1102, 1026, 1158, 1147, 1159, 1172, 1102, 1193, 1108,
        1184, 1167, 986, 1164,
      ],
    },
  ],
];

let atlas: HTMLImageElement | undefined;
export async function loadFaces() {
  if (!atlas || (atlas.complete && !atlas.naturalWidth)) {
    atlas = new Image();
    atlas.src = "/assets/tiles/technician-faces.png";
  }
  await atlas.decode();
  return atlas;
}
export function facesReady(image = atlas) {
  return !!image?.naturalWidth && image.complete && image === atlas;
}

type Palette = { skin: number[]; hair: number[]; iris: number[] };
const expressions = new WeakMap<HTMLCanvasElement, Map<string, Eye[]>>();
export function portraitEyes(
  src: HTMLCanvasElement | HTMLImageElement,
  x: number,
  y: number,
) {
  return expressions.get(src as HTMLCanvasElement)?.get(x + "," + y);
}

// Tint one direction at a time and reuse it over the full walk cycle.
export function tintHead(
  frame: Pick<ImageData, "width" | "data">,
  style: number,
  view: number,
  palette: Palette,
  inside: (path: number[], x: number, y: number) => boolean,
) {
  const {
    box: [left, top],
    skin,
    eyes,
  } = heads[style][view];
  const { data, width } = frame;
  for (let i = 0; i < data.length; i += 4) {
    if (data[i + 3] < 80) {
      data[i + 3] = 0;
      continue;
    }
    const x = left + ((i / 4) % width),
      y = top + Math.floor(i / 4 / width);
    const r = data[i],
      b = data[i + 2];
    if (b > r || r < 24) continue;
    const eye = eyes.find(
      ([ex, ey, w, h]) => x >= ex && y >= ey && x < ex + w && y < ey + h,
    );
    if (eye && (b > 160 || r < 118)) {
      if (
        r > 28 &&
        b < 105 &&
        palette.iris[0] &&
        y > eye[1] + 10 &&
        y < eye[1] + 36
      ) {
        for (let k = 0; k < 3; k++)
          data[i + k] = palette.iris[k] * Math.min(1, r / 84);
      }
      continue;
    }
    const bare = inside(skin, x, y);
    const tone = bare ? palette.skin : palette.hair;
    for (let k = 0; k < 3; k++) data[i + k] *= tone[k];
    if (!bare && tone[2] > 2) data[i + 2] += r * 0.31;
  }
}

// Pivot at the base of the ear. Applied once per atlas, never per frame.
type Placement = [
  x: number,
  chin: number,
  height: number,
  view: number,
  tilt?: number,
  mirror?: boolean,
];
const placements: Partial<Record<Sheet, Placement[]>> = {
  bay: [
    [302, 279, 247, 1, 0, true],
    [757, 279, 251, 0],
    [1218, 290, 245, 1, 10],
  ],
  story: [
    [266, 201, 161, 3],
    [770, 199, 164, 2, -5],
    [1253, 133, 127, 1, 9],
    [239, 711, 154, 1, 22],
    [794, 684, 150, 2, -5],
    [1285, 803, 272, 2, -6],
  ],
  fetch: [
    [0, 0, 0, 0],
    [802, 152, 93, 3],
    [1281, 108, 104, 3],
    [316, 692, 129, 2, 34],
    [814, 715, 132, 2, 26],
    [1245, 615, 118, 2, 17],
  ],
  splash: [
    [125, 114, 100, 2],
    [519, 168, 100, 1, 17],
    [889, 190, 98, 1, 17],
    [1253, 201, 98, 1, 17],
    [103, 506, 98, 2, -20],
    [438, 508, 94, 1, -22],
    [779, 544, 94, 1, -32],
    [1144, 554, 93, 1, -22],
    [111, 928, 97, 1, 13],
    [474, 929, 97, 1, 12],
    [883, 899, 94, 1, 17],
    [1211, 829, 100, 1],
  ],
};
type Anchor = [number, number, number, number, number, number?];
// The three garage shirts open at different angles. Keep the whole painted
// neckline, collar and its rim light regardless of the chosen uniform color.
const collars = [
  [
    144, 251, 231, 251, 237, 245, 252, 250, 284, 250, 309, 236, 319, 230, 319,
    252, 411, 252,
  ],
  [628, 245, 714, 245, 737, 252, 772, 252, 797, 241, 800, 245, 882, 245],
  [
    1110, 240, 1186, 240, 1186, 216, 1197, 235, 1224, 254, 1246, 265, 1261, 265,
    1276, 263, 1382, 263,
  ],
];
const windowCollar = [
  1050, 795, 1206, 795, 1232, 787, 1252, 787, 1267, 748, 1286, 741, 1315, 765,
  1322, 776, 1322, 800, 1430, 800,
];
function aboveEdge(edge: number[], x: number, y: number) {
  let j = 2;
  while (j < edge.length - 2 && x > edge[j]) j += 2;
  const a = (x - edge[j - 2]) / (edge[j] - edge[j - 2] || 1);
  return y < edge[j - 1] * (1 - a) + edge[j + 1] * a;
}
export function keepCollar(pose: number, x: number, y: number) {
  return !aboveEdge(collars[pose], x, y);
}

function placement(
  kind: Sheet,
  n: number,
  [cx, top, width, , view]: Anchor,
): Placement {
  const fixed = placements[kind]?.[n];
  if (fixed) return fixed;
  if (kind === "hold") return [cx - 14, top + 112, 110, 1, 19];
  if (kind === "pack") return [cx - 27, top + 155, 157, 1, 22];
  if (kind === "indoor")
    return [
      cx - (view === 2 ? 9 : 0),
      top + (view === 3 ? 102 : 118),
      view === 3 ? 106 : 122,
      view,
    ];
  if (kind === "idle") {
    const col = n % 4;
    const x = [
      [162, 474, 786, 1093],
      [163, 476, 788, 1098],
      [164, 475, 788, 1093],
    ][Math.floor(n / 4)][col];
    return [
      x - (view === 2 ? 9 : 0),
      418 * Math.floor(n / 4) + (view === 3 ? 104 : 128) - [0, 3, 3, 1][col],
      view === 3 ? 95 : 110,
      view,
    ];
  }
  const scale = width / 40;
  return [
    cx - (view === 2 ? 4 : 0) * scale,
    top + (view === 3 ? 35 : 44) * scale,
    (view === 3 ? 38 : 46) * scale,
    view,
  ];
}

export function drawTechnician(
  c: CanvasRenderingContext2D,
  kind: Sheet,
  p: Profile,
  anchors: Anchor[],
  palette: Palette,
  inside: (path: number[], x: number, y: number) => boolean,
  original: HTMLImageElement | HTMLCanvasElement,
) {
  if (!atlas || !facesReady()) return;
  const painted = new Map<number, HTMLCanvasElement>();
  const blinks = new Map<string, Eye[]>();
  expressions.set(c.canvas, blinks);
  const style = p.style;
  const originalCrop = document.createElement("canvas");
  originalCrop.width = 400;
  originalCrop.height = 400;
  const raw = originalCrop.getContext("2d", { willReadFrequently: true })!;
  anchors.forEach((anchor, n) => {
    const [cx, top, width] = anchor;
    if (!width) return;
    const [x, base, height, view, tilt = 0, mirror = false] = placement(
      kind,
      n,
      anchor,
    );
    // The bob extends past the chin and the bun has loose tendrils.
    // Align the visible jaw instead of the transparent sprite edge.
    const y =
      base +
      (view === 3 ? 0 : Math.round(height * [0, 0.044, 0.027, 0.019][style]));
    const head = heads[style][view];
    const [left, start, w, bh] = head.box;
    const closed =
      (kind === "idle" && n % 4 === 2) ||
      (kind === "splash" && [5, 6, 8, 9].includes(n));
    const index = view + (closed ? 4 : 0);
    let source = painted.get(index);
    if (!source) {
      source = document.createElement("canvas");
      source.width = w;
      source.height = bh;
      const ctx = source.getContext("2d")!;
      ctx.drawImage(atlas!, left, start, w, bh, 0, 0, w, bh);
      const frame = ctx.getImageData(0, 0, w, bh);
      tintHead(frame, style, view, palette, inside);
      ctx.putImageData(frame, 0, 0);
      if (closed)
        for (const [ex, ey, ew, eh] of head.eyes)
          eyelid(ctx, [ex - left, ey - start, ew, eh], 2);
      painted.set(index, source);
    }
    // Remove the original head down to the shirt collar. Keep the original
    // registered neck, bent shoulders, props and foreground spray.
    const l = Math.floor(cx - width * 0.59),
      t = Math.floor(top - width * 0.055);
    const area = c.getImageData(
      l,
      t,
      Math.ceil(width * 1.2),
      Math.ceil(base - t + height * 0.075),
    );
    const d = area.data;
    const windowSeat = kind === "story" && n === 5;
    // Read the denim mask from the original sheet. A gold or brick uniform
    // has similar colors to the skin and must never change the silhouette.
    let baseColors = d;
    if (kind !== "bay" && !windowSeat && p.outfit) {
      raw.clearRect(0, 0, area.width, area.height);
      raw.drawImage(
        original,
        l,
        t,
        area.width,
        area.height,
        0,
        0,
        area.width,
        area.height,
      );
      baseColors = raw.getImageData(0, 0, area.width, area.height).data;
    }
    const foreground =
      kind === "splash" ? c.createImageData(area.width, area.height) : null;
    for (let i = 0; i < d.length; i += 4) {
      if (!d[i + 3]) continue;
      const px = l + ((i / 4) % area.width),
        py = t + Math.floor(i / 4 / area.width);
      const u = (px - x) / height,
        v = (base - py) / height;
      const water =
        foreground &&
        ((d[i + 2] > d[i] * 1.25 && d[i + 1] > d[i] * 1.4) ||
          (d[i] > 206 && d[i + 2] > 200));
      if (
        foreground &&
        (water ||
          (n === 9 &&
            px > 471 &&
            py > 886 + (px - 477) * 0.25 &&
            py < 907 + (px - 477) * 0.5))
      ) {
        foreground.data.set(d.subarray(i, i + 4), i);
        continue;
      }
      if (kind === "bay" || windowSeat) {
        if (
          windowSeat ? aboveEdge(windowCollar, px, py) : !keepCollar(n, px, py)
        )
          d[i + 3] = 0;
        continue;
      }
      if (kind === "story" && n === 0 && py > 184 && (px < 234 || px > 298))
        continue;
      if (kind === "story" && n === 1 && px > 849) continue;
      const neck = view === 2 ? u > -0.166 && u < 0.071 : Math.abs(u) < 0.13;
      if (
        v < 0.32 &&
        (baseColors[i + 2] > baseColors[i] * 1.14 ||
          (tilt > 0 && u < -0.19 && v < 0.13 + tilt * 0.005))
      )
        continue;
      if (v < 0.25 && neck) {
        if (v > -0.017 && view !== 3 && d[i] > 27) {
          const light = Math.min(
            1,
            0.87 - v * 2 + u * 0.45 + (d[i + 1] / 255 - 0.42) * 0.26,
          );
          d[i] = 230 * palette.skin[0] * light;
          d[i + 1] = 140 * palette.skin[1] * light;
          d[i + 2] = 82 * palette.skin[2] * light;
        }
        continue;
      }
      d[i + 3] = 0;
    }
    c.putImageData(area, l, t);
    const scale = height / bh;
    c.save();
    c.translate(x, y);
    c.rotate((tilt * Math.PI) / 180);
    c.scale(mirror ? -scale : scale, scale);
    c.imageSmoothingQuality = "high";
    c.drawImage(source, left - head.neck, -bh);
    const matrix = c.getTransform();
    c.restore();
    if (foreground) {
      const layer = document.createElement("canvas");
      layer.width = area.width;
      layer.height = area.height;
      layer.getContext("2d")!.putImageData(foreground, 0, 0);
      c.drawImage(layer, l, t);
    }
    if (kind === "bay" || kind === "story" || kind === "pack") {
      const sx = (n % 3) * 512,
        sy = kind === "bay" ? 0 : Math.floor(n / 3) * 512;
      const eyes = head.eyes.map(([ex, ey, ew, eh]): Eye => {
        const a = ex + ew / 2 - head.neck,
          b = ey + eh / 2 - start - bh;
        return [
          Math.round(matrix.a * a + matrix.c * b + x - (ew * scale) / 2 - sx),
          Math.round(matrix.b * a + matrix.d * b + y - (eh * scale) / 2 - sy),
          Math.round(ew * scale),
          Math.round(eh * scale),
        ];
      });
      blinks.set(sx + "," + sy, eyes);
    }
  });
}

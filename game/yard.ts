import { landscape, precipitation } from "./seasons";
import { sunlight, tint, shadowPainter, type Sunlight } from "./sunlight";
import { inBush, treeCells } from "./trees";
import { finishWalk, type Footing } from "./footsteps";
import { fieldPose, rumble } from "./motion";
import { cutout } from "./matte";
import { vehicleFrame } from "./calls";
import { splashFrames, splashIndex } from "./splash";
import { dress } from "./appearance";
import { grounds } from "./grounds";
import { rotorFrame, rotorSheet } from "./rotor";
import {
  nozzleHeads,
  directionMarker,
  venueFor,
  rotorAngle,
  rotorProperty,
  facingFixture,
  zoneBox,
} from "./layout";
import { activeJob, current, repairKind, testZone, type Save } from "./calls";
import { systems, site, flowing } from "./water";

export const names = [
  "Wet patch",
  "Garden drip line",
  "Corner head",
  "Valve box",
  "Work truck",
  "Mailbox",
  "Front door",
  "Controller",
  "Main shutoff",
  "Sprinkler head",
];
type View = {
  splash: boolean;
  frozen?: boolean;
  save: Save;
  paused: boolean;
  driving: boolean;
  spot: number | null;
};
const clamp = (n: number, a: number, b: number) => Math.min(b, Math.max(a, n));

const walkSheets = new Map<number, HTMLCanvasElement>();
// Normalize the three source sheets once at load. Match shadows, midtones
// and highlights within each material, independent of how much of the shirt
// or boot is visible in a pose. Leave the outline and alpha untouched.
export function matchWalkLighting({ data: d, width }: ImageData) {
  const scale = width / 1440;
  for (let row = 0; row < 3; row++) {
    const frames = Array.from({ length: 12 }, () =>
      Array.from({ length: 6 }, () => [] as number[]),
    );
    const light = (i: number) => d[i] * 0.3 + d[i + 1] * 0.6 + d[i + 2] * 0.1;
    for (let y = 0; y < 160 * scale; y++)
      for (let x = 0; x < width; x++) {
        const i = ((row * 160 * scale + y) * width + x) * 4;
        if (d[i + 3] < 200 || light(i) < 20) continue;
        const blue = d[i + 2] > d[i];
        const material = blue
          ? y < 94 * scale
            ? 0
            : 1
          : y < 37 * scale
            ? 2
            : y < 90 * scale
              ? 3
              : y < 134 * scale
                ? 4
                : 5;
        frames[Math.floor(x / (120 * scale))][material].push(i);
      }
    for (let m = 0; m < 6; m++) {
      // Bucket by luminance once instead of sorting thousands of pixels
      // by a floating-point comparator for every material and pose.
      const samples = frames.map((f) => {
        const bins = new Uint32Array(256);
        for (const i of f[m]) bins[Math.round(light(i))]++;
        let offset = 0;
        for (let k = 0; k < bins.length; k++) {
          const count = bins[k];
          bins[k] = offset;
          offset += count;
        }
        const sorted = new Uint32Array(offset);
        for (const i of f[m]) sorted[bins[Math.round(light(i))]++] = i;
        return sorted;
      });
      const reference = samples.filter((s) => s.length > 60);
      if (!reference.length) continue;
      const points = Array.from({ length: 21 }, (_, j) => {
        const values = reference
          .map((s) => light(s[Math.round(((s.length - 1) * j) / 20)]))
          .sort((a, b) => a - b);
        return values[Math.floor(values.length / 2)];
      });
      for (const sample of reference) {
        sample.forEach((i, j) => {
          const p = (20 * j) / (sample.length - 1),
            n = Math.min(19, Math.floor(p));
          const target = points[n] + (points[n + 1] - points[n]) * (p - n);
          const gain = Math.max(0.77, Math.min(1.32, target / light(i)));
          for (let c = 0; c < 3; c++) d[i + c] *= gain;
        });
      }
    }
  }
}

export function walkingSheet(scale: 1 | 2 = 1) {
  const cached = walkSheets.get(scale);
  if (cached) return cached;
  const sheet = document.createElement("canvas");
  walkSheets.set(scale, sheet);
  sheet.width = 12 * 120 * scale;
  sheet.height = 3 * 160 * scale;
  const c = sheet.getContext("2d")!;
  c.scale(scale, scale);
  const names = ["stride", "walk", "passing"];
  const sources = names.map(() => new Image());
  let loaded = 0;
  function drawSheet() {
    if (++loaded !== sources.length) return;
    // Remove the studio background before resampling. The passing poses
    // already have alpha and need no key.
    const layers = sources.map((img, i) =>
      i === 2 ? img : cutout(img, "paper"),
    );
    // Source, hair centre, crown and sole. The two sheets of passing
    // poses have different padding from the original contact frames.
    type Pose = [number, number, number, number, boolean?];
    const poses: Pose[][] = [
      [
        [0, 163, 13, 242],
        [1, 166, 25, 394],
        [0, 412, 14, 239],
        [0, 658, 13, 239],
        [2, 480, 25, 392, true],
        [0, 903, 13, 239, true],
        [1, 791, 25, 392],
        [2, 792, 25, 392],
        [0, 1401, 18, 236],
        [0, 1647, 13, 239],
        [2, 1107, 25, 392],
        [0, 903, 13, 239],
      ],
      [
        [0, 165, 271, 488],
        [0, 414, 271, 488],
        [2, 483, 441, 798],
        [0, 660, 270, 489],
        [1, 480, 441, 799],
        [0, 901, 270, 488],
        [1, 794, 441, 799],
        [2, 795, 441, 798],
        [2, 1111, 441, 798],
        [0, 1645, 271, 488],
        [1, 1107, 441, 798],
        [0, 1398, 274, 488],
      ],
      [
        [0, 162, 526, 750],
        [1, 164, 862, 1229],
        [0, 410, 524, 746],
        [0, 658, 526, 748],
        [2, 477, 862, 1227],
        [0, 905, 523, 746],
        [0, 162, 526, 750, true],
        [2, 162, 862, 1227, true],
        [0, 410, 524, 746, true],
        [0, 1647, 526, 746],
        [2, 1105, 862, 1227, true],
        [0, 905, 523, 746, true],
      ],
    ];
    poses.forEach((row, r) =>
      row.forEach(([source, cx, top, bottom, mirror], i) => {
        const h = bottom - top;
        const visible = r === 2 ? 152 : 148;
        const w = Math.round((h * 120) / visible);
        c.save();
        c.translate(i * 120 + (mirror ? 120 : 0), r * 160);
        if (mirror) c.scale(-1, 1);
        c.drawImage(
          layers[source],
          cx - w / 2,
          top,
          w,
          h,
          0,
          159 - visible,
          120,
          visible,
        );
        c.restore();
      }),
    );
    const pixels = c.getImageData(0, 0, sheet.width, sheet.height);
    matchWalkLighting(pixels);
    c.putImageData(pixels, 0, 0);
    sheet.dataset.ready = "true";
  }
  sources.forEach((image, index) => {
    image.onload = drawSheet;
    image.src = "/assets/tiles/" + names[index] + ".png";
  });
  return sheet;
}

// Mask the white matte in the first atlas cell before scaling. The upper
// opening steps around the toolbox lid and the narrow slit against the cab.
export function paintPickup(
  c: CanvasRenderingContext2D,
  cars: HTMLImageElement,
) {
  c.drawImage(cars, 0, 0, 627, 418, 0, 0, 627, 418);
  c.clearRect(363, 184, 10, 2);
  c.clearRect(366, 186, 7, 9);
  c.clearRect(367, 220, 6, 4);
  c.clearRect(395, 184, 175, 6);
  c.clearRect(395, 190, 9, 3);
  c.clearRect(395, 193, 6, 2);
  c.clearRect(490, 190, 80, 2);
  c.clearRect(491, 192, 79, 1);
  c.clearRect(493, 193, 77, 2);
  c.clearRect(493, 220, 77, 4);
}

// Hub centres and the driver's side window in the six side elevations.
const chassis = [
  [139, 478, 356, 46, 300, 184, 56, 58],
  [154, 497, 349, 45, 346, 200, 58, 47],
  [135, 501, 346, 46, 279, 186, 58, 47],
  [139, 491, 351, 44, 220, 182, 58, 47],
  [162, 497, 317, 46, 336, 208, 58, 42],
  [119, 458, 320, 45, 270, 194, 58, 42],
];
function drawVehicle(
  c: CanvasRenderingContext2D,
  cars: HTMLImageElement,
  pickup: HTMLCanvasElement,
  driver: HTMLCanvasElement | HTMLImageElement,
  id: number,
  seconds: number,
  t: number,
  light: Sunlight,
  cast: ReturnType<typeof shadowPainter>,
) {
  if (!cars.naturalWidth) return;
  const { x, y, baseline } = vehicleFrame(id);
  const [front, rear, cy, r, hx, hy, w, h] = chassis[id];
  const art = id ? cars : pickup;
  const travel = 225 * Math.max(0, seconds - 0.75) ** 2;
  const lift = rumble(t, id);
  const seam = baseline - 133;
  c.save();
  c.translate(65 - travel, 467 - baseline * 0.62);
  c.scale(0.62, 0.62);
  cast(c, light, art, 313.5, baseline, 627, baseline, x, y, 627, baseline);
  c.drawImage(art, x, y + lift, 627, seam, 0, 0, 627, seam);
  c.drawImage(art, x, y + seam, 627, 418 - seam, 0, seam, 627, 418 - seam);
  if (seconds > 0) {
    c.save();
    c.translate(hx, hy - lift);
    c.scale(-1, 1);
    c.beginPath();
    c.rect(-w / 2, -h / 2, w, h);
    c.clip();
    const size = id ? 106 : 134;
    if (driver.width === 1254) {
      const col = fieldPose(t);
      c.drawImage(
        driver,
        [163, 476, 788, 1098][col] - 148,
        418,
        296,
        185,
        -size / 2,
        -size * 0.282,
        size,
        size * 0.625,
      );
    } else
      c.drawImage(
        driver,
        360,
        160,
        120,
        75,
        -size / 2,
        -size * 0.3,
        size,
        size * 0.625,
      );
    c.restore();
  }
  if (travel > 0)
    for (const cx of [front, rear]) {
      c.save();
      c.translate(cx, cy);
      c.rotate(-travel / ((baseline - cy) * 0.62));
      c.beginPath();
      c.arc(0, 0, r, 0, Math.PI * 2);
      c.clip();
      c.drawImage(
        art,
        x + cx - r,
        y + cy - r,
        2 * r,
        2 * r,
        -r,
        -r,
        2 * r,
        2 * r,
      );
      c.restore();
    }
  c.restore();
}

// Origin at the soles, shared by repair properties and Springville.
export function drawWalker(
  c: CanvasRenderingContext2D,
  hero: HTMLCanvasElement,
  idle: HTMLImageElement,
  profile: import("./calls").Profile,
  t: number,
  direction: number,
  left: boolean,
  stride: number,
  moved: boolean,
) {
  c.scale(direction === 1 && left ? -1 : 1, 1);
  c.imageSmoothingEnabled = false;
  const phase = moved ? Math.floor(stride) % 12 : 3;
  if (!moved && idle.naturalWidth) {
    const col = fieldPose(t);
    // Centre each cel over the same pair of boots. Sheet gutters
    // differ by as much as eight pixels across a single direction.
    const centre = [
      [162, 474, 786, 1093],
      [163, 476, 788, 1098],
      [164, 475, 788, 1093],
    ][direction][col];
    const feet = [387, 381, 389][direction];
    const sprite = dress(idle, "idle", profile);
    const height = Math.round((feet + 1) * 0.406);
    // The four registered illustrations already include the shoulder
    // rise, blink and recovery. Always show the complete drawing.
    c.drawImage(
      sprite,
      centre - 148,
      direction * 418,
      296,
      feet + 1,
      -60,
      -height,
      120,
      height,
    );
  } else
    c.drawImage(
      hero,
      phase * 120,
      direction * 160,
      120,
      160,
      -60,
      -159,
      120,
      160,
    );
}

// Job book snapshots share the exact painted site, including seasonal
// textures. A second full-resolution commercial map is never allocated.
export const siteViews = new WeakMap<
  HTMLCanvasElement,
  () =>
    | {
        map: HTMLCanvasElement;
        x: number;
        y: number;
        goal: number[] | null;
      }
    | undefined
>();

export function yard(
  canvas: HTMLCanvasElement,
  state: () => View,
  interact: (i: number) => void,
  arrive: () => void,
  effect: (id: Footing | "depart" | "arrive") => void,
) {
  const c = canvas.getContext("2d")!;
  const baseHero = walkingSheet();
  const cast = shadowPainter();
  const actor = document.createElement("canvas");
  actor.width = 120;
  actor.height = 160;
  const pose = actor.getContext("2d")!;
  function sheet(name: string) {
    const image = new Image();
    image.src = "/assets/tiles/" + name + ".png";
    return image;
  }
  const extras = sheet("extras"),
    climate = sheet("climate"),
    home = new Image(),
    water = sheet("water"),
    streams = sheet("rotor-stream"),
    brass = sheet("brass"),
    electric = sheet("electric"),
    beds = sheet("beds"),
    tubing = sheet("garden"),
    idle = sheet("idle"),
    reaction = sheet("valve-splash");
  let splashStart: number | undefined;
  const street = new Image();
  const landscaping = sheet("landscaping");
  const deck = new Image();
  const art = new Image();
  const scenery = new Image();
  let backdrop: HTMLCanvasElement | undefined;
  let underfoot: ReturnType<typeof landscape> | undefined;
  let date = -1;
  let spots: number[][] = [];
  const distance = (x: number, y: number, i: number) =>
    Math.hypot(spots[i][0] - x, spots[i][1] - y);

  function loadYard(i: number) {
    const plan = systems[i];
    const heads = plan.heads.map((h) => [h.x, h.y]);
    // Garden beds sit clear of the mapped sprinkler arcs, paths and mailbox.
    const garden =
      i === 1
        ? [356, 614]
        : i === 2
          ? [246, 619]
          : i === 3
            ? [1156, 591]
            : [1300, 589];
    spots = [
      [1060, 595],
      garden,
      heads[0],
      plan.valve,
      [268, 431],
      [1250, 750],
      [800, 330],
      [950, 290],
      plan.main,
      ...heads,
      ...plan.boxes.slice(1).map((b) => b.at),
    ];
    backdrop = undefined;
    underfoot = undefined;
    if (i >= 5) {
      if (!art.src) {
        art.src = "/assets/tiles/venues.png";
        scenery.src = "/assets/tiles/grounds.png";
        street.src = "/assets/tiles/driveway.png";
        deck.src = "/assets/tiles/yard1.png";
      }
      canvas.style.backgroundImage = "none";
      return;
    }
    const url = (n: number) =>
      "/assets/tiles/" + (n ? "yard" + n : "driveway") + ".png";
    home.src = url(i);
    canvas.style.backgroundImage = "none";
  }
  const cars = new Image();
  const pickup = document.createElement("canvas");
  pickup.width = 627;
  pickup.height = 418;
  cars.onload = () => paintPickup(pickup.getContext("2d")!, cars);
  cars.src = "/assets/tiles/cars-sprites.png";
  let entered = 0,
    seated = 0,
    stride = 0,
    direction = 0;
  const keys = new Set<string>();
  let x = 800,
    y = 553,
    left = false,
    cam = 0,
    camY = 0,
    frame = 0,
    last = 0,
    day = -1;
  let target: {
    x: number;
    y: number;
    id: number;
    path?: [number, number][];
  } | null = null;
  function visibleFixture(i: number, d: number) {
    if (i === 0) {
      const save = state().save;
      const kind = repairKind(save);
      return (kind === 0 || kind === 5) && save.stage < 3;
    }
    if (i === 1) return activeJob(state().save).tile === 17;
    if (i === 5) return day < 5 && d <= 44;
    return i !== 2;
  }
  function nearest(px: number, py: number, range: number) {
    let id = -1;
    spots.forEach((_, i) => {
      const d = distance(px, py, i);
      if (d < range && visibleFixture(i, d)) {
        id = i;
        range = d;
      }
    });
    return id;
  }
  function down(e: KeyboardEvent) {
    if (state().paused || state().driving) return;
    const k = e.key.toLowerCase();
    keys.add(k);
    if ((k === "e" || k === " ") && !e.repeat) {
      e.preventDefault();
      if (day < 0 || state().spot === null) return;
      const id = facingFixture(spots, x, y, direction, left, visibleFixture);
      if (id >= 0) interact(id);
    }
  }
  function up(e: KeyboardEvent) {
    keys.delete(e.key.toLowerCase());
  }
  function reset() {
    keys.clear();
  }
  function markerBaseline(id: number) {
    return (
      spots[id][1] -
      (id === 1
        ? 63
        : id === 4
          ? 147
          : id === 6
            ? 79
            : id === 7
              ? 66
              : id === 8
                ? 42
                : id === 0
                  ? 61
                  : 42)
    );
  }
  function pointer(e: PointerEvent) {
    if (day < 0 || !backdrop || state().driving || state().paused) return;
    const r = canvas.getBoundingClientRect();
    const px = cam + ((e.clientX - r.left) * canvas.width) / r.width,
      py = camY + ((e.clientY - r.top) * 900) / r.height;
    let id = nearest(px, py, 82);
    if (Math.abs(px - 950) < 42 && py > 228 && py < 333) id = 7;
    const [mx, my] = spots[8];
    if (px < 450 && py > 300 && py < 485) id = 4;
    if (id !== 8 && px > 685 && px < 900 && py < 338) id = 6;
    const goal = state().spot;
    const [gx, gy] = goal === null ? [0, 0] : spots[goal];
    const arrow =
      goal !== null &&
      directionMarker(gx, markerBaseline(goal), cam, camY, canvas.width);
    if (
      day >= 5 &&
      arrow &&
      Math.abs(px - arrow.x) < 50 &&
      Math.abs(py - arrow.y) < 50
    ) {
      canvas.style.cursor = "pointer";
      if (e.type === "pointerdown") {
        // Walk toward the marked area. The player still inspects the fault on site.
        target = { x: gx - 64, y: gy + 75, id: -1 };
      }
      return;
    }
    const baseline = goal === null ? 0 : markerBaseline(goal);
    const head = nearest(px, py + 9, 26);
    if (head >= 9) id = head;
    const box = systems[day]?.boxes.find(
      ({ at: [a, b] }) =>
        Math.abs(px - a) <= 36 && py >= b - 28 && py <= b + 18,
    );
    if (box) id = box.spot;
    if (Math.abs(px - mx) <= 35 && py >= my - 18 && py <= my + 39) id = 8;
    if (
      goal !== null &&
      Math.abs(px - gx) <= 25 &&
      py >= baseline - 58 &&
      py <= baseline + 8
    )
      id = goal;
    if (e.type === "pointermove") {
      canvas.style.cursor = id < 0 ? "crosshair" : "pointer";
      return;
    }
    if (id >= 0) {
      const [a, b] = spots[id];
      const isBox = systems[day].boxes.some((b) => b.spot === id);
      target = {
        x: a + (id === 4 ? 0 : isBox ? 52 : -54),
        y: b + (id === 4 ? 90 : 25),
        id,
      };
    } else target = { x: px, y: py, id };
  }
  function box(color: string, a: number, b: number, w: number, h: number) {
    c.fillStyle = color;
    c.fillRect(Math.round(a), Math.round(b), w, h);
  }
  function oval(color: string, a: number, b: number, w: number, h: number) {
    c.fillStyle = color;
    c.beginPath();
    c.ellipse(a, b, w, h, 0, 0, 7);
    c.fill();
  }
  function draw(t: number) {
    const s = state(),
      save = s.save,
      job = repairKind(save),
      venue = venueFor(current(save)),
      world = venue?.width ?? 1600,
      depth = venue?.height ?? 900,
      index = site(current(save), save.coverageRound);
    if (s.frozen) {
      reset();
      target = null;
      last = t;
      frame = requestAnimationFrame(draw);
      return;
    }
    if (
      save.chapter !== "ready" ||
      ["schedule", "garage", "supplier", "restocking"].includes(save.mode)
    ) {
      reset();
      target = null;
      seated = 0;
      entered = 0;
      frame = requestAnimationFrame(draw);
      return;
    }
    const hero = baseHero.dataset.ready
      ? (dress(baseHero, "walk", save.profile) as HTMLCanvasElement)
      : baseHero;
    const arriving = save.mode === "incoming",
      plan = systems[index];
    if (!arriving) entered = 0;
    if (!s.driving) seated = 0;
    // Keep water animated behind panels without redrawing the full scene
    // at monitor refresh rate while an interaction owns the screen.
    if (s.paused && !s.splash && !s.driving && backdrop && t - last < 65) {
      frame = requestAnimationFrame(draw);
      return;
    }
    const dt = Math.min(0.05, (t - last) / 1000);
    last = t;
    if (day !== index || date !== save.day) {
      date = save.day;
      day = index;
      loadYard(day);
      if (!arriving) {
        x = clamp(x, 115, world - 120);
        y = clamp(y, 358, depth - 122);
      }
      target = null;
      direction = 0;
      left = false;
      seated = 0;
    }
    if (venue) {
      const leak = venue.order.indexOf(0);
      if (leak >= 0) {
        const [, cx, cy] = venue.greens[leak];
        spots[0] = [cx, cy];
      }
      if (
        !backdrop &&
        art.complete &&
        art.naturalWidth &&
        scenery.complete &&
        scenery.naturalWidth &&
        street.naturalWidth &&
        deck.naturalWidth &&
        landscaping.naturalWidth &&
        climate.naturalWidth
      ) {
        backdrop = grounds(index - 5, art, scenery, street, deck, landscaping);
        underfoot = landscape(backdrop, date, climate, index, landscaping);
      }
    } else if (
      !backdrop &&
      home.complete &&
      home.naturalWidth &&
      landscaping.naturalWidth &&
      climate.naturalWidth
    ) {
      backdrop = document.createElement("canvas");
      backdrop.width = 1600;
      backdrop.height = 900;
      backdrop.getContext("2d")!.drawImage(home, 0, 0, 1600, 900);
      finishWalk(backdrop, index);
      underfoot = landscape(backdrop, date, climate, index, landscaping);
    }
    if (
      !backdrop ||
      !cars.naturalWidth ||
      !idle.naturalWidth ||
      !baseHero.dataset.ready
    ) {
      canvas.style.filter = "brightness(0)";
      frame = requestAnimationFrame(draw);
      return;
    }
    if (arriving && !entered) {
      effect("arrive");
      // Start after the large property has been assembled. A slow decode
      // must never skip the truck's entrance.
      entered = performance.now();
      x = 248;
      y = 485;
      direction = 0;
      left = false;
      target = null;
      seated = 0;
    }
    const arrival = Math.max(0, (t - entered) / 1000);
    const activeBox = zoneBox(index, testZone(save));
    if (s.splash) {
      if (splashStart === undefined) {
        splashStart = t;
        x = activeBox.at[0] - 76;
        y = activeBox.at[1] + 7;
        direction = 1;
        left = false;
      }
    } else splashStart = undefined;
    if (s.paused) {
      reset();
      target = null;
    }
    if (s.driving && !arriving) {
      reset();
      if (!seated && target?.id !== -2) target = { x: 248, y: 485, id: -2 };
    }
    if (arriving) {
      reset();
      if (arrival > 2.25 && target?.id !== -3)
        target = { x: 554, y: 506, id: -3 };
    }
    const held = (a: string, b: string) => Number(keys.has(a) || keys.has(b));
    let dx = held("d", "arrowright") - held("a", "arrowleft"),
      dy = held("s", "arrowdown") - held("w", "arrowup");
    if (s.driving) dx = dy = 0;
    if (dx || dy) target = null;
    const speed =
      dt * 345 * (underfoot && inBush(underfoot.beds, x, y) ? 0.55 : 1);
    const fromX = x,
      fromY = y;
    if (target) {
      target.x = clamp(target.x, 115, world - 120);
      target.y = clamp(target.y, target.x < 463 ? 481 : 358, depth - 122);
      if (underfoot)
        target.path ??= underfoot.route([x, y], [target.x, target.y]);
      const [tx, ty] = target.path?.[0] ?? [target.x, target.y];
      dx = tx - x;
      dy = ty - y;
      if (target.path?.length === 0) {
        target = null;
        dx = dy = 0;
      } else if (Math.hypot(dx, dy) <= speed + 1) {
        x = tx;
        y = ty;
        if (target.path && target.path.length > 1) {
          target.path.shift();
          dx = dy = 0;
        } else {
          const id = target.id;
          target = null;
          dx = dy = 0;
          if (id === -2) {
            seated = t;
            effect("depart");
          } else if (id === -3) arrive();
          else if (id >= 0) {
            const [a, b] = spots[id];
            left = a < x;
            direction = Math.abs(a - x) > Math.abs(b - y) ? 1 : b < y ? 2 : 0;
            interact(id);
          }
        }
      }
    }
    const len = Math.hypot(dx, dy);
    if (len) {
      if (dx) left = dx < 0;
      direction = Math.abs(dx) > Math.abs(dy) ? 1 : dy < 0 ? 2 : 0;
      const previousX = x,
        previousY = y;
      x = clamp(x + (dx * speed) / len, 115, world - 120);
      y = clamp(y + (dy * speed) / len, x < 463 ? 481 : 358, depth - 122);
      if (underfoot && !underfoot.clear([previousX, previousY], [x, y])) {
        if (underfoot.open([x, previousY])) y = previousY;
        else if (underfoot.open([previousX, y])) x = previousX;
        else {
          x = previousX;
          y = previousY;
        }
      }
    }
    // A path waypoint may consume a short final step. Count that distance
    // too, so following a bend doesn't insert a single idle frame.
    const moved = Math.hypot(x - fromX, y - fromY);
    if (moved) {
      // Six frames per boot contact, still 96 world pixels per step.
      const before = Math.floor(stride / 6);
      stride += moved / 16;
      if (underfoot && before !== Math.floor(stride / 6))
        effect(underfoot(x, y));
    }
    const width = Math.round(
      clamp((canvas.clientWidth / canvas.clientHeight) * 1060, 710, 1600),
    );
    if (canvas.width !== width) canvas.width = width;
    cam = clamp(x - width / 2, 0, world - width);
    camY = clamp(y - 520, 0, depth - 900);
    if (backdrop)
      c.drawImage(
        backdrop,
        Math.round(cam),
        Math.round(camY),
        width,
        900,
        0,
        0,
        width,
        900,
      );
    c.save();
    c.translate(-Math.round(cam), -Math.round(camY));
    const elapsed = arriving
      ? Math.max(0, 2.25 - arrival)
      : seated
        ? (t - seated) / 1000
        : 0;
    const driver =
      elapsed && idle.naturalWidth ? dress(idle, "idle", save.profile) : hero;
    const light = sunlight(save.day, save.minute);
    if (underfoot && landscaping.naturalWidth && light.strength) {
      for (const [tx, ty, size, kind] of underfoot.grove) {
        if (
          tx + size * 1.8 < cam ||
          tx - size * 1.8 > cam + width ||
          ty + size < camY ||
          ty > camY + 900
        )
          continue;
        const [sx, sy, sw, sh] = treeCells[kind];
        cast(c, light, landscaping, tx, ty - 5, size, size, sx, sy, sw, sh);
      }
    }
    if (cam < 470 && camY < 490)
      drawVehicle(
        c,
        cars,
        pickup,
        driver,
        save.vehicle,
        elapsed,
        t,
        light,
        cast,
      );
    if (elapsed)
      canvas.style.transformOrigin = ((250 - cam) * 100) / width + "% 46%";
    const zoom = Math.min(1, elapsed * 2);
    const smooth = zoom * zoom * (3 - 2 * zoom);
    canvas.style.transform =
      elapsed > 0
        ? "scale(" + (1 + smooth * Math.min(1.1, width / 1600)) + ")"
        : "";
    canvas.style.filter =
      elapsed > 1.89
        ? "brightness(" + clamp((2.35 - elapsed) * 2.2, 0, 1) + ")"
        : "";
    if (!arriving && elapsed > 2.35) {
      seated = 0;
      arrive();
    }

    // Manual isolation and controller on the front wall.
    if (electric.naturalWidth) {
      const scale = electric.naturalWidth / 1200;
      c.drawImage(
        electric,
        (223 + Number(job === 25 && save.stage < 3) * 600) * scale,
        43 * scale,
        263 * scale,
        298 * scale,
        919,
        236,
        62,
        70,
      );
    }
    const [mx, my] = plan.main;
    oval("#462939", mx, my, 34, 17);
    oval("#aa9481", mx, my - 3, 30, 14);
    oval("#2a2127", mx, my - 3, 23, 10);
    box(save.main ? "#ffc350" : "#a48064", mx - 10, my - 6, 20, 6);
    c.font = "bold 17px monospace";
    c.textAlign = "center";
    for (const [a, b, label] of [
      [mx, my + 16, "MAIN"],
      [950, 307, "CTRL"],
    ] as const) {
      box("#3d281d", a - 28, b, 56, 23);
      c.fillStyle = "#fff1c3";
      c.fillText(label, a, b + 17);
    }
    const [vx, vy] = activeBox.at;
    const waterFrame = Math.floor(t / 85) % 4;
    function wet(
      row: number,
      x: number,
      y: number,
      w: number,
      h: number,
      offset = 0,
    ) {
      if (!water.naturalWidth) return;
      const size = water.naturalWidth / 4;
      c.drawImage(
        water,
        ((waterFrame + offset) % 4) * size + 2,
        row * size + 2,
        size - 4,
        size - 4,
        Math.round(x - w / 2),
        Math.round(y - h * 0.92),
        w,
        h,
      );
    }
    const task = activeJob(save);
    const issue = save.stage < 3 ? task.tile : -1;
    if (issue === 14) {
      wet(2, vx, vy + 28, 121, 62);
    }
    if (task.tile === 17 && beds.naturalWidth && tubing.naturalWidth) {
      const [gx, gy] = spots[1];
      c.save();
      c.translate(gx, gy);
      c.beginPath();
      c.roundRect(-108, -54, 216, 108, 24);
      c.clip();
      const bw = beds.naturalWidth / 2,
        bh = beds.naturalHeight / 3;
      c.drawImage(beds, 5, 2 * bh + 5, bw - 10, bh - 10, -108, -54, 216, 108);
      const u = tubing.naturalWidth / 1254;
      for (const dy of [0, 29]) {
        c.drawImage(
          tubing,
          55 * u,
          168 * u,
          313 * u,
          92 * u,
          -117,
          dy - 6,
          234,
          12,
        );
        c.drawImage(
          tubing,
          430 * u,
          122 * u,
          396 * u,
          167 * u,
          -24,
          dy - 10,
          48,
          20,
        );
        if (flowing(save, testZone(save)))
          for (const dx of [-67, 62]) wet(2, dx, dy + 14, 22, 10);
      }
      c.restore();
      if (issue === 17 && job === 22 && flowing(save, testZone(save)))
        wet(1, gx - 42, gy, 45, 58);
    }
    if (task.tile === 13 && brass.naturalWidth) {
      const u = brass.naturalWidth / 1200;
      c.drawImage(
        brass,
        10 * u,
        40 * u,
        570 * u,
        286 * u,
        vx - 58,
        vy - 49,
        116,
        58,
      );
      if (issue === 13 && save.main) wet(2, vx + 21, vy + 17, 42, 28);
    }
    if (extras.naturalWidth)
      for (const box of plan.boxes) {
        if (box === activeBox && (task.tile === 13 || issue === 16 || s.splash))
          continue;
        const [bx, by] = box.at;
        c.drawImage(extras, 0, 418, 418, 418, bx - 36, by - 28, 72, 46);
      }
    if (!s.splash && save.main && save.work.values.blast)
      wet(1, vx, vy, 105, 124);
    function sprayJet(
      a: number,
      b: number,
      angle: number,
      radius: number,
      offset: number,
    ) {
      c.save();
      c.translate(a, b - 17);
      c.rotate(angle);
      wet(0, radius / 2, 0, radius, Math.min(42, radius * 0.33), offset);
      c.restore();
    }
    const rotor = rotorProperty(current(save), save.coverageRound);
    const wetZones = plan.zones.map(
      (_, i) =>
        flowing(save, i + 1) && !(task.tile === 17 && i + 1 === testZone(save)),
    );
    for (const [n, h] of plan.heads.entries()) {
      const { x: a, y: b } = h;
      const on = wetZones[h.zone - 1];
      const margin = on ? Math.max(180, h.radius * 1.5 + 80) : 100;
      if (
        a < cam - margin ||
        a > cam + width + margin ||
        b < camY - margin ||
        b > camY + 900 + margin
      )
        continue;
      if (n === task.spot - 9 && issue === 11) oval("#b79943a0", a, b, 65, 30);
      if (!n && issue === 12) wet(2, a, b + 34, 138, 68);
      const raised = on || (!n && job === 16 && save.stage < 3);
      if (
        job === 15 &&
        save.stage < 3 &&
        save.main &&
        !save.zone &&
        h.zone === 1
      )
        wet(2, a, b + 15, 56, 32);
      if (raised && extras.naturalWidth)
        cast(c, light, extras, a, b, 24, 31, 938, 425, 219, 391);
      oval("#36532377", a, b, 16, 6);
      if (extras.naturalWidth)
        c.drawImage(
          extras,
          938,
          425,
          219,
          raised ? 391 : 118,
          a - 12,
          b - (raised ? 28 : 9),
          24,
          raised ? 31 : 12,
        );
      if (job === 8 && nozzleHeads.slice(0, save.work.step).includes(n))
        box("#91ed70", a - 5, b - 6, 10, 4);
      if (!on) continue;
      const fault = n === (venue ? task.spot - 9 : 0) && save.stage < 3;
      if (job === 10 && fault) {
        wet(3, a, b - 17, 114, 89);
        continue;
      }
      const target = "badArc" in task && task.index === n ? task : null;
      const arc =
        target && save.stage < 3
          ? ((save.work.values.arc ?? target.badArc) * Math.PI) / 180
          : h.arc;
      const start = h.start;
      const radius = target
        ? target.reach *
          (save.stage < 3
            ? (save.work.values.radius ?? target.feet * 0.74) / target.feet
            : 1)
        : h.radius;
      if (job === 2 && fault) {
        wet(1, a, b, 128, 162);
        continue;
      }
      const radiusFault = job === 12 && n === task.spot - 9;
      const reach =
        radius *
        ((radiusFault || [0, 9].includes(job) ||
          (job === 8 && !nozzleHeads.slice(0, save.work.step).includes(n)) ||
          (job === 31 && n === 0)) &&
        save.stage < 3 &&
        h.zone === testZone(save)
          ? 0.42
          : 1);
      if (rotor || radiusFault) {
        if (!streams.naturalWidth) continue;
        const time = t + n * 733;
        const nozzleHeight = 24;
        const frame = rotorFrame(
          rotorAngle(start, arc, time),
          time,
          reach,
          nozzleHeight,
        );
        const { w, h } = rotorSheet;
        c.save();
        c.translate(a, b - nozzleHeight);
        c.scale(frame.flip * frame.scale, frame.scale);
        c.drawImage(
          streams,
          frame.sx,
          frame.sy,
          w,
          h,
          -frame.x,
          -frame.y,
          w,
          h,
        );
        c.restore();
        continue;
      }
      const count = Math.ceil(arc * 2.4);
      for (let j = 0; j <= count; j++) {
        sprayJet(a, b, start + (j * arc) / count, reach, j);
      }
    }
    if ((job === 0 || job === 5) && save.stage < 3) {
      const [lx, ly] = spots[0];
      wet(2, lx, ly + 32, 147, 73);
      if (job === 5 ? save.main : flowing(save, testZone(save))) {
        wet(1, lx, ly, 102, 120);
      }
    }
    if (s.splash && splashStart !== undefined && reaction.naturalWidth) {
      const ms = t - splashStart;
      const index = splashIndex(ms);
      const [sx, sy, w, h, ax, ay] = splashFrames[index];
      c.imageSmoothingEnabled = false;
      c.drawImage(
        dress(reaction, "splash", save.profile),
        sx,
        sy,
        w,
        h,
        Math.round(vx - (ax - sx) * 0.51),
        Math.round(vy + 7 - (ay - sy) * 0.51),
        Math.round(w * 0.51),
        Math.round(h * 0.51),
      );
    } else if (!elapsed) {
      oval("#233a2390", x, y, 36, 9);
      pose.clearRect(0, 0, 120, 160);
      pose.save();
      pose.translate(60, 159);
      drawWalker(
        pose,
        hero,
        idle,
        save.profile,
        t,
        direction,
        left,
        stride,
        !!moved,
      );
      pose.restore();
      cast(c, light, actor, x, y, 120, 160);
      c.drawImage(actor, Math.round(x) - 60, Math.round(y) - 159);
    }
    if (
      extras.naturalWidth &&
      ["Spring", "Summer"].includes(light.season) &&
      light.direct > 0.5
    )
      for (let i = 0; i < 4; i++) {
        const wing = Math.floor((t + i * 331) / (79 + i * 8)) % 2;
        const a = Math.round(300 + i * 350 + Math.cos(t / 1300 + i) * 55),
          b = Math.round(320 + (i % 2) * 325 + Math.sin(t / 740 + i) * 29);
        c.drawImage(extras, 418 + 418 * wing, 836, 418, 418, a, b, 25, 25);
      }
    c.restore();
    precipitation(c, climate, date, t, width, 900);
    tint(c, light);
    c.save();
    c.translate(-Math.round(cam), -Math.round(camY));
    if (!s.driving && !s.splash && s.spot !== null) {
      const [gx] = spots[s.spot];
      const top = markerBaseline(s.spot);
      c.font = "bold 68px monospace";
      c.textAlign = "center";
      c.lineJoin = "round";
      c.lineWidth = 10;
      c.strokeStyle = "#48241c";
      const arrow = venue && directionMarker(gx, top, cam, camY, width);
      const marker = arrow?.icon ?? "!";
      const markerX = arrow?.x ?? gx;
      const markerY = arrow ? arrow.y + 23 : top;
      c.strokeText(marker, markerX, markerY);
      c.fillStyle = "#ffdb35";
      c.fillText(marker, markerX, markerY);
    }
    c.restore();
    frame = requestAnimationFrame(draw);
  }
  siteViews.set(canvas, () => {
    if (!backdrop || day < 5) return;
    const spot = state().spot;
    return { map: backdrop, x, y, goal: spot === null ? null : spots[spot] };
  });
  window.addEventListener("keydown", down);
  window.addEventListener("keyup", up);
  window.addEventListener("blur", reset);
  canvas.onpointerdown = canvas.onpointermove = pointer;
  frame = requestAnimationFrame(draw);
  return () => {
    siteViews.delete(canvas);
    cancelAnimationFrame(frame);
    window.removeEventListener("keydown", down);
    window.removeEventListener("keyup", up);
    window.removeEventListener("blur", reset);
    canvas.onpointerdown = canvas.onpointermove = null;
  };
}

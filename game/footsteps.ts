export type Footing = "grass" | "wood" | "concrete" | "gravel";

// The painted front walks stop partway across these two lawns. Continue
// to the sidewalk or gravel loop, bending around the last sprinkler.
export const steppingStones: Record<number, [number, number][]> = {
  0: [
    [800, 568],
    [800, 616],
    [800, 664],
    [800, 712],
  ],
  4: [
    [800, 607],
    [781, 651],
    [751, 694],
  ],
};

export function finishWalk(map: HTMLCanvasElement, property: number) {
  const targets = steppingStones[property];
  if (!targets) return;
  const c = map.getContext("2d")!;
  for (const [x, y] of targets) {
    if (property === 4) {
      c.drawImage(map, 747, 543, 104, 44, x - 52, y - 22, 104, 44);
    } else {
      c.save();
      c.beginPath();
      c.roundRect(x - 27, y - 12, 55, 25, 8);
      c.clip();
      c.drawImage(map, 773, 419, 55, 25, x - 27, y - 12, 55, 25);
      c.restore();
    }
  }
}

// Shared with the commercial renderer so the patio stays wood under furniture.
export const decks = [
  [490, 510, 676, 325],
  [0, 0, 0, 0],
  [1585, 1350, 686, 275],
  [0, 0, 0, 0],
  [1640, 1710, 850, 375],
];

// Sample the painted paths before the seasonal palette swap. One byte per
// 8 x 8 block keeps curved borders without retaining the full image or
// forcing a canvas readback on each footfall.
export function groundSampler(
  property: number,
  { data, width, height }: Pick<ImageData, "data" | "width" | "height">,
) {
  const cols = Math.ceil(width / 8);
  const gravel = new Uint8Array(cols * Math.ceil(height / 8));
  for (let y = 0; y + 6 < height; y += 8) {
    for (let x = 0; x + 6 < width; x += 8) {
      let red = 0,
        green = 0,
        blue = 0;
      for (let offset = 0; offset < 8; offset += 2) {
        for (let dx = 0; dx < 8; dx += 2) {
          const i = ((y + offset) * width + x + dx) * 4;
          red += data[i];
          green += data[i + 1];
          blue += data[i + 2];
        }
      }
      if (red > 175 * 16 && red > green && green > 125 * 16 && blue > 80 * 16)
        gravel[(y >> 3) * cols + (x >> 3)] = 1;
    }
  }
  return (x: number, y: number): Footing => {
    if (y >= height - 168) return "concrete";
    if (
      steppingStones[property]?.some(([a, b]) =>
        property === 4
          ? Math.abs(x - a) <= 51 && Math.abs(y - b) <= 21
          : Math.hypot((x - a) / 28, (y - b) / 14) <= 1,
      )
    )
      return "concrete";
    if (property >= 5) {
      const [a, b, w, h] = decks[property - 5];
      if (w && x >= a - 9 && x <= a + w + 9 && y >= b - 9 && y <= b + h + 9)
        return "wood";
    } else if (property === 0) {
      if (
        [350, 390, 432, 475, 520].some(
          (cy) => Math.hypot((x - 800) / 28, (y - cy) / 14) <= 1,
        )
      )
        return "concrete";
    } else if (property === 1) {
      if (x >= 852 && y >= 470) return "wood";
    } else if (property === 2) {
      const border = Math.hypot((x - 940) / 581, (y - 535) / 187);
      if (
        (border >= 0.93 && border <= 1.07) ||
        Math.hypot((x - 800) / 65, (y - 376) / 34) <= 1
      )
        return "concrete";
    } else if (property === 3) {
      if (x >= 738 && x <= 867) return "concrete";
    } else if (property === 4) {
      if (Math.abs(x - 800) <= 48 && y <= 585) return "concrete";
      // Stone curb along the lower edge of the gravel drive.
      if (x >= 128 && x <= 418 && y >= 504 && y <= 514) return "concrete";
    }
    return gravel[(y >> 3) * cols + (x >> 3)] ? "gravel" : "grass";
  };
}

// A heel contact followed by the weight rolling onto the toe. Keep the
// noisy sole and surface textures prominent, with no sustained bass tone.
export function renderFootstep(
  out: Float32Array,
  rate: number,
  surface: Footing,
  variant: number,
) {
  let seed = (variant + 1) * 971;
  const random = () => {
    seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
    return seed / 4294967296;
  };
  const toe = 0.049 + random() * 0.022;
  const pitch = 0.92 + 0.16 * random();
  const pulse = (age: number, attack: number, decay: number) =>
    age < 0 ? 0 : (1 - Math.exp(-age / attack)) * Math.exp(-age / decay);
  let lo = 0,
    mid = 0,
    air = 0,
    cushion = 0,
    rustle = 0;
  for (let i = 0; i < out.length; i++) {
    const t = i / rate;
    const noise = 2 * random() - 1;
    lo += (noise - lo) * 0.066;
    mid += (noise - mid) * 0.3;
    air += (noise - air) * 0.72;
    cushion += (lo - cushion) * 0.11;
    rustle += (mid - rustle) * 0.42;
    const sole = cushion * 0.83 + (lo - cushion) * 0.3;
    const scuff = air - mid;
    const roll = pulse(t - toe, 0.007, 0.026);
    let v = 0;
    if (surface === "grass") {
      const swish = pulse(t, 0.019, 0.045) + 0.55 * roll;
      v = (sole * 0.51 + (rustle - lo) * 0.21 + scuff * 0.032) * swish;
    } else if (surface === "wood") {
      const p = t * pitch * 2 * Math.PI;
      const board =
        0.075 * Math.sin(208 * p) +
        0.056 * Math.sin(357 * p) +
        0.033 * Math.sin(643 * p);
      v =
        (sole * 0.76 + board) * pulse(t, 0.002, 0.03) +
        (sole * 0.53 + scuff * 0.024) * roll;
    } else if (surface === "concrete") {
      v =
        (sole * 1.12 + scuff * 0.17) * pulse(t, 0.001, 0.012) +
        (sole * 0.63 + (air - lo) * 0.074) * roll;
    } else {
      v = (sole * 0.64 + scuff * 0.035) * (pulse(t, 0.005, 0.04) + roll);
    }
    out[i] = v;
  }
  // Small, irregular bursts of crushed blades or loose stones.
  if (surface === "grass" || surface === "gravel") {
    const stone = surface === "gravel";
    for (let j = 0; j < (stone ? 13 : 36); j++) {
      const at = Math.floor(rate * (0.004 + random() * 0.14));
      const gain = (stone ? 0.165 : 0.034) * (0.4 + random() * 0.6);
      const f = (2 * Math.PI * (950 + random() * 2800)) / rate;
      let grain = 0;
      for (let i = 0; i < rate * 0.012 && at + i < out.length; i++) {
        grain += (random() * 2 - 1 - grain) * (stone ? 0.7 : 0.45);
        const grit = stone ? grain + 0.55 * Math.sin(i * f) : grain;
        out[at + i] +=
          gain * grit * pulse(i / rate, 0.00035, stone ? 0.002 : 0.004);
      }
    }
  }
  for (let i = 0; i < out.length; i++)
    out[i] *= Math.min(1, (out.length - i) / 320);
}

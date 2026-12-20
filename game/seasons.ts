import { calendar } from "./calls";
import { groundSampler } from "./footsteps";
import { systems } from "./layout";
import { drawTrees, trees, bedsFor, walkingGround } from "./trees";

export function clearPlanting(
  ground: ReturnType<typeof groundSampler>,
  property: number,
  x: number,
  y: number,
  size: number,
) {
  const [mx, my] = systems[property].main;
  if (x < mx + 40 && x + size > mx - 40 && y < my + 44 && y + size > my - 26)
    return false;
  if (
    systems[property].heads.some(
      (h) =>
        x < h.x + 18 &&
        x + size > h.x - 18 &&
        y < h.y + 10 &&
        y + size > h.y - 26,
    ) ||
    systems[property].boxes.some(
      ({ at: [vx, vy] }) =>
        x < vx + 42 && x + size > vx - 42 && y < vy + 26 && y + size > vy - 34,
    )
  )
    return false;
  for (let a = 0; a <= size + 6; a += 6)
    for (let b = 0; b <= size + 6; b += 6) {
      if (ground(x + a, y + b) !== "grass") return false;
    }
  return true;
}

// The backdrop is static. Palette-swap the illustrated foliage once per property,
// before drawing players, equipment, labels and water at their normal colors.
export function landscape(
  map: HTMLCanvasElement,
  day: number,
  sheet: HTMLImageElement,
  property: number,
  landscaping: HTMLImageElement,
) {
  const { season, weather } = calendar(day);
  const c = map.getContext("2d")!,
    w = map.width,
    h = map.height;
  const terrain = c.getImageData(0, 0, w, h);
  const sample = groundSampler(property, terrain);
  const beds = bedsFor(map, property);
  const grove = trees(property, sample, beds, terrain);
  const underfoot = Object.assign(sample, {
    beds,
    grove,
    ...walkingGround(grove, w, h),
  });
  drawTrees(c, landscaping, grove);
  // Clear summer art already has its final palette. Avoid a second
  // full-map readback, color pass and upload (over 11M pixels at the park).
  if (season === "Summer" && weather === "Clear") return underfoot;
  const pixels = c.getImageData(0, 0, w, h),
    d = pixels.data;
  const cold = season === "Winter",
    fall = season === "Fall",
    spring = season === "Spring";
  for (let i = 0; i < d.length; i += 4) {
    const r = d[i],
      g = d[i + 1],
      b = d[i + 2];
    const green = g > b + 14 && g > r * 0.86 && g > 40;
    const light = (r * 2 + g * 5 + b) / 8;
    if (green) {
      if (cold) {
        const ice = Math.min(1, (g - 38) / 104);
        d[i] = light * 0.63 + 103 * ice;
        d[i + 1] = light * 0.67 + 113 * ice;
        d[i + 2] = light * 0.63 + 143 * ice + 14;
      } else if (fall) {
        const canopy = i < w * 4 * 355 || g < 100;
        d[i] = g * (canopy ? 1.31 : 1.04);
        d[i + 1] = g * (canopy ? 0.64 : 0.89);
        d[i + 2] = b * 0.64 + g * 0.16;
      } else if (spring) {
        d[i] = r * 0.9;
        d[i + 1] = g * 1.03;
        d[i + 2] = b + g * 0.14;
      }
    } else if (cold) {
      d[i] = r * 0.9;
      d[i + 1] = g * 0.96;
      d[i + 2] = b * 1.03 + 14;
    }
    if (weather !== "Clear") {
      d[i] *= 0.78;
      d[i + 1] *= 0.84;
      d[i + 2] = d[i + 2] * 0.92 + 15;
    }
  }
  c.putImageData(pixels, 0, 0);
  const size = sheet.naturalWidth / 3;
  let seed = w + day;
  const random = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
  for (let n = 0; n < (w / (cold ? 77 : 44)) * (h / 900); n++) {
    const x = Math.floor(random() * (w - 75)),
      y =
        h > 900
          ? 325 + Math.floor(random() * (h - 555))
          : spring
            ? (n % 2 ? 327 : 666) + Math.floor(random() * 27)
            : 322 + Math.floor(random() * 345);
    if (w === 1600 && ((x < 452 && y < 491) || (x > 705 && x < 860))) continue;
    const i = (w * y + x) * 4;
    if (
      d[i + 1] < 70 ||
      d[i + 2] > d[i + 1] + 55 ||
      (!cold && d[i + 2] > d[i + 1] * 0.76)
    )
      continue;
    const width = (cold ? 67 : spring ? 35 : 28) + (n % 24);
    if (
      spring &&
      (!clearPlanting(underfoot, property, x, y, width) ||
        grove.some(
          ([a, b, r]) =>
            Math.abs(a - x - width / 2) < r * 0.5 + width / 2 &&
            y + width > b - r &&
            y < b,
        ))
    )
      continue;
    c.drawImage(
      sheet,
      (fall ? 1 : cold ? 2 : 0) * size,
      size,
      size,
      size,
      x,
      y,
      width,
      width,
    );
  }
  return underfoot;
}
export function precipitation(
  c: CanvasRenderingContext2D,
  sheet: HTMLImageElement,
  day: number,
  t: number,
  width: number,
  height: number,
) {
  if (!sheet.naturalWidth) return;
  const { weather, season } = calendar(day),
    rain = weather === "Rain",
    leaves = weather === "Clear" && season === "Fall";
  if (weather === "Clear" && !leaves) return;
  const cell = sheet.naturalWidth / 3;
  c.save();
  c.globalAlpha = rain ? 0.78 : 0.94;
  for (let i = 0; i < width / (leaves ? 95 : rain ? 8 : 11); i++) {
    const depth = (i % 7) / 7,
      size = (rain ? 32 : leaves ? 25 : 18) * (depth + 0.58);
    const y =
      ((i * 307 + t * (rain ? 1.1 : leaves ? 0.064 : 0.09) * (1 + depth)) %
        (height + 80)) -
      40;
    const x =
      ((i * 839 +
        width +
        (rain ? -y * 0.31 : 28 * Math.sin(t / 910 + i) + y * 0.16)) %
        (width + 60)) -
      30;
    c.drawImage(
      sheet,
      (rain ? 0 : leaves ? 2 : 1) * cell,
      2 * cell,
      cell,
      cell,
      Math.round(x),
      Math.round(y),
      size,
      size,
    );
  }
  c.restore();
}

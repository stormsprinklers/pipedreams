// node scripts/rotor.mjs — bake all bearings and water phases at build time.
// Sprite stamps from the authored water sheet: shadow, cyan, foam and beads.
import sharp from "sharp";
import { rotorCell, rotorSheet } from "../game/rotor.ts";
const { w, h, columns, bearings, phases, reach } = rotorSheet;
const width = w * columns,
  height = h * Math.ceil((bearings * phases) / columns);
const sheet = Buffer.alloc(width * height * 4);
const { data: water, info } = await sharp("public/assets/tiles/water.png")
  .ensureAlpha()
  .raw()
  .toBuffer({ resolveWithObject: true });
const dark = [220, 98, 10],
  cyan = [150, 127, 6],
  foam = [140, 126, 4],
  bead = [118, 110, 15];
for (let b = 0; b < bearings; b++)
  for (let phase = 0; phase < phases; phase++) {
    const { angle, sx, sy, x, y } = rotorCell(b, phase);
    const dx = reach * Math.cos(angle),
      dy = reach * Math.sin(angle);
    function stamp(sprite, u, size, across = 0, rise = 0, opacity = 1) {
      const [cx, cy, crop] = sprite;
      // Project horizontal travel separately from the vertical ballistic arc.
      const left = Math.round(x + dx * u + across - size / 2);
      const top = Math.round(
        y + dy * u - 4 * 30 * u * (1 - u) + rise - size / 2,
      );
      for (let j = 0; j < size; j++)
        for (let i = 0; i < size; i++) {
          const a =
            (cx +
              Math.floor(((i + 0.5) / size - 0.5) * crop) +
              (cy + Math.floor(((j + 0.5) / size - 0.5) * crop)) * info.width) *
            4;
          const k = (sx + left + i + (sy + top + j) * width) * 4;
          const r = Math.hypot(i + 0.5 - size / 2, j + 0.5 - size / 2);
          const alpha =
            ((opacity * water[a + 3]) / 255) *
            Math.min(1, Math.max(0, size / 2 + 0.35 - r));
          if (!alpha) continue;
          if (left + i < 0 || left + i >= w || top + j < 0 || top + j >= h)
            throw Error("Stream outside cell");
          const old = (sheet[k + 3] / 255) * (1 - alpha);
          for (let ch = 0; ch < 3; ch++)
            sheet[k + ch] = Math.round(
              (water[a + ch] * alpha + sheet[k + ch] * old) / (alpha + old),
            );
          sheet[k + 3] = Math.round((alpha + old) * 255);
        }
    }
    for (let i = 0; i <= 144; i++) {
      const u = i / 144;
      if (u < 0.86 || (i + phase * 3) % 12 < 8)
        stamp(dark, u, 5, 0, 0.65, 0.84);
    }
    for (let i = 0; i <= 144; i++) {
      const u = i / 144,
        p = (i + 12 - phase * 3) % 12;
      if (u < 0.74 || p < 8) stamp(cyan, u, 4, 0, 0, 0.97);
      if (p < 6 || u < 0.15) stamp(foam, u, 2, 0, -0.65);
      if (p === 5) {
        const spread = u * u;
        stamp(
          bead,
          u,
          3,
          Math.sin(i * 5) * 7 * spread,
          Math.cos(i) * 6 * spread,
          0.94,
        );
        stamp(cyan, u, 2, Math.cos(i * 7) * 8 * spread, 6 * spread, 0.85);
      }
    }
    for (let i = 0; i < 9; i++) {
      const theta = i * 2.4 + phase * 1.14;
      stamp(
        i % 2 ? bead : cyan,
        1,
        3,
        Math.cos(theta) * (3 + i * 0.6),
        Math.sin(theta) * 4 - i * 0.6,
        0.9,
      );
    }
  }
await sharp(sheet, { raw: { width, height, channels: 4 } })
  .png({ palette: true, colours: 128, dither: 0 })
  .toFile("public/assets/tiles/rotor-stream.png");

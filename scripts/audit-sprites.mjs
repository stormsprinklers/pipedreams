import { readdir, mkdir, writeFile } from "node:fs/promises";
import { join, basename } from "node:path";
import sharp from "sharp";

// Contrast atlas cutouts with a dark background. Count neutral
// matte candidates only on exposed contours, never highlight interiors.
const root = "public/assets",
  out = ".next/sprite-audit";
await mkdir(out, { recursive: true });
const rows = [],
  tiles = [];
for (const file of (await readdir(root, { recursive: true }))
  .filter((f) => f.endsWith(".png"))
  .sort()) {
  const img = sharp(join(root, file));
  const { width: w, height: h, hasAlpha } = await img.metadata();
  let clear = 0,
    edge = 0,
    white = 0,
    green = 0,
    worst = 0,
    location;
  if (hasAlpha) {
    const data = await img.clone().ensureAlpha().raw().toBuffer();
    const counts = new Map();
    for (let y = 0; y < h; y++)
      for (let x = 0; x < w; x++) {
        const i = (x + y * w) * 4;
        if (data[i + 3] < 16) {
          clear++;
          continue;
        }
        if (
          data[i + 3] < 40 ||
          x === 0 ||
          x === w - 1 ||
          y === 0 ||
          y === h - 1
        )
          continue;
        if (
          Math.min(
            data[i - 1],
            data[i + 7],
            data[i - w * 4 + 3],
            data[i + w * 4 + 3],
          ) >= 32
        )
          continue;
        edge++;
        const r = data[i],
          g = data[i + 1],
          b = data[i + 2];
        if (g > 150 && g > r * 1.65 && g > b * 1.65) green++;
        if (
          Math.min(r, g, b) < 211 ||
          Math.max(r, g, b) - Math.min(r, g, b) > 30
        )
          continue;
        white++;
        const cell = (x >> 6) + "," + (y >> 6);
        const n = 1 + (counts.get(cell) || 0);
        counts.set(cell, n);
        if (n > worst) {
          worst = n;
          location = [x, y];
        }
      }
  }
  rows.push({ file, w, h, clear, edge, white, green, worst, location });
  const left = ((tiles.length / 2) % 5) * 204,
    top = Math.floor(tiles.length / 10) * 148;
  const name = basename(file, ".png");
  tiles.push(
    {
      input: await img
        .clone()
        .resize(202, 124, { fit: "contain", background: "#00000000" })
        .png()
        .toBuffer(),
      left,
      top,
    },
    {
      input: Buffer.from(
        '<svg width="204" height="23"><text x="5" y="16" font-family="sans-serif" font-size="13" fill="#eee">' +
          name +
          "</text></svg>",
      ),
      left,
      top: top + 124,
    },
  );
}
await writeFile(join(out, "edges.json"), JSON.stringify(rows, null, 2));
for (let i = 0; i < tiles.length; i += 50) {
  const group = tiles
    .slice(i, i + 50)
    .map((t) => ({ ...t, top: t.top - (148 * 5 * i) / 50 }));
  await sharp({
    create: { width: 1020, height: 740, channels: 3, background: "#272333" },
  })
    .composite(group)
    .png()
    .toFile(join(out, "page" + i / 50 + ".png"));
}
console.log(
  rows.length,
  "sheets",
  rows.filter((r) => r.clear > 0).length,
  "transparent",
);
console.table(
  rows
    .filter((r) => r.white || r.green)
    .map(({ file, edge, white, green, worst }) => ({
      file,
      edge,
      white,
      green,
      worst,
    })),
);

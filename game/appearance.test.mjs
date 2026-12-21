import assert from "node:assert/strict";
import { test } from "node:test";
import { fileURLToPath } from "node:url";
import sharp from "sharp";
import { registerHooks } from "node:module";
registerHooks({
  resolve(id, context, next) {
    return next(id === "./technician" ? "./technician.ts" : id, context);
  },
});
const { applyPalette, indoorAnchors } = await import("./appearance.ts");
const { keepCollar } = await import("./technician.ts");

test("female portraits keep the painted neck and both collar points in every garage pose", () => {
  for (const [pose, left, neck, right, jaw] of [
    [0, [239, 273], [289, 283], [321, 273], [260, 232]],
    [1, [710, 274], [756, 281], [803, 274], [756, 234]],
    [2, [1187, 273], [1247, 285], [1275, 281], [1253, 244]],
  ]) {
    for (const pt of [left, neck, right]) assert.ok(keepCollar(pose, ...pt));
    assert.equal(keepCollar(pose, ...jaw), false);
  }
});

test("indoor frames keep a clear gutter and a planted sole", async () => {
  const { data, info } = await sharp(
    fileURLToPath(
      new URL("../public/assets/tiles/bay-walk.png", import.meta.url),
    ),
  )
    .extractChannel("alpha")
    .raw()
    .toBuffer({ resolveWithObject: true });
  assert.equal(info.width, 1536);
  assert.equal(info.height, 512 * 7);
  assert.equal(indoorAnchors.length, 28);
  for (const [n, [, crown, sole]] of indoorAnchors.entries()) {
    let top = 512,
      bottom = -1;
    const start = (n >> 2) * 512 * info.width + (n % 4) * 384;
    for (let y = 0; y < 512; y++) {
      const row = start + y * info.width;
      for (let x = 0; x < 384; x++) {
        if (data[row + x] <= 100) continue;
        if (x < 5 || x > 378) assert.fail("clipped cell " + n);
        top = Math.min(top, y);
        bottom = Math.max(bottom, y);
      }
    }
    assert.deepEqual([top, bottom], [crown, sole]);
  }
});

async function palette(file, kind) {
  const {
    data,
    info: { width, height },
  } = await sharp(
    fileURLToPath(
      new URL("../public/assets/tiles/" + file + ".png", import.meta.url),
    ),
  )
    .ensureAlpha()
    .raw()
    .toBuffer({ resolveWithObject: true });
  return (hair, skin) => {
    const frame = { width, height, data: new Uint8ClampedArray(data) };
    applyPalette(
      frame,
      kind,
      { hair, skin, beard: 2, outfit: 0, eyes: 0 },
      true,
    );
    return ([x, y]) =>
      Array.from(
        frame.data.slice((y * width + x) * 4, (y * width + x) * 4 + 4),
      );
  };
}

for (const [file, kind, skinPixels, protectedPixels] of [
  [
    "bay-walk",
    "indoor",
    [
      [188, 94],
      [225, 69],
      [124, 242],
      [271, 233],
      [180, 512 + 218],
      [188, 2048 + 60],
      [162, 2048 + 91],
      [134, 2048 + 235],
      [153, 3072 + 90],
    ],
    [
      [200, 45],
      [182, 243],
      [214, 248],
      [181, 155],
      [227, 442],
      [193, 3072 + 66],
    ],
  ],
  [
    "story-hold",
    "hold",
    [
      [551, 405],
      [558, 406],
      [235, 79],
      [182, 570],
    ],
    [
      [555, 389],
      [221, 59],
      [561, 393],
      [470, 503],
    ],
  ],
  [
    "story-actors-shaved",
    "story",
    [
      [783, 147],
      [812, 101],
      [797, 646],
      [826, 604],
      [1286, 707],
      [1319, 619],
      [1320, 681],
    ],
    [
      [1179, 627],
      [1210, 783],
      [1212, 849],
      [1271, 912],
    ],
  ],
  [
    "story-pack-shaved",
    "pack",
    [
      [227, 113],
      [270, 98],
      [1184, 275],
      [1304, 248],
      [250, 753],
      [1376, 746],
    ],
    [
      [257, 50],
      [179, 203],
      [259, 315],
    ],
  ],
  [
    "bay-poses-shaved",
    "bay",
    [
      [344, 189],
      [737, 137],
      [686, 187],
      [828, 188],
      [1182, 182],
      [1261, 159],
    ],
    [
      [248, 66],
      [144, 361],
      [260, 373],
    ],
  ],
  [
    "idle",
    "idle",
    [
      [130, 921],
      [143, 648],
    ],
    [
      [163, 37],
      [161, 164],
    ],
  ],
]) {
  test(
    file + " separates ears and exposed skin from hair and clothing",
    async () => {
      const draw = await palette(file, kind);
      const warm = draw(0, 4),
        silver = draw(3, 4),
        light = draw(3, 0);
      for (const pt of skinPixels) {
        assert.deepEqual(silver(pt), warm(pt), "hair tint on skin at " + pt);
        assert.ok(silver(pt)[0] < light(pt)[0], "missing skin at " + pt);
      }
      for (const pt of protectedPixels)
        assert.deepEqual(
          silver(pt),
          light(pt),
          "skin tint on costume or hair at " + pt,
        );
    },
  );
}

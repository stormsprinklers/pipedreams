import test from "node:test";
import sharp from "sharp";
import { fileURLToPath } from "node:url";
import { clearMatte } from "./matte.ts";
import assert from "node:assert/strict";
import {
  acting,
  clerkPose,
  fieldPose,
  indoorPose,
  garageArrival,
  shopPoses,
  filmPoses,
  doorPose,
  staffPose,
  staffBlink,
  rumble,
} from "./motion.ts";

test("indoor walks use both steps and settle beside the truck", () => {
  for (const [direction, first, count] of [
    ["side", 0, 14],
    ["front", 16, 6],
    ["back", 22, 6],
  ]) {
    const poses = Array.from({ length: count }, (_, i) =>
      indoorPose((2 * i + 0.5) / count, direction),
    );
    assert.deepEqual(
      poses,
      Array.from({ length: count }, (_, i) => first + i),
    );
    assert.equal(indoorPose(2, direction), first);
  }
  const film = Array.from({ length: 251 }, (_, i) => garageArrival(i * 10));
  assert.equal(new Set(film.map((f) => f.pose)).size, 16);
  assert.ok(film.every((f, i) => !i || f.left <= film[i - 1].left));
  assert.equal(film.at(-1).left, 33);
  assert.equal(film.at(-1).pose, 15);
  assert.equal(film.at(-1).arrived, true);
});

test("every crew member breathes, anticipates a greeting and returns to rest", () => {
  const phases = new Set();
  for (let id = 0; id < 40; id++) {
    const times = Array.from({ length: 600 }, (_, i) => i * 16.667);
    const poses = times.map((t) => acting(t, id));
    phases.add(poses.findIndex((p) => p.lid === 2));
    assert.equal(new Set(poses.map((p) => p.lift)).size, 7);
    assert.equal(new Set(poses.map((p) => p.lid)).size, 3);
    const start = 5800 * 6 - id * 733;
    assert.equal(staffBlink(start + 4140, id), 2);
    assert.equal(acting(start + 4175, id).wave, false);
    assert.equal(acting(start + 4176, id).wave, true);
    assert.equal(acting(start + 5104, id).wave, false);
    assert.equal(staffBlink(start + 5104, id), 2);
  }
  assert.ok(phases.size > 20);
});

test("blink crops and collar guides stay inside every character cel", () => {
  function check(p, w, h) {
    assert.ok(p.collar > p.lift && p.fold > p.collar && p.fold < h);
    for (const [x, y, a, b] of p.eyes)
      assert.ok(
        x >= 0 && y >= 0 && a > 0 && b > 0 && x + a <= w && y + b <= p.collar,
      );
  }
  shopPoses.forEach((p) => check(p, 512, 1024));
  filmPoses.forEach((p) => check(p, 512, 512));
  for (let i = 0; i < 40; i++) {
    check(staffPose(i, Math.floor((i % 5) * 204.8), false), 205, 384);
    assert.equal(staffPose(i, 0, true).eyes.length, 0);
  }
  for (let mood = 0; mood < 3; mood++) {
    for (let id = 0; id < 8; id++) check(doorPose(false, id, mood), 256, 512);
    for (let id = 0; id < 5; id++) check(doorPose(true, id, mood), 250, 418);
  }
});

test("field blink is brief and Rosa uses the full talking and resting sheets", () => {
  const ticks = Array.from({ length: 352 }, (_, i) => i * 10);
  assert.equal(ticks.filter((t) => fieldPose(t) === 2).length, 12);
  assert.equal(new Set(ticks.map(fieldPose)).size, 4);
  assert.equal(fieldPose(3520), fieldPose(0));
  const talk = 2300;
  assert.equal(new Set(ticks.map((t) => clerkPose(t, talk))).size, 9);
  assert.deepEqual(
    [...new Set(ticks.map((t) => clerkPose(t + talk, talk)))],
    [0, 2, 1],
  );
});

test("each vehicle uses a bounded, seamless suspension cycle", () => {
  for (let i = 0; i < 6; i++) {
    const cycle = 14 * (72 + 4 * i);
    const cells = new Set();
    for (let t = 0; t < cycle; t++) {
      const y = rumble(t, i);
      assert.ok(Math.abs(y - rumble(t + 1, i)) <= 1);
      assert.equal(y, rumble(t + cycle, i));
      cells.add(y);
    }
    assert.deepEqual([...cells].sort(), [0, 1, 2]);
  }
});
test("sprite cleanup removes the outside paper and preserves interior whites", () => {
  const data = new Uint8ClampedArray(9 * 9 * 4).fill(255);
  for (let y = 1; y < 8; y++)
    for (let x = 1; x < 8; x++) {
      if (x === 1 || y === 1 || x === 7 || y === 7)
        data.set([30, 20, 26, 255], (y * 9 + x) * 4);
    }
  clearMatte({ width: 9, height: 9, data }, "paper");
  assert.equal(data[3], 0);
  assert.equal(data[10 * 4 + 3], 255);
  assert.equal(data[40 * 4 + 3], 255);
  assert.equal(data[40 * 4], 255);
});

test("walking and shopkeeper sprites have clean outer contours after decoding", async () => {
  for (const name of ["stride", "walk", "rosa-sprites"]) {
    const { data, info } = await sharp(
      fileURLToPath(
        new URL("../public/assets/tiles/" + name + ".png", import.meta.url),
      ),
    )
      .ensureAlpha()
      .raw()
      .toBuffer({ resolveWithObject: true });
    const rgba = new Uint8ClampedArray(data);
    clearMatte(
      { ...info, data: rgba },
      name === "rosa-sprites" ? "cyan" : "paper",
    );
    let white = 0,
      body = 0;
    const row = 4 * info.width;
    for (let i = row + 4; i < rgba.length - row - 4; i += 4) {
      if (rgba[i + 3] < 40) continue;
      body++;
      if (
        Math.min(
          rgba[i - 1],
          rgba[i + 7],
          rgba[i - row + 3],
          rgba[i + row + 3],
        ) >= 32
      )
        continue;
      const lo = Math.min(rgba[i], rgba[i + 1], rgba[i + 2]);
      if (lo >= 220 && Math.max(rgba[i], rgba[i + 1], rgba[i + 2]) - lo < 30)
        white++;
    }
    assert.ok(body > 250000, name + " body was removed");
    assert.equal(white, 0, name + " still has white fringe");
  }
});

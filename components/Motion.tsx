import { useEffect, useRef, type CSSProperties } from "react";
import type { Eye, Pose } from "@/game/motion";
import { acting, clerkPose, rumble, staffBlink } from "@/game/motion";
import { paintPickup } from "@/game/yard";
import { vehicleFrame } from "@/game/calls";
import { cutout } from "@/game/matte";

const atlases = new Map<string, HTMLImageElement>();
type Sprite = HTMLImageElement | HTMLCanvasElement;
type Paint = (ms: number) => void;
type Stage = (ctx: CanvasRenderingContext2D, src: HTMLImageElement) => Paint;

// Share one display clock. Hidden roster cards do not repaint, and the
// last unmounted sprite cancels the clock, including on chapter changes.
const painters = new Set<Paint>();
let frame = 0;
function tick(ms: number) {
  painters.forEach((draw) => draw(ms));
  frame = requestAnimationFrame(tick);
}
function watch(canvas: HTMLCanvasElement, name: string, prepare: Stage) {
  let src = atlases.get(name);
  if (!src) {
    src = new Image();
    src.src = "/assets/tiles/" + name + ".png";
    atlases.set(name, src);
  }
  let draw: Paint | undefined;
  function stop() {
    if (draw) painters.delete(draw);
    if (!painters.size) cancelAnimationFrame(frame);
  }
  const visible = new IntersectionObserver(([entry]) => {
    if (!entry.isIntersecting) return stop();
    // A forty-bay warehouse or roster can mount dozens of portraits.
    // Only build expression pages when the corresponding card is visible.
    draw ??= prepare(canvas.getContext("2d")!, src!);
    draw(performance.now());
    if (!painters.size) frame = requestAnimationFrame(tick);
    painters.add(draw);
  });
  function ready() {
    visible.observe(canvas);
  }
  if (src.complete && src.naturalWidth) ready();
  else src.addEventListener("load", ready);
  return () => {
    src.removeEventListener("load", ready);
    visible.disconnect();
    stop();
    draw = undefined;
  };
}

function sheet(w: number, h: number) {
  const el = document.createElement("canvas");
  el.width = w;
  el.height = h;
  return el.getContext("2d")!;
}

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
function eyelid(c: CanvasRenderingContext2D, [x, y, w, h]: Eye, phase: number) {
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

export type Drawing = {
  src: Sprite;
  x: number;
  y: number;
  w: number;
  h: number;
  pose: Pose;
};
// Register at the neck and shirt folds. Only the upper cel and shoulder
// cel travel. Overlap the spare fabric at each seam without scaling any
// pixels. Cache the three expression drawings, including the custom outfit.
export function performer(c: CanvasRenderingContext2D, d: Drawing) {
  const { x, y, w, h, src, pose } = d;
  const pages: HTMLCanvasElement[] = [];
  const { collar, fold, eyes, bounds = [0, w] } = pose;
  const [left, right] = bounds;
  return (lift: number, lid: number) => {
    if (!pages[lid]) {
      const page = sheet(w, h);
      page.drawImage(src, x, y, w, h, 0, 0, w, h);
      if (lid) eyes.forEach((eye) => eyelid(page, eye, lid));
      pages[lid] = page.canvas;
    }
    const art = pages[lid],
      dx = Math.floor((c.canvas.width - w) / 2);
    c.clearRect(0, 0, c.canvas.width, c.canvas.height);
    c.drawImage(art, dx, 0);
    if (!lift) return;
    const head = Math.round(lift * 0.65);
    c.clearRect(dx + left, 0, right - left, fold - lift);
    c.drawImage(
      art,
      left,
      0,
      right - left,
      collar,
      dx + left,
      -head,
      right - left,
      collar,
    );
    c.drawImage(
      art,
      left,
      collar,
      right - left,
      fold - collar,
      dx + left,
      collar - lift,
      right - left,
      fold - collar,
    );
  };
}

export function useActor(
  ref: React.RefObject<HTMLCanvasElement | null>,
  name: string,
  seed: number,
  drawings: (src: HTMLImageElement) => Drawing[],
) {
  useEffect(
    () =>
      watch(ref.current!, name, (c, src) => {
        const poses = drawings(src);
        const paint = poses.map((d) => performer(c, d));
        let last = -1;
        return (t) => {
          const { lift, lid, wave } = acting(t, seed);
          const n = poses.length > 1 && wave ? 1 : 0;
          const pose = poses[n].pose;
          const rise = Math.round((lift * pose.lift) / 6);
          const blink = pose.eyes.length
            ? poses.length > 1
              ? staffBlink(t, seed)
              : lid
            : 0;
          const key = n * 100 + rise * 3 + blink;
          if (key === last) return;
          paint[n](rise, blink);
          last = key;
        };
      }),
    [ref, name, seed, drawings],
  );
}

let counterArt: HTMLCanvasElement | undefined;
export function Shopkeeper({ duration }: { duration: number }) {
  const ref = useRef<HTMLCanvasElement>(null);
  useEffect(
    () =>
      watch(ref.current!, "rosa-sprites", (c, src) => {
        const clean = (counterArt ??= cutout(src, "cyan"));
        const start = performance.now();
        const cells = Array.from({ length: 9 }, (_, i) =>
          performer(c, {
            src: clean,
            x: (i % 3) * 418,
            y: Math.floor(i / 3) * 418,
            w: 418,
            h: 418,
            pose: { eyes: [], collar: 184, fold: 247, lift: 3 },
          }),
        );
        let last = -1;
        return (t) => {
          const ms = Math.max(0, t - start);
          const n = clerkPose(ms, duration),
            lift = Math.floor(acting(ms, 0).lift / 2);
          if (last === n * 10 + lift) return;
          cells[n](lift, 0);
          last = n * 10 + lift;
        };
      }),
    [duration],
  );
  return (
    <canvas
      aria-hidden="true"
      ref={ref}
      width={418}
      height={418}
      className="clerk"
    />
  );
}

// Three-quarter paintings have different wheel arches. End the moving
// body cel on a solid panel above the arch. Never move the ground contact.
const joins = [0.515, 0.49, 0.49, 0.54, 0.39, 0.53];
export function Motor({
  id,
  art,
  className,
  style,
  label,
  parked = false,
}: {
  parked?: boolean;
  id: number;
  art?: string;
  className: string;
  style?: CSSProperties;
  label?: string;
}) {
  const ref = useRef<HTMLCanvasElement>(null);
  useEffect(
    () =>
      watch(ref.current!, art || "cars-sprites", (c, src) => {
        const w = (c.canvas.width = art ? src.naturalWidth : 627);
        const h = (c.canvas.height = art ? src.naturalHeight : 418);
        const base = sheet(w, h);
        if (art) base.drawImage(src, 0, 0);
        else if (!id) paintPickup(base, src);
        else {
          const { x, y } = vehicleFrame(id);
          base.drawImage(src, x, y, w, h, 0, 0, w, h);
        }
        const join = art
          ? Math.round(joins[id] * h)
          : vehicleFrame(id).baseline - 133;
        let last = -1;
        return (t) => {
          const lift = parked ? 0 : rumble(t, id);
          if (last === lift) return;
          if (last < 0) c.drawImage(base.canvas, 0, 0);
          c.clearRect(0, 0, w, join);
          c.drawImage(base.canvas, 0, lift, w, join, 0, 0, w, join);
          last = lift;
        };
      }),
    [id, art, parked],
  );
  return (
    <canvas
      ref={ref}
      className={className}
      style={style}
      width={627}
      height={418}
      aria-hidden={!label}
      role={label ? "img" : undefined}
      aria-label={label}
    />
  );
}
export function Car({ id }: { id: number }) {
  return <Motor className="carPic" id={id} />;
}

import { useEffect, useRef, useEffectEvent } from "react";
import { cue } from "./AudioScene";

const map = [
  "1111111111111",
  "1000000000001",
  "1022000002201",
  "1000000000001",
  "1000100010001",
  "1000000000001",
  "1000000000001",
  "1020000000201",
  "1000000000001",
  "1000000000001",
  "1111111111111",
];
const wall = (x: number, y: number) =>
  Number(map[Math.floor(y)][Math.floor(x)]);
const W = 384,
  H = 216,
  F = 228;
type Point = { x: number; y: number };
function slide(p: Point, x: number, y: number) {
  if (!wall(p.x + x + Math.sign(x) * 0.22, p.y)) p.x += x;
  if (!wall(p.x, p.y + y + Math.sign(y) * 0.22)) p.y += y;
}
// Traverse cell boundaries in camera space. The parameter is perpendicular
// depth, shared by the wall slices, bot occlusion and hit test.
function cast(p: Point, x: number, y: number) {
  let a = Math.floor(p.x),
    b = Math.floor(p.y);
  const i = x < 0 ? -1 : 1,
    j = y < 0 ? -1 : 1,
    u = 1 / Math.abs(x),
    v = 1 / Math.abs(y);
  let rx = (x < 0 ? p.x - a : a + 1 - p.x) * u,
    ry = (y < 0 ? p.y - b : b + 1 - p.y) * v;
  for (;;) {
    const side = rx < ry,
      d = side ? rx : ry;
    if (side) {
      a += i;
      rx += u;
    } else {
      b += j;
      ry += v;
    }
    const tile = +map[b][a];
    if (tile) return { d, tile, t: (side ? p.y + y * d : p.x + x * d) % 1 };
  }
}
export function Arena({
  finish,
}: {
  finish: (score: number, lost: boolean) => void;
}) {
  const canvas = useRef<HTMLCanvasElement>(null);
  const end = useEffectEvent(finish);
  useEffect(() => {
    const el = canvas.current!,
      c = el.getContext("2d")!;
    c.imageSmoothingEnabled = false;
    const atlas = new Image(),
      court = new Image();
    atlas.src = "/assets/tiles/story-arena.png";
    court.src = "/assets/tiles/story-court.png";
    const floor = document.createElement("canvas");
    floor.width = floor.height = 128;
    const fc = floor.getContext("2d")!;
    let pixels: Uint8ClampedArray;
    const ground = c.createImageData(W, H / 2);
    const player = { x: 6.5, y: 8.5 };
    const bots = [
      [6.5, 5],
      [4, 3],
      [9, 3],
      [2, 5],
      [10, 6],
    ].map(([x, y], i) => ({
      x,
      y,
      shot: i * 0.5 + 1.4,
      down: 0,
      dir: i % 2 ? -1 : 1,
    }));
    let orbs: (Point & { vx: number; vy: number })[] = [];
    const pressed = new Set<string>();
    let last = 0,
      seconds = 0,
      angle = 0,
      score = 0,
      hits = 0,
      fire = 0,
      hurt = 0,
      request = 0,
      held = false,
      click = false;
    let ended = false,
      lockPending = false,
      fallback = false;
    let edgeTurn = 0;
    const unlock = () => {
      if (document.pointerLockElement === el) document.exitPointerLock();
    };
    const denied = () => {
      lockPending = false;
      fallback = true;
    };
    const lock = () => {
      if (ended || lockPending || document.pointerLockElement === el) return;
      if (!el.requestPointerLock) {
        denied();
        return;
      }
      lockPending = true;
      try {
        const result = el.requestPointerLock();
        result?.then(() => {
          if (ended) unlock();
        }, denied);
      } catch {
        denied();
      }
    };
    const changed = () => {
      lockPending = false;
      edgeTurn = 0;
      if (document.pointerLockElement !== el) {
        fallback = true;
        release();
      } else if (ended) unlock();
      else fallback = false;
    };
    const down = (e: KeyboardEvent) => {
      if (e.code === "Space" || e.code.startsWith("Arrow")) e.preventDefault();
      pressed.add(e.code);
    };
    const up = (e: KeyboardEvent) => pressed.delete(e.code);
    const release = () => {
      click = held = false;
      edgeTurn = 0;
      pressed.clear();
    };
    const start = (e: PointerEvent) => {
      if (ended || e.button !== 0) return;
      if (e.pointerType === "mouse") {
        if (fallback) el.setPointerCapture(e.pointerId);
        lock();
      } else el.setPointerCapture(e.pointerId);
      held = click = true;
    };
    const stopFire = () => {
      held = false;
    };
    const aim = (e: MouseEvent) => {
      if (ended) return;
      const rect = el.getBoundingClientRect();
      const dx = e.movementX / rect.width;
      angle += Math.max(-0.25, Math.min(0.25, dx * 4));
      // Embedded views can refuse pointer lock. Turn while the pointer is
      // near the side of the arena so the player can keep rotating.
      const u = (e.clientX - rect.left) / rect.width;
      edgeTurn = fallback
        ? Math.sign(u - 0.5) *
          Math.min(1, Math.max(0, (Math.abs(u - 0.5) - 0.4) * 12))
        : 0;
    };
    const drag = (e: PointerEvent) => {
      if (held && e.pointerType !== "mouse") aim(e);
    };
    const leave = () => {
      edgeTurn = 0;
    };
    function draw(now: number) {
      if (
        !atlas.complete ||
        !court.complete ||
        !atlas.naturalWidth ||
        !court.naturalWidth ||
        document.hidden
      ) {
        last = 0;
        request = requestAnimationFrame(draw);
        return;
      }
      if (!pixels) {
        fc.drawImage(court, 2, 630, 620, 620, 0, 0, 128, 128);
        pixels = fc.getImageData(0, 0, 128, 128).data;
      }
      // A slow frame should not lengthen the round. Cap physics only.
      const elapsed = last ? (now - last) / 1000 : 0;
      const dt = Math.min(0.1, elapsed);
      last = now;
      seconds = Math.min(40, seconds + elapsed);
      fire -= dt;
      hurt -= dt;
      const key = (k: string) => Number(pressed.has(k));
      angle += dt * 2.2 * (key("ArrowRight") - key("ArrowLeft") + edgeTurn);
      const x = Math.sin(angle),
        y = -Math.cos(angle),
        forward = key("KeyW") - key("KeyS") + key("ArrowUp") - key("ArrowDown"),
        side = key("KeyD") - key("KeyA");
      slide(
        player,
        (forward * x - side * y) * dt * 2.7,
        (forward * y + side * x) * dt * 2.7,
      );
      const shot = (click || held || pressed.has("Space")) && fire <= 0;
      click = false;
      if (shot) {
        fire = 0.19;
        cue("paint", 0.94 + Math.random() * 0.12);
      }
      const view = (p: Point) => {
        const a = p.x - player.x,
          b = p.y - player.y,
          d = a * x + b * y;
        return { d, l: b * x - a * y };
      };
      let target: (typeof bots)[number] | undefined;
      let nearest = cast(player, x, y).d;
      for (const b of bots) {
        if (b.down > 0) {
          b.down -= dt;
          if (b.down <= 0) {
            const spots = [
              [2, 1.5],
              [6.5, 1.5],
              [10, 8.5],
              [2, 8.5],
            ].filter(([a, b]) => Math.hypot(a - player.x, b - player.y) > 4);
            const [a, y] = spots[Math.floor(Math.random() * spots.length)];
            b.x = a;
            b.y = y;
            b.shot = 1.3;
          }
          continue;
        }
        const a = player.x - b.x,
          m = player.y - b.y,
          r = Math.max(0.001, Math.hypot(a, m));
        const clear = cast(b, a / r, m / r).d > r;
        const speed = r > 3 ? 0.95 : r < 1.8 ? -1 : 0;
        const strafe = clear
          ? b.dir * 0.85 * Math.cos(seconds * 1.6 + b.dir)
          : b.dir * 1.4;
        slide(
          b,
          (dt * (a * speed - m * strafe)) / r,
          (dt * (m * speed + a * strafe)) / r,
        );
        if ((b.shot -= dt) < 0 && clear) {
          b.shot = 2.1 + Math.random() * 2;
          b.dir *= -1;
          orbs.push({ x: b.x, y: b.y, vx: (3 * a) / r, vy: (3 * m) / r });
        }
        const { d, l } = view(b);
        if (shot && d > 0.1 && d < nearest && Math.abs(l) < 0.46) {
          nearest = d;
          target = b;
        }
      }
      if (target) {
        target.down = 1.65;
        score++;
        cue("success");
      }
      orbs = orbs.filter((o) => {
        o.x += dt * o.vx;
        o.y += dt * o.vy;
        if (wall(o.x, o.y)) return false;
        if (Math.hypot(o.x - player.x, o.y - player.y) > 0.33) return true;
        if (hurt <= 0) {
          hits++;
          hurt = 0.42;
          cue("tag");
        }
        return false;
      });
      const offset = Math.floor((angle * W) / Math.PI) % (2 * W);
      for (let i = -2; i <= 2; i++) {
        c.save();
        c.translate(i * W - offset, 0);
        if (i % 2) {
          c.translate(W, 0);
          c.scale(-1, 1);
        }
        c.drawImage(court, 630, 630, 620, 480, 0, 0, W, H / 2);
        c.restore();
      }
      for (let j = 0; j < H / 2; j++) {
        const d = (0.55 * F) / (j + 0.5),
          k = d / F;
        for (let i = 0; i < W; i++) {
          const a = k * (i - W / 2),
            tx = Math.floor((player.x + x * d - a * y) * 64) & 127,
            ty = Math.floor((player.y + y * d + a * x) * 64) & 127;
          const src = (ty * 128 + tx) * 4,
            dst = (j * W + i) * 4;
          ground.data[dst] = pixels[src];
          ground.data[dst + 1] = pixels[src + 1];
          ground.data[dst + 2] = pixels[src + 2];
          ground.data[dst + 3] = 255;
        }
      }
      c.putImageData(ground, 0, H / 2);
      const depth = new Float32Array(W);
      for (let i = 0; i < W; i++) {
        const u = (i - W / 2) / F,
          { d, tile, t } = cast(player, x - y * u, y + x * u);
        depth[i] = d;
        const h = F / d;
        c.drawImage(
          court,
          (tile - 1) * 627 + 2 + Math.floor(t * 620),
          2,
          3,
          622,
          i,
          Math.floor(H / 2 - h * 0.8),
          1,
          Math.ceil(h * 1.36) + 1,
        );
      }
      const sprites = [
        ...bots
          .filter((b) => b.down <= 0 || b.down > 1.36)
          .map((b, index) => ({
            ...view(b),
            id: b.down > 0 ? 2 : Math.floor(seconds * 6 + index * 1.37) % 2,
            size: 1.1,
          })),
        ...orbs.map((o) => ({ ...view(o), id: 4, size: 0.42 })),
      ];
      for (const { d, l, id, size } of sprites.sort((a, b) => b.d - a.d)) {
        if (d < 0.18) continue;
        const w = (F * size) / d,
          left = W / 2 + (F * l) / d - w / 2;
        let start = Math.max(0, Math.floor(left)),
          right = Math.min(W, Math.ceil(left + w));
        while (start < right && depth[start] < d) start++;
        while (right > start && depth[right - 1] < d) right--;
        if (right <= start) continue;
        c.save();
        c.beginPath();
        c.rect(start, 0, right - start, H);
        c.clip();
        c.drawImage(
          atlas,
          (id % 3) * 512,
          Math.floor(id / 3) * 512,
          512,
          512,
          left,
          H / 2 - w / 2,
          w,
          w,
        );
        c.restore();
      }
      c.drawImage(
        atlas,
        0,
        512,
        512,
        472,
        187,
        104 + Math.max(0, fire * 55),
        148,
        137,
      );
      if (fire > 0.105)
        c.drawImage(atlas, 1024, 512, 512, 512, 181, 92, 54, 54);
      c.fillStyle = "#191527cf";
      c.fillRect(0, 0, W, 21);
      c.font = "18px VT323, monospace";
      c.fillStyle = "#ffdf81";
      c.fillText("YOU " + score, 10, 15);
      c.fillText("HITS " + hits + "/5", 303, 15);
      c.fillStyle = "white";
      c.textAlign = "center";
      c.fillText(Math.ceil(40 - seconds) + "s", 192, 15);
      c.fillText("+", 192, 113);
      if (seconds < 5) {
        c.fillStyle = "#171225df";
        c.fillRect(0, 194, W, 22);
        c.fillStyle = "#fff3c8";
        c.font = "14px VT323,monospace";
        c.fillText(
          fallback
            ? "WASD move   Aim at edges or ← →   Click / Space fire"
            : "WASD move   Mouse / ← → aim   Click / Space fire",
          192,
          209,
        );
      }
      c.textAlign = "left";
      if (hurt > 0.25) {
        c.lineWidth = 10;
        c.strokeStyle = "#ef347d";
        c.strokeRect(0, 0, W, H);
      }
      if (hits >= 5 || seconds >= 40) {
        ended = true;
        release();
        unlock();
        cue(hits >= 5 ? "error" : "cash");
        end(score, hits >= 5);
        return;
      }
      request = requestAnimationFrame(draw);
    }
    const onVisibility = () => {
      last = 0;
      release();
    };
    document.addEventListener("visibilitychange", onVisibility);
    request = requestAnimationFrame(draw);
    window.addEventListener("keydown", down);
    window.addEventListener("keyup", up);
    window.addEventListener("blur", release);
    document.addEventListener("pointerlockchange", changed);
    document.addEventListener("pointerlockerror", denied);
    window.addEventListener("pointerup", stopFire);
    el.onpointerdown = start;
    el.onmousemove = aim;
    el.onpointermove = drag;
    el.onmouseleave = leave;
    el.onlostpointercapture = stopFire;
    // Start story is a user gesture. A restored round locks on first click.
    if (
      navigator.userActivation?.isActive &&
      matchMedia("(pointer:fine)").matches
    )
      lock();
    return () => {
      ended = true;
      unlock();
      document.removeEventListener("pointerlockchange", changed);
      document.removeEventListener("pointerlockerror", denied);
      window.removeEventListener("pointerup", stopFire);
      el.onmousemove = el.onmouseleave = null;
      cancelAnimationFrame(request);
      window.removeEventListener("keydown", down);
      window.removeEventListener("keyup", up);
      window.removeEventListener("blur", release);
      document.removeEventListener("visibilitychange", onVisibility);
      el.onpointermove = el.onpointerdown = el.onlostpointercapture = null;
    };
  }, []);
  return (
    <canvas
      ref={canvas}
      width={W}
      height={H}
      aria-label="First-person paint arena. Move with WASD, aim with mouse or arrow keys, fire with space or click."
    />
  );
}

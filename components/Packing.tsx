import { useEffect, useEffectEvent, useRef } from "react";
import type { Profile } from "@/game/calls";
import { acting } from "@/game/motion";
import { dress } from "@/game/appearance";
import { performer } from "./Motion";
import { cue } from "./AudioScene";

type XY = [number, number];
// Boot and floor anchors in the six illustrated poses.
const anchors: XY[] = [
  [118, 470],
  [603, 470],
  [1118, 470],
  [100, 968],
  [579, 967],
  [1097, 968],
];
// All four grip drawings include the load. Match the last release to
// the nearest pocket. Each load pushes the previous gear further in.
const stage: XY[] = [
  [302, 859],
  [385, 864],
  [499, 864],
];
const soles = [324, 664, 1007];
const hands = [
  [276, 568, 1005, 1415],
  [284, 580, 1022, 1420],
  [281, 573, 1001, 1412],
];
const boots = [68, 440, 799, 1165];
const place = [
  [65, 0],
  [216, 1],
  [1080, 4],
];
const motions = [
  [...place, [1210, 4], [1370, 1]],
  [...place, [1260, 4], [1370, 3], [1680, 5], [1880, 3], [2110, 4], [2280, 1]],
];
const props = [
  [54, 568, 410, 370],
  [554, 569, 427, 379],
  [1057, 594, 442, 326],
];
const scale = 1.18;
export function Packing({
  profile,
  packed,
  item,
  finish,
}: {
  profile: Profile;
  packed: number[];
  item: number | null;
  finish: () => void;
}) {
  const ref = useRef<HTMLCanvasElement>(null);
  const done = useEffectEvent(finish);
  const sheets = useRef(new Map<string, HTMLImageElement>());
  useEffect(() => {
    const c = ref.current!.getContext("2d")!;
    const images = ["story-pack", "story-luggage", "story-props", "story-hold"];
    if (!profile.female && profile.beard === 2)
      images.push("story-pack-shaved", "story-hold-shaved");
    const [body, luggage, gear, grips, shaved, cleanGrips] = images.map((n) => {
      const cached = sheets.current.get(n);
      if (cached) return cached;
      const img = new Image();
      sheets.current.set(n, img);
      img.src = "/assets/tiles/" + n + ".png";
      return img;
    });
    const rest = document.createElement("canvas");
    rest.width = rest.height = 512;
    let breathe: ReturnType<typeof performer>;
    let actor: ReturnType<typeof dress>, holding: ReturnType<typeof dress>;
    let raf = 0,
      start = 0,
      put = false,
      latched = false;
    const closing = item !== null && packed.length === 2;

    function prop(i: number, [x, y]: XY) {
      const [sx, sy, w, h] = props[i];
      const width = i === 2 ? 128 : 118,
        height = (width * h) / w;
      c.drawImage(
        gear,
        sx,
        sy,
        w,
        h,
        x - width / 2,
        y - height / 2,
        width,
        height,
      );
    }
    function draw(now: number) {
      if (
        [body, luggage, gear, grips].some(
          (img) => !img.complete || !img.naturalWidth,
        ) ||
        (shaved && !shaved.complete) ||
        (cleanGrips && !cleanGrips.complete)
      ) {
        raf = requestAnimationFrame(draw);
        return;
      }
      if (!actor) {
        holding = dress(
          grips,
          "hold",
          profile,
          cleanGrips?.naturalWidth ? cleanGrips : undefined,
        );
        actor = dress(
          body,
          "pack",
          profile,
          shaved?.naturalWidth ? shaved : undefined,
        );
        breathe = performer(rest.getContext("2d")!, {
          src: actor,
          x: 0,
          y: 0,
          w: 512,
          h: 512,
          pose: {
            collar: 171,
            fold: 251,
            lift: 4,
            eyes: [
              [259, 117, 18, 13],
              [290, 128, 10, 10],
            ],
          },
        });
        start = performance.now();
      }
      const t = item === null ? 0 : Math.max(0, now - start);
      const lid =
        packed.length === 3
          ? 5
          : closing
            ? Math.min(5, Math.max(0, Math.floor((t - 1530) / 105)))
            : 0;
      const pose =
        motions[Number(closing)].find(([until]) => t < until)?.[1] ?? 0;
      const sx = (pose % 3) * 512,
        sy = pose < 3 ? 0 : 512;
      const reach =
        item === null ? 0 : Math.max(0, Math.min(1, (t - 65) / 151));
      const shift =
        item === null
          ? 0
          : t < 216
            ? reach * (stage[item][0] - (hands[item][0] - boots[0]) * 1.44 - 85)
            : 0;
      const dx = 85 + shift - (anchors[pose][0] - sx) * scale,
        dy = 832 - (anchors[pose][1] - sy) * scale;
      c.clearRect(0, 0, 1672, 941);
      const lx = (lid % 3) * 512,
        ly = lid < 3 ? 0 : 512;
      const top = 888 - (lid < 3 ? 471 : 439) * 0.96;
      function caseLayer(cut: number, bottom = 512) {
        c.drawImage(
          luggage,
          lx,
          ly + cut,
          512,
          bottom - cut,
          383,
          top + cut * 0.96,
          512 * 0.96,
          (bottom - cut) * 0.96,
        );
      }
      caseLayer(0);
      // Depth order keeps packed objects inside the case behind its brass lip.
      if (lid < 5) {
        const push = Math.min(1, Math.max(0, (t - 840) / 240));
        packed.forEach((id, i) =>
          prop(id, [507 + 98 * (packed.length - 1 - i + push), 752]),
        );
        if (item !== null && t >= 1080) prop(item, [507, 752]);
        if (lid >= 3) caseLayer(0, lid === 3 ? 294 : 309);
        caseLayer(lid < 3 ? 369 : 337);
      }
      const carrying = item !== null && t >= 216 && t < 1080;
      if (carrying) {
        const f = t < 420 ? 0 : t < 610 ? 1 : t < 860 ? 2 : 3;
        const top = [0, 336, 676][item],
          h = [336, 340, 348][item];
        const k = 1.44;
        const foot = 832;
        // Move the whole kneeling pose towards the selected floor item and
        // then along the case. The hands and load are one raster at all times.
        const atStart = stage[item][0] - (hands[item][0] - boots[0]) * k;
        const atEnd = 507 - (hands[item][3] - boots[3]) * k;
        const progress = Math.min(1, Math.max(0, (t - 408) / 487));
        const x = atStart + (atEnd - atStart) * progress;
        const y =
          foot +
          38 * (1 - Math.min(1, Math.max(0, (t - 350) / 150))) -
          18 * progress;
        c.drawImage(
          holding,
          384 * f,
          top,
          384,
          h,
          x - (boots[f] - 384 * f) * k,
          y - (soles[item] - top) * k,
          384 * k,
          h * k,
        );
        if (f === 3) caseLayer(369);
      } else if (!pose) {
        const { lift, lid: blink } = acting(now, 3);
        breathe(Math.round(lift * 0.65), blink);
        c.drawImage(rest, dx, dy, 512 * scale, 512 * scale);
      } else
        c.drawImage(actor, sx, sy, 512, 512, dx, dy, 512 * scale, 512 * scale);
      stage.forEach((pt, i) => {
        if (!packed.includes(i) && (item !== i || t < 216)) prop(i, pt);
      });
      if (t >= 1080 && !put) {
        put = true;
        cue("wood");
      }
      if (closing && lid === 5 && !latched) {
        latched = true;
        cue("ratchet");
      }
      if (item !== null && t >= (closing ? 2440 : 1420)) {
        done();
        return;
      }
      raf = requestAnimationFrame(draw);
    }
    raf = requestAnimationFrame(draw);
    return () => cancelAnimationFrame(raf);
  }, [profile, packed, item]);
  return (
    <canvas
      className="packingScene"
      ref={ref}
      width={1672}
      height={941}
      aria-label="Packing the suitcase"
    />
  );
}

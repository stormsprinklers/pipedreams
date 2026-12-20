import { useEffect, useState } from "react";
import { rotorFrame, rotorSheet } from "@/game/rotor";
// All crops use the artist's source pixels. Keep shading and transparent edges intact.
type Rect = [number, number, number, number];
const hardware: Rect[] = [
  [16, 20, 360, 389],
  [491, 4, 270, 412],
  [897, 4, 277, 412],
  [84, 427, 272, 401],
  [489, 427, 280, 401],
  [911, 477, 258, 301],
  [33, 838, 339, 409],
  [417, 919, 414, 249],
  [842, 889, 410, 327],
];
const kit: Rect[] = [
  [63, 42, 311, 312],
  [461, 34, 326, 325],
  [866, 88, 323, 226],
  [140, 392, 173, 415],
  [569, 394, 111, 403],
  [903, 377, 251, 402],
  [8, 838, 405, 394],
  [430, 891, 363, 288],
  [854, 796, 360, 448],
];
export function Sprite({
  name = "hardware",
  id = 0,
  crop,
  x,
  y,
  w,
  h = w,
}: {
  name?: "hardware" | "fieldkit" | "service" | "extras";
  id?: number;
  crop?: Rect;
  x: number;
  y: number;
  w: number;
  h?: number;
}) {
  const rect =
    crop ??
    (name === "extras"
      ? [(id % 3) * 418, Math.floor(id / 3) * 418, 418, 418]
      : name === "service"
        ? [4 + 627 * (id % 2), 4 + 627 * Math.floor(id / 2), 619, 619]
        : (name === "fieldkit" ? kit : hardware)[id]);
  return (
    <svg
      x={x}
      y={y}
      width={w}
      height={h}
      viewBox={rect.join(" ")}
      preserveAspectRatio="none"
      overflow="hidden"
      pointerEvents="none"
    >
      <image
        href={"/assets/tiles/" + name + ".png"}
        width="1254"
        height="1254"
      />
    </svg>
  );
}
// Match the lawn renderer in the close-up and controller views.
export function RotorJet({
  angle,
  ms,
  reach,
}: {
  angle: number;
  ms: number;
  reach: number;
}) {
  const frame = rotorFrame(angle, ms, reach);
  const { w, h, columns, phases, bearings } = rotorSheet;
  return (
    <g
      transform={"scale(" + frame.flip * frame.scale + " " + frame.scale + ")"}
    >
      <svg
        x={-frame.x}
        y={-frame.y}
        width={w}
        height={h}
        viewBox={[frame.sx, frame.sy, w, h].join(" ")}
        overflow="hidden"
        pointerEvents="none"
      >
        <image
          href="/assets/tiles/rotor-stream.png"
          width={columns * w}
          height={Math.ceil((phases * bearings) / columns) * h}
        />
      </svg>
    </g>
  );
}
export function RotorStream({
  x,
  y,
  reach,
  offset,
}: {
  x: number;
  y: number;
  reach: number;
  offset: number;
}) {
  const [t, setTime] = useState(0);
  useEffect(() => {
    let id = 0;
    let last = -1;
    function tick(t: number) {
      // Only ask React to render when the selected atlas cell changes.
      const ms = t + offset * 1000;
      const next =
        Math.round(Math.abs((ms % 12000) - 6000) / 25) * 4 +
        (Math.floor(ms / 95) % 4);
      if (next !== last) {
        last = next;
        setTime(t);
      }
      id = requestAnimationFrame(tick);
    }
    id = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(id);
  }, [offset]);
  const ms = t + offset * 1000;
  const angle = -Math.PI * (1 - Math.abs((ms % 12000) - 6000) / 6000);
  return (
    <g transform={"translate(" + x + " " + y + ")"}>
      <RotorJet angle={angle} ms={ms} reach={reach} />
    </g>
  );
}
// Animation is a four-frame strip. The viewport clips the adjacent effects.
export function Water({
  row = 0,
  x,
  y,
  w,
  h,
}: {
  row?: 0 | 1 | 2 | 3;
  x: number;
  y: number;
  w: number;
  h: number;
}) {
  return (
    <svg
      x={x}
      y={y}
      width={w}
      height={h}
      viewBox="0 0 100 100"
      preserveAspectRatio="none"
      overflow="hidden"
      pointerEvents="none"
    >
      <image
        className="waterStrip"
        href="/assets/tiles/water.png"
        y={-100 * row}
        width="400"
        height="400"
      />
    </svg>
  );
}

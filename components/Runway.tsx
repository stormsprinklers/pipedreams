import { useEffect, useRef } from "react";

// The window grid in the lower-left painting of story-rooms.png. Leave the
// boarding bridge, lintels, uprights and reflection on the floor in front.
const panes = [
  [166, 194],
  [200, 257],
  [264, 349],
  [355, 439],
  [447, 527],
  [534, 610],
  [617, 687],
  [695, 710],
  [754, 801],
  [808, 836],
];
export function Runway() {
  const ref = useRef<HTMLCanvasElement>(null);
  useEffect(() => {
    const ctx = ref.current!.getContext("2d")!;
    const atlas = new Image();
    let frame = 0;
    function depart() {
      const start = performance.now();
      function draw(now: number) {
        const u = Math.min(1, (now - start) / 6800);
        const x = 153 + 700 * (0.5 * u + 0.5 * u * u);
        const rise = Math.max(0, (u - 0.58) / 0.42);
        const base = 749 - 159 * rise * rise;
        ctx.clearRect(0, 0, 836, 471);
        ctx.save();
        ctx.beginPath();
        for (const [left, right] of panes) {
          for (const [top, bottom] of [
            [550, 596],
            [602, 657],
            [663, 769],
          ]) {
            const edge = left < 264 ? Math.min(bottom, 667) : bottom;
            if (edge > top) ctx.rect(left, top - 470, right - left, edge - top);
          }
        }
        ctx.clip();
        ctx.globalAlpha = 0.91;
        ctx.drawImage(atlas, 515, 144, 495, 222, x, base - 470 - 65, 145, 65);
        ctx.restore();
        if (u < 1) frame = requestAnimationFrame(draw);
      }
      frame = requestAnimationFrame(draw);
    }
    atlas.onload = depart;
    atlas.src = "/assets/tiles/story-props.png";
    return () => {
      atlas.onload = null;
      cancelAnimationFrame(frame);
    };
  }, []);
  return (
    <canvas
      aria-hidden="true"
      className="runway"
      width={836}
      height={471}
      ref={ref}
    />
  );
}

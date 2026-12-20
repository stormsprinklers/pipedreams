import { useEffect, useRef } from "react";
import type { venues } from "@/game/layout";
import { siteViews } from "@/game/yard";

export function SiteMap({ venue }: { venue: (typeof venues)[number] }) {
  const ref = useRef<HTMLCanvasElement>(null);
  useEffect(() => {
    const canvas = ref.current!;
    const field =
      document.querySelector<HTMLCanvasElement>("canvas.fieldCanvas");
    if (!field) return;
    let pending = 0;
    function paint() {
      const site = siteViews.get(field!)?.();
      if (!site) {
        pending = requestAnimationFrame(paint);
        return;
      }
      const { map, x, y, goal } = site;
      const c = canvas.getContext("2d")!;
      const scale = canvas.width / map.width;
      c.imageSmoothingQuality = "high";
      c.drawImage(map, 0, 0, canvas.width, canvas.height);
      c.textAlign = "center";
      c.textBaseline = "middle";
      c.font = "bold 23px monospace";
      function label(tx: number, ty: number, text: string, color: string) {
        const w = c.measureText(text).width + 18;
        const u = Math.min(canvas.width - w / 2, Math.max(w / 2, tx * scale));
        const v = Math.min(canvas.height - 18, Math.max(18, ty * scale));
        c.fillStyle = "#2a1b20ec";
        c.fillRect(u - w / 2, v - 17, w, 34);
        c.fillStyle = color;
        c.fillText(text, u, v + 1);
      }
      venue.greens.forEach(([, cx, cy], i) => {
        label(cx, cy + 200, venue.areas[i], "#fff0c2");
      });
      // Separate adjacent pins when the player is standing on the target.
      label(x, y, "You", "#85eeff");
      if (!goal) return;
      const near =
        Math.abs(x - goal[0]) * scale < 52 &&
        Math.abs(y - goal[1]) * scale < 36;
      label(goal[0], goal[1] - (near ? 40 / scale : 0), "!", "#ffda39");
    }
    paint();
    return () => cancelAnimationFrame(pending);
  }, [venue]);
  return (
    <canvas
      className="siteMap"
      ref={ref}
      width={800}
      height={Math.round((800 * venue.height) / venue.width)}
      aria-label={venue.title + " site map. You are marked in blue."}
    />
  );
}

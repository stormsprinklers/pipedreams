import { calendar } from "./calls";

const clamp = (x: number) => Math.max(0, Math.min(1, x));
// Minutes are measured from 8 AM. The solstices fall halfway through
// summer and winter, with a continuous arc across season boundaries.
export function sunlight(day: number, minute: number) {
  const { weather, season } = calendar(day);
  const summer = Math.cos(((day - 45) * Math.PI) / 60);
  const noon = 300 + 23 * summer;
  const half = 378 + 78 * summer;
  const hour = (minute - noon) / half;
  const path = Math.max(-1, Math.min(1, hour));
  const altitude =
    Math.abs(hour) >= 1
      ? 0
      : Math.cos((path * Math.PI) / 2) * (0.87 + 0.13 * summer);
  const clear = weather === "Clear";
  const direct = clear ? clamp(altitude * 6) : 0;
  const daylight = clamp(((1 - Math.abs(hour)) * half) / 95 + 0.5);
  const amber = clamp(1 - altitude * 1.65) * daylight * (clear ? 1 : 0.23);
  const night = 1 - daylight;
  const strength = direct * (0.18 + 0.13 * (1 - altitude));
  const shadowX =
    -Math.sin((path * Math.PI) / 2) * (0.34 + 0.9 * (1 - altitude));
  const shadowY = 0.14 + 0.29 * (1 - altitude);
  const overcast = clear ? 0 : 0.14;
  const shade = 0.58 * night + 0.1 * (1 - altitude) + overcast * daylight;
  return {
    season,
    weather,
    daylight,
    amber,
    direct,
    altitude,
    sunrise: noon - half,
    sunset: noon + half,
    // Perspective of the narrow west wall window in the garage.
    sunX: 122 + 56 * path,
    sunY: 331 - 124 * altitude,
    shadowX,
    shadowY,
    strength,
    shade,
    warmth: 0.32 * amber,
    shopLight: 0.72 + 0.28 * daylight - 0.08 * amber - 0.5 * overcast,
    windowLight: direct * (0.44 + 0.56 * Math.abs(path)),
  };
}
export type Sunlight = ReturnType<typeof sunlight>;

// Color grade below the interface. Weather sprites and highlights inherit
// the daylight of the world, while the clock and controls stay legible.
export function tint(c: CanvasRenderingContext2D, light: Sunlight) {
  c.save();
  if (light.warmth > 0) {
    c.fillStyle = "rgba(255,133,47," + light.warmth + ")";
    c.fillRect(0, 0, c.canvas.width, c.canvas.height);
  }
  c.fillStyle = "rgba(21,24,69," + light.shade + ")";
  c.fillRect(0, 0, c.canvas.width, c.canvas.height);
  c.restore();
}

// Project the alpha of the live sprite from its feet or tire contact line.
// A small reusable buffer keeps silhouettes independent of map resolution.
export function shadowPainter() {
  const mask = document.createElement("canvas");
  mask.width = 256;
  mask.height = 160;
  const pen = mask.getContext("2d")!;
  return (
    c: CanvasRenderingContext2D,
    light: Sunlight,
    sprite: HTMLCanvasElement | HTMLImageElement,
    x: number,
    y: number,
    width: number,
    height: number,
    sx = 0,
    sy = 0,
    sw = sprite.width,
    sh = sprite.height,
  ) => {
    if (light.strength <= 0 || !sw || !sh) return;
    const w = Math.min(256, Math.ceil(width)),
      h = Math.min(160, Math.ceil(height));
    pen.clearRect(0, 0, w, h);
    pen.drawImage(sprite, sx, sy, sw, sh, 0, 0, w, h);
    pen.globalCompositeOperation = "source-in";
    pen.fillStyle = "#201638";
    pen.fillRect(0, 0, w, h);
    pen.globalCompositeOperation = "source-over";
    c.save();
    c.globalAlpha = light.strength;
    c.transform(1, 0, -light.shadowX, -light.shadowY, x, y);
    c.drawImage(mask, 0, 0, w, h, -width / 2, -height, width, height);
    c.restore();
  };
}

import { useEffect, useRef } from "react";
import { type Sunlight, tint } from "@/game/sunlight";
import { calendar } from "@/game/calls";
import { precipitation } from "@/game/seasons";
export function Sky({ day }: { day: number }) {
  const { weather } = calendar(day);
  return (
    <span
      role="img"
      title={weather}
      aria-label={weather}
      className="skyIcon"
      style={{
        backgroundPosition:
          (weather === "Rain" ? 50 : weather === "Snow" ? 100 : 0) + "% 0",
      }}
    />
  );
}
// Glass traced in the shared 1672 × 941 garage and bay artwork. Keep the
// sloping rails, hanging leaves and golden reflections on the wood intact.
const glass = [
  "M59 181 L68 189 91 191 88 202 97 209 83 211 78 221 80 229 59 226Z",
  "M143 164 L156 167 157 248 114 241 114 223 120 215 125 220 130 208 126 199 137 188Z",
  "M163 170 L190 177 190 253 163 249Z",
  "M39 238 L51 238 51 313 34 311 37 297 31 289 46 284 47 266 38 260 47 252Z",
  "M59 237 L74 239 73 255 84 252 93 244 108 246 108 319 59 314Z",
  "M115 248 L157 255 157 327 115 321Z",
  "M163 256 L190 261 190 331 163 328Z",
  "M33 325 L51 327 51 400 20 399 20 350 27 346 26 334Z",
  "M59 328 L108 333 108 403 59 400Z",
  "M115 334 L157 339 157 405 115 403Z",
  "M163 339 L190 343 190 407 163 406Z",
  "M20 407 L107 411 107 491 20 493Z",
  "M115 411 L157 413 157 490 115 491Z",
  "M163 414 L190 415 190 489 163 490Z",
].join(" ");

export function GarageWindow({ day, light }: { day: number; light: Sunlight }) {
  const ref = useRef<HTMLCanvasElement>(null);
  useEffect(() => {
    const c = ref.current!.getContext("2d")!;
    const { season, weather, sunX, sunY, direct, daylight, amber } = light;
    const moving = weather !== "Clear" || season === "Fall";
    const panes = new Path2D(glass);
    const sky = new Image(),
      climate = new Image(),
      sun = new Image();
    sky.src = "/assets/tiles/window-day.png";
    sun.src = "/assets/tiles/extras.png";
    const loads = [sky.decode(), sun.decode()];
    if (moving) {
      climate.src = "/assets/tiles/climate.png";
      loads.push(climate.decode());
    }
    let frame = 0,
      dead = false;
    function paint(t: number) {
      if (dead) return;
      c.clearRect(0, 0, 209, 523);
      c.save();
      c.clip(panes);
      const col = season === "Winter" ? 2 : season === "Fall" ? 1 : 0;
      const cell = sky.naturalWidth / 3;
      // Leave the original spring flower boxes in the bottom panes.
      if (season === "Spring") {
        c.save();
        c.beginPath();
        c.rect(0, 0, 209, 408);
        c.clip();
      }
      c.drawImage(
        sky,
        col * cell + 8,
        0,
        cell - 16,
        sky.naturalHeight,
        14,
        150,
        182,
        388,
      );
      if (season === "Spring") c.restore();
      tint(c, light);
      if (amber > 0) {
        c.fillStyle = "rgba(255,146,68," + 0.47 * amber + ")";
        c.fillRect(0, 0, 209, 523);
      }
      if (direct > 0) {
        c.globalAlpha = direct;
        c.drawImage(sun, 0, 836, 418, 418, sunX - 49, sunY - 49, 98, 98);
        c.globalAlpha = 1;
      }
      if (weather !== "Clear" || daylight < 1) {
        c.fillStyle =
          "rgba(14,21,57," +
          ((1 - daylight) * 0.65 + (weather !== "Clear" ? 0.2 : 0)) +
          ")";
        c.fillRect(0, 0, 209, 523);
      }
      if (moving) {
        c.translate(0, 150);
        c.scale(0.48, 0.48);
        precipitation(c, climate, day, t, 432, 740);
        frame = requestAnimationFrame(paint);
      }
      c.restore();
    }
    Promise.all(loads).then(
      () => paint(0),
      () => {
        // Leave the original full window visible if a sheet cannot load.
      },
    );
    return () => {
      dead = true;
      cancelAnimationFrame(frame);
    };
  }, [day, light]);
  return <canvas className="garageWindow" ref={ref} width={209} height={523} />;
}

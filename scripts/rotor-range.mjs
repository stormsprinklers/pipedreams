// Side view of the radius screw test. Nine screw positions, eight water frames.
// Use the same water pixels as the overhead rotor, including its dark waterline.
import sharp from "sharp";
const { data, info } = await sharp("public/assets/tiles/water.png")
  .ensureAlpha().raw().toBuffer({ resolveWithObject: true });
const width = 512 * 8, height = 220 * 9;
const pixels = Buffer.alloc(width * height * 4);
const blue = [220, 98, 10], cyan = [150, 127, 6], white = [140, 126, 4], drop = [118, 110, 15];
for (let screw = 0; screw <= 8; screw++) {
  const fan = Math.max(0, (screw - 3) / 5);
  const reach = Math.min(496, 441 - (screw - 3) * (screw > 3 ? 32 : 18));
  for (let frame = 0; frame < 8; frame++) {
    function draw([x, y, size], left, top, diameter, alpha = 1) {
      for (let j = 0; j < diameter; j++) for (let i = 0; i < diameter; i++) {
        const u = (i + 0.5) / diameter - 0.5, v = (j + 0.5) / diameter - 0.5;
        const a = (x + Math.floor(u * size) + (y + Math.floor(v * size)) * info.width) * 4;
        const opacity = data[a+3] / 255 * alpha * Math.min(1, Math.max(0, (0.5 - Math.hypot(u,v)) * diameter + 0.4));
        const dx = Math.round(left - diameter/2) + i, dy = Math.round(top - diameter/2) + j;
        if (!opacity || dx < 0 || dx >= 512 || dy < 0 || dy >= 220) continue;
        const b = 4 * (dx + frame * 512 + (dy + screw * 220) * width);
        const old = pixels[b+3] / 255 * (1 - opacity);
        for (let c = 0; c < 3; c++)
          pixels[b+c] = Math.round((data[a+c] * opacity + pixels[b+c] * old) / (old + opacity));
        pixels[b+3] = Math.round(255 * (old + opacity));
      }
    }
    // Droplets shed from the stream. Driving the screw further into the
    // nozzle spreads more water close to the head and breaks up the core.
    for (let jet = 0; jet < 15 + 29 * fan; jet++) {
      const seed = (jet * 0.618034 + 0.23) % 1;
      const span = 0.1 + 0.9 * seed ** (1 + 1.1 * fan);
      if (screw < 3 && span < 0.28 * (3 - screw)) continue;
      const range = reach * span, rise = (91 - 36 * fan) * span - fan * 30 * Math.sin(jet * 7);
      const depth = 94 + (4 + 12 * fan) * Math.sin(jet * 12);
      const count = 6 + (jet % 5);
      for (let i = 0; i < count; i++) {
        const u = ((i + seed + frame / 8) % count) / count;
        for (let trail = 0; trail < 3; trail++) {
          const t = Math.max(0, u - trail * 0.005);
          const x = 5 + range * t, y = 84 + depth * t*t - 4 * rise * t * (1-t);
          draw(trail === 0 ? drop : cyan, x, y, 3 + (jet % 2), trail ? 0.54 : 0.96);
        }
      }
      const t = (frame / 8 + seed) % 1;
      draw(white, 5 + range + (jet%2 ? -12 : 12) * t, 84 + depth - 39*t*(1-t), 3, 1-t);
    }
    for (let i = 0; i <= 320; i++) {
      const t = i / 320, p = (i + 24 - frame * 3) % 24;
      if (t > 0.76 - fan * 0.65 && p > 17 - fan * 9) continue;
      const x = 5 + reach * t, y = 84 + 96*t*t - 4 * (92 - 43 * fan) * t * (1-t);
      const d = Math.round(9 - t * (4 + fan * 2));
      draw(blue, x, y+1, d+1, 0.82);
      draw(cyan, x, y, d);
      if (p < 13) draw(white, x, y-1, Math.max(2,d-4));
      if (p === 3 || p === 12) draw(drop, x, y + (6 + t * 11) * Math.sin(i), 4);
    }
  }
}
await sharp(pixels, {raw: {width,height,channels:4}}).png({palette:true})
  .toFile("public/assets/tiles/radius-stream.png");

import { systems, venues } from "./layout";
import { decks } from "./footsteps";
import { shrubBeds } from "./trees";

// Use the same street, driveway, footpaths and lawn as the home maps. Render
// once in world coordinates so the camera can scroll across a continuous site.
export function grounds(
  id: number,
  art: HTMLImageElement,
  scenery: HTMLImageElement,
  residential: HTMLImageElement,
  garden: HTMLImageElement,
  landscaping: HTMLImageElement,
) {
  const { width: w, height: h, greens } = venues[id];
  const plan = systems[5 + id];
  const map = document.createElement("canvas");
  map.width = w;
  map.height = h;
  const c = map.getContext("2d")!;
  c.imageSmoothingEnabled = false;
  const home = document.createElement("canvas");
  home.width = 1600;
  home.height = 900;
  home.getContext("2d")!.drawImage(residential, 0, 0, 1600, 900);
  // Keep the original orientation of every painted texture.
  const details = document.createElement("canvas");
  details.width = 1600;
  details.height = 900;
  details.getContext("2d")!.drawImage(garden, 0, 0, 1600, 900);
  function texture(
    sheet: HTMLCanvasElement,
    x: number,
    y: number,
    b: number,
    d: number,
  ) {
    const tile = document.createElement("canvas");
    tile.width = b;
    tile.height = d;
    tile.getContext("2d")!.drawImage(sheet, x, y, b, d, 0, 0, b, d);
    return c.createPattern(tile, "repeat")!;
  }
  const turf = texture(home, 880, 395, 315, 239);
  const gravel = texture(home, 61, 389, 326, 100);
  const wood = texture(details, 898, 500, 248, 140);
  const grass = texture(home, 493, 395, 235, 239);
  c.fillStyle = grass;
  c.fillRect(0, 0, w, h);
  c.fillStyle = "rgba(32,81,29,.23)";
  c.fillRect(0, 0, w, h);
  // Each site has a different approach and circulation route.
  const walks = [
    // Diner door to patio, both lawns, drive-through and public sidewalk.
    "M800 300 V975 M1060 710 H1480 M2588 300 V510 M2540 1090 H2740 M1432 1300 V1480 Q1432 1625 1570 1625 H2590 Q2670 1625 2790 1500 M2290 1625 V1970",
    // Lobby and bike racks meet in a Y above the courtyard.
    "M800 300 V575 M800 575 H1550 L2025 945 L2500 547 H3100 V300 M2025 945 V1200 M2025 945 H2690 L3420 1640 V2200 M1530 1530 L900 2175",
    // Reception and east entrance share one straight, formal crosswalk.
    "M800 300 V705 M800 502 H2860 V300 M2860 502 H3060 V750 M1925 1240 V2070 M1160 1540 H2690",
    // Garden walk winds from the porch to the rose arch and out to the curb.
    "M800 300 C920 695 1650 430 1920 680 S2350 915 2560 300 M1920 680 C1050 1090 1620 1710 760 2030 M2400 1660 Q3110 1260 3410 2000 M1060 500 Q940 610 840 845 M2180 795 L2710 780",
    // The picnic loop links the lodge, picnic pad, field and sidewalk.
    "M800 300 Q825 790 1400 630 T2900 485 Q3350 615 3520 300 M1130 670 V950 M1370 1220 Q1890 1950 2590 1840 T2800 2420 M3200 1230 Q3940 815 3990 300 M1370 1800 H2040 M2800 1020 L3030 1270",
  ];
  const lawns = plan.edges.map((ring, f) => {
    const [shape] = greens[f];
    const p = new Path2D();
    const curved = shape === "oval" || shape === "round" || shape === "kite";
    if (curved) {
      // Interpolate through the sprinkler locations, including the final seam.
      p.moveTo(...ring[0]);
      for (let j = 0; j < ring.length; j++) {
        const prev = ring[(j + ring.length - 1) % ring.length],
          a = ring[j],
          b = ring[(j + 1) % ring.length],
          next = ring[(j + 2) % ring.length];
        p.bezierCurveTo(
          a[0] + (b[0] - prev[0]) / 6,
          a[1] + (b[1] - prev[1]) / 6,
          b[0] - (next[0] - a[0]) / 6,
          b[1] - (next[1] - a[1]) / 6,
          ...b,
        );
      }
    } else {
      p.moveTo(...ring[0]);
      for (const pt of ring.slice(1)) p.lineTo(...pt);
    }
    p.closePath();
    return p;
  });
  // Stroke the entire network at once so junctions have uninterrupted gravel.
  const network = new Path2D(walks[id]);
  for (const p of lawns) network.addPath(p);
  network.moveTo(-95, 438);
  network.lineTo(360, 438);
  // Route around the main shutoff, then join the actual entrance walk.
  network.bezierCurveTo(448, 438, 426, 564, 556, 564);
  network.lineTo([800, 800, 800, 945, 895][id], 564);
  function path(p: Path2D, width: number, material: CanvasPattern) {
    c.lineJoin = "round";
    c.lineCap = "round";
    c.strokeStyle = "#513120ab";
    c.lineWidth = width + 12;
    c.stroke(p);
    c.strokeStyle = "#fbe4ad";
    c.lineWidth = width + 5;
    c.stroke(p);
    c.strokeStyle = material;
    c.lineWidth = width;
    c.stroke(p);
  }
  const walkWidth = [110, 128, 108, 86, 108][id];
  path(network, walkWidth, gravel);
  // Plank patio at the diner, terrace at Sterling and picnic deck at the park.
  const [tx, ty, tw, th] = decks[id];
  if (tw) {
    const deck = new Path2D();
    deck.roundRect(tx, ty, tw, th, 14);
    path(deck, 18, wood);
    c.fillStyle = wood;
    c.fill(deck);
    const cutout = new Path2D(
      "M173 86 L254 49 V44 H262 V49 L348 85 V94 L319 99 L262 102 V133 L279 126 L293 137 L289 151 H321 L326 142 H348 L342 177 L346 198 H337 L332 183 H318 V197 H305 L299 178 L299 165 H291 L294 195 H240 L236 181 H221 L218 198 H211 V182 H204 L201 198 H195 L199 175 L193 142 H215 L220 151 H254 V102 L183 98 Z M222 161 H240 V171 H222 Z M303 161 H318 V171 H303 Z",
    );
    for (const [index, offset] of [0.23, 0.77].entries()) {
      c.save();
      c.translate(tx + tw * offset, ty + th * 0.65);
      if (id === 4) {
        c.fillStyle = "rgba(48,25,23,.32)";
        c.beginPath();
        c.ellipse(0, 0, 145, 34, 0, 0, 2 * Math.PI);
        c.fill();
        c.drawImage(landscaping, 598, 753, 642, 426, -150, -188, 300, 199);
        c.restore();
        continue;
      }
      c.scale(index ? -1.3 : 1.3, 1.3);
      c.translate(-260, -198);
      c.clip(cutout, "evenodd");
      c.drawImage(scenery, 0, -688, 1600, 1600);
      c.restore();
    }
  }
  for (const [f, p] of lawns.entries()) {
    c.save();
    c.clip(p);
    c.fillStyle = turf;
    c.fillRect(0, 0, w, h);
    // Rotate just the faint mowing bands. All plant sprites stay upright.
    const [, cx, cy, pitch, rotation] = greens[f];
    c.translate(cx, cy);
    c.rotate(((rotation + [0, 34, 0, 18, 0][id]) * Math.PI) / 180);
    c.fillStyle = "rgba(39,99,22,0.085)";
    for (let t = -6; t < 6; t++)
      c.fillRect(-1200, (t * pitch) / 2, 2400, pitch / 4);
    c.restore();
  }
  // Join whole sidewalk slabs and road markings at their own repeat points.
  // The driveway has already been joined to the footpaths above.
  c.drawImage(home, 0, 0, 230, 334, 0, 0, 230, 334);
  function streetBand(sx: number, sy: number, span: number, height: number) {
    const count = Math.round(w / span);
    for (let i = 0; i < count; i++) {
      const x = Math.round((i * w) / count);
      c.drawImage(
        home,
        sx,
        sy,
        span,
        height,
        x,
        h - 900 + sy,
        Math.round(((i + 1) * w) / count) - x,
        height,
      );
    }
  }
  streetBand(274, 732, 733, 65);
  streetBand(334, 797, 668, 103);

  // Set the main entrance on the stepping stones. Leave room for trees
  // and a fence between it and the venue's second building or garden.
  const wing = [1590, 1750, 1540, 1670, 1840][id];
  const west = w - wing;
  const gap = west - 1370;
  const trees = Math.ceil(gap / 425);
  for (let i = 0; i < trees; i++) {
    const x = 1370 + Math.round((i * gap) / trees);
    const end = 1370 + Math.round(((i + 1) * gap) / trees);
    const mid = Math.round((end + x) / 2);
    c.drawImage(home, 63, 0, 210, 303, x, 0, mid - x, 330);
    c.drawImage(home, 1324, 0, 212, 303, mid, 0, end - mid, 330);
  }
  const cuts = [0, 255, 502, 753, 1000, 1254];
  function building(
    sheet: HTMLImageElement,
    top: number,
    bottom: number,
    x: number,
    width: number,
    height: number,
  ) {
    // Feather only the contact shadows where the painted base meets grass.
    const layer = document.createElement("canvas");
    layer.width = width;
    layer.height = height;
    const ctx = layer.getContext("2d")!;
    ctx.drawImage(
      sheet,
      0,
      top + 3,
      sheet.width,
      bottom - top - 6,
      0,
      0,
      width,
      height,
    );
    ctx.globalCompositeOperation = "destination-in";
    const shade = ctx.createLinearGradient(0, height - 10, 0, height);
    shade.addColorStop(0, "black");
    shade.addColorStop(1, "transparent");
    ctx.fillStyle = shade;
    ctx.fillRect(0, 0, width, height);
    c.drawImage(layer, x, 0);
  }
  building(art, cuts[id], cuts[id + 1], 230, 1140, 338);
  const band = scenery.height / 5;
  building(
    scenery,
    Math.round(id * band),
    Math.round((id + 1) * band),
    west,
    wing,
    340,
  );
  // Trace the hydrangeas at the residential porch, including the mulch
  // and contact shadow. Keep these planted outside the three head grids.
  const shrubs = new Path2D(
    "M33 98 L46 76 64 62 80 64 94 54 108 57 114 50 129 50 134 60 146 55 155 58 163 74 176 73 186 84 196 85 191 97 199 104 183 110 186 124 179 137 158 143 105 145 62 134 38 120 Z",
  );
  const planted: [number, number, number, number][] = [];
  shrubBeds.set(map, planted);
  function plant(x: number, y: number, scale: number) {
    // Check the full bed, including the outside leaves, against every path.
    const extent = Math.abs(scale);
    const dx = 86 * extent,
      dy = 98 * extent;
    if (
      plan.boxes.some(
        ({ at: [a, b] }) =>
          Math.abs(a - x) < dx + 46 && b > y - dy - 26 && b < y + 36,
      ) ||
      plan.heads.some(
        (h) => Math.abs(h.x - x) < dx + 16 && h.y > y - dy - 8 && h.y < y + 24,
      )
    )
      return;
    if (
      (Math.abs(plan.main[0] - x) < dx + 40 &&
        plan.main[1] > y - dy - 44 &&
        plan.main[1] < y + 26) ||
      y >= h - 170 ||
      (tw &&
        x + dx >= tx - 12 &&
        x - dx <= tx + tw + 12 &&
        y >= ty - 12 &&
        y - dy <= ty + th + 12)
    )
      return;
    // Expand the exclusion stroke by the half-diagonal of a sample
    // cell. This covers curved edges with far fewer path queries.
    c.lineWidth = walkWidth + 48;
    for (let a = -dx; a <= dx + 18; a += 18)
      for (let b = -dy; b <= 18; b += 18) {
        if (c.isPointInStroke(network, x + a, y + b)) return;
      }
    c.save();
    planted.push([x - dx - 12, y - dy - 12, x + dx + 12, y + 12]);
    c.translate(x, y);
    c.scale(scale, Math.abs(scale));
    c.translate(-115, -145);
    c.clip(shrubs);
    c.drawImage(home, 325, 180, 205, 150, 0, 0, 205, 150);
    c.restore();
  }
  plant(666, 376, -0.93);
  plant(919, 365, 0.78);
  const beds = [
    [
      [225, 754],
      [1460, 1810],
      [1960, 377],
      [3340, 410],
      [2760, 1790],
    ],
    [
      [245, 1660],
      [825, 1850],
      [2030, 660],
      [2970, 1820],
      [3850, 1490],
    ],
    [
      [250, 620],
      [1210, 397],
      [2635, 397],
      [3560, 530],
      [1450, 1910],
      [2380, 1910],
    ],
    [
      [280, 700],
      [720, 1730],
      [1350, 422],
      [1990, 480],
      [2770, 1740],
      [3440, 1710],
    ],
    [
      [310, 650],
      [1940, 1590],
      [3200, 680],
      [4030, 550],
      [4160, 2270],
    ],
  ];
  for (const [x, y] of beds[id]) {
    plant(x - 82, y, -1);
    plant(x + 64, y + 29, 1.1);
    plant(x - 26, y + 80, 0.85);
  }
  return map;
}

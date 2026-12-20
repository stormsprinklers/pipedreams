// Source-specific matte removal at decode time. Never key white globally:
// a boot highlight, eye or badge inside a dark outline must stay opaque.
export function clearMatte(
  { width: w, height: h, data: d }: ImageData,
  kind: "paper" | "cyan",
) {
  const paper = kind === "paper";
  const edge = new Uint8Array(w * h);
  // Flood from the sheet perimeter. White details behind an ink outline
  // (especially eyes and shirt patches) aren't part of the paper.
  const queue = new Uint32Array(w * h);
  let end = 0;
  const visit = (p: number) => {
    if (edge[p]) return;
    const i = p * 4;
    if (d[i + 3] >= 25) {
      const r = d[i],
        g = d[i + 1],
        b = d[i + 2],
        floor = Math.min(r, g, b);
      const matte = paper
        ? floor >= 220
        : (g > r * 1.55 && g > 150 && b > 105) ||
          (floor > 210 && Math.max(r, g, b) - floor < 30);
      if (!matte) return;
    }
    edge[p] = 1;
    queue[end++] = p;
  };
  for (let x = 0; x < w; x++) {
    visit(x);
    visit((h - 1) * w + x);
  }
  for (let y = 0; y < h; y++) {
    visit(y * w);
    visit(y * w + w - 1);
  }
  // Already-transparent sheets can have clear holes between the arms
  // and body. Clear connected matte pixels around those holes as well.
  if (!paper)
    for (let p = 0; p < edge.length; p++) if (d[p * 4 + 3] < 25) visit(p);
  for (let n = 0; n < end; n++) {
    const p = queue[n];
    if (p % w) visit(p - 1);
    if (p % w !== w - 1) visit(p + 1);
    if (p >= w) visit(p - w);
    if (p + w < w * h) visit(p + w);
    // Paper can show through a one-pixel diagonal at a bent elbow.
    // Use the same eight neighbors as the contour pass below.
    if (paper && p >= w && p + w < w * h && p % w && p % w !== w - 1) {
      visit(p - w - 1);
      visit(p - w + 1);
      visit(p + w - 1);
      visit(p + w + 1);
    }
  }
  if (!paper) {
    for (let n = 0; n < end; n++) d[queue[n] * 4 + 3] = 0;
    return;
  }
  for (let y = 0; y < h; y++)
    for (let x = 0; x < w; x++) {
      const p = y * w + x,
        i = p * 4;
      if (!d[i + 3]) continue;
      const outer =
        edge[p] ||
        x === 0 ||
        y === 0 ||
        x === w - 1 ||
        y === h - 1 ||
        edge[p - 1] ||
        edge[p + 1] ||
        edge[p - w] ||
        edge[p + w] ||
        edge[p - w - 1] ||
        edge[p - w + 1] ||
        edge[p + w - 1] ||
        edge[p + w + 1];
      if (!outer) continue;
      const r = d[i],
        g = d[i + 1],
        b = d[i + 2],
        floor = Math.min(r, g, b);
      if (floor >= 220) d[i + 3] = 0;
      else if (floor > 60 && Math.max(r, g, b) - floor < 42) {
        // The antialiased contour is dark ink blended over white paper.
        const alpha = (255 - floor) / 218;
        for (let j = 0; j < 3; j++)
          d[i + j] = (d[i + j] - 255 * (1 - alpha)) / alpha;
        d[i + 3] *= alpha;
      }
    }
}

export function cutout(src: HTMLImageElement, kind: "paper" | "cyan") {
  const canvas = document.createElement("canvas");
  canvas.width = src.naturalWidth;
  canvas.height = src.naturalHeight;
  const c = canvas.getContext("2d")!;
  c.drawImage(src, 0, 0);
  const pixels = c.getImageData(0, 0, canvas.width, canvas.height);
  clearMatte(pixels, kind);
  c.putImageData(pixels, 0, 0);
  return canvas;
}

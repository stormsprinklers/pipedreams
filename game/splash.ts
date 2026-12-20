// Source rectangles share a world-space anchor at the foot of the valve.
export const splashFrames = [
  [0, 0, 343, 347, 273, 326],
  [361, 0, 340, 347, 619, 326],
  [730, 0, 330, 347, 978, 326],
  [1086, 0, 359, 347, 1336, 326],
  [0, 360, 345, 332, 267, 665],
  [354, 360, 343, 332, 635, 665],
  [701, 360, 361, 332, 1000, 665],
  [1066, 360, 382, 332, 1366, 665],
  [0, 705, 351, 375, 286, 1041],
  [359, 705, 353, 375, 643, 1041],
  [719, 705, 354, 375, 995, 1041],
  [1086, 705, 360, 375, 1350, 1041],
];
export const splashEnds = [
  175, 350, 595, 815, 950, 1080, 1215, 1440, 1630, 1860, 2140, 2520,
];
export const splashDuration = splashEnds[splashEnds.length - 1];
export function splashIndex(ms: number) {
  const frame = splashEnds.findIndex((end) => ms < end);
  return frame < 0 ? splashFrames.length - 1 : frame;
}

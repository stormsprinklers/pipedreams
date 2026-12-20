// One half-turn of projected streams. Mirror east/west only, so gravity
// always acts down the screen. Bearings include both vertical endpoints.
export const rotorSheet = {
  w: 168,
  h: 184,
  reach: 144,
  columns: 22,
  bearings: 121,
  phases: 4,
};
export function rotorCell(bearing: number, phase: number) {
  const { w, h, columns, bearings } = rotorSheet;
  const angle = Math.PI * (bearing / (bearings - 1) - 0.5);
  const index = bearing * rotorSheet.phases + phase;
  return {
    angle,
    sx: (index % columns) * w,
    sy: Math.floor(index / columns) * h,
    x: 12,
    y: 92 - Math.round(70 * Math.sin(angle)),
  };
}
export function rotorFrame(angle: number, ms: number, reach: number, drop = 0) {
  const dx = Math.cos(angle) * reach,
    dy = Math.sin(angle) * reach + drop;
  const direction = Math.atan2(dy, Math.abs(dx));
  const bearing = Math.round(
    (direction / Math.PI + 0.5) * (rotorSheet.bearings - 1),
  );
  const phase = Math.floor(ms / 95) % rotorSheet.phases;
  return {
    ...rotorCell(bearing, phase),
    flip: dx < 0 ? -1 : 1,
    scale: Math.hypot(dx, dy) / rotorSheet.reach,
  };
}

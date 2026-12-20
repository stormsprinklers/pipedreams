import { validLevel } from "./difficulty";
import { closing, initial, restore, type Save } from "./calls";

// Town exploration is archived. A suspended visit returns to base at the
// same hour without erasing discoveries or booking expired appointments.
export function resumeBusiness(s: Save): Save {
  if (!s.town.place) return s;
  const town = { ...s.town, place: "" as const };
  if (s.mode !== "schedule") return { ...s, town };
  const minute = Math.min(closing, Math.floor(Math.max(s.minute, town.minute)));
  const open = s.route
    .map((_, i) => i)
    .filter((i) => s.appointments[i] >= minute);
  return {
    ...s,
    town,
    minute,
    mode: minute >= closing ? "garage" : "schedule",
    route: open.map((i) => s.route[i]),
    appointments: open.map((i) => s.appointments[i]),
  };
}

// The original save stays at its original key. Opening the menu never writes it.
const original = "pipe-dreams-shifts-v2";
export const slots = [original, original + "-2", original + "-3"];
const preferenceKey = "pipe-dreams-settings";
export function preferences({ music, effects, speed }: Save) {
  return { music, effects, speed };
}
export function library(storage: Storage) {
  const games = slots.map((key, i) => {
    try {
      const current = storage.getItem(key);
      if (current) {
        const s = JSON.parse(current);
        if (!Number.isFinite(s.day) || !Array.isArray(s.inventory))
          return "damaged" as const;
        return resumeBusiness(
          restore({ ...s, chapter: s.chapter ?? "legacy" }),
        );
      }
      const legacy = i === 0 && storage.getItem("pipe-dreams-v1");
      if (!legacy) return null;
      const { cash, inventory, day, done } = JSON.parse(legacy);
      return restore({
        ...initial,
        chapter: "legacy",
        cash,
        inventory,
        day,
        completedJobs: Math.max(0, day - 1 + Number(done)),
      });
    } catch {
      return "damaged" as const;
    }
  });
  let latest = slots.indexOf(storage.getItem("pipe-dreams-active") ?? "");
  if (!games[latest] || games[latest] === "damaged")
    latest = games.findIndex((g) => g && g !== "damaged");
  const current = games[latest];
  let options = preferences(
    current && current !== "damaged" ? current : initial,
  );
  try {
    const saved = JSON.parse(storage.getItem(preferenceKey) ?? "null");
    if (
      saved &&
      [saved.music, saved.effects, saved.speed].every(
        (n) => Number.isFinite(n) && n >= 0 && n <= 100,
      )
    )
      options = preferences(saved);
  } catch {
    /* Keep the settings from the active game. */
  }
  const value = storage.getItem("pipe-dreams-new-level");
  return {
    games,
    latest,
    options: {
      ...options,
      difficulty: validLevel(value) ? value : initial.difficulty,
    },
  };
}
export function storeOptions(storage: Storage, s: Save) {
  storage.setItem(preferenceKey, JSON.stringify(preferences(s)));
}
export function writeGame(storage: Storage, slot: number, save: Save) {
  if (!slots[slot]) throw Error("Unknown save slot");
  storage.setItem(slots[slot], JSON.stringify(save));
  storage.setItem("pipe-dreams-active", slots[slot]);
}

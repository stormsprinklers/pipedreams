import { jobs, repairKind, testZone, type Save } from "./calls";
export * from "./layout";
export function flowing(s: Save, z: number) {
  if (!s.main) return false;
  // External bleed bypasses the solenoid and its station wiring.
  if (s.bleeds.includes(z)) return true;
  if (repairKind(s) === 29 && s.stage < 3 && (z === 1 || z === 2)) {
    // An unclamped station is disconnected. COM stays connected throughout.
    if (s.work.step <= 1) return s.zone === 3 - z;
    if (s.work.step === 2) return s.zone === 2 && z === 1;
    return s.work.step === 8 && s.zone === 1 && z === 1;
  }
  if (z === testZone(s) && s.stage < 3) {
    if (repairKind(s) === 4) return true;
    if ([3, 6, 25, 26, 28].includes(repairKind(s))) return false;
  }
  return s.zone === z;
}
export function blocked(s: Save) {
  const i = repairKind(s);
  if (s.stage === 3) return "";
  if (s.bleeds.length && (i !== 0 || s.bleeds.includes(testZone(s))))
    return "Close the open bleed screw at the valve box.";
  if (i === 0 && s.zone === testZone(s))
    return "Stop zone " + testZone(s) + " before repairing its pipe.";
  if (i === 0 || i === 5) return s.main ? "Close the main shutoff." : "";
  if (i === 4 && s.stage === 0 && s.zone)
    return "Switch off the controller to rule out a schedule issue.";
  if (jobs[i].isolate && s.stage >= 1 && s.main)
    return "Close the main shutoff. The controller alone cannot stop this flow.";
  if (i !== 1 && s.stage >= 1 && s.zone)
    return "Turn off the controller before opening the system.";
  return "";
}

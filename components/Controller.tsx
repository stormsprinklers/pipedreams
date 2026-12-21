import { useState, type PointerEvent } from "react";
import { FieldView } from "./FieldView";
import {
  clock,
  armTimer,
  current,
  testZone,
  winterization,
  nextPurge,
  repairKind,
  taskFor,
  defaultProgram,
  startTimes,
  timerTime,
  type Save,
} from "@/game/calls";
import {
  flowing,
  systems,
  site,
  budget,
  maxHeads,
  zoneBox,
} from "@/game/water";
import {
  flushWork,
  programStep,
  checkProgram,
  learning,
  operation,
  interlock,
} from "@/game/repairs";

const labels = [
  "Run",
  "Current time",
  "Start times",
  "Run times",
  "Water days",
  "Seasonal adjust",
  "Zone info",
  "Manual station",
  "System off",
];
const angles = [0, 52, 80, 105, 134, 226, 255, 280, 308];
const weekdays = ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"];

export function Controller({
  save,
  update,
  exit,
  resume,
  isolate,
  previewMode,
  initialStation,
}: {
  save: Save;
  update: (s: Save) => void;
  exit: () => void;
  resume: () => void;
  isolate: () => void;
  previewMode?: number;
  initialStation?: number;
}) {
  const property = site(current(save), save.coverageRound),
    zones = systems[property].zones;
  const program = save.programs[property] ?? defaultProgram;
  const assignment = programStep(save),
    winterizing = repairKind(save) === winterization;
  const [showHelp, reveal] = useState<boolean | null>(null);
  const hint = showHelp ?? learning(save);
  const [mode, select] = useState(previewMode ?? (save.enabled ? 0 : 8));
  const [slot, setSlot] = useState(0);
  const slope = repairKind(save) === 13;
  const times = startTimes(program);
  const [station, choose] = useState(
    save.zone || initialStation || testZone(save),
  );
  const [day, setDay] = useState((save.day - 1) % 7);
  const heads = zones[station - 1];
  const gpm = heads.reduce((sum, h) => sum + h.flow, 0);
  const duration = program.durations[station - 1] ?? 15;
  const minutes = Math.max(1, Math.round((duration * program.season) / 100));
  const running = save.zone > 0;
  const op = operation(save);
  function lesson() {
    const testing = save.stage === 3;
    if (!testing && save.greeted && !save.main && op?.gate === "main" && !interlock(save, op))
      return "Main closed. The timer can stay on. Resume the repair.";
    if (save.bleeds.length)
      return (
        "Bleed screw open · Z" +
        save.bleeds.join(", Z") +
        ". Close it at the valve box. System off only stops the timer."
      );
    if (!save.greeted) return instructions[mode];
    if (winterizing)
      return !save.work.values.connected || !nextPurge(save)
        ? "Select System off and leave the water closed."
        : save.zone === nextPurge(save)
          ? "Station open. Resume winterization."
          : "Manual station · Select Z" +
            nextPurge(save) +
            " with ◀ ▶ and press GO.";
    if (assignment) {
      if (running) return "Select System off before programming.";
      if (checkProgram(save) !== save)
        return "Setting matches. Press Check setting.";
      return assignment.hint + " Use + / −.";
    }
    if (save.done || (taskFor(save) && !save.located))
      return instructions[mode];
    if (
      !testing &&
      repairKind(save) === 29 &&
      save.work.step > 0 &&
      save.enabled
    )
      return "Select System off to disable the timer.";
    if (!testing && [0, 5].includes(repairKind(save))) {
      if (repairKind(save) === 0 && save.zone === testZone(save))
        return "Select System off to stop zone " + testZone(save) + ".";
      return save.main
        ? "Close the main shutoff. The dial can stay on RUN."
        : "Water isolated. You can resume the repair.";
    }
    if (save.work.values.dirty)
      return !save.main
        ? "Open the main to flush the riser."
        : save.work.values.flushed
          ? "Select System off to finish flushing."
          : "Run zone " +
            testZone(save) +
            " on Manual station to flush out the dirt.";
    const run = testing ? !save.tested : op?.gate === "live";
    if ((run || op?.gate === "supply") && !save.main)
      return "Open Main valve and restore the supply.";
    if (!testing && op?.gate === "main" && save.main)
      return "Use Main valve to isolate the water.";
    if (run && save.zone !== testZone(save))
      return mode === 7
        ? "Select Z" + testZone(save) + " with ◀ ▶ and press GO."
        : "Select Manual station to test zone " + testZone(save) + ".";
    if (running && !run && (testing || op?.gate !== "free"))
      return testing
        ? "Stop the test with System off, then return to RUN."
        : "Select System off to stop the station.";
    if (testing && save.tested && !save.enabled)
      return "Turn the dial back to RUN to restore scheduled watering.";
    if (testing || (op && !interlock(save, op)))
      return (
        (run ? "Station running. " : "Ready. ") +
        (save.stage ? "Press Resume repair." : "Press Inspect fault.")
      );
    return instructions[mode];
  }
  const actual = zones
    .map((_, i) => (flowing(save, i + 1) ? i + 1 : 0))
    .filter(Boolean);
  const status = !save.main
    ? "Main closed"
    : actual.length
      ? "Flow Z" + actual.join("+")
      : running
        ? "No flow"
        : "Idle";
  function turn(i: number) {
    select(i);
    if (winterizing && save.stage === 3) return;
    if (i === 8)
      update({
        ...save,
        work: flushWork(save, 0),
        zone: 0,
        until: 0,
        automatic: false,
        enabled: false,
      });
    else if (i === 0) update(armTimer(save));
  }
  function manual() {
    select(0);
    update({
      ...save,
      enabled: true,
      zone: station,
      work: flushWork(save, station),
      automatic: false,
      until: save.minute + minutes,
      tested:
        save.tested ||
        (save.stage === 3 && station === testZone(save) && save.main),
    });
  }
  function adjust(n: number) {
    const p = {
      ...program,
      durations: zones.map((_, i) => program.durations[i] ?? 15),
      days: program.days.slice(),
    };
    if (mode === 2 && slope) {
      const start = times[slot];
      const prior = times[slot - 1] ?? -1;
      const first = prior < 0 ? 15 : Math.min(715, prior + 5);
      const updated = times.slice();
      updated[slot] =
        start < 0
          ? n > 0
            ? first
            : -1
          : start + n * 5 <= 0
            ? -1
            : Math.min(715, start + n * 5);
      p.start = updated[0];
      p.repeats = updated.slice(1);
      delete p.soak;
    } else if (mode === 2)
      p.start = Math.min(
        705,
        Math.max(-15, p.start < 0 ? (n > 0 ? 15 : -15) : p.start + n * 15),
      );
    else if (mode === 4) p.days[day] = n > 0;
    else if (mode === 5)
      p.season = Math.min(150, Math.max(10, p.season + 10 * n));
    else {
      const step = n > 0 ? Math.floor(duration / 5) : Math.ceil(duration / 5);
      p.durations[station - 1] = Math.max(1, Math.min(90, (step + n) * 5));
    }
    update({ ...save, programs: { ...save.programs, [property]: p } });
  }
  function arrow(n: number) {
    if (mode === 2 && slope) setSlot((slot + n + 3) % 3);
    else if (mode === 4) setDay((day + n + 7) % 7);
    else {
      if (![3, 6, 7].includes(mode)) turn(7);
      choose(((station - 1 + n + zones.length) % zones.length) + 1);
    }
  }
  function rotate(e: PointerEvent<HTMLButtonElement>) {
    const r = e.currentTarget.getBoundingClientRect();
    const x = e.clientX - r.left - r.width / 2,
      y = e.clientY - r.top - r.height / 2;
    if (Math.hypot(x, y) < r.width * 0.13) return;
    const a = ((Math.atan2(x, -y) * 180) / Math.PI + 360) % 360;
    const diff = angles.map((v) =>
      Math.min(Math.abs(v - a), 360 - Math.abs(v - a)),
    );
    const next = diff.indexOf(Math.min(...diff));
    if (next !== mode) turn(next);
  }
  const display = [
    running
      ? "Z" +
        save.zone +
        "  " +
        (save.until ? Math.max(0, save.until - save.minute) + "m" : "ON")
      : clock(save.minute),
    clock(save.minute),
    timerTime(times[slope ? slot : 0]),
    "Z" + station + "  " + duration + "m",
    weekdays[day] + " " + (program.days[day] ? "ON" : "OFF"),
    program.season + "%",
    gpm + " GPM",
    "Z" + station + "  " + minutes + "m",
    "OFF",
  ];
  const instructions = [
    running
      ? "Turn to System off to stop watering."
      : "RUN waits for a scheduled start. For a test, select Manual station and press GO.",
    "Controller follows the game clock. One second is one minute.",
    slope
      ? "Select a start with ◀ ▶. Adjust in five-minute steps with + / −."
      : "Use + / − to set a daily cycle in 15 min steps, starting at 8:15 AM.",
    "Choose a station with ◀ ▶. Adjust its run time with + / −.",
    "Choose a weekday with ◀ ▶. Press + to water or − to skip.",
    "Adjust all run times by 10% per press.",
    "Use ◀ ▶ to check each zone. Limit " +
      maxHeads +
      " heads and " +
      budget +
      " GPM.",
    "◀ ▶ selects a station. + / − sets time. Press GO to start.",
    actual.length
      ? "Water still flowing! Check the main shutoff."
      : "All stations stopped. Turn to Manual station to run a test.",
  ];
  return (
    <section
      className="console"
      role="dialog"
      aria-label="Irrigation controller"
      aria-modal="true"
      onClick={(e) => e.stopPropagation()}
    >
      {assignment && (
        <FieldView
          s={save}
          program={{
            start: program.start,
            minutes: program.durations[testZone(save) - 1] ?? 15,
            starts: times.filter((t) => t >= 0).length,
          }}
        />
      )}
      <div className="housing">
        <div className="consoleTop">
          <div className="lcd" aria-live="polite">
            <small>
              {weekdays[(save.day - 1) % 7]} ·{" "}
              {mode === 2 && slope
                ? "Start " + (slot + 1) + " / 3"
                : labels[mode]}
            </small>
            <strong>{display[mode]}</strong>
            <small>
              {status} · {zones.length} zones
            </small>
          </div>
          <div className="keypad">
            <button aria-label="Previous" onClick={() => arrow(-1)}>
              ◀
            </button>
            <button
              aria-label="Increase"
              disabled={![2, 3, 4, 5, 7].includes(mode)}
              onClick={() => adjust(1)}
            >
              +
            </button>
            <button aria-label="Next" onClick={() => arrow(1)}>
              ▶
            </button>
            <button
              aria-label="Decrease"
              disabled={![2, 3, 4, 5, 7].includes(mode)}
              onClick={() => adjust(-1)}
            >
              −
            </button>
            <button
              className="go"
              disabled={
                mode !== 7 ||
                (winterizing &&
                  (!save.work.values.connected || !nextPurge(save)))
              }
              onClick={manual}
            >
              GO
            </button>
            <b>PD · CORE</b>
          </div>
        </div>
        <div className="plate">
          {labels.map((label, i) => (
            <button
              key={label}
              className={"dialLabel d" + i}
              onClick={() => turn(i)}
              aria-pressed={mode === i}
            >
              {label}
            </button>
          ))}
          <button
            className="dial"
            aria-label="Turn selector"
            onPointerDown={(e) => {
              e.currentTarget.setPointerCapture(e.pointerId);
              rotate(e);
            }}
            onPointerMove={(e) => {
              if (e.currentTarget.hasPointerCapture(e.pointerId)) rotate(e);
            }}
            onClick={(e) => {
              if (!e.detail) turn((mode + 1) % 9);
            }}
            onKeyDown={(e) => {
              if (e.key === "ArrowRight" || e.key === "ArrowLeft") {
                e.preventDefault();
                turn((mode + (e.key === "ArrowRight" ? 1 : 8)) % 9);
              }
            }}
          >
            <span style={{ transform: "rotate(" + angles[mode] + "deg)" }} />
          </button>
        </div>
        <div className="insideCover">
          <b>
            Station {station} / {zones.length} · Box{" "}
            {zoneBox(property, station).number} · {heads.length} heads ·{" "}
            {Number(gpm.toFixed(2))} GPM
          </b>
          {slope && mode === 2 && (
            <div className="startSlots">
              {times.map((time, i) => (
                <button
                  key={i}
                  onClick={() => setSlot(i)}
                  aria-pressed={slot === i}
                >
                  #{i + 1} {timerTime(time)}
                </button>
              ))}
            </div>
          )}
          <p>
            {taskFor(save) && `Repair Z${testZone(save)} · `}
            {hint
              ? lesson()
              : assignment
                ? assignment.key === "cycle"
                  ? "Station 1 · 15 min over 3 cycles"
                  : assignment.key === "starts"
                    ? "Three 5 min runs · 20 min minimum between runs · 60 min total window"
                    : assignment.key === "start"
                      ? "Morning window · 8:15 AM"
                      : assignment.goal === 20
                        ? "Station 1 · Matched nozzles · 20 min"
                        : "Station 1 · 15 min"
                : running
                  ? "Running station " + save.zone
                  : "No station running"}
          </p>
          <div>
            <button onClick={() => reveal(!hint)}>
              {hint ? "Hide hint" : "Hint"}
            </button>
            <button onClick={isolate}>Main valve</button>
            {save.greeted && !save.done && (!taskFor(save) || save.located) && (
              <button
                onClick={resume}
                disabled={!!assignment && checkProgram(save) === save}
              >
                {winterizing
                  ? "Winterization"
                  : assignment
                    ? "Check setting"
                    : save.stage
                      ? "Resume repair"
                      : "Inspect fault"}
              </button>
            )}
            <button onClick={exit}>View yard</button>
          </div>
        </div>
      </div>
    </section>
  );
}

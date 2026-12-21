import { TravelIcons } from "./Travel";
import { PipePull, PipeArt } from "./PipePull";
import { cue } from "./AudioScene";
import {
  useRef,
  useState,
  useEffect,
  useEffectEvent,
  type PointerEvent,
} from "react";
import {
  activeJob,
  clock,
  goods,
  missing,
  repairKind,
  requirements,
  current,
  testZone,
  stationOpen,
  type Save,
} from "@/game/calls";
import {
  programStep,
  canWork,
  isRotor,
  headTravel,
  liftedStem,
  grit,
  gritPosition,
  liftTime,
  stripDepth,
  stripBand,
  releaseRepair,
  stemY,
  sweepAngle,
  rotorWindow,
  cleanliness,
  unsealing,
  checkPattern,
  commit,
  dist,
  exposure,
  interlock,
  learning,
  repairs,
  operation,
  meterReading,
  regulatorAnchor,
  meterBand,
  meterLevel,
  replacingHead,
  stableSignal,
  snapPipe,
  targetPattern,
  trace,
  type Point,
  type Stroke,
  type Values,
} from "@/game/repairs";
import { DrainScene, RepairArt } from "./RepairArt";
import { FieldView } from "./FieldView";
import { ScrollRail } from "./Field";
import { PartIcon } from "./PartIcon";

export function Workbench({
  save: s,
  pauseMs = 0,
  previewTension,
  update,
  open,
  tone,
}: {
  previewTension?: number;
  pauseMs?: number;
  save: Save;
  update: (s: Save) => void;
  open: (
    p:
      | ""
      | "Main shutoff"
      | "Controller"
      | "Supply House"
      | "Garage trip"
      | "Clock out",
  ) => void;
  tone: (good?: boolean) => void;
}) {
  const path = useRef<Stroke>([]);
  const lastScoop = useRef(0);
  const [signal, measure] = useState(0);
  const [missedSignal, markMiss] = useState<number | null>(null);
  const [preview, show] = useState<{ v: Values; p: Point; cleared?: boolean } | null>(null);
  const [lastScrew, setLastScrew] = useState<Values | null>(null);
  const [feedback, tell] = useState("");
  const [fracture, setFracture] = useState(false);
  const first = learning(s);
  const [hint, reveal] = useState(first);
  const op = operation(s),
    kind = repairKind(s),
    i = s.work.step;
  const values = lastScrew ?? preview?.v ?? s.work.values;
  const wire = stripBand(s);
  const rotor = isRotor(s) && kind === 1;
  const pattern = op.type === "pattern" ? targetPattern(s) : null;
  const range =
    rotor && pattern ? rotorWindow(pattern.degrees, s.difficulty) : null;
  const needed = missing(s),
    short = canWork(s, op),
    lock = interlock(s, op);
  const ready = !lock && !short;
  const [shot, setShot] = useState<ReturnType<typeof trace> | null>(null);
  const movingHead = replacingHead(s) && op.type === "drag";
  const draining = kind === 14 && !i && !values.drainSeen && !values.p0;
  const endDrain = useEffectEvent(() => {
    update({ ...s, work: { ...s.work, values: { ...s.work.values, drainSeen: 1 } } });
  });
  useEffect(() => {
    if (!draining) return;
    const id = window.setTimeout(endDrain, 4000);
    return () => window.clearTimeout(id);
  }, [draining]);
  const timed =
    (rotor && ready && !shot) ||
    (op.type === "stem" && !!values.raised) ||
    ((movingHead || op.type === "strip") && !!preview);
  const [frame, animate] = useState(0);
  const rotorStart = useRef<number | null>(null);
  useEffect(() => {
    if (!timed) return;
    let id = 0,
      last = -Infinity;
    const run = (now: number) => {
      const t = now - pauseMs;
      if (t - last >= 15) {
        rotorStart.current ??= t;
        animate(rotor ? t - rotorStart.current : t);
        last = t;
        if (op.type === "stem" && stemY(s.work.values, t) >= 238) return;
      }
      id = requestAnimationFrame(run);
    };
    id = requestAnimationFrame(run);
    return () => cancelAnimationFrame(id);
  }, [timed, op.type, s.work.values, rotor, pauseMs]);
  const [startTime, startHold] = useState(0);
  const liftElapsed = Math.max(0, frame - startTime);
  const v: Values = {
    ...values,
    signal,
    // Let the body catch up when the player reaches the top early.
    travel:
      movingHead && i === 1
        ? Math.min(values.travel || 0, liftElapsed / (liftTime * 0.9))
        : values.travel || 0,
    sweep: sweepAngle(frame, s.difficulty),
    sweepMs: frame,
    stem: stemY(values, frame || values.raised || 0),
    depth: preview ? stripDepth(liftElapsed) : missedSignal ?? 0,
  };
  const blast = s.main && !!s.work.values.blast;
  const dirty = !!s.work.values.dirty;
  const inRange = range && v.sweep >= range.low && v.sweep <= range.high;
  const comparing = kind === 31 && op.type === "probe";
  const timer =
    kind === 0
      ? s.zone === testZone(s)
      : kind === 29 && i > 0 && (s.enabled || s.zone !== 0);
  const cadence = op.type === "pulse";
  const measuring =
    op.type === "probe" &&
    [
      "Multimeter",
      "Pressure gauge",
      "Flow audit",
      "Differential test",
      "Certified retest",
    ].includes(op.label);
  const holding = !!preview && measuring;
  const signalBand = meterBand(s);
  const steady = holding && stableSignal(signal, signalBand);
  useEffect(() => {
    if (!holding) return;
    let id: number;
    const tick = (now: number) => {
      measure(meterLevel(Math.max(0, now - pauseMs - startTime), signalBand.rise));
      id = requestAnimationFrame(tick);
    };
    id = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(id);
  }, [holding, startTime, pauseMs, signalBand.rise]);

  const target = testZone(s);
  const needWater = op.gate === "live" && !stationOpen(s, target);
  const changeMain =
    !timer &&
    ((op.gate === "main" && s.main) ||
      ((op.gate === "live" || op.gate === "supply") && !s.main));
  const condition =
    dirty || (s.bleeds.length && lock)
      ? lock
      : blast
        ? "Water spraying! Close the main shutoff."
        : lock &&
          (timer
            ? lock
            : changeMain
              ? s.main
                ? "The main line is still under pressure."
                : "The main supply is closed."
              : needWater
                ? "Zone " +
                  target +
                  " is off. This test needs the zone running."
                : "Zone " + s.zone + " is still running.");
  const job = activeJob(s);
  const status =
    "Main " +
    (s.main ? "open" : "closed") +
    " · " +
    (s.bleeds.length
      ? "Bleed open · Z" + s.bleeds.join(", Z")
      : s.zone
        ? "Zone " + s.zone + (s.main ? " running" : " · no flow")
        : s.enabled
          ? "Timer idle"
          : "Timer off");
  const spec =
    op.type === "tune"
      ? (
          {
            psi: kind === 24 ? "Tubing rating 25 PSI" : "Spray rating 30 PSI",
            split: "120 emitters × 2 GPH · Max imbalance 20 GPH",
            output: "Spare terminal 4",
            radius: "↶ Longer throw · ↷ Shorter throw",
          } as Record<string, string>
        )[op.key]
      : null;
  function add(e: PointerEvent<SVGSVGElement>) {
    const svg = e.currentTarget;
    const matrix = svg.getScreenCTM();
    if (!matrix) return;
    const a = new DOMPoint(e.clientX, e.clientY).matrixTransform(
      matrix.inverse(),
    );
    const p: Point = [a.x, a.y],
      from = path.current.at(-1);
    if (from) {
      if (
        op.type === "dig" &&
        dist(from, p) > 1 &&
        e.timeStamp - lastScoop.current > 310
      ) {
        cue("dig", 1 + Math.sin(e.timeStamp / 100) * 0.12);
        lastScoop.current = e.timeStamp;
      }
      const count = Math.min(150, Math.ceil(dist(from, p) / 5));
      for (let n = 1; n < count; n++)
        path.current.push([
          from[0] + ((p[0] - from[0]) * n) / count,
          from[1] + ((p[1] - from[1]) * n) / count,
        ]);
    }
    path.current.push(p);
    const travel = movingHead ? headTravel(path.current[0], p, i === 2) : 0;
    show({
      cleared: op.type === "clear" && trace(s, path.current).complete,
      v: movingHead
        ? { ...s.work.values, travel: Math.max(0, travel) }
        : measuring || op.type === "strip" || op.type === "stem" || op.type === "bolts" || op.type === "clear"
          ? s.work.values
          : trace(s, path.current).v,
      p: op.type === "clear"
        ? dist(path.current[0], grit) <= 36 ? gritPosition(path.current[0], p) : grit
        : op.type === "stem" && !values.raised
        ? [300, liftedStem(path.current)]
        : op.type === "drag" && (op.item === "Pressure regulator" || op.item === "Valve box")
        ? regulatorAnchor(op, path.current[0], p) ?? op.from
        : kind === 29 && op.type === "drag" && dist(path.current[0], op.from) > 44
          ? op.from
          : p,
    });
  }
  function finish(values: Values, advance: boolean, message = "") {
    const next = commit(s, values, advance);
    update(next);
    if (advance && op.type === "stem" && !programStep(next)) open("");
    tell(advance ? "" : message);
    if (advance) {
      if (!first) reveal(false);
      tone();
    }
  }
  // Judge the frame the player actually saw, then leave the setting
  // visible long enough to read before advancing or starting a new pass.
  function stopRotor() {
    if (!ready || !rotor || shot?.complete) return;
    if (shot) {
      rotorStart.current = null;
      animate(0);
      setShot(null);
      tell("");
      return;
    }
    const result = trace(s, [[300, 196]], frame);
    setShot(result);
    tell(result.complete ? "Arc set · " + v.sweep + "°" : result.msg);
    if (!result.complete) tone(false);
  }
  const saveArc = useEffectEvent(() => {
    if (shot?.complete && ready) finish(shot.v, true);
  });
  useEffect(() => {
    if (!shot?.complete) return;
    const timer = window.setTimeout(saveArc, 650);
    return () => window.clearTimeout(timer);
  }, [shot]);
  // Hold the bonnet in view while the fourth screw finishes its travel.
  const finishCover = useEffectEvent(() => {
    if (lastScrew && ready && op.type === "bolts") finish(lastScrew, true);
    setLastScrew(null);
  });
  useEffect(() => {
    if (!lastScrew) return;
    const timer = window.setTimeout(finishCover, 500);
    return () => window.clearTimeout(timer);
  }, [lastScrew]);
  function release(e: PointerEvent<SVGSVGElement>) {
    if (!path.current.length || !e.currentTarget.hasPointerCapture(e.pointerId))
      return;
    if (!ready) {
      path.current = [];
      show(null);
      tell(condition || "Equipment missing from truck.");
      return;
    }
    add(e);
    // Score the same frame that positioned the marker, even on slow devices.
    const result = measuring
      ? meterReading(s, path.current, signal)
      : releaseRepair(s, path.current, startTime, frame, e.timeStamp - pauseMs);
    path.current = [];
    show(null);
    if (op.type === "strip") markMiss(result?.complete ? null : v.depth);
    if (!result) {
      markMiss(signal);
      tell(signal < signalBand.low
        ? "Released in gray. Hold until the marker reaches green."
        : "Released in red. Try again on either green pass.");
      tone(false);
      return;
    }
    if (op.type === "bolts" && result.complete) {
      setLastScrew(result.v);
      return;
    }
    finish(
      result.v,
      result.complete,
      hint || comparing || measuring || kind <= 12 || kind === 14 ? result.msg : "",
    );
  }
  const gestures = {
    strip: "",
    mesh: "",
    stem: "",
    program: "Use the controller",
    dig: "Drag the shovel over the dirt",
    pattern: "Twist either control in a circle",
    probe: "Tap each labeled point, then tap the suspected fault again",
    turn: "Drag around the gold ring",
    tune: "Rotate the knob and release",
    drag: "Drag the part into place",
    wipe: "Scrub back and forth",
    cuts: "Draw two vertical cuts ↓",
    pulse: "",
    bolts: "",
    clear: "",
    test: "",
    lift: "Slide the head up or down",
    locate: "Drag to scan the ground",
  };
  function guidance() {
    if (dirty)
      return "Dirt fell into the open riser. Flush it before fitting the new sprinkler.";
    if (timer && kind === 29)
      return "Select System off before loosening either station screw.";
    if (timer)
      return (
        "Stop zone " +
        target +
        " with System off, then close the main shutoff valve."
      );
    if (lock) {
      if (changeMain)
        return (
          "Open Main valve and use the T-key to " +
          (s.main ? "shut off the supply." : "restore water.")
        );
      if (needWater)
        return (
          "Open Controller → Manual station. Select zone " +
          target +
          " with ◀ ▶, press GO, then return to the repair."
        );
      return "Open Controller and turn the dial to System off, then return to the repair.";
    }
    if (short)
      return (
        "This repair needs " +
        goods[needed].name +
        ". Check the garage or supply house."
      );
    if (rotor && pattern && range)
      return `Set a ${pattern.degrees}° arc. Tap the lawn when the stream reaches the green band (${range.low}°–${range.high}°). If you miss, tap again to restart.`;
    if (unsealing(s) && s.main)
      return "Close the main first to avoid a face full of water. " + op.hint;
    if (
      comparing ||
      op.type === "strip" ||
      op.type === "mesh" ||
      op.type === "stem"
    )
      return op.hint;
    if (
      cadence ||
      op.type === "test" ||
      op.type === "clear" ||
      op.type === "bolts"
    )
      return op.hint;
    if (pattern)
      return "Drag the blue dot to set the arc. Turn the center screw until the white spray edge reaches the dotted target. Both readings turn green when they match.";
    if (op.type === "probe") {
      if (measuring && op.nodes.length === 1)
        return op.hint + " Hold anywhere on the picture and release in green.";
      const measured = op.nodes.filter((_, n) => v["p" + i + "." + n]).length;
      const next = op.nodes.find((_, n) => !v["p" + i + "." + n]);
      const point = next ?? op.nodes[op.fault];
      return (
        op.hint +
        " " +
        (measured === op.nodes.length
          ? "Finish on "
          : measuring
            ? "Hold on "
            : "Tap ") +
        point[2] +
        "."
      );
    }
    if (op.type === "dig" && kind === 31)
      return "The short spray starts beside the tree. Drag the shovel through the soil on both sides of the root to uncover the pipe.";
    if (op.type === "cuts" && kind === 31)
      return "The root has pinched the pipe. Drag the cutters straight down through both marked bands.";
    if (
      op.type === "drag" &&
      (kind === 29 || op.item === "Spring test" || op.item === "Travel test")
    )
      return op.hint;
    if (movingHead)
      return i === 1
        ? op.hint
        : "Grab the new body on the left. Drag it right over the hole, then release when seated.";
    if (op.type === "turn" && replacingHead(s))
      return op.hint;
    if (kind === 12 || ((kind === 10 || kind === 11) && op.type !== "tune"))
      return op.hint;
    if (op.type === "turn")
      return (
        op.hint +
        " Turn the part " +
        (op.amount > 0 ? "clockwise" : "counterclockwise") +
        " to 100%."
      );
    return op.hint + " " + gestures[op.type] + ".";
  }
  if ((cadence && ready) || fracture)
    return (
      <PipePull
        pauseMs={pauseMs}
        difficulty={s.difficulty}
        root={kind === 31}
        title={job.title}
        hint={op.hint}
        guided={hint}
        controls={
          <div className="benchControls">
            <button onClick={() => open("Controller")}>Controller</button>
            <button onClick={() => open("Main shutoff")}>Main valve</button>
            <button onClick={() => open("Clock out")}>End day</button>
          </div>
        }
        preview={previewTension}
        onExit={() => open("")}
        onSnap={() => {
          setFracture(true);
          update(snapPipe(s));
        }}
        onFinish={(broken) => {
          if (broken) {
            setFracture(false);
            tell("Pipe snapped! Dig out both sides of the new break.");
            return;
          }
          finish({ ...s.work.values, seated: 1 }, true);
        }}
      />
    );
  return (
    <div className="shade bench">
      <figure className="wood">
        <div className="benchTop">
          <b>
            {isRotor(s) && kind !== 14
              ? kind === 1
                ? "Rotor coverage"
                : "Broken rotor"
              : job.title}
          </b>
          <span>
            {clock(s.minute)} · Z{testZone(s)} · ${s.cash}
          </span>
        </div>
        {op.type === "tune" && ![10,11,12].includes(kind) && <FieldView s={s} v={v} />}
        <svg
          className={hint ? "benchBoard guided" : "benchBoard"}
          viewBox="0 0 600 392"
          role="application"
          aria-label={job.title + " repair area"}
          stroke="#282337"
          strokeWidth={4}
          strokeLinejoin="round"
          onPointerDown={(e) => {
            if (!e.isPrimary || lastScrew || draining) return;
            if (!ready) {
              tell(condition || "Equipment missing from truck.");
              return;
            }
            if (rotor) {
              stopRotor();
              return;
            }
            startHold(e.timeStamp - pauseMs);
            cue(
              op.type === "dig"
                ? "dig"
                : op.type === "cuts"
                  ? "cut"
                  : op.type === "mesh" ||
                      op.type === "wipe" ||
                      op.type === "clear"
                    ? "scrub"
                    : op.type === "probe" ||
                        op.type === "locate" ||
                        op.type === "test"
                      ? "probe"
                      : op.type === "drag"
                        ? "click"
                        : "ratchet",
            );
            if (measuring || op.type === "strip") {
              markMiss(null);
              measure(0);
            }
            lastScoop.current = e.timeStamp;
            e.currentTarget.setPointerCapture(e.pointerId);
            path.current = [];
            tell("");
            add(e);
          }}
          onPointerMove={(e) => {
            if (
              path.current.length &&
              e.currentTarget.hasPointerCapture(e.pointerId)
            )
              add(e);
          }}
          onPointerUp={release}
          onLostPointerCapture={() => {
            path.current = [];
            show(null);
          }}
          onPointerCancel={() => {
            path.current = [];
            show(null);
          }}
        >
          {draining ? <DrainScene s={s} /> : cadence ? (
            <PipeArt root={kind === 31} progress={0} />
          ) : (
            <RepairArt s={s} v={v} p={preview?.p ?? null} hint={hint} />
          )}
        </svg>
        <figcaption>
          {measuring && ready && (
            <div className="signalMeter">
              {steady
                ? "Steady · Release now!"
                : op.nodes.length === 1
                  ? "Hold on picture · Release in green"
                  : "Hold contact · Release in green"}
              <div
                className="beatMeter"
                style={{
                  backgroundImage: `linear-gradient(to right, #84808c ${signalBand.low}%, #6db446 ${signalBand.low}% ${signalBand.high}%, #ad6248 ${signalBand.high}%)`,
                }}
              >
                <i style={{ left: (holding ? signal : missedSignal ?? 0) + "%" }} />
              </div>
            </div>
          )}
          {draining ? "Zone off · Water drains from the lowest head" : status}
        </figcaption>
      </figure>
      <article className="paper">
        <ScrollRail />
        <header>
          <h1>Field work</h1>
          <button aria-pressed={hint} onClick={() => reveal(!hint)}>
            {hint ? (first ? "Hide guide" : "Hide hint") : "Hint"}
          </button>
          <button onClick={() => open("")} aria-label="Close workbench">
            ×
          </button>
        </header>
        {hint && !draining && (
          <p className="repairHint" aria-live="polite">
            <b>
              {first ? "Walkthrough" : "Hint"} · {i + 1}/{repairs[kind].length}
            </b>
            <br />
            {guidance()}
          </p>
        )}
        {kind === 0 && (
          <div className="repairChecklist">
            {["Isolate water", "Excavate", "Cut pipe", "Seat coupling"].map(
              (label, n) => (
                <span
                  key={label}
                  aria-current={n === (!lock ? i + 1 : 0) ? "step" : undefined}
                >
                  {n < (!lock ? i + 1 : 0) ? "✓ " : n + 1 + ". "}
                  {label}
                </span>
              ),
            )}
          </div>
        )}
        {op.type === "dig" && [0, 5, 31].includes(kind) && (
          <progress
            aria-label="Excavation"
            value={exposure(v).flex}
            max={v.snaps ? 30 : 20}
          />
        )}
        {kind === 3 && i > 0 && <p>Meter · OL — open circuit</p>}
        <div role="status" className="fieldNote">
          {kind === 10 && i > 0 && <div><b>71 PSI recorded · Rated 30 PSI</b></div>}
          {draining ? "Watch the last sprinkler after shutoff." : short ? (
            <>
              <PartIcon name={goods[needed].icon} /> {goods[needed].name} ×
              {requirements(current(s))[needed]} needed · Garage ×
              {s.shelf[needed]}
            </>
          ) : (
            (dirty || blast ? condition : "") ||
            feedback ||
            (op.type === "cuts" && s.main && [10, 11].includes(kind) && "Main line under pressure! Close the main before cutting.") ||
            (kind === 14 && i === 2 && "Slide the new head with a built-in check valve into the opening.") ||
            (movingHead
              ? !preview
                ? i === 1
                  ? "Pull up slowly · 4 seconds"
                  : "Slide the new body right →"
                : v.travel === 1
                  ? "Release now"
                  : i === 2
                    ? "Seating · " + Math.round(v.travel * 100) + "%"
                    : (values.travel === 1
                        ? "Hold"
                        : values.travel > liftElapsed / liftTime + 0.1
                          ? "Slow down"
                          : "Lift") +
                      " · " +
                      Math.round(v.travel * 100) +
                      "% · " +
                      (liftElapsed / 1000).toFixed(1) +
                      " s / 4 s"
              : rotor && range && ready
                ? `Target ${range.low}°–${range.high}°`
                : op.type === "mesh"
                  ? cleanliness(v) + "% clean · 95% required"
                  : op.type === "strip"
                    ? op.label + (v.depth >= wire.low && v.depth <= wire.high
                      ? " · Release now!"
                      : " · Hold and release in green")
                    : op.type === "stem"
                      ? op.label + " · Lift and fit"
                      : null) ||
            (op.type === "bolts"
              ? "Opposite pairs · " +
                ((v["p" + i] || 0).toString(2).split("1").length - 1) +
                " / 4"
              : op.type === "clear"
                ? preview?.cleared
                  ? "Clear of the rim · Release now"
                  : "Drag the grit to the right, over the green rim."
                : null) ||
            condition ||
            spec ||
            (comparing
              ? "Find the head with the shortest spray."
              : pattern
                ? "Neighbor " + pattern.feet + " ft away · ±5° / 0.45 ft"
                : op.type === "probe"
                  ? "Readings recorded · " +
                    op.nodes.filter((_, n) => v["p" + i + "." + n]).length +
                    "/" +
                    op.nodes.length
                  : job.note)
          )}
        </div>
        {ready && rotor && (
          <button
            className="primary"
            disabled={!!shot?.complete}
            onClick={stopRotor}
          >
            {shot
              ? shot.complete
                ? "Arc set ✓"
                : "Try again"
              : inRange
                ? "Stop now!"
                : "Stop rotor"}
          </button>
        )}
        {ready && pattern && !rotor && (
          <button
            className="primary"
            onClick={() => {
              const msg = checkPattern(s, v);
              finish(v, !msg, msg);
            }}
          >
            Check coverage
          </button>
        )}
        {op.type === "mesh" && (
          <button
            className="primary"
            disabled={!ready}
            onClick={() => finish(values, true)}
          >
            Refit screen · {cleanliness(v)}% clean
          </button>
        )}
        {kind === 9 && i === 3 && cleanliness(v) < 95 && (
          <p>Debris left on the mesh. The customer is annoyed.</p>
        )}
        <div className="benchControls">
          <button
            className={hint && lock && !changeMain ? "suggested" : undefined}
            onClick={() => open("Controller")}
          >
            Controller
          </button>
          <button
            className={hint && changeMain ? "suggested" : undefined}
            onClick={() => open("Main shutoff")}
          >
            Main valve
          </button>
          <TravelIcons s={s} open={open} />
        </div>
        <button onClick={() => open("Clock out")}>End day</button>
      </article>
    </div>
  );
}

import { useRef, useState, useEffect } from "react";
import {
  type Save,
  airWindow,
  blowout,
  nextPurge,
  winterization,
} from "@/game/calls";
import { systems, site } from "@/game/layout";
import { RotorStream, Water } from "./Sprites";
import { Head } from "./ServiceSprites";
import { cue } from "./AudioScene";

const count = systems[site(winterization)].zones.length;
export function winterGoal(s: Save) {
  const z = nextPurge(s);
  if (s.main) return "Close the main shutoff";
  if (s.work.values.connected && z)
    return s.zone === z ? "Clear zone " + z : "Manual station · Z" + z;
  if (s.enabled || s.zone) return "Controller · System off";
  return s.work.values.connected
    ? "Disconnect the hose"
    : "Connect the air hose";
}
function Frame({ id }: { id: number }) {
  return (
    <svg
      viewBox={[
        (id % 2) * 627 + 4,
        Math.floor(id / 2) * 627 + 4,
        619,
        619,
      ].join(" ")}
      width={300}
      height={300}
      overflow="hidden"
    >
      <image href="/assets/tiles/blowout.png" width={1254} height={1254} />
    </svg>
  );
}
export function BlowoutArt({
  connected,
  air,
  drag = 0,
}: {
  connected: boolean;
  air: "idle" | "spray" | "mist";
  drag?: number;
}) {
  return (
    <svg
      viewBox="0 0 600 300"
      className="benchBoard"
      aria-label={
        air === "idle"
          ? "Compressor and blowout port"
          : "Zone discharging " + air
      }
    >
      <Frame id={0} />
      <g transform="translate(300 0)">
        <Frame id={air === "idle" ? (connected ? 2 : 1) : 3} />
        {air !== "idle" &&
          [52, 150, 248].map((x) => (
            <g key={x}>
              <Head x={x} y={184} size={24} />
              {air === "spray" ? (
                <RotorStream x={x} y={190} reach={81} offset={x / 68} />
              ) : (
                <Water row={3} x={x - 57} y={131} w={114} h={63} />
              )}
            </g>
          ))}
      </g>
      {drag > 0 && (
        <svg
          x={drag - 102}
          y={141 - 19}
          width={102}
          height={38}
          viewBox="0 875 218 79"
          overflow="hidden"
        >
          <image href="/assets/tiles/blowout.png" width={1254} height={1254} />
        </svg>
      )}
    </svg>
  );
}
export function Winterize({
  s,
  pauseMs = 0,
  update,
  open,
}: {
  s: Save;
  pauseMs?: number;
  update: (s: Save) => void;
  open: (p: "" | "Controller" | "Main shutoff") => void;
}) {
  const z = nextPurge(s),
    connected = !!s.work.values.connected;
  const ready = connected && !s.main && z > 0 && s.zone === z;
  const { mist, limit } = airWindow(z);
  const [drag, setDrag] = useState(0),
    [elapsed, setElapsed] = useState(0),
    [message, tell] = useState("");
  const start = useRef<number | null>(null);
  const [holding, hold] = useState(false);
  const [guide, help] = useState(!s.learnedRepairs.includes(winterization));
  function stop() {
    start.current = null;
    hold(false);
    setElapsed(0);
  }
  useEffect(() => {
    if (!holding) return;
    let frame: number;
    const tick = (now: number) => {
      if (start.current === null) return;
      const ms = Math.max(0, now - pauseMs - start.current);
      if (ms > limit || !ready) {
        stop();
        tell("Air cut off. Try a shorter burst.");
        cue("error");
      } else {
        setElapsed(ms);
        frame = requestAnimationFrame(tick);
      }
    };
    frame = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(frame);
  }, [holding, limit, ready, pauseMs]);
  function act(action: "connect" | "disconnect" | "purge", ms = 0) {
    const next = blowout(s, action, ms);
    if (next === s) {
      cue("error");
      tell(
        ms < mist
          ? "Water remains. Hold until the spray turns to mist."
          : "Too long. Release during the mist.",
      );
      return;
    }
    cue("success");
    update(next);
    tell(
      action === "purge"
        ? "Zone " + z + " cleared."
        : action === "connect"
          ? "Hose connected."
          : "",
    );
  }
  const coupling = !s.main && !s.enabled && !s.zone && (!connected || !z);
  return (
    <div className="shade frost">
      <article className="paper" role="dialog" aria-label="Winterization">
        <header>
          <h1>Winterization</h1>
          <button aria-label="Close" onClick={() => open("")}>
            ×
          </button>
        </header>
        <div
          className="airArt"
          onPointerDown={(e) => {
            if (!coupling) return;
            const b = e.currentTarget.getBoundingClientRect(),
              x = ((e.clientX - b.left) * 600) / b.width,
              y = ((e.clientY - b.top) * 300) / b.height;
            if (
              Math.hypot(
                x - (connected ? 390 : 244),
                y - (connected ? 142 : 258),
              ) > 62
            )
              return;
            e.currentTarget.setPointerCapture(e.pointerId);
            setDrag(x);
            tell("");
          }}
          onPointerMove={(e) => {
            if (e.currentTarget.hasPointerCapture(e.pointerId)) {
              const b = e.currentTarget.getBoundingClientRect();
              setDrag(
                Math.min(
                  440,
                  Math.max(220, ((e.clientX - b.left) * 600) / b.width),
                ),
              );
            }
          }}
          onPointerCancel={() => setDrag(0)}
          onPointerUp={(e) => {
            if (!e.currentTarget.hasPointerCapture(e.pointerId)) return;
            if (connected ? drag < 300 : drag > 365)
              act(connected ? "disconnect" : "connect");
            else tell("Slide the coupler all the way across.");
            setDrag(0);
          }}
        >
          <BlowoutArt
            connected={connected && (!drag || drag > 356)}
            drag={drag}
            air={!holding ? "idle" : elapsed < mist ? "spray" : "mist"}
          />
        </div>
        <div className="zoneList">
          {Array.from({ length: count }, (_, i) => count - i).map((n) => (
            <b key={n} className={z === n ? "currentZone" : ""}>
              Z{n} {s.work.values["clear" + n] ? "✓" : s.zone === n ? "●" : "○"}
            </b>
          ))}
        </div>
        <h2>{winterGoal(s)}</h2>
        {ready && (
          <>
            <div
              className="airTiming"
              style={{
                background:
                  "linear-gradient(to right,#5687ac " +
                  (100 * mist) / limit +
                  "%,#93cc66 0)",
              }}
            >
              <i style={{ left: (elapsed / limit) * 100 + "%" }} />
            </div>
            <button
              className="primary airTrigger"
              onPointerDown={(e) => {
                if (start.current !== null) return;
                e.currentTarget.setPointerCapture(e.pointerId);
                tell("");
                start.current = e.timeStamp - pauseMs;
                hold(true);
                cue("ratchet");
              }}
              onPointerUp={() => {
                if (start.current !== null)
                  act("purge", elapsed);
                stop();
              }}
              onPointerCancel={stop}
              onLostPointerCapture={stop}
            >
              {holding
                ? elapsed >= mist
                  ? "Mist · Release!"
                  : "Water · Hold"
                : "Hold for air"}
            </button>
          </>
        )}
        <p aria-live="polite">{message}</p>
        {guide && (
          <p>
            {s.main
              ? "Use the T-key to isolate irrigation water. Leave the supply closed."
              : ready
                ? "Hold for air. Release as the water turns to mist, in the green band."
                : connected && z
                  ? "Select Manual station on the controller, choose Z" +
                    z +
                    " and press GO. Resume here to clear the zone."
                  : !coupling
                    ? "Turn the controller to System off."
                    : connected
                      ? "Drag the hose fitting left to disconnect. Leave the water and timer off."
                      : "Drag the silver hose end from the compressor to the brass port downstream of the backflow assembly."}
          </p>
        )}
        <footer>
          <button disabled={holding} onClick={() => open("Controller")}>
            Controller
          </button>
          <button
            disabled={holding || connected}
            onClick={() => open("Main shutoff")}
          >
            Main valve
          </button>
          <button onClick={() => help(!guide)}>
            {guide ? "Hide hint" : "Hint"}
          </button>
        </footer>
      </article>
    </div>
  );
}

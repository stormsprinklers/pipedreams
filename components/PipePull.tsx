import { useState, useRef, useEffect, useEffectEvent } from "react";
import type { Difficulty } from "@/game/difficulty";
import {
  pullBeat,
  pullDuration,
  pipeBands,
  pullGauge,
  resting,
  rhythm,
  clamp,
} from "@/game/repairs";
import { cue } from "./AudioScene";
import { Scene } from "./ServiceSprites";

// Pixel bounds on the transparent PVC and fitting atlases.
const crops = [
  [24, 107, 574, 150],
  [654, 107, 572, 150],
  [132, 375, 363, 210],
  [758, 375, 363, 210],
  [23, 696, 565, 184],
  [680, 696, 554, 184],
  [134, 980, 384, 213],
  [742, 996, 410, 202],
  [12, 84, 1230, 248],
];
export function Part({
  id,
  x,
  y,
  w,
  h,
  angle = 0,
}: {
  id: number;
  x: number;
  y: number;
  w: number;
  h: number;
  angle?: number;
}) {
  return (
    <g transform={`translate(${x} ${y}) rotate(${angle})`}>
      <svg
        x={-w / 2}
        y={-h / 2}
        width={w}
        height={h}
        viewBox={crops[id].join(" ")}
        overflow="hidden"
        preserveAspectRatio="none"
      >
        <image
          href={
            id === 8
              ? "/assets/tiles/pipe-flex.png"
              : "/assets/tiles/pipe-pull.png"
          }
          width="1254"
          height="1254"
        />
      </svg>
    </g>
  );
}

export function PipeArt({
  root,
  progress,
  kick = 0,
  strain = 0,
  breakAge = -1,
  seatAge = -1,
}: {
  root: boolean;
  progress: number;
  kick?: number;
  strain?: number;
  breakAge?: number;
  seatAge?: number;
}) {
  const split = breakAge >= 85;
  const recoil = clamp((breakAge - 85) / 650, 0, 1);
  const seat = clamp(seatAge / 380, 0, 1);
  const load = Math.sin(progress * Math.PI) * 0.82 + progress * 0.18;
  const bounce = split ? Math.sin(recoil * 11) * Math.exp(-3 * recoil) : 0;
  const lift = split
    ? bounce * 78
    : (load * 74 + kick * 6 + strain * 15) * (1 - seat);
  const y = 222 - lift;
  const gap = split
    ? 88 + 36 * Math.sin(recoil * Math.PI)
    : (root ? 132 : 49) + (1 - progress) * 52 - seat * 15;
  const angle = (Math.atan2(lift, 300 - gap) * 180) / Math.PI;
  const center = gap + 179 * Math.cos((angle * Math.PI) / 180);
  const middle = y + 179 * Math.sin((angle * Math.PI) / 180);
  const fall = clamp((breakAge - 85) / 530, 0, 1);
  // One socket rides on the primed left stub until the free end seats.
  const socket = 300 - (1 - progress) * 52;
  const socketY = y - (root ? 54 : 0);
  return (
    <>
      {root ? (
        <Scene sheet="roots" id={0} />
      ) : (
        <image
          href="/assets/tiles/trench.png"
          width="600"
          height="392"
          preserveAspectRatio="none"
        />
      )}
      <g style={{ filter: "drop-shadow(0 8px 3px #220e0bb0)" }}>
        <Part
          id={split ? 4 : 0}
          x={300 - center + (split ? 0 : 28)}
          y={middle}
          w={360}
          h={split ? 94 : 80}
          angle={-angle}
        />
        <Part
          id={split ? 5 : 1}
          x={300 + center - (split ? 0 : 16 * seat)}
          y={middle}
          w={360}
          h={split ? 94 : 80}
          angle={angle}
        />
        {(!split || fall < 1) && (
          <Part
            id={root ? 8 : breakAge >= 0 ? 3 : 2}
            x={socket + fall * 72}
            y={socketY - 270 * fall + 620 * fall * fall}
            w={root ? 316 : 146}
            h={root ? 159 : 100}
            angle={fall * 136}
          />
        )}
      </g>
      {split &&
        [0, 1, 2, 3].map((i) => {
          const t = clamp((breakAge - 85 - i * 21) / 780, 0, 1),
            side = i % 2 ? 1 : -1;
          return (
            <Part
              key={i}
              id={i < 2 ? 6 : 7}
              x={300 + side * t * (i < 2 ? 260 : 190)}
              y={194 - (i < 2 ? 490 : 250) * t + 840 * t * t}
              w={76 + t * 52}
              h={46 + t * 26}
              angle={side * (i * 32 + t * 240)}
            />
          );
        })}
    </>
  );
}

export function PipePull({
  pauseMs = 0,
  difficulty,
  root,
  title,
  hint,
  preview,
  onSnap,
  onFinish,
  onExit,
  controls,
  guided,
}: {
  pauseMs?: number;
  difficulty: Difficulty;
  root: boolean;
  title: string;
  hint: string;
  preview?: number;
  onSnap: () => void;
  onFinish: (broken: boolean) => void;
  onExit: () => void;
  controls: React.ReactNode;
  guided: boolean;
}) {
  const duration = pullDuration(difficulty);
  const seconds = duration / 1000;
  const beat = useRef(resting);
  const [pull, show] = useState(resting);
  const [now, draw] = useState(0);
  const [active, start] = useState(false);
  const [slipped, slip] = useState(false);
  const [release, relax] = useState({ time: 0, from: 0 });
  const [best, record] = useState(0);
  const [help, toggle] = useState(guided);
  const [outcome, end] = useState<"snap" | "seat" | null>(null);
  const finish = useEffectEvent(() => onFinish(outcome === "snap"));
  useEffect(() => {
    if (!outcome) return;
    const timer = setTimeout(() => finish(), outcome === "snap" ? 1350 : 850);
    return () => clearTimeout(timer);
  }, [outcome]);
  useEffect(() => {
    if (!active) return;
    let id = 0;
    function step(timestamp: number) {
      const t = timestamp - pauseMs;
      // Recoil tracks the display clock. Only real input earns time.
      draw(t);
      const b = beat.current;
      if (b.last < 0) {
        if (t - release.time < 260) id = requestAnimationFrame(step);
        else start(false);
        return;
      }
      if (!outcome && t - b.last >= rhythm.gap) {
        beat.current = resting;
        show(resting);
        slip(true);
        relax({ time: t, from: b.held / duration });
        if (b.held > 500) cue("release");
        id = requestAnimationFrame(step);
        return;
      }
      id = requestAnimationFrame(step);
    }
    id = requestAnimationFrame(step);
    return () => cancelAnimationFrame(id);
  }, [active, outcome, release.time, duration, pauseMs]);
  function tap(timestamp: number) {
    const time = timestamp - pauseMs;
    const prev = beat.current;
    if (outcome) return;
    const next = pullBeat(prev, time, difficulty);
    if (next === prev) return;
    beat.current = next;
    show(next);
    start(true);
    draw(time);
    const lost = next.interval === 0 && prev.last >= 0;
    slip(lost);
    if (lost) relax({ time, from: prev.held / duration });
    record((b) => Math.max(b, next.held));
    if (next.strain >= rhythm.overload) {
      cue("snap");
      end("snap");
      onSnap();
    } else if (next.held >= duration) {
      cue("seat");
      end("seat");
    } else if (next.slack === 0 && next.interval === 0 && prev.held > 0)
      cue("release");
    else
      cue(next.strain ? "stress" : "flex", 0.9 + (0.32 * next.held) / duration);
  }
  const keyTap = useEffectEvent((e: KeyboardEvent) => {
    if (e.code !== "Space" || e.altKey || e.ctrlKey || e.metaKey) return;
    e.preventDefault();
    if (!e.repeat) tap(e.timeStamp);
  });
  useEffect(() => {
    const key = (e: KeyboardEvent) => keyTap(e);
    window.addEventListener("keydown", key);
    return () => window.removeEventListener("keydown", key);
  }, []);
  const b = pull,
    age = Math.max(0, now - b.last);
  const progress = preview === -1 ? 0.55 : (preview ?? b.held / duration);
  const steadySeconds = progress * seconds;
  const returnTime = clamp((now - release.time) / 240, 0, 1);
  const bend = progress + release.from * (1 - returnTime) ** 2;
  const strain = b.strain / rhythm.overload;
  const gauge =
    preview === -1 ? 93 : preview !== undefined ? 50 : pullGauge(b, now);
  const pace = b.interval ? 1000 / Math.max(b.interval, age) : 0;
  const message =
    preview === 1
      ? "Joint seated!"
      : preview === -1
        ? "Pipe snapped!"
        : preview
          ? "Steady"
          : outcome === "snap"
            ? "Pipe snapped!"
            : outcome === "seat"
              ? "Joint seated!"
              : slipped
                ? "Lost the bend · Try again"
                : !active
                  ? "Tap to begin"
                  : !b.interval
                    ? "Keep tapping"
                    : gauge > pipeBands.fast
                      ? "Ease off!"
                      : gauge < pipeBands.slow
                        ? "Faster!"
                        : progress > 0.8
                          ? "Almost there!"
                          : "Steady";
  return (
    <div className="shade bench pullGame">
      <figure className="wood">
        <div className="benchTop">
          <b>{title}</b>
          <span>{root ? "Fit offset" : "Seat coupling"}</span>
        </div>
        <svg
          className="benchBoard"
          viewBox="0 0 600 392"
          role="application"
          aria-label="Tap the pipe to pull"
          onPointerDown={(e) => {
            if (e.isPrimary && e.button === 0) tap(e.timeStamp);
          }}
        >
          <PipeArt
            root={root}
            progress={bend}
            kick={active ? Math.sin(Math.PI * Math.min(1, age / 155)) : 0}
            strain={strain}
            breakAge={preview === -1 ? 240 : outcome === "snap" ? age : -1}
            seatAge={preview === 1 ? 500 : outcome === "seat" ? age : -1}
          />
          <g className="pullReadout" textAnchor="middle">
            <text x="300" y="49" fill={strain ? "#ffb475" : "#fff3cb"}>
              {message}
            </text>
            <text x="300" y="353" fill="#fff3cb">
              {steadySeconds.toFixed(1)} / {seconds.toFixed(1)} s
            </text>
          </g>
        </svg>
        <figcaption>
          <div className="pullTrack">
            <span>Slow</span>
            <b>Steady</b>
            <span>Fast</span>
          </div>
          <div
            className="beatMeter pullSpeed"
            style={{
              background:
                "linear-gradient(to right, #6582a3 " +
                pipeBands.slow +
                "%, #77bd49 " +
                pipeBands.slow +
                "% " +
                pipeBands.fast +
                "%, #f1b343 " +
                pipeBands.fast +
                "% " +
                pipeBands.danger +
                "%, #cf4935 " +
                pipeBands.danger +
                "%)",
            }}
          >
            <i style={{ left: gauge + "%" }} />
          </div>
        </figcaption>
      </figure>
      <article className="paper">
        <header>
          <h1>Pipe pull</h1>
          <button onClick={() => toggle(!help)}>
            {help ? "Hide hint" : "Hint"}
          </button>
          <button aria-label="Close workbench" onClick={onExit}>
            ×
          </button>
        </header>
        <p>
          {help
            ? hint
            : `Keep the needle in green for ${seconds} seconds. Aim for 5 taps per second.`}
        </p>
        <div className="pullStats">
          <div>
            <b>Progress</b>
            <span>
              {steadySeconds.toFixed(1)} / {seconds} s
            </span>
          </div>
          <div
            className="pullSegments"
            role="progressbar"
            aria-label="Steady seconds"
            aria-valuenow={steadySeconds}
            aria-valuemax={seconds}
          >
            {Array.from({ length: seconds }, (_, i) => (
              <span key={i}>
                <i
                  style={{ width: clamp(steadySeconds - i, 0, 1) * 100 + "%" }}
                />
              </span>
            ))}
          </div>
          <div>
            <b>Strain</b>
            <span>{Math.round(strain * 100)}%</span>
          </div>
          <div className="strainTrack">
            <i style={{ width: strain * 100 + "%" }} />
          </div>
        </div>
        <button
          className="primary pullButton"
          disabled={!!outcome}
          onPointerDown={(e) => {
            if (e.isPrimary && e.button === 0) tap(e.timeStamp);
          }}
          onClick={(e) => {
            if (!e.detail) tap(e.timeStamp);
          }}
        >
          Pull pipe
        </button>
        <div className="pullStats">
          <div>
            <span>{pace.toFixed(1)} taps/sec</span>
            <span>Best {(best / 1000).toFixed(1)} s</span>
          </div>
        </div>
        <div className="fieldNote" role="status">
          {outcome === "snap"
            ? "Too much strain. Dig farther out and cut again."
            : outcome === "seat"
              ? "Sealed. Ready to test."
              : strain
                ? "Ease off before the pipe breaks."
                : slipped
                  ? "The pipe slipped back. Tap to retry."
                  : "Tap the pipe, press the button or use Space."}
        </div>
        <small>Primer &amp; cement applied</small>
        {!outcome && controls}
      </article>
    </div>
  );
}

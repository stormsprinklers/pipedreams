import { Scene, Prop, Head } from "./ServiceSprites";
import { RotorStream, Water } from "./Sprites";
import { current } from "@/game/calls";
import { rotorProperty } from "@/game/layout";
import { repairKind, testZone, type Save, timerTime } from "@/game/calls";
import { flowing } from "@/game/water";
import type { Values } from "@/game/repairs";

const observations = [
  "Wet soil over the line",
  "Uneven coverage",
  "Broken sprinkler",
  "Front heads stay down",
  "Water won’t stop",
  "Wet soil with zones off",
  "Front lawn is dry",
  "Watering after shutoff",
  "Short streams",
  "Weak garden flow",
  "Mist above the lawn",
  "Pipes knock at startup and shutoff",
  "Dry ring beyond the short spray",
  "Water on driveway",
  "Low head drains",
  "Heads keep seeping",
  "Stem stays up",
  "Vent dripping",
  "Split brass outlet",
  "Water in valve box",
  "Drain keeps flowing",
  "Valve box hidden",
  "Hole in drip tube",
  "Dry end of row",
  "Tube slips off",
  "Controller error",
  "Display dark",
  "Morning cycle missed",
  "Several dry zones",
  "Wrong lawn runs",
  "Housing drips",
  "Short spray by tree",
  "Cap below grass",
  "Water in valve box",
];

function Jet({
  x,
  y,
  reach = 58,
  high = 34,
}: {
  x: number;
  y: number;
  reach?: number;
  high?: number;
}) {
  return (
    <g transform={`translate(${x} ${y})`}>
      {[-1, 1].map((d) => (
        <g key={d} transform={`scale(${d} 1)`}>
          <Water x={0} y={-high} w={reach} h={high + 16} />
        </g>
      ))}
    </g>
  );
}

// The upper window shows the affected part of the property, independently of
// the magnified hardware below. Controller previews use the proposed program.
export function FieldView({
  s,
  v = s.work.values,
  program,
}: {
  s: Save;
  v?: Values;
  program?: { start: number; minutes: number; starts?: number };
}) {
  const k = repairKind(s),
    z = testZone(s),
    fixed = s.stage === 3,
    hidden = k === 21 && s.work.step < 3;
  const on = flowing(s, z),
    supply = s.main;
  const drip = [22, 23, 24].includes(k),
    box = [19, 21, 33].includes(k);
  const line = [0, 5, 20].includes(k),
    brass = [17, 18, 30].includes(k);
  const leak =
    !fixed &&
    supply &&
    (k === 0 ? on : k === 5 || k === 20 || brass || (box && k !== 21));
  const short = !fixed && [0, 8, 9].includes(k);
  const elapsed = program?.minutes ?? 0;
  const title = fixed
    ? on
      ? "Water flowing"
      : s.tested
        ? "Test complete"
        : "After repair"
    : observations[k];
  const status = program
    ? k === 8
      ? elapsed * 9 + " gal / 180 gal"
      : k === 13
        ? (program.starts ?? 1) + " × " + elapsed + " min"
        : (program.start < 0 ? "No start" : timerTime(program.start)) +
          " · " +
          elapsed +
          " min"
    : !supply
      ? "Main closed"
      : on
        ? "Zone " + z + " flowing"
        : s.zone === z
          ? "Zone " + z + " · no flow"
          : s.zone
            ? "Zone " + s.zone + " active"
            : s.enabled
              ? "RUN · Idle"
              : "Controller off";
  return (
    <svg
      className="fieldView"
      viewBox="0 0 600 108"
      role="img"
      aria-label={title + " · " + status}
    >
      <rect width="600" height="108" fill="#213537" />
      <svg x="0" y="0" width="355" height="108" viewBox="0 0 355 108">
        {drip ? (
          <>
            <Scene sheet="beds" id={4} w={355} y={-36} h={232} />
            <Prop part="tube" x={178} y={85} w={431} h={19} />
            <Prop part={k === 24 ? "reducer" : "barb"} x={191} y={85} w={67} />
            {on && !fixed && k !== 23 && (
              <Jet x={k === 22 ? 88 : 214} y={79} reach={32} high={61} />
            )}
          </>
        ) : brass ? (
          <>
            <Scene sheet="brass" id={0} w={355} y={-41} h={232} />
            {leak && <Water row={2} x={125} y={65} w={130} h={47} />}
          </>
        ) : box ? (
          <>
            <Scene
              sheet={hidden ? "beds" : "brass"}
              id={hidden ? 3 : 5}
              w={355}
              y={-65}
              h={232}
            />
            {leak && <Water row={2} x={48} y={28} w={264} h={83} />}
          </>
        ) : (
          <>
            <Scene
              sheet="beds"
              id={k === 13 ? 1 : k === 14 ? 2 : k === 31 ? 0 : 3}
              w={355}
              y={-105}
              h={232}
            />
            {(k === 13 ? [38, 114, 188] : [61, 177, 293]).map((x, i) => {
              const jet = program
                ? elapsed > 0 && program.start >= 0
                : on && !(k === 29 && !fixed && i !== 2);
              const up = jet || (!fixed && i === 1 && k === 16);
              const weak =
                short ||
                (!fixed && k === 31 && i === 2) ||
                (k === 1 && !fixed && i === 1 && v.radius === undefined);
              return (
                <g key={x}>
                  {jet && !(k === 10 && !fixed) &&
                    (rotorProperty(current(s), s.coverageRound) ? (
                      <RotorStream
                        x={x}
                        y={64}
                        reach={weak ? 29 : 56}
                        offset={1 + i * 2}
                      />
                    ) : (
                      <Jet
                        x={x}
                        y={64}
                        reach={weak ? 29 : k === 13 ? 42 : 56}
                        high={
                          k === 2 && i === 1 && !fixed ? 59 : weak ? 14 : 38
                        }
                      />
                    ))}
                  {jet && k === 10 && !fixed && (
                    <Water row={3} x={x - 55} y={6} w={110} h={59} />
                  )}
                  <Head x={x} y={up ? 60 : 80} size={18} up={up} />
                  {supply &&
                    !fixed &&
                    ((k === 14 && i === 2) || k === 15) &&
                    !on && <Water row={2} x={x - 32} y={76} w={64} h={29} />}
                </g>
              );
            })}
            {k === 13 && !fixed && elapsed > 5 && (
              <Water row={2} x={183} y={63} w={134} h={49} />
            )}
            {line && leak && <Water row={2} x={55} y={69} w={127} h={44} />}
          </>
        )}
      </svg>
      <g fontSize="21" fill="#fff3ce">
        <text x="370" y="30" fill="#ffd677">
          {program ? "Schedule preview" : fixed ? "Field test" : "On site"}
        </text>
        <text
          x="370"
          y="60"
          textLength={title.length > 21 ? 212 : undefined}
          lengthAdjust="spacingAndGlyphs"
        >
          {title}
        </text>
        <text x="370" y="89" fill="#99ecd4">
          {status}
        </text>
      </g>
    </svg>
  );
}

import { Scene as ServiceScene, Prop, TestRig } from "./ServiceSprites";
import { Part as Pipe } from "./PipePull";
import { Sprite, Water, RotorJet } from "./Sprites";
import { repairKind, stationOpen, testZone, type Save } from "@/game/calls";
import { systems } from "@/game/layout";
import {
  isRotor,
  rotorWindow,
  sprayPressure,
  stripBand,
  cleanliness,
  mesh,
  passes,
  bolts,
  holes,
  rim,
  grit,
  seat,
  operation,
  soil,
  targetPattern,
  clamp,
  type Values,
  type Point,
} from "@/game/repairs";

// The existing atlases contain 418px and 362px square illustrations.
// All source coordinates below are local to one cell, in 418-unit space.
export function Tile({
  id,
  x = 0,
  y = 0,
  w = 600,
  h = 392,
  crop = "2 2 414 414",
}: {
  id: number;
  x?: number;
  y?: number;
  w?: number;
  h?: number;
  crop?: string;
}) {
  const more = id >= 9,
    cols = more ? 4 : 3,
    index = more ? id - 9 : id;
  return (
    <svg
      x={x}
      y={y}
      width={w}
      height={h}
      viewBox={crop}
      preserveAspectRatio="none"
      overflow="hidden"
    >
      <image
        href={more ? "/assets/tiles/more.png" : "/assets/tiles/details.png"}
        x={-(index % cols) * 418}
        y={-Math.floor(index / cols) * 418}
        width={418 * cols}
        height={1254}
        preserveAspectRatio="none"
      />
    </svg>
  );
}
type Scene = { s: Save; v: Values; p: Point | null };
function Note({ x, y, text, match }: { x: number; y: number; text: string; match?: boolean }) {
  const width = 20 + text.length * 9;
  return (
    <g transform={`translate(${x} ${y})`}>
      <rect
        x={-width / 2}
        y="-15"
        width={width}
        height="30"
        rx="6"
        fill={match ? "#18432c" : "#19192bea"}
        stroke={match ? "#a9ec82" : "#d0a973"}
        strokeWidth="2"
      />
      <text
        textAnchor="middle"
        y="7"
        fontSize="22"
        stroke="none"
        fill={match ? "#c1ff98" : "#fff0c1"}
      >
        {text}
      </text>
    </g>
  );
}
export function SoilCover({
  v,
  cover,
}: {
  v: Values;
  cover?: React.ReactNode;
}) {
  return (
    <g stroke="none">
      <defs>
        <mask
          id="digLayer"
          maskUnits="userSpaceOnUse"
          x="0"
          y="0"
          width="600"
          height="392"
        >
          <path
            d={
              cover
                ? "M0 0H600V392H0Z"
                : "M0 118Q90 100 135 124T276 115T426 113T600 110V292Q500 303 391 287T181 290T0 285Z"
            }
            fill="white"
          />
          {soil.map(
            ([x, y], i) =>
              v["d" + i] && (
                <ellipse
                  key={i}
                  cx={x}
                  cy={y}
                  rx={i % 12 === 0 || i % 12 === 11 ? 88 : 39 + (i % 6)}
                  ry={46 + (i % 8)}
                  fill="black"
                />
              ),
          )}
        </mask>
      </defs>
      <g mask="url(#digLayer)">
        {cover ?? (
          <Tile id={1} x={0} y={93} w={600} h={218} crop="4 280 410 135" />
        )}
      </g>
    </g>
  );
}
function Trench({ s, v }: Scene) {
  const op = operation(s);
  return (
    <g>
      <Tile id={1} crop="4 10 410 406" />

      {op.type === "dig" && <SoilCover v={v} />}
      {op.type === "cuts" &&
        [210, 390].map((x, i) => {
          const cut = i ? v.cutR : v.cutL;
          return (
            <g key={x} transform={`translate(${cut || x} 0)`}>
              <path
                d="M0 135V266"
                stroke={cut ? "#2c1920" : "#fff7dc"}
                strokeDasharray={cut ? undefined : "6 6"}
                strokeWidth={cut ? 8 : 3}
              />
              <path
                d="M-7 127h14l-7 9Z"
                fill={cut ? "#82dbab" : "#ffcf70"}
                strokeWidth="2"
              />
            </g>
          );
        })}
    </g>
  );
}

function Nozzle({ s, v }: Scene) {
  const rotor = isRotor(s);
  const job = targetPattern(s),
    head = systems[job.property].heads[job.index];
  const sweep = v.arc ?? job.badArc,
    reach = v.radius ?? job.feet * 0.74,
    angle = job.start + (sweep * Math.PI) / 180;
  const radius = 178;
  const scale = radius / job.reach,
    active = s.main && stationOpen(s, testZone(s));
  const throwRadius = (radius * reach) / job.feet;
  const arcMatch = Math.abs(sweep - job.degrees) <= 5;
  const reachMatch = Math.abs(reach - job.feet) <= 0.45;
  const point = (r: number, a: number) => [r * Math.cos(a), r * Math.sin(a)];
  const { low, high } = rotorWindow(job.degrees, s.difficulty);
  const bearing = (degrees: number) => job.start + (degrees * Math.PI) / 180;
  const targetBand = `M${point(radius, bearing(low))} A${radius} ${radius} 0 0 1 ${point(radius, bearing(high))}`;
  const screw = -36 * reach;
  // Split at the midpoint so that a 360-degree arc closes exactly. The sprite
  // fans overfill the mask, including the gaps between their rounded tips.
  const arc = (r: number, degrees: number) =>
    `M${point(r, job.start)} A${r} ${r} 0 0 1 ${point(r, bearing(degrees / 2))} A${r} ${r} 0 0 1 ${point(r, bearing(degrees))}`;
  const edge = arc(throwRadius, sweep);
  const target = arc(radius, job.degrees);
  return (
    <g>
      {job.property < 5 ? (
        <image
          href={
            "/assets/tiles/" +
            (job.property ? "yard" + job.property : "driveway") +
            ".png"
          }
          x={300 - head.x * scale}
          y={196 - head.y * scale}
          width={1672 * scale}
          height={941 * scale}
          preserveAspectRatio="none"
        />
      ) : (
        <Ground />
      )}
      <g transform="translate(300 196)">
        {systems[job.property].heads.map((h, i) => {
          const x = (h.x - head.x) * scale,
            y = (h.y - head.y) * scale;
          if (i === job.index || Math.abs(x) > 290 || Math.abs(y) > 186)
            return null;
          return (
            <g key={i} transform={`translate(${x} ${y})`}>
              <Sprite name="fieldkit" id={rotor ? 1 : 0} x={-10} y={-10} w={20} />
            </g>
          );
        })}
        {active && !rotor && (
          <>
            <defs>
              <clipPath id="sprayFootprint">
                <path d={edge + " L0 0 Z"} />
              </clipPath>
            </defs>
            <g clipPath="url(#sprayFootprint)">
              {Array.from({ length: 8 }, (_, i) => (
                <g key={i} className="nozzleMist" transform={`rotate(${i * 45})`}>
                  <Water row={3} x={-0.73 * throwRadius} y={-1.47 * throwRadius}
                    w={1.46 * throwRadius} h={1.75 * throwRadius} />
                </g>
              ))}
            </g>
            <g fill="none" pointerEvents="none">
              <path d={edge} stroke="#105071" strokeWidth="5" />
              <path d={edge} stroke="#edffff" strokeWidth="2.5" />
              <g strokeDasharray="1 10" strokeLinecap="round">
                <path d={target} stroke="#153622" strokeWidth="7" />
                <path d={target} stroke={reachMatch ? "#a9ff88" : "#ffda71"} strokeWidth="4" />
              </g>
            </g>
          </>
        )}
        {rotor ? (
          <g>
            <path
              d={"M" + point(28, job.start) + "L" + point(radius, job.start)}
              stroke="#f5f3de"
              strokeDasharray="7 6"
              strokeWidth="3"
            />
            {/* Fixed dial markings surround the animated head and jet. */}
            <g fill="none">
              <circle r={radius} stroke="#172a23aa" strokeWidth="9" />
              <circle
                r={radius}
                stroke="#fff3c4"
                strokeWidth="4"
                strokeDasharray="2 12"
              />
              <path d={targetBand} stroke="#233526" strokeWidth="29" />
              <path d={targetBand} stroke="#a6f575" strokeWidth="22" />
              <path d={targetBand} stroke="#439837" strokeWidth="12" />
              <path
                d={`M${point(radius - 17, bearing(job.degrees))} L${point(radius + 15, bearing(job.degrees))}`}
                stroke="#36291b"
                strokeWidth="8"
              />
              <path
                d={`M${point(radius - 17, bearing(job.degrees))} L${point(radius + 15, bearing(job.degrees))}`}
                stroke="#ffdc60"
                strokeWidth="4"
              />
            </g>
            {active && (
              <RotorJet
                angle={job.start + (v.sweep * Math.PI) / 180}
                reach={radius}
                ms={v.sweepMs ?? 0}
              />
            )}
            <g
              transform={
                "rotate(" + ((job.start * 180) / Math.PI + v.sweep) + ")"
              }
            >
              <Sprite name="fieldkit" id={1} x={-19} y={-19} w={38} />
            </g>
          </g>
        ) : (
          <>
            <Sprite name="fieldkit" id={0} x={-24} y={-24} w={48} />
            <g transform={`rotate(${screw}) scale(.49)`}>
              <circle r="19" fill="url(#steelMetal)" stroke="#393240" />
              <path d="M-15 0H15" strokeWidth="6" />
              <path d="M0 0H23" stroke="#faf4c8" strokeWidth="5" />
              <circle cx="23" r="7" fill="#fff5c8" strokeWidth="2" />
            </g>
            <g transform={`translate(${point(26, angle)})`}>
              <circle r="8" fill="#30d0ea" stroke="#10334e" strokeWidth="2" />
              <circle cy="-2" cx="-2" r="3" fill="white" stroke="none" />
            </g>
          </>
        )}
      </g>
      <Note
        x={rotor ? 70 : 85}
        y={26}
        match={!rotor && arcMatch}
        text={rotor ? "Arc " + v.sweep + "°" : Math.round(sweep) + "° / " + job.degrees + "°"}
      />
      <Note
        x={rotor ? 530 : 515}
        y={26}
        match={!rotor && reachMatch}
        text={rotor ? "Goal " + job.degrees + "°" : reach.toFixed(1) + " / " + job.feet + " ft"}
      />
    </g>
  );
}

// Use the actual silver head from the bonnet and the empty port from the
// opened valve. The head spins on its own axis while the threads rise.
function CoverScrew({ index, loose, done }: { index: number; loose: boolean; done: boolean }) {
  const [x, y] = bolts[index];
  const clip = "screwFace" + index;
  return (
    <g transform={`translate(${x} ${y})`} stroke="none">
      <defs>
        <clipPath id={clip}><ellipse rx={13} ry={10} /></clipPath>
      </defs>
      <g clipPath={`url(#${clip})`}>
        <Sprite name="service" id={1} x={-298} y={-199} w={434} h={392} />
      </g>
      <svg x={-6} y={-27} width={12} height={29} overflow="hidden">
        <g className="screwLift" style={{ transform: loose ? "translateY(-24px)" : "translateY(0)" }}>
          {[27, 33, 39, 45].map((y) => (
            <Sprite key={y} crop={[584, 377, 84, 32]} x={0} y={y} w={12} h={7} />
          ))}
        </g>
      </svg>
      <g className="screwLift" style={{ transform: loose ? "translateY(-24px)" : "translateY(0)" }}>
        <g clipPath={`url(#${clip})`}>
          <g transform="scale(1 .8)">
            <g className="screwSpin" style={{ transform: loose ? "rotate(-540deg)" : "rotate(0deg)" }}>
              <Tile id={6} x={83 - x} y={-y / .8} w={434} h={490} />
            </g>
          </g>
        </g>
        {!done && <circle r="17" stroke="#ffe69c" strokeWidth="2" fill="none" />}
      </g>
    </g>
  );
}

export function ValveBox({ s, v, p }: Scene) {
  const op = operation(s),
    step = s.work.step;
  const opened = op.type === "clear",
    meter = op.type === "test",
    fitting = op.label === "New solenoid";
  const mask = v["p" + step] || 0;
  return (
    <g>
      <Ground />
      {opened || fitting ? (
        <Sprite
          name="service"
          id={opened ? 1 : 0}
          x={83}
          y={0}
          w={434}
          h={392}
        />
      ) : (
        <Tile id={6} x={83} w={434} />
      )}
      {opened && (
        <>
          <Sprite
            name="fieldkit"
            id={7}
            x={(p?.[0] ?? grit[0]) - 22}
            y={(p?.[1] ?? grit[1]) - 17}
            w={44}
            h={34}
          />
          <g
            className="guide"
            stroke="#fff4ad"
            fill="none"
            strokeWidth="2"
            strokeDasharray="4 7"
          >
            <circle cx={seat[0]} cy={seat[1]} r={rim} stroke="#aeff89" strokeWidth={4} />
            <circle cx={seat[0]} cy={seat[1]} r={18} />
            {holes.map(([x, y]) => (
              <circle key={x} cx={x} cy={y} r={12} />
            ))}
          </g>
        </>
      )}
      {meter && (
        <>
          <Sprite name="fieldkit" id={5} x={463} y={9} w={120} h={195} />
          <text
            x="523"
            y="72"
            fontSize="22"
            textAnchor="middle"
            fill="#ecffa6"
            stroke="none"
          >
            {p ? "Ω ···" : "Ω —"}
          </text>
          {[194, 238].map((x) => (
            <circle
              key={x}
              cx={x}
              cy={85}
              r="17"
              stroke="#ffec88"
              strokeWidth="2"
              fill="none"
            />
          ))}
        </>
      )}
      {op.type === "turn" && (
        <g transform={`rotate(${mask * op.amount} 358 167)`}>
          <path
            d="M358 112a55 55 0 1 0 55 55"
            fill="none"
            stroke="#93ffe6"
            strokeWidth="4"
            strokeDasharray="6 5"
          />
          <path d="M342 113L361 101V124Z" fill="#edffba" />
        </g>
      )}
      {fitting && (
        <Sprite
          id={0}
          x={(p?.[0] ?? 520) - 78}
          y={(p?.[1] ?? 290) - 84}
          w={125}
          h={136}
        />
      )}
      {op.type === "bolts" &&
        bolts.map((_, i) => {
          const done = !!(mask & (1 << i));
          return <CoverScrew key={i} index={i} done={done} loose={step === 0 ? done : !done} />;
        })}
    </g>
  );
}
export function Illustrated(props: Scene) {
  const { s } = props,
    k = repairKind(s);
  if (k === 2 || k === 14) return <BodyLift {...props} />;
  if (k === 6) return <Strip {...props} />;
  if (k === 8) return <NozzleSwap {...props} />;
  if (k === 11 || (k === 10 && s.work.step > 0)) return <MainLine {...props} />;
  if (k === 9 || k === 10) return <Hydraulics {...props} />;
  if (k === 1) return <Nozzle {...props} />;
  if ([0, 5].includes(k)) return <Trench {...props} />;

  return <ValveBox {...props} />;
}
function Ground() {
  return <Sprite name="service" id={2} x={0} y={0} w={600} h={392} />;
}

export function RepairSprite({
  crop,
  x,
  y,
  width,
}: {
  crop: string;
  x: number;
  y: number;
  width: number;
}) {
  const [, , w, h] = crop.split(" ").map(Number);
  return (
    <svg
      x={x}
      y={y}
      width={width}
      height={(width * h) / w}
      viewBox={crop}
      overflow="hidden"
    >
      <image href="/assets/tiles/rotor-repair.png" width={2172} height={724} />
    </svg>
  );
}

function BodyLift({ s, v }: Scene) {
  const broken = s.work.step < 2 && repairKind(s) !== 14;
  const step = s.work.step,
    replacing = step === 2,
    rotor = isRotor(s);
  const travel = v.travel || 0;
  // Reverse the same path for installation. The collar rises first, then
  // the complete unit clears the turf and moves to the left work area.
  const lifted = step === 1 ? travel : replacing ? 1 - travel : 0;
  const clear = clamp((lifted - 0.58) / 0.42, 0, 1);
  const slide = clear * clear * (3 - 2 * clear);
  const x = 300 - 191 * slide;
  const y =
    182 -
    114 * Math.min(1, lifted / 0.65) +
    (step === 3 ? (v.grade ?? 48) * 0.6 : 0);
  const open = !!v.dirty && s.main && stationOpen(s, testZone(s));
  const turn = v.p0 || 0;
  return (
    <g>
      <image
        href="/assets/tiles/rotor-turf.png"
        width={600}
        height={400}
        y={-4}
      />
      <defs>
        <clipPath id="rim">
          <path
            transform={`translate(0 ${slide * 225})`}
            d="M0 -300H600V180H405L401 202L386 220L364 236L346 248L323 256L311 255L304 259L295 258L287 261L274 258L267 260L255 254L241 254L223 243L210 234L194 216L185 202L176 180H0Z"
          />
        </clipPath>
        <linearGradient
          id="soilDepth"
          gradientUnits="userSpaceOnUse"
          x1="0"
          x2="0"
          y1={202 + slide * 210}
          y2={264 + slide * 210}
        >
          <stop stopColor="white" />
          <stop offset="1" stopColor="white" stopOpacity=".42" />
        </linearGradient>
        <mask id="inSoil">
          <rect width={600} height={392} fill="url(#soilDepth)" stroke="none" />
        </mask>
      </defs>
      {!v.dirty && (
        <g clipPath="url(#rim)">
          <g
            mask="url(#inSoil)"
            style={{ filter: "drop-shadow(6px 8px 5px #150d19aa)" }}
          >
            {rotor ? (
              <RepairSprite
                crop={broken ? "250 10 380 711" : "890 10 390 711"}
                x={x - 90}
                y={y - 58}
                width={180}
              />
            ) : (
              <Sprite
                id={broken ? 2 : 1}
                x={x - 72}
                y={y - 43}
                w={144}
                h={218}
              />
            )}
          </g>
        </g>
      )}
      {step === 0 && (
        <>
          <g transform={`translate(300 182) rotate(${-240 * turn})`}>
            <path d="M92 0 A92 92 0 0 0 46 -79.7" fill="none" stroke="#15394b" strokeWidth="9" />
            <path d="M92 0 A92 92 0 0 0 46 -79.7" fill="none" stroke="#ffedab" strokeWidth="4" />
            <path d="M32 -87L59 -88L49 -66Z" stroke="#15394b" fill="#ffedab" strokeWidth="3" />
            <circle cx={92} r={13} fill="#30d0ea" stroke="#15394b" />
            <circle cx={89} cy={-4} r={4} fill="white" stroke="none" />
          </g>
          <Note x={300} y={32} text={"Unscrew ↶ " + Math.round(turn * 100) + "%"} />
        </>
      )}
      {step === 3 && (
        <path d="M116 182H189M411 182H484" stroke="#fff2bf" strokeWidth="4" />
      )}
      {!!v.dirty &&
        (open ? (
          <Water row={1} x={184} y={4} w={230} h={265} />
        ) : (
          <Sprite name="fieldkit" id={7} x={278} y={226} w={45} h={34} />
        ))}
      <Note
        x={300}
        y={365}
        text={
          v.dirty
            ? open
              ? "Flushing…"
              : "Dirt in riser"
            : rotor
              ? "Rotor"
              : "Pop-up spray"
        }
      />
    </g>
  );
}
function Strip({ s, v }: Scene) {
  const band = stripBand(s),
    idx = s.work.step,
    y = 84 + Math.min(7, v.nicks || 0) * 14;
  return (
    <g>
      <ServiceScene sheet="beds" id={5} />
      {[0, 1].map((i) => (
        <Sprite
          key={i}
          name="fieldkit"
          crop={[i ? 628 : 571, i < idx ? 399 : 464, 51, i < idx ? 392 : 325]}
          x={202 + i * 150}
          y={i === idx ? y : 90}
          w={42}
          h={310}
        />
      ))}
      <g
        transform={
          "translate(" +
          (223 + idx * 150) +
          " " +
          (y + 38) +
          ") rotate(" +
          (-78 + Math.min(15, v.depth * 0.15)) +
          ")"
        }
      >
        <Sprite id={6} x={-106} y={-75} w={212} h={255} />
      </g>
      <rect x="90" y="31" width="420" height="25" rx="8" fill="#382532" />
      <rect x={90 + 4.2 * band.low} y="33" width={4.2 * (band.high - band.low)} height="21" stroke="none" fill="#91d55c" />
      <rect x={90 + 4.2 * band.high} y="33" width={4.2 * (100 - band.high)} height="21" stroke="none" fill="#c24634" />
      <rect
        x={85 + v.depth * 4.2}
        y="24"
        width="10"
        height="39"
        fill="#fff4d3"
      />
      <Note x={300} y={358} text={idx ? "Common" : "Station"} />
    </g>
  );
}
function NozzleSwap({ s, p, v }: Scene) {
  const down = v.stem >= 238 && v.raised;
  const y = v.raised ? v.stem : p && !v.seated ? clamp(p[1], 84, 238) : 238;
  return (
    <g>
      <svg width={600} height={140} viewBox="0 0 600 80" preserveAspectRatio="none" overflow="hidden">
        <image href="/assets/tiles/rotor-turf.png" width={600} height={400} />
      </svg>
      <svg y={139} width={600} height={253} viewBox="0 79 600 253" overflow="hidden">
        <image href="/assets/tiles/rotor-turf.png" width={600} height={400} />
      </svg>
      <g style={{ filter: "drop-shadow(2px 6px 4px #150c17bb)" }}>
        <Sprite name="fieldkit" id={2} x={194} y={196} w={212} h={127} />
      </g>
      <svg x={260} y={y - 8} width={80} height={258 - y} overflow="hidden">
        <Sprite name="fieldkit" id={3} x={0} y={0} w={80} h={255} />
      </svg>
      <Sprite
        id={5}
        x={(p && v.raised ? p[0] : 485) - 42}
        y={(p && v.raised ? p[1] : 118) - 72}
        w={84}
        h={96}
      />
      <Note
        x={300}
        y={360}
        text={
          down || v.seated
            ? "Tap quickly"
            : v.raised
              ? "Fit nozzle"
              : "Lift stem"
        }
      />
      <Note x={92} y={32} text={"Head " + (s.work.step + 1)} />
    </g>
  );
}
function MainLine({ s, v, p }: Scene) {
  const op = operation(s);
  if (op.type === "drag" && op.item === "Pressure regulator") {
    const [x, y] = p ?? op.from;
    return (
      <g>
        <ServiceScene sheet="brass" id={3} />
        {s.main && <Water row={3} x={159} y={94} w={247} h={139} />}
        <Prop part="regulator" x={x} y={y - 52} w={244} />
      </g>
    );
  }
  const [x, y] = p ?? [300, 326];
  const scale = Math.min(1, Math.max(0.35, 1 - (y - 200) / 190));
  return (
    <g>
      <image href="/assets/tiles/trench.png" width={600} height={392} preserveAspectRatio="none" />
      {op.type === "drag" ? (
        <>
          <Pipe id={0} x={46} y={215} w={284} h={72} />
          <Pipe id={1} x={554} y={215} w={284} h={72} />
          {s.main && <Water row={3} x={159} y={94} w={247} h={139} />}
          <defs>
            <clipPath id="valveBoxRim">
              <path clipRule="evenodd" d="M130 21H472Q523 21 538 83L562 249Q565 320 489 320H111Q35 320 38 249L62 83Q77 21 130 21Z M124 62Q89 62 85 110L68 247Q68 294 110 294H490Q532 294 532 247L515 110Q511 62 476 62Z" />
            </clipPath>
          </defs>
          <g transform={`translate(${x} ${y}) scale(${scale}) translate(-300 -180)`} style={{filter:"drop-shadow(0 8px 4px #140d18aa)"}}>
            <g clipPath="url(#valveBoxRim)"><ServiceScene sheet="brass" id={3} /></g>
          </g>
        </>
      ) : (
        <>
          <Pipe id={0} x={300} y={215} w={886} h={72} />
          {op.type === "dig" ? <SoilCover v={v} cover={<Ground />} /> :
            [v.cutL, v.cutR].map((cut, i) => {
              const mark = cut || (i ? 388 : 212);
              return cut ? <image key={i} href="/assets/tiles/trench.png" x={mark-3} y={181} width={6} height={68} preserveAspectRatio="xMidYMid slice" /> :
                <path key={i} d={`M${mark} 133v135`} stroke="#ffed9b" strokeDasharray="9 5" />;
            })}
        </>
      )}
    </g>
  );
}
function Hydraulics({ s, v, p }: Scene) {
  const op = operation(s),
    step = s.work.step,
    mist = repairKind(s) === 10;
  if (op.type === "mesh")
    return (
      <g>
        <ServiceScene sheet="beds" id={5} />
        <g style={{ filter: "drop-shadow(3px 9px 5px #1d1125aa)" }}>
          <Sprite id={7} x={60} y={66} w={480} h={264} />
        </g>
        {mesh.map(([x, y], i) => {
          const left = passes(i) - (v["m" + i] || 0),
            size = 7 + left * 7;
          return (
            left > 0 && (
              <Sprite
                key={i}
                name="fieldkit"
                id={7}
                x={x - size / 2}
                y={y - size / 2}
                w={size}
                h={size * 0.84}
              />
            )
          );
        })}
        {p && <Sprite id={8} x={p[0] - 52} y={p[1] - 69} w={110} h={84} />}
        <Note x={300} y={357} text={cleanliness(v) + "% clean"} />
      </g>
    );
  if (mist && step === 0) {
    const psi = sprayPressure(s, p ? v.signal : 0);
    return (
      <g>
        <image href="/assets/tiles/pressure-test.png" width="600" height="392" preserveAspectRatio="xMidYMid slice" />
        {psi > 0 && (
          <g className="nozzleMist" transform="translate(344 61) rotate(85)">
            <Water row={3} x={-134} y={-288} w={268} h={343} />
          </g>
        )}
        <g transform="translate(162 187)" stroke="none" fill="#382722" textAnchor="middle">
          <g fontSize="16">
            <text x="-32" y="36">0</text>
            <text y="-39">50</text>
            <text x="32" y="36">100</text>
          </g>
          <text y="65" fontSize="21">{psi} PSI</text>
          <g transform={"rotate(" + (psi * 2.68 - 134) + ")"}>
            <image href="/assets/tiles/pressure-needle.png" x="-28" y="-74" width="56" height="84" />
          </g>
        </g>
      </g>
    );
  }
  const live = s.main && stationOpen(s, testZone(s));
  const [cx, cy] = p ?? (op.type === "drag" ? op.from : [306, 298]);
  return (
    <g>
      <TestRig id={step === 0 ? 0 : 1} />
      {[155, 451].map((x, i) => {
        const recorded = v["p0." + i];
        const psi = live ? (i ? 19 : 52) : 0;
        return (
          <g key={x}>
            <g transform={`translate(${x} 64) rotate(${psi * 2.68 - 134})`}>
              <image href="/assets/tiles/pressure-needle.png" x="-15" y="-40" width="30" height="45" />
            </g>
            {step === 0 && (
              <Note x={x} y={223} text={(i ? "Out " : "In ") + (recorded ? (i ? "19 PSI" : "52 PSI") : "—")} />
            )}
          </g>
        );
      })}
      {step > 0 && (
        <g transform={`translate(${cx} ${cy}) rotate(90) scale(.32)`}>
          <g style={{ filter: "drop-shadow(6px 4px 4px #160c19aa)" }}>
            <Sprite id={7} x={-240} y={-130} w={480} h={264} />
          </g>
          {mesh.map(([x, y], i) =>
            step === 1 || !(v["m" + i] >= passes(i)) ? (
              <Sprite key={i} name="fieldkit" id={7}
                x={x - 311} y={y - 207} w={22} h={19} />
            ) : null,
          )}
        </g>
      )}
    </g>
  );
}

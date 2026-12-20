import { Sprite, Water, RotorJet } from "./Sprites";
import { repairKind, stationOpen, testZone, type Save } from "@/game/calls";
import { systems } from "@/game/layout";
import {
  isRotor,
  rotorWindow,
  cleanliness,
  mesh,
  passes,
  bolts,
  holes,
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
function Note({ x, y, text }: { x: number; y: number; text: string }) {
  const width = 20 + text.length * 9;
  return (
    <g transform={`translate(${x} ${y})`}>
      <rect
        x={-width / 2}
        y="-15"
        width={width}
        height="30"
        rx="6"
        fill="#19192bea"
        stroke="#d0a973"
        strokeWidth="2"
      />
      <text
        textAnchor="middle"
        y="7"
        fontSize="22"
        stroke="none"
        fill="#fff0c1"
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
  const scale = 164 / job.reach,
    active = s.main && stationOpen(s, testZone(s));
  const point = (r: number, a: number) => [r * Math.cos(a), r * Math.sin(a)];
  const { low, high } = rotorWindow(job.degrees, s.difficulty);
  const bearing = (degrees: number) => job.start + (degrees * Math.PI) / 180;
  const targetBand = `M${point(160, bearing(low))} A160 160 0 0 1 ${point(160, bearing(high))}`;
  const screw = -36 * reach;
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
              <circle r="12" fill="#1d2423" stroke="#453830" />
              <circle r="7" fill="#509acb" stroke="#1e375b" strokeWidth="3" />
            </g>
          );
        })}
        {active &&
          !rotor &&
          Array.from({ length: Math.ceil(sweep / 7) }, (_, i) => (
            <g
              key={i}
              transform={
                "rotate(" + ((job.start * 180) / Math.PI + i * 7) + ")"
              }
            >
              <Water x={0} y={-14} w={(164 * reach) / job.feet} h={17} />
            </g>
          ))}
        {rotor ? (
          <g>
            <path
              d={"M" + point(76, job.start) + "L" + point(175, job.start)}
              stroke="#f5f3de"
              strokeDasharray="7 6"
              strokeWidth="3"
            />
            {/* Fixed dial markings surround the animated head and jet. */}
            <g fill="none">
              <circle r="160" stroke="#172a23aa" strokeWidth="9" />
              <circle
                r="160"
                stroke="#fff3c4"
                strokeWidth="4"
                strokeDasharray="2 12"
              />
              <path d={targetBand} stroke="#233526" strokeWidth="29" />
              <path d={targetBand} stroke="#a6f575" strokeWidth="22" />
              <path d={targetBand} stroke="#439837" strokeWidth="12" />
              <path
                d={`M${point(142, bearing(job.degrees))} L${point(178, bearing(job.degrees))}`}
                stroke="#36291b"
                strokeWidth="8"
              />
              <path
                d={`M${point(142, bearing(job.degrees))} L${point(178, bearing(job.degrees))}`}
                stroke="#ffdc60"
                strokeWidth="4"
              />
            </g>
            {active && (
              <RotorJet
                angle={job.start + (v.sweep * Math.PI) / 180}
                reach={164}
                ms={v.sweepMs ?? 0}
              />
            )}
            <g
              transform={
                "rotate(" + ((job.start * 180) / Math.PI + v.sweep) + ")"
              }
            >
              <Sprite name="fieldkit" id={1} x={-68} y={-68} w={136} />
            </g>
          </g>
        ) : (
          <>
            <Sprite name="fieldkit" id={0} x={-68} y={-68} w={136} />
            <g transform={`rotate(${screw})`}>
              <circle r="19" fill="url(#steelMetal)" stroke="#393240" />
              <path d="M-15 0H15" strokeWidth="6" />
              <path d="M0 0H23" stroke="#faf4c8" strokeWidth="5" />
              <circle cx="23" r="7" fill="#fff5c8" strokeWidth="2" />
            </g>
            <g transform={`translate(${point(56, angle)})`}>
              <circle r="12" fill="#30d0ea" stroke="#10334e" strokeWidth="3" />
              <circle cy="-4" cx="-3" r="4" fill="white" stroke="none" />
            </g>
          </>
        )}
      </g>
      <Note
        x={70}
        y={26}
        text={(rotor ? "Arc " : "") + Math.round(rotor ? v.sweep : sweep) + "°"}
      />
      <Note
        x={530}
        y={26}
        text={rotor ? "Goal " + job.degrees + "°" : reach.toFixed(1) + " ft"}
      />
    </g>
  );
}

function ValveBox({ s, v, p }: Scene) {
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
            <circle cx={seat[0]} cy={seat[1]} r="158" />
            {holes.map(([x, y]) => (
              <circle key={x} cx={x} cy={y} r={22} />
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
        bolts.map(([x, y], i) => (
          <g key={i}>
            {!(mask & (1 << i)) ? (
              <circle
                cx={x}
                cy={y}
                r="17"
                stroke="#ffe69c"
                strokeWidth="2"
                fill="none"
              />
            ) : (
              <text x={x + 10} y={y - 10} fill="#cff983" fontSize="22">
                ✓
              </text>
            )}
          </g>
        ))}
    </g>
  );
}
export function Illustrated(props: Scene) {
  const { s } = props,
    k = repairKind(s);
  if (k === 2) return <BodyLift {...props} />;
  if (k === 6) return <Strip {...props} />;
  if (k === 8) return <NozzleSwap {...props} />;
  if (k === 9 || k === 10) return <Hydraulics {...props} />;
  if (k === 1) return <Nozzle {...props} />;
  if ([0, 5].includes(k)) return <Trench {...props} />;

  return <ValveBox {...props} />;
}
function Ground() {
  return <Sprite name="service" id={2} x={0} y={0} w={600} h={392} />;
}

function RepairSprite({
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
                crop={step < 2 ? "250 10 380 711" : "890 10 390 711"}
                x={x - 90}
                y={y - 58}
                width={180}
              />
            ) : (
              <Sprite
                id={step < 2 ? 2 : 1}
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
          <g
            transform={`rotate(${-240 * turn} 300 182)`}
            style={{ filter: "drop-shadow(3px 4px 2px #11091499)" }}
          >
            <RepairSprite
              crop="1556 0 306 724"
              x={rotor ? 365 : 350}
              y={153}
              width={79}
            />
          </g>
          <Note x={300} y={32} text={"↶ " + Math.round(turn * 100) + "%"} />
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
function Strip({ s, p, v }: Scene) {
  const idx = s.work.step,
    y = 84 + Math.min(7, v.nicks || 0) * 14;
  return (
    <g>
      <Ground />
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
      <rect x="329" y="33" width="80" height="21" fill="#91d55c" />
      <rect x="409" y="33" width="96" height="21" fill="#c24634" />
      <rect
        x={85 + (p ? v.depth : 0) * 4.2}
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
      <Ground />
      <Sprite name="fieldkit" id={2} x={195} y={196} w={210} h={144} />
      <svg x={260} y={y - 8} width={80} height={276 - y} overflow="hidden">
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
function Hydraulics({ s, v, p }: Scene) {
  const op = operation(s),
    step = s.work.step,
    mist = repairKind(s) === 10;
  if (op.type === "mesh")
    return (
      <g>
        <Ground />
        <Sprite id={7} x={60} y={66} w={480} h={264} />
        {mesh.map(([x, y], i) => {
          const left = passes(i) - (v["m" + i] || 0),
            size = 10 + left * 9;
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
  if (mist && step === 0)
    return (
      <g>
        <Tile id={9} />
        <Tile id={10} x={374} y={66} w={118} h={118} crop="242 54 150 150" />
        <g transform="translate(221 100) rotate(67)">
          <Water row={3} x={-115} y={-213} w={230} h={218} />
        </g>
        <Note x={431} y={213} text="71 PSI" />
      </g>
    );
  if (mist)
    return (
      <g>
        <Ground />
        <defs>
          <clipPath id="regulator">
            <path d="M-11 -106H11V-88L23 -76L28 -50L44 -39V-24L55 -18V24L27 27V43L19 48V61H-19V48L-28 42V27H-55V-22L-44 -25V-40L-25 -50L-21 -76L-11 -88Z" />
          </clipPath>
        </defs>
        <g strokeWidth="4">
          <rect
            x="-5"
            y="161"
            width="246"
            height="40"
            fill="url(#steelMetal)"
          />
          <rect
            x="359"
            y="161"
            width="246"
            height="40"
            fill="url(#steelMetal)"
          />
          {[222, 359].map((x) => (
            <g key={x}>
              <rect
                x={x}
                y="156"
                width="20"
                height="50"
                fill="url(#brassMetal)"
              />
              <path d={"M" + (x + 7) + " 156v50"} stroke="#8a5028" />
            </g>
          ))}
        </g>
        <path
          d="M245 181H355"
          stroke="#ffde91"
          strokeWidth="5"
          strokeDasharray="8 7"
        />
        <g
          transform={
            "translate(" + (p?.[0] ?? 104) + " " + (p?.[1] ?? 283) + ")"
          }
        >
          <g clipPath="url(#regulator)">
            <Tile
              id={10}
              x={-55}
              y={-107}
              w={110}
              h={169}
              crop="102 60 171 281"
            />
          </g>
        </g>
      </g>
    );
  if (step === 0)
    return (
      <g>
        <Tile id={20} />
        {[100, 500].map((x, i) => (
          <g key={x}>
            <circle cx={x} cy="112" r="51" fill="#242334" />
            <svg x={x - 49} y="63" width="98" height="98">
              <defs>
                <clipPath id={"gauge" + i}>
                  <circle cx="49" cy="49" r="47" />
                </clipPath>
              </defs>
              <g clipPath={"url(#gauge" + i + ")"}>
                <Tile id={10} w={98} h={98} crop="252 68 141 140" />
              </g>
            </svg>
            <Note
              x={x}
              y={203}
              text={
                (i ? "Out " : "In ") +
                (v["p0." + i] ? (i ? "19 PSI" : "52 PSI") : "—")
              }
            />
          </g>
        ))}
      </g>
    );
  return (
    <g>
      <Ground />
      <Tile id={20} h={162} crop="2 0 414 195" />
      <ellipse
        cx="300"
        cy="156"
        rx="83"
        ry="22"
        fill="#201d26"
        stroke="#494355"
        strokeWidth="10"
      />
      <g
        transform={
          "translate(" +
          (p?.[0] ?? 300) +
          " " +
          (p?.[1] ?? (step === 1 ? 186 : 277)) +
          ")"
        }
      >
        <g transform="translate(0 24) rotate(90)">
          <Sprite id={7} x={-89} y={-54} w={178} h={108} />
        </g>
        {mesh.map(([x, y], i) =>
          step === 1 || !(v["m" + i] >= passes(i)) ? (
            <Sprite
              key={i}
              name="fieldkit"
              id={7}
              x={(x - 300) * 0.263 - 6}
              y={(y - 196) * 0.68 + 17}
              w={13}
              h={13}
            />
          ) : null,
        )}
      </g>
    </g>
  );
}

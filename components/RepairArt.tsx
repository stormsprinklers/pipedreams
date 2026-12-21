import { Sprite, Water } from "./Sprites";
import { StationBoard } from "./StationBoard";
import { Illustrated, Tile, SoilCover, ValveBox, RepairSprite } from "./Illustrated";
import { Prop, Scene, Head, TestRig, type Part } from "./ServiceSprites";
import { repairKind, stationOpen, testZone, type Save } from "@/game/calls";
import {
  operation,
  isRotor,
  dist,
  locator,
  type Op,
  type Point,
  type Values,
} from "@/game/repairs";

type Props = {
  s: Save;
  v: Values;
  p: Point | null;
  hint: boolean;
};
function Tag({ x, y, label }: { x: number; y: number; label: string }) {
  const w = label.length * 10 + 24;
  return (
    <g transform={"translate(" + x + " " + y + ")"}>
      <rect
        x={-w / 2}
        y={-16}
        width={w}
        height={32}
        rx={6}
        fill="#292638"
        stroke="#e6ad65"
        strokeWidth="2"
      />
      <text
        fill="#fff3ce"
        stroke="none"
        fontSize="18"
        y={6}
        textAnchor="middle"
      >
        {label}
      </text>
    </g>
  );
}
function Ring({ at, r = 30 }: { at: Point; r?: number }) {
  return (
    <circle
      cx={at[0]}
      cy={at[1]}
      r={r}
      fill="none"
      stroke="#fff5ad"
      strokeWidth="3"
      strokeDasharray="7 6"
    />
  );
}
function Adjustment({
  id,
  op,
  v,
  live,
}: {
  id: number;
  op: Extract<Op, { type: "tune" }>;
  v: Values;
  live: boolean;
}) {
  const n = v[op.key] ?? op.start,
    angle =
      (300 * ((v[op.key + "Raw"] ?? n) - op.min)) / (op.max - op.min) - 150;
  const readout =
    op.key === "split"
      ? n * 2 + " / " + (120 - n) * 2 + " GPH"
      : op.label;
  if (id === 13) {
    const reach = 30 + (3 - n) * 2;
    return (
      <>
        <image href="/assets/tiles/rotor-range.png" width={600} height={392} preserveAspectRatio="none" />
        <Prop part="flag" x={542} y={229} w={43} />
        {live && (
          <svg x={88} y={88} width={512} height={220} overflow="hidden">
            <image className="radiusStream" href="/assets/tiles/radius-stream.png" width={4096} height={1980} y={-n * 220} />
          </svg>
        )}
        <Tag x={472} y={38} label="Lawn edge · 30 ft" />
        <Tag x={139} y={325} label={live ? n > 3 ? "Short throw" : n < 3 ? "Overspray" : "Even coverage" : "No flow"} />
        <Tag x={454} y={325} label={reach + " ft"} />
        <g transform={`translate(300 325) rotate(${angle})`}>
          <defs><clipPath id="radiusScrew"><circle r={45} /></clipPath></defs>
          <circle r={49} fill="#261f2a" stroke="#ffdf91" strokeWidth={3} />
          <g clipPath="url(#radiusScrew)">
            <Tile id={6} x={-648} y={-1013} w={1736} h={1960} />
          </g>
          <circle cy={-44} r={9} fill="#69dffd" strokeWidth={3} />
        </g>
      </>
    );
  }
  if (id === 11 || id === 12)
    return (
      <>
        <Scene sheet="brass" id={3} />
        <Prop part="regulator" x={302} y={163} w={277} h={295} />
        <Prop part="knob" x={300} y={273} w={124} angle={angle} />
        <Tag x={450} y={283} label={"Set " + n + " " + op.unit} />
      </>
    );
  return (
    <>
      {id === 25 ? (
        <>
          <Scene sheet="beds" id={4} />
          <Prop part="tube" x={300} y={150} w={790} h={67} />
          <Prop part="reducer" x={300} y={150} w={266} />
        </>
      ) : id === 24 ? (
        <>
          <Scene sheet="beds" id={4} />
          {[115, 478].map((x, i) => (
            <g key={x}>
              <Prop part="tube" x={x} y={132} w={336} h={60} />
              <Prop part="barb" x={x} y={132} w={142} />
              <Tag x={x} y={210} label={(i ? 120 - n : n) + " emitters"} />
            </g>
          ))}
        </>
      ) : (
        <Scene sheet="brass" id={2} />
      )}
      <rect x="213" y="185" width="174" height="168" rx="18" fill="#332735" stroke="#edb165" />
      <Prop part="knob" x={300} y={260} w={145} angle={angle} />
      <Tag x={300} y={35} label={readout} />
      <Tag x={300} y={367} label={n + " " + op.unit} />
    </>
  );
}
function Bank({ x, y, w }: { x: number; y: number; w: number }) {
  return (
    <g transform={"translate(" + x + " " + y + ") scale(" + w / 340 + ")"}>
      <Prop part="header" x={0} y={45} w={340} />
      {[-105, 0, 105].map((a) => (
        <Prop key={a} part="valve" x={a} y={-47} w={96} />
      ))}
    </g>
  );
}
const fittings: Record<string, [Part, number]> = {
  "Check valve": ["check", 71],
  "Torn diaphragm": ["torn", 186],
  Diaphragm: ["diaphragm", 186],
  "Return spring": ["spring", 108],
  "Ball valve": ["ball", 142],
  "Sch 80 manifold": ["header", 201],
  "Union valve": ["valve", 85],
  "Failed stop": ["stop", 272],
  "Stop and waste": ["stop", 272],
  "Locator clip": ["clip", 127],
  "Marker flag": ["flag", 61],
  "Goof plug": ["plug", 79],
  "Barbed coupling": ["barb", 190],
  "Figure-eight": ["end", 124],
  "Drip elbow": ["elbow", 131],
  "Drip reducer": ["reducer", 176],
  "Gel connector": ["cap", 109],
  "Common return": ["common", 157],
};
function Moving({
  op,
  p,
}: {
  op: Extract<Op, { type: "drag" }>;
  p: Point | null;
}) {
  const [x, y] = p ?? op.from,
    part = fittings[op.item];
  if (part) return <Prop part={part[0]} x={x} y={y} w={part[1]} />;
  switch (op.item) {
    case "Pressure regulator":
      return <Prop part="regulator" x={x} y={y - 60} w={244} />;
    case "Adapter plug":
    case "24 VAC adapter":
      return <Adapter x={x} y={y} />;
    case "Valve bank":
      return <Bank x={x} y={y} w={340} />;
    case "Original body":
    case "Pop-up body":
      return <Sprite id={1} x={x - 59} y={y - 92} w={118} h={184} />;
    default:
      return <Sprite name="extras" id={4} x={x - 66} y={y - 66} w={132} />;
  }
}
function Adapter({ x, y }: { x: number; y: number }) {
  const inserted = dist([x, y], [102, 210]) < 36;
  return (
    <svg x={x - 70} y={y - (inserted ? 50 : 87)} width={140} height={176} overflow="hidden">
      <Prop part="adapter" x={70} y={inserted ? 50 : 87} w={136} />
    </svg>
  );
}
function StemCheck({
  press,
  point,
  grade = 48,
}: {
  press: boolean;
  point: Point | null;
  grade?: number;
}) {
  const seat = press ? 239 : 148 + grade;
  const top = press ? 140 : seat - 78;
  const y = Math.min(seat, Math.max(top, point?.[1] ?? (press ? top : seat)));
  return (
    <>
      <image
        href="/assets/tiles/rotor-turf.png"
        width={600}
        height={400}
        y={-4}
      />
      <defs>
        <clipPath id="buriedBody">
          <path d="M190 0H410V210Q300 310 190 210Z" />
        </clipPath>
        <clipPath id="stemSeal">
          <rect x={266} y={0} width={68} height={seat + 6} rx={8} />
        </clipPath>
      </defs>
      <g clipPath="url(#buriedBody)">
        <Sprite id={1} x={211} y={seat - 27} w={178} h={272} />
        <g clipPath="url(#stemSeal)">
          <Sprite
            name="extras"
            crop={[938, 425, 219, 268]}
            x={255}
            y={y - 20}
            w={90}
            h={110}
          />
        </g>
      </g>
    </>
  );
}
export function DrainScene({ s }: { s: Save }) {
  return (
    <>
      <Scene sheet="beds" id={2} />
      <Water row={2} x={402} y={229} w={176} h={75} />
      {[[110,117],[300,170],[490,229]].map(([x,y]) =>
        isRotor(s) ? (
          <RepairSprite key={x} crop="890 10 390 228" x={x-26} y={y+4} width={52} />
        ) : <Head key={x} x={x} y={y} size={64} up={false} />
      )}
    </>
  );
}
function Hardware({ s, v, p }: Props) {
  const op = operation(s),
    id = repairKind(s) + 1,
    live = s.main && stationOpen(s, testZone(s)),
    step = s.work.step,
    progress = v["p" + step] || 0;
  const turning = op.type === "turn" ? progress * op.amount : 0;
  switch (id) {
    case 17:
    case 33: {
      if (
        id === 33 ||
        (id === 17 && op.type === "drag" && op.item === "Spring test")
      )
        return (
          <>
            <StemCheck
              press={id === 17}
              point={op.type === "drag" ? p : null}
              grade={v.grade}
            />
            {op.type === "lift" && (
              <>
                <path
                  d="M135 148H215M385 148H465"
                  stroke="#fff5ad"
                  strokeWidth={3}
                />
                <Tag x={107} y={112} label="Turf level" />
              </>
            )}
          </>
        );
      return (
        <>
          {op.type === "drag" ? (
            <>
              <image href="/assets/tiles/rotor-turf.png" width={600} height={400} y={-4} />
            </>
          ) : (
            <StemCheck press={false} point={null} grade={op.type === "lift" ? v.grade : 22} />
          )}
          {op.type === "wipe" && (
            <g opacity={1 - progress}>
              <Sprite name="fieldkit" id={7} x={238} y={154} w={59} h={38} />
            </g>
          )}
          {op.type === "turn" && (
            <g transform={`rotate(${turning} 300 182)`} style={{ filter: "drop-shadow(3px 4px 2px #11091499)" }}>
              <RepairSprite crop="1556 0 306 724" x={350} y={153} width={79} />
            </g>
          )}
          {op.type === "lift" && (
            <>
              <path d="M135 148H215M385 148H465" stroke="#fff5ad" strokeWidth={3} />
              <Tag x={107} y={112} label="Turf level" />
            </>
          )}
        </>
      );
    }
    case 16:
      return step < 2 || step === 5 ? (
        <>
          <Tile id={6} x={0} y={-104} w={600} h={600} />
          {op.type === "turn" && (
            <Prop
              part="driver"
              x={op.at[0]}
              y={op.at[1]}
              angle={turning}
              w={112}
            />
          )}
        </>
      ) : (
        <>
          <Sprite name="service" id={1} x={0} y={-107} w={600} />
          {step === 4 && <Prop part="diaphragm" x={300} y={235} w={186} />}
        </>
      );
    case 18:
    case 19:
    case 31: {
      const open = step > 0 && step < (id === 18 ? 4 : id === 19 ? 3 : 5);
      return (
        <>
          <Scene
            sheet="brass"
            id={open && id !== 19 ? 1 : 0}
            x={id === 18 ? -187 : id === 31 ? -7 : -62}
            y={id === 18 ? -22 : -10}
            w={id === 18 ? 790 : 720}
            h={id === 18 ? 522 : 475}
          />
          {id === 19 && step === 0 && s.main && (
            <Water row={1} x={408} y={19} w={131} h={161} />
          )}
          {id === 31 && step === 0 && s.main && (
            <Water row={2} x={230} y={184} w={160} h={55} />
          )}
          {id === 18 && step === 2 && (
            <g opacity={1 - progress}>
              <Sprite name="fieldkit" id={7} x={117} y={151} w={45} h={34} />
            </g>
          )}
          {id === 19 && op.type === "turn" && (
            <g transform={`rotate(${turning} 460 162)`}>
              <RepairSprite crop="1556 0 306 724" x={425} y={135} width={70} />
            </g>
          )}
          {open && op.type === "turn" && id !== 19 && (
            <Prop
              part="driver"
              x={op.at[0]}
              y={op.at[1]}
              w={127}
              angle={turning}
            />
          )}
        </>
      );
    }
    case 20:
      return (
        <>
          <Scene sheet="brass" id={4} />
          {step === 0 && (
            <>
              <Bank x={300} y={185} w={340} />
              <g opacity={1 - progress}>
                <Water row={2} x={18} y={60} w={561} h={303} />
              </g>
            </>
          )}
          {step >= 3 && <Prop part="header" x={300} y={215} w={349} />}
          {[194, 300, 406].slice(0, Math.max(0, step - 3)).map((x) => (
            <Prop key={x} part="valve" x={x} y={147} w={95} />
          ))}
        </>
      );
    case 21:
      return (
        <>
          <TestRig id={2} />
          {step < 3 && <Prop part="stop" x={300} y={163} w={272} />}
          {step === 0 && (
            <g transform={`translate(300 48) scale(${Math.max(0.17, Math.cos(turning * Math.PI / 180))} 1)`}>
              <Prop part="key" x={0} y={0} w={82} />
            </g>
          )}
          {step === 1 && s.main && <Water row={2} x={251} y={197} w={164} h={80} />}
        </>
      );
    case 22: {
      if (!step) return <Scene sheet="electric" id={2} />;
      const q: Point = p ?? [v.rx ?? 140, v.ry ?? 235];
      return (
        <>
          <Scene sheet="beds" id={3} />
          {step === 1 ? (
            <>
              <Sprite
                name="extras"
                id={1}
                x={q[0] - 78}
                y={q[1] - 147}
                w={156}
              />
              <Tag
                x={300}
                y={32}
                label={
                  "Signal " +
                  Math.max(0, Math.round(100 - dist(q, locator(s)) * 0.41)) +
                  "%"
                }
              />
            </>
          ) : (
            <Tile id={16} y={-72} h={536} />
          )}
        </>
      );
    }
    case 23:
    case 24: {
      const cut = op.type === "drag" && step > 0 && (id === 24 || step === 2);
      return (
        <>
          <Scene sheet="beds" id={4} />
          {id === 24 ? (
            <>
              <Prop part="tube" x={67} y={201} w={cut ? 305 : 343} h={59} />
              <Prop
                part="tube"
                x={cut ? 431 : 522}
                y={201}
                w={cut ? 130 : 220}
                h={59}
              />
              <Prop part="elbow" x={477} y={236} w={127} angle={90} />
              <Prop part="tube" x={507} y={363} w={206} h={58} angle={90} />
              {!cut && (
                <>
                  <Prop
                    part="tube"
                    x={258}
                    y={181}
                    w={135}
                    h={55}
                    angle={-23}
                  />
                  <Prop part="tube" x={346} y={174} w={128} h={29} angle={29} />
                  <Prop part="tube" x={411} y={202} w={109} h={57} />
                </>
              )}
            </>
          ) : (
            <>
              <Prop part="tube" x={64} y={201} w={344} h={60} />
              <Prop part="tube" x={442} y={201} w={171} h={60} />
              {!cut && step < 3 && (
                <>
                  <Prop part="tube" x={240} y={197} w={135} h={60} angle={-6} />
                  <Prop part="tube" x={360} y={201} w={133} h={60} angle={7} />
                </>
              )}
            </>
          )}
          {id === 23 && step > 0 && (
            <Prop part="plug" x={122} y={183} w={68} angle={90} />
          )}
          {step >= 3 && <Prop part="barb" x={300} y={201} w={221} />}
          {op.type === "wipe" && live && <Water x={512} y={129} w={112} h={87} />}
          {id === 23 && !step && (
            <>
              <svg x={113} y={183} width={18} height={20} viewBox="51 174 25 80" preserveAspectRatio="none" overflow="hidden">
                <image href="/assets/tiles/garden.png" width={1254} height={1254} preserveAspectRatio="none" />
              </svg>
              {live && <Water row={1} x={67} y={39} w={110} h={155} />}
            </>
          )}
        </>
      );
    }
    case 25:
      return (
        <>
          <Scene sheet="beds" id={4} />
          <Prop part="tube" x={115} y={202} w={504} h={63} />
          <Prop part="tube" x={579} y={202} w={201} h={63} />
          <Prop part="barb" x={246} y={202} w={197} />
          {!step && <Prop part="reducer" x={412} y={203} w={155} />}
        </>
      );

    case 26:
    case 29:
    case 34: {
      if (op.label === "Fault reset")
        return (
          <>
            <Scene sheet="electric" id={1} />
            <Prop part="knob" x={362} y={189} w={102} angle={turning} />
          </>
        );
      if (op.label === "New solenoid" || op.label === "Solenoid")
        return <ValveBox s={s} v={v} p={p} />;
      const meter = op.type === "probe" && id !== 34;
      return (
        <>
          {meter ? (
            <>
              <svg width={218} height={392} viewBox="253 0 218 392" overflow="hidden">
                <Scene sheet="electric" id={0} />
              </svg>
              <svg x={222} width={378} height={392} viewBox="95 0 378 392" overflow="hidden">
                <Scene sheet="electric" id={4} />
              </svg>
            </>
          ) : <Scene sheet="electric" id={4} />}
          {id === 34 && step === 0 && (
            <g opacity={1 - progress}>
              <Water row={2} x={27} y={70} w={551} h={271} />
            </g>
          )}
          {id === 34 && step === 1 && s.main && (
            <Water row={1} x={348} y={4} w={102} h={146} />
          )}
        </>
      );
    }
    case 27:
      return (
        <>
          <TestRig id={3} />
          {step === 0 && <Adapter x={102} y={210} />}
        </>
      );
    case 30:
      return <StationBoard step={step} progress={progress} p={p} />;
    case 32:
      return op.type === "probe" ? (
        <>
          <Scene sheet="beds" id={0} />
          {op.nodes.map(([x, y], i) => (
            <g key={x}>
              {live && [-1, 1].map((d) => (
                <g
                  key={d}
                  transform={
                    "translate(" + x + " " + y + ") scale(" + d + " 1)"
                  }
                >
                  <Water
                    x={0}
                    y={i === 2 ? -52 : -99}
                    w={i === 2 ? 59 : 155}
                    h={i === 2 ? 64 : 126}
                  />
                </g>
              ))}
              <Head x={x} y={live ? y - 8 : y + 30} size={31} up={live} />
            </g>
          ))}
        </>
      ) : (
        <Scene sheet="roots" id={1} />
      );
    default:
      return null;
  }
}
export function RepairArt(props: Props) {
  const { s, p, v, hint } = props,
    op = operation(s),
    id = repairKind(s) + 1,
    key = "p" + s.work.step,
    done = v[key] || 0;
  const early = id <= 12 || id === 15;
  return (
    <>
      {op.type === "tune" ? (
        <Adjustment id={id} op={op} v={v} live={s.main && stationOpen(s, testZone(s))} />
      ) : early ? (
        <>
          <defs>
            {[
              ["#a1b8bd", "#f3fff8", "#738995"],
              ["#f8b444", "#ffe599", "#a26338"],
            ].map(([a, b, c], i) => (
              <linearGradient
                key={i}
                id={i ? "brassMetal" : "steelMetal"}
                x2="0"
                y2="1"
              >
                <stop stopColor={a} />
                <stop offset=".25" stopColor={b} />
                <stop offset=".7" stopColor={a} />
                <stop offset="1" stopColor={c} />
              </linearGradient>
            ))}
          </defs>
          <Illustrated {...props} />
        </>
      ) : (
        <>
          <Hardware {...props} />
          {op.type === "dig" && (
            <SoilCover
              v={v}
              cover={
                id === 21 ? (
                  <Tile id={1} crop="4 282 410 130" />
                ) : id === 32 ? (
                  <Scene sheet="roots" id={0} />
                ) : id === 33 ? (
                  <Sprite name="service" id={2} x={0} y={-106} w={600} />
                ) : id === 22 ? (
                  <Scene sheet="beds" id={3} />
                ) : undefined
              }
            />
          )}
          {op.type === "probe" &&
            id !== 32 &&
            op.nodes.map(([x, y, label, result], i) => (
              <g key={i}>
                <Ring at={[x, y]} />
                {id !== 30 && <Tag x={id === 27 && i < 2 ? 218 : x} y={id === 27 && i < 2 ? y - 16 : y - 57} label={label} />}
                {!!v[key + "." + i] && <Tag x={id === 27 && i < 2 ? 218 : x} y={id === 27 && i < 2 ? y + 18 : y + 58} label={result} />}
              </g>
            ))}
          {op.type === "drag" && (
            <>
              {(p || hint) && <Ring at={op.to} r={35} />}
              {id !== 30 &&
                op.item !== "New solenoid" &&
                op.item !== "Spring test" &&
                op.item !== "Travel test" && <Moving op={op} p={p} />}
              {id === 30 && hint && !p && <Ring at={op.from} r={25} />}
              {id !== 30 && op.from[1] > 300 && (
                <Tag x={113} y={355} label={op.item} />
              )}
            </>
          )}
          {(op.type === "turn" || op.type === "wipe") && (
            <>
              <Ring at={op.at} r={62} />
              <Tag
                x={300}
                y={360}
                label={
                  op.label +
                  " " +
                  (op.type === "turn" ? (op.amount > 0 ? "↻ " : "↶ ") : "") +
                  Math.round(done * 100) +
                  "%"
                }
              />
              {op.type === "wipe" &&
                (op.label === "Sump pump" ? (
                  <Prop
                    part="pump"
                    x={p?.[0] ?? 300}
                    y={p?.[1] ?? 185}
                    w={147}
                  />
                ) : (
                  op.label !== "Flush line" && op.label !== "Drain inspection" && (
                    <Sprite
                      id={8}
                      x={(p?.[0] ?? op.at[0]) - 39}
                      y={(p?.[1] ?? op.at[1]) - 64}
                      w={120}
                      h={96}
                    />
                  )
                ))}
            </>
          )}
          {op.type === "cuts" &&
            [v.cutL || 212, v.cutR || 388].map((x, i) => (
              <path
                key={x}
                d={"M" + x + " 131v132"}
                fill="none"
                stroke={v[i ? "cutR" : "cutL"] ? "#86ed89" : "#fff1bc"}
                strokeWidth="4"
                strokeDasharray="9 5"
              />
            ))}
        </>
      )}
      {p && op.type === "dig" && (
        <Sprite
          name="fieldkit"
          id={8}
          x={p[0] - 28}
          y={p[1] - 108}
          w={112}
          h={137}
        />
      )}
      {p && op.type === "cuts" && (
        <Sprite name="extras" id={0} x={p[0] - 49} y={p[1] - 35} w={115} />
      )}
    </>
  );
}

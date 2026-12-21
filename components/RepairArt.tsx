import { Sprite, Water } from "./Sprites";
import { StationBoard } from "./StationBoard";
import { Illustrated, Tile, SoilCover } from "./Illustrated";
import { Prop, Scene, Head, type Part } from "./ServiceSprites";
import { repairKind, type Save } from "@/game/calls";
import {
  operation,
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
}: {
  id: number;
  op: Extract<Op, { type: "tune" }>;
  v: Values;
}) {
  const n = v[op.key] ?? op.start,
    angle =
      (300 * ((v[op.key + "Raw"] ?? n) - op.min)) / (op.max - op.min) - 150;
  const readout =
    op.key === "split"
      ? n * 2 + " / " + (120 - n) * 2 + " GPH"
      : op.key === "close"
        ? Math.round(30 + 60 / n) + " PSI surge"
        : op.key === "diffuser"
          ? n < 4
            ? "Dry near head"
            : n > 6
              ? "Short of flag"
              : "Even coverage"
          : op.label;
  if (id === 11)
    return (
      <>
        <Scene sheet="brass" id={3} />
        <Prop part="regulator" x={300} y={155} w={244} />
        <Prop part="knob" x={300} y={260} w={158} angle={angle} />
        <Tag x={455} y={295} label={n + " PSI"} />
      </>
    );
  return (
    <>
      {id === 13 ? (
        <>
          <Scene sheet="beds" id={3} />
          <Prop part="flag" x={510} y={109} w={56} />
          <Prop part="impact" x={100} y={189} w={120} />
          <Water x={133} y={18} w={Math.min(440, 515 - n * 20)} h={150} />
          {n > 0 && <Water row={3} x={65} y={116} w={70 + n * 20} h={72} />}
        </>
      ) : id === 25 ? (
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
              <Prop part="tube" x={x} y={132} w={260} />
              <Prop part="barb" x={x} y={132} w={142} />
              <Tag x={x} y={210} label={(i ? 120 - n : n) + " emitters"} />
            </g>
          ))}
        </>
      ) : (
        <Scene sheet="brass" id={2} />
      )}
      <Prop part="knob" x={300} y={260} w={198} angle={angle} />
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
  Regulator: ["regulator", 110],
  "Check valve": ["check", 71],
  "Torn diaphragm": ["torn", 186],
  Diaphragm: ["diaphragm", 141],
  "Return spring": ["spring", 108],
  "Ball valve": ["ball", 142],
  "Sch 80 manifold": ["header", 201],
  "Union valve": ["valve", 85],
  "Failed stop": ["stop", 203],
  "Stop and waste": ["stop", 203],
  "Locator clip": ["clip", 127],
  "Marker flag": ["flag", 61],
  "Goof plug": ["plug", 79],
  "Barbed coupling": ["barb", 190],
  "Figure-eight": ["end", 124],
  "Drip elbow": ["elbow", 131],
  "Drip reducer": ["reducer", 176],
  "Gel connector": ["cap", 109],
  "Adapter plug": ["adapter", 130],
  "24 VAC adapter": ["adapter", 98],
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
    case "Valve bank":
      return <Bank x={x} y={y} w={p ? 244 : 340} />;
    case "New solenoid":
      return <Sprite x={x - 56} y={y - 61} w={112} h={122} />;
    case "Original body":
    case "Pop-up body":
      return <Sprite id={1} x={x - 59} y={y - 92} w={118} h={184} />;
    default:
      return <Sprite name="extras" id={4} x={x - 66} y={y - 66} w={132} />;
  }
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
function Hardware({ s, v, p }: Props) {
  const op = operation(s),
    id = repairKind(s) + 1,
    step = s.work.step,
    progress = v["p" + step] || 0;
  const turning = op.type === "turn" ? progress * op.amount : 0;
  switch (id) {
    case 12:
      return <Scene sheet="brass" id={step ? 3 : 2} />;
    case 15:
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
      if (op.type === "probe")
        return (
          <>
            <Scene sheet="beds" id={2} />
            {op.nodes.map(([x, y], i) => (
              <g key={x}>
                {i === 2 && (
                  <Water row={2} x={x - 88} y={y - 15} w={176} h={75} />
                )}
                <Head x={x} y={y - 15} size={64} up={false} />
              </g>
            ))}
          </>
        );
      const open = op.type === "drag",
        grade = op.type === "lift" ? (v.grade ?? 48) : 0;
      return (
        <>
          <Sprite name="service" id={3} x={0} y={-106} w={600} />
          {id === 15 && step === 3 && (
            <Prop part="check" x={300} y={236} w={60} />
          )}
          {!open && (
            <g
              transform={
                "translate(300 " + (190 + grade) + ") rotate(" + turning + ")"
              }
            >
              <Sprite id={1} x={-66} y={-103} w={132} h={205} />
              {op.type === "wipe" && (
                <g opacity={1 - progress}>
                  <Sprite
                    name="fieldkit"
                    id={7}
                    x={-58}
                    y={-66}
                    w={59}
                    h={38}
                  />
                </g>
              )}
            </g>
          )}
          {op.type === "lift" && (
            <>
              <path
                d="M90 95H220M380 95H510"
                stroke="#fff5ad"
                strokeWidth={3}
                strokeDasharray="8 6"
              />
              <Tag x={115} y={62} label="Turf level" />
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
          {step === 4 && <Prop part="diaphragm" x={300} y={185} w={180} />}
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
            x={id === 18 ? -120 : id === 31 ? 0 : -62}
            y={-4}
            w={720}
            h={475}
          />
          {id === 19 && step === 0 && (
            <Water row={1} x={408} y={19} w={131} h={161} />
          )}
          {id === 31 && step === 0 && (
            <Water row={2} x={230} y={184} w={160} h={55} />
          )}
          {id === 18 && step === 2 && (
            <g opacity={1 - progress}>
              <Sprite name="fieldkit" id={7} x={117} y={151} w={45} h={34} />
            </g>
          )}
          {open && op.type === "turn" && (
            <Prop
              part={id === 19 ? "ball" : "driver"}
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
          <Scene sheet="roots" id={2} />
          {step < 3 && <Prop part="stop" x={300} y={205} w={221} />}
          {step === 0 && (
            <Prop part="key" x={305} y={81} w={131} angle={turning} />
          )}
          {step === 1 && <Water row={2} x={258} y={245} w={164} h={80} />}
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
            <Sprite name="extras" id={3} x={178} y={74} w={244} />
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
          {op.type === "wipe" && <Water x={486} y={154} w={134} h={129} />}
          {id === 23 && !step && (
            <Water row={1} x={67} y={39} w={110} h={155} />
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
            <Scene sheet="electric" id={1} x={-249} y={-12} w={600} />
            <Prop part="knob" x={118} y={175} w={102} angle={turning} />
            <Scene sheet="electric" id={5} x={340} w={260} />
          </>
        );
      const meter = op.type === "probe" && id !== 34;
      return (
        <>
          <Scene
            sheet="electric"
            id={4}
            x={meter ? 166 : 0}
            w={meter ? 434 : 600}
          />
          {meter && <Scene sheet="electric" id={1} x={0} w={172} />}
          {op.label === "New solenoid" && (
            <Sprite name="service" id={0} x={0} y={-100} w={600} />
          )}
          {op.label === "Solenoid" && (
            <Prop part="driver" x={396} y={163} w={100} angle={turning} />
          )}
          {id === 34 && step === 0 && (
            <g opacity={1 - progress}>
              <Water row={2} x={27} y={70} w={551} h={271} />
            </g>
          )}
          {id === 34 && step === 1 && (
            <Water row={1} x={348} y={4} w={102} h={146} />
          )}
        </>
      );
    }
    case 27:
      return (
        <>
          <Scene sheet="electric" id={3} />
          {step === 0 && <Prop part="adapter" x={304} y={225} w={130} />}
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
              {[-1, 1].map((d) => (
                <g
                  key={d}
                  transform={
                    "translate(" + x + " " + y + ") scale(" + d + " 1)"
                  }
                >
                  <Water
                    x={0}
                    y={i === 2 ? -35 : -99}
                    w={i === 2 ? 59 : 155}
                    h={i === 2 ? 64 : 126}
                  />
                </g>
              ))}
              <Head x={x} y={y - 8} size={45} />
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
  const early = id <= 11;
  return (
    <>
      {op.type === "tune" ? (
        <Adjustment id={id} op={op} v={v} />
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
                id === 32 ? (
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
                {id !== 30 && <Tag x={x} y={y - 57} label={label} />}
                {!!v[key + "." + i] && <Tag x={x} y={y + 58} label={result} />}
              </g>
            ))}
          {op.type === "drag" && (
            <>
              {(p || hint) && <Ring at={op.to} r={35} />}
              {id !== 30 &&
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
                  op.label !== "Flush line" && (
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

import { Sprite } from "./Sprites";

type Back = "beds" | "brass" | "electric" | "roots";
type Sheet = "garden" | "mechanical" | "wiring";
type Placement = {
  x: number;
  y: number;
  w: number;
  h?: number;
  angle?: number;
};
export function Scene({
  sheet,
  id,
  x = 0,
  y = 0,
  w = 600,
  h = 392,
}: { sheet: Back; id: number } & Partial<Placement>) {
  return (
    <svg
      x={x}
      y={y}
      width={w}
      height={h}
      viewBox={[
        (id % 2) * 600 + 5,
        Math.floor(id / 2) * 400 + 5,
        590,
        390,
      ].join(" ")}
      preserveAspectRatio="xMidYMid slice"
      overflow="hidden"
    >
      <image
        href={"/assets/tiles/" + sheet + ".png"}
        width="1200"
        height="1200"
        preserveAspectRatio="none"
      />
    </svg>
  );
}

// Full scenes keep the test points, threads and mounting hardware together.
export function TestRig({ id }: { id: 0 | 1 | 2 | 3 }) {
  return (
    <svg
      width={600}
      height={392}
      viewBox={[(id % 2) * 768 + 3, Math.floor(id / 2) * 512 + 5, 762, 502].join(" ")}
      preserveAspectRatio="none"
      overflow="hidden"
    >
      <image href="/assets/tiles/test-rigs.png" width="1536" height="1024" />
    </svg>
  );
}

// Props are centered on their interaction anchors. The original transparent margins
// remain part of each frame so turning a fitting never changes its size.
const parts = {
  diaphragm: ["mechanical", 0],
  torn: ["mechanical", 1],
  spring: ["mechanical", 2],
  valve: ["mechanical", 3],
  header: ["mechanical", 4],
  pump: ["mechanical", 5],
  ball: ["mechanical", 6],
  stop: ["mechanical", 7],
  key: ["mechanical", 8],
  tube: ["garden", 0],
  barb: ["garden", 1],
  elbow: ["garden", 2],
  plug: ["garden", 3],
  end: ["garden", 4],
  reducer: ["garden", 5],
  check: ["garden", 6],
  flag: ["garden", 7],
  impact: ["garden", 8],
  cap: ["wiring", 0],
  adapter: ["wiring", 1],
  clip: ["wiring", 2],
  red: ["wiring", 3],
  yellow: ["wiring", 4],
  common: ["wiring", 5],
  knob: ["wiring", 6],
  regulator: ["wiring", 7],
  driver: ["wiring", 8],
} satisfies Record<string, [Sheet, number]>;
export type Part = keyof typeof parts;
export function Prop({
  part,
  x,
  y,
  w,
  h = w,
  angle = 0,
}: { part: Part } & Placement) {
  const [file, index] = parts[part];
  const crops: Partial<Record<Part, number[]>> = {
    diaphragm: [0, 0, 418, 382],
    torn: [418, 0, 418, 382],
    spring: [836, 0, 418, 382],
    valve: [76, 380, 272, 414],
    header: [419, 447, 414, 270],
    pump: [889, 392, 346, 387],
    ball: [21, 819, 395, 328],
    stop: [435, 818, 385, 336],
    key: [856, 793, 367, 434],
    tube: [55, 168, 313, 92],
    barb: [430, 122, 396, 167],
    elbow: [906, 59, 276, 289],
    plug: [80, 482, 264, 182],
    end: [449, 468, 301, 191],
    reducer: [796, 475, 409, 180],
    check: [113, 777, 222, 385],
    flag: [497, 746, 233, 448],
    impact: [870, 737, 319, 460],
    adapter: [450, 14, 331, 406],
    red: [47, 483, 320, 250],
    yellow: [473, 483, 320, 250],
    common: [880, 483, 334, 250],
    regulator: [435, 801, 369, 446],
  };
  const rect = crops[part] ?? [
    (index % 3) * 418,
    Math.floor(index / 3) * 418,
    418,
    418,
  ];
  const height = h === w ? (w * rect[3]) / rect[2] : h;
  return (
    <g style={{ filter: "drop-shadow(2px 4px 2px #180e1a80)" }} transform={"translate(" + x + " " + y + ") rotate(" + angle + ")"}>
      <svg
        x={-w / 2}
        y={-height / 2}
        width={w}
        height={height}
        viewBox={rect.join(" ")}
        overflow="hidden"
        preserveAspectRatio="none"
      >
        <image
          href={"/assets/tiles/" + file + ".png"}
          width="1254"
          height="1254"
          preserveAspectRatio="none"
        />
      </svg>
    </g>
  );
}
export function Head({
  x,
  y,
  up = true,
  size = 44,
}: {
  x: number;
  y: number;
  up?: boolean;
  size?: number;
}) {
  return (
    <Sprite
      name="extras"
      crop={[938, 425, 219, up ? 391 : 118]}
      x={x - size / 2}
      y={y}
      w={size}
      h={size * (up ? 1.79 : 0.54)}
    />
  );
}

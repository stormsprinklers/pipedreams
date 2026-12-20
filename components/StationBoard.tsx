import { useId } from "react";
import type { Point } from "@/game/repairs";
import { Sprite } from "./Sprites";

const board = "/assets/tiles/terminals.png";
const ports = [164, 308];
const resting = [115, 357];

// Animate the screw face inside its stationary collar, keeping the socket fixed.
function Screw({ x, angle }: { x: number; angle: number }) {
  const id = useId();
  return (
    <>
      <defs>
        <clipPath id={id}>
          <circle r={31} />
        </clipPath>
      </defs>
      <g
        transform={"translate(" + x + " 134) scale(1 .86)"}
        clipPath={"url(#" + id + ")"}
      >
        <g transform={"rotate(" + angle + ") scale(1 " + 1 / 0.86 + ")"}>
          <image
            href={board}
            width={600}
            height={392}
            x={-x}
            y={-134}
            preserveAspectRatio="none"
          />
        </g>
      </g>
    </>
  );
}

// The copper and jacket share a contact point. The lower length pivots
// toward its original cable entry even after the leads cross.
function Lead({ yellow, tip }: { yellow: boolean; tip: Point }) {
  const [x, y] = tip;
  const base = yellow ? 342 : 130;
  const top = Math.min(42, Math.max(0, y - 244));
  const joint = y + top + 12;
  const angle =
    (Math.atan2(x - base, Math.max(36, 406 - joint)) * 180) / Math.PI;
  return (
    <g
      style={{ filter: yellow ? "hue-rotate(47deg) brightness(1.5)" : "none" }}
    >
      <g transform={"translate(" + x + " " + joint + ") rotate(" + angle + ")"}>
        <Sprite
          name="fieldkit"
          crop={[579, 481, 35, 282]}
          x={-17}
          y={-8}
          w={34}
          h={274}
        />
      </g>
      <svg
        x={x - 17}
        y={y - 2}
        width={34}
        height={top + 23}
        viewBox={"0 0 34 " + (top + 23)}
        overflow="hidden"
      >
        <Sprite
          name="fieldkit"
          crop={[579, 409, 35, 99]}
          x={0}
          y={top - 53}
          w={34}
          h={96}
        />
      </svg>
    </g>
  );
}

export function StationBoard({
  step,
  p,
  progress,
}: {
  step: number;
  p: Point | null;
  progress: number;
}) {
  const active =
    step === 3 || step === 6 ? 0 : step === 4 || step === 5 ? 1 : -1;
  const leads = ports.map((x, i): Point => {
    const released = step > (i ? 4 : 3),
      seated = step > (i ? 5 : 6);
    const slot = seated ? ports[1 - i] : x;
    if (p && i === active) {
      // The contact has to clear the terminal before it can move sideways.
      const target = step <= 4 ? x : ports[1 - i];
      const y = Math.max(
        248,
        Math.min(
          322,
          Math.max(p[1], 248 + Math.min(42, Math.abs(p[0] - target))),
        ),
      );
      const free = Math.min(1, (y - 248) / 40);
      return [target + (Math.max(75, Math.min(390, p[0])) - target) * free, y];
    }
    return released && !seated ? [resting[i], 309] : [slot, 248];
  });
  return (
    <>
      <image href={board} width={600} height={392} preserveAspectRatio="none" />
      {ports.map((x, i) => {
        const loosen = 1 + i,
          tighten = 7 + i;
        const amount =
          step === loosen
            ? progress
            : step === tighten
              ? 1 - progress
              : step > loosen && step < tighten
                ? 1
                : 0;
        return <Screw key={x} x={x} angle={-135 * amount} />;
      })}
      {(active === 1 ? [0, 1] : [1, 0]).map((i) => (
        <Lead key={i} yellow={i === 1} tip={leads[i]} />
      ))}
      {[...ports, 453].map((x, i) => (
        <text
          key={x}
          x={x}
          y={66}
          fontSize={27}
          textAnchor="middle"
          stroke="#231d27"
          strokeWidth={6}
          paintOrder="stroke"
          fill="#fff5d2"
        >
          {i === 2 ? "COM" : i + 1}
        </text>
      ))}
    </>
  );
}

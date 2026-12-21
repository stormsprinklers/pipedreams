import { filmPoses, shopPoses } from "@/game/motion";
import { useActor } from "./Motion";
import { useCallback, useEffect, useRef, useState } from "react";
import { dress } from "@/game/appearance";
import type { Profile } from "@/game/calls";
import { drawIndoor, indoorArt } from "@/game/indoor";
import { garageArrival } from "@/game/motion";
import { cue } from "./AudioScene";
export function Actor({
  profile,
  kind = "bay",
  frame = 0,
}: {
  profile: Profile;
  kind?: "bay" | "story";
  frame?: number;
}) {
  return <Standing profile={profile} kind={kind} frame={frame} />;
}
function Standing({
  profile,
  kind,
  frame,
}: {
  profile: Profile;
  kind: "bay" | "story";
  frame: number;
}) {
  const canvas = useRef<HTMLCanvasElement>(null);
  const bay = kind === "bay";
  const height = bay ? 1024 : 512;
  const [clean, setClean] = useState<HTMLImageElement>();
  const sheet = bay ? "bay-poses" : "story-actors";
  useEffect(() => {
    if (profile.female || profile.beard !== 2) return;
    const img = new Image();
    img.onload = () => setClean(img);
    img.src = "/assets/tiles/" + sheet + "-shaved.png";
    return () => {
      img.onload = null;
    };
  }, [profile.beard, profile.female, sheet]);
  const drawings = useCallback(
    (src: HTMLImageElement) => [
      {
        src: dress(
          src,
          kind,
          profile,
          clean?.src.endsWith(sheet + "-shaved.png") ? clean : undefined,
        ),
        x: (frame % 3) * 512,
        y: Math.floor(frame / 3) * 512,
        w: 512,
        h: height,
        pose:
          bay && profile.female
            ? { ...shopPoses[frame], collar: 297 }
            : (bay ? shopPoses : filmPoses)[frame],
      },
    ],
    [kind, profile, bay, height, frame, clean, sheet],
  );
  useActor(canvas, sheet, frame, drawings);
  return (
    <canvas className="storyActor" ref={canvas} width={512} height={height} />
  );
}
export function GarageEntrance({
  profile,
  done,
}: {
  profile: Profile;
  done: (walking: false) => void;
}) {
  const canvas = useRef<HTMLCanvasElement>(null);
  useEffect(() => {
    const el = canvas.current!;
    const ctx = el.getContext("2d")!;
    let raf = 0,
      active = true;
    indoorArt(profile).then(
      (art) => {
        if (!active) return;
        let start: number | undefined,
          previous = -1,
          foot = 0;
        function step(t: number) {
          start ??= t;
          const { left, pose, contact, arrived } = garageArrival(t - start);
          if (arrived) return done(false);
          el.style.left = left + "%";
          if (contact !== foot) {
            foot = contact;
            cue("concrete");
          }
          if (pose !== previous) {
            drawIndoor(ctx, art, pose, true);
            previous = pose;
          }
          raf = requestAnimationFrame(step);
        }
        raf = requestAnimationFrame(step);
      },
      () => {
        if (active) done(false);
      },
    );
    return () => {
      active = false;
      cancelAnimationFrame(raf);
    };
  }, [profile, done]);
  return <canvas className="walkIn" ref={canvas} width={384} height={512} />;
}

export const badges = [
  ["Lightning", "M14 2 4 14h7l-1 8 10-13h-7z"],
  ["Sunrise", "M2 17h20M5 21h14M6 16a6 6 0 0 1 12 0M12 3v3M3 7l3 3M21 7l-3 3"],
  ["Raindrop", "M12 2Q5 11 5 15a7 7 0 1 0 14 0Q19 11 12 2ZM9 15q0 3 3 3"],
  ["Leaf", "M3 21 15 9M6 18Q1 6 21 3q-1 20-15 15"],
  ["Pine", "M12 2 5 11h3l-5 7h18l-5-7h3zM12 18v4"],
  [
    "Sprinkler",
    "M9 21v-6h6v6M7 15h10M12 11V5M8 11Q6 6 2 8M16 11q2-5 6-3M7 5 5 3M17 5l2-2",
  ],
  ["Pipe wrench", "M9 12V7h8V4H6v9h5v8h3v-8h4v-3H9"],
  ["Faucet", "M2 9h13q6 0 6 6h-5q0-2-3-2H2zM9 9V4M5 4h8M18 18v3"],
  ["Mountain", "M2 20 11 4l5 9 2-3 4 10zM7 11l4 2 3-3"],
  ["Tulip", "M12 21V12M5 4l4 3 3-5 3 5 4-3q0 9-7 9T5 4M6 16l6 4 6-4"],
  ["Star", "M12 2l3 6 7 1-5 5 1 7-6-3-6 3 1-7-5-5 7-1z"],
  ["Hills", "M2 12Q9 6 22 13M2 17q10-6 20 0M5 21q7-4 14 0M13 4h6"],
  ["Snow", "M12 2v20M3 7l18 10M3 17 21 7M9 4l3 3 3-3M9 20l3-3 3 3"],
  ["Pipe elbow", "M3 6h10q6 0 6 6v8h-6v-6q0-2-2-2H3ZM5 4v10M11 18h10"],
  ["Waves", "M2 8q5-5 10 0t10 0M2 13q5-5 10 0t10 0M2 18q5-5 10 0t10 0"],
  ["Heart", "M12 21 3 12C-1 3 8 1 12 7c4-6 13-4 9 5Z"],
  ["House", "M2 12 12 3l10 9M5 10v11h14V10M10 21v-6h4v6"],
  ["Crown", "M3 6l5 5 4-7 4 7 5-5-2 12H5zM6 21h12"],
  ["Shovel", "M16 2l6 6q-6 6-9-1ZM15 9l-6 6M2 22l1-7 4-3 5 5-3 4z"],
  ["Cloud", "M7 17Q0 16 4 10q1-2 4-1 3-11 10-1 9 7-1 9zM9 20l-1 2M16 20l-1 2"],
];
export function Badge({ profile: p }: { profile: Profile }) {
  return (
    <svg
      className="brandMark"
      viewBox="-2 -2 28 28"
      style={{ backgroundColor: p.color }}
      role="img"
      aria-label={badges[p.mark][0]}
    >
      <path
        d={badges[p.mark][1]}
        fill="none"
        stroke="#fff6c8"
        strokeLinejoin="round"
        strokeWidth={2.1}
      />
    </svg>
  );
}
export function Plaque({ profile: p }: { profile: Profile }) {
  return (
    <div className="companySign" style={{ backgroundColor: p.color }}>
      <Badge profile={p} />
      <svg viewBox="0 0 248 34">
        <text
          x="124"
          y="25"
          textAnchor="middle"
          fill="#fff4cb"
          fontFamily="VT323"
          fontSize={Math.min(31, 525 / Math.max(1, p.company.length))}
        >
          {p.company.toUpperCase()}
        </text>
      </svg>
    </div>
  );
}

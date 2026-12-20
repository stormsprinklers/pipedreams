import { winterization } from "@/game/calls";
import { cue } from "./AudioScene";
import { Shopkeeper, useActor } from "./Motion";
import { doorPose } from "@/game/motion";
import {
  useCallback,
  useState,
  useRef,
  useEffect,
  type PointerEvent,
} from "react";
import { site, venueFor } from "@/game/water";
import { people } from "@/game/cases";
import { current, activeJob, type Save } from "@/game/calls";

export function useSpeech(line: string, speed: number) {
  const [n, set] = useState(0);
  useEffect(() => {
    if (!speed) return;
    let i = 0;
    const timer = setInterval(() => {
      set(++i);
      if (i >= line.length) clearInterval(timer);
    }, speed);
    return () => clearInterval(timer);
  }, [line, speed]);
  return speed ? line.slice(0, n) : line;
}
export function Rosa({ line, speed }: { line: string; speed: number }) {
  const words = useSpeech(line, speed);
  useEffect(() => {
    cue("happy", 1.18);
  }, [line]);
  return (
    <>
      <div className="shopArt">
        <Shopkeeper key={line} duration={Math.max(1080, line.length * speed)} />
      </div>
      <div className="greeting paper" onClick={(e) => e.stopPropagation()}>
        <b>Rosa</b>
        <div aria-label={line}>{words}</div>
      </div>
    </>
  );
}
export function Porch({ save: s }: { save: Save }) {
  const property = site(current(s), s.coverageRound),
    id = people.indexOf(activeJob(s).client),
    row = s.mood;
  const commercial = !!venueFor(current(s)),
    col = commercial ? property - 5 : id % 4;
  const ref = useRef<HTMLCanvasElement>(null);
  const h = commercial ? 418 : 512,
    w = commercial ? 250 : 256;
  const drawings = useCallback(
    (src: HTMLImageElement) => [
      {
        src,
        x: commercial
          ? Math.round(([0.75, 24.8, 49, 75, 99.95][col] * (1254 - w)) / 100)
          : col * w,
        y: !commercial && id >= 4 ? [0, 498, 1009][row] : row * h,
        w,
        h,
        pose: doorPose(commercial, commercial ? col : id, row),
      },
    ],
    [col, row, commercial, w, h, id],
  );
  useActor(
    ref,
    commercial ? "clients" : "door" + Math.floor(id / 4),
    commercial ? col + 8 : id,
    drawings,
  );
  const feet = id < 4 ? [479, 495, 502] : [471, 482, 504];
  return (
    <div
      className={commercial ? "porch commercialDoor" : "porch"}
      style={{
        backgroundPosition: commercial
          ? "center " + [0.4, 25.5, 50, 74.8, 99.8][col] + "%"
          : (property % 2) * 100 + "% " + Math.floor(property / 2) * 50 + "%",
      }}
    >
      <canvas
        ref={ref}
        width={w}
        height={h}
        className={"resident mood" + row + (commercial ? " clientSprite" : "")}
        style={
          commercial
            ? undefined
            : {
                bottom:
                  [19, 19, 17, 17, 20][property] -
                  ((512 - feet[row]) * 54) / 512 +
                  "%",
              }
        }
      />
    </div>
  );
}
export function Customer({
  save: s,
  payment = false,
}: {
  save: Save;
  payment?: boolean;
}) {
  const j = activeJob(s),
    id = people.indexOf(j.client),
    m = s.mood;
  const v = venueFor(current(s));
  useEffect(() => {
    const delay = setTimeout(
      () =>
        cue(
          m === 2 ? "angry" : m === 1 ? "annoyed" : "happy",
          0.82 + ((id + 12) % 6) * 0.067,
        ),
      s.leftEarly ? 60 : 330,
    );
    return () => clearTimeout(delay);
  }, [id, m, s.leftEarly]);
  const line = s.leftEarly
    ? s.canceled
      ? "You’re leaving it like this? Cancel my job. I’ll call someone else."
      : "You’re leaving already? I was counting on you to finish today!"
    : v
      ? payment
        ? [
            v.thanks,
            "We got there in the end. Please be punctual next time.",
            "That delay set us back all day. Here’s your payment.",
          ][m]
        : [
            v.greeting,
            "You're behind schedule. ",
            "Four hours late? We’ve had people waiting all day! ",
          ][m] + v.note
      : payment
        ? [
            current(s) === winterization
              ? "Ready for the freeze! Thanks for coming out."
              : "Look at that! Thanks for fixing it. Here you go.",
            "I’m glad it’s done. Please come on time next time.",
            "Finally! Here’s your money. I’ve lost half my day.",
          ][m]
        : [
            [
              "Hi, dear! ",
              "I put off my errands waiting. ",
              "Four hours! I missed my ride. ",
            ],
            [
              "Hey, thanks for coming. ",
              "I thought you forgot me. ",
              "Four hours late? Unbelievable! ",
            ],
            [
              "Glad you’re here! ",
              "You missed our time. ",
              "I missed work waiting all morning! ",
            ],
            [
              "Good to see you. ",
              "You’re running behind. ",
              "Over four hours late! ",
            ],
            [
              "Hi there! ",
              "You’re late, you know. ",
              "I’ve been waiting half the day! ",
            ],
            [
              "Hey, come on in. ",
              "I was about to call. ",
              "Four hours and no call? ",
            ],
            [
              "Thanks for stopping by! ",
              "I have to leave soon. ",
              "You’re hours late! I had plans! ",
            ],
            [
              "Hey there! ",
              "Bit late, huh? ",
              "I’ve lost half a day waiting! ",
            ],
          ][id][m] + j.note;
  const words = useSpeech(line, s.speed);
  return (
    <div className="customer">
      {s.leftEarly && <Porch save={s} />}
      <div>
        <b>
          {j.client}
          {v && " · " + v.title}
        </b>
        <small>{["Happy", "Annoyed", "Angry"][m]}</small>
        <p aria-label={line}>{words}</p>
      </div>
    </div>
  );
}
export function StopKey({
  guided,
  open,
  turn,
}: {
  guided: boolean;
  open: boolean;
  turn: () => void;
}) {
  const start = useRef(0),
    [delta, move] = useState(0);
  function angle(e: PointerEvent<HTMLDivElement>) {
    const r = e.currentTarget.getBoundingClientRect();
    return (
      (Math.atan2(
        e.clientY - r.top - r.height / 2,
        e.clientX - r.left - r.width / 2,
      ) *
        180) /
      Math.PI
    );
  }
  function drag(e: PointerEvent<HTMLDivElement>) {
    const d = ((angle(e) - start.current + 540) % 360) - 180;
    return open ? Math.min(90, Math.max(0, d)) : Math.max(-90, Math.min(0, d));
  }
  return (
    <>
      <h2>Stop &amp; waste · {open ? "Open" : "Closed"}</h2>
      <details open={guided}>
        <summary>Hint</summary>
        Drag either end of the T-key a quarter turn{" "}
        {open
          ? "clockwise to isolate the supply"
          : "counterclockwise to restore water"}
        .
      </details>
      <div className="cutaway">
        <>
          <div className="shaft" />
          <div
            className="keyTurn"
            role="slider"
            aria-label="T-key"
            aria-valuemin={0}
            aria-valuemax={90}
            aria-valuenow={Math.round((open ? 0 : 90) + delta)}
            tabIndex={0}
            onPointerDown={(e) => {
              e.currentTarget.setPointerCapture(e.pointerId);
              start.current = angle(e);
            }}
            onPointerMove={(e) => {
              if (e.currentTarget.hasPointerCapture(e.pointerId)) move(drag(e));
            }}
            onPointerUp={(e) => {
              if (
                e.currentTarget.hasPointerCapture(e.pointerId) &&
                Math.abs(drag(e)) >= 68
              )
                turn();
              move(0);
            }}
            onPointerCancel={() => move(0)}
            onKeyDown={(e) => {
              if (!e.repeat && e.key === (open ? "ArrowRight" : "ArrowLeft")) {
                e.preventDefault();
                turn();
              }
            }}
          >
            <span
              style={{
                transform: "rotate(" + ((open ? 0 : 90) + delta) + "deg)",
              }}
            />
          </div>
        </>
      </div>
      <p>T-key · Drag or use arrow keys</p>
    </>
  );
}
export function ScrollRail() {
  const ref = useRef<HTMLDivElement>(null),
    grip = useRef(0);
  useEffect(() => {
    const rail = ref.current!,
      box = rail.parentElement!,
      thumb = rail.firstElementChild as HTMLElement;
    function sync() {
      const h = box.clientHeight - 58,
        range = box.scrollHeight - box.clientHeight,
        size = Math.max(36, (h * box.clientHeight) / box.scrollHeight);
      rail.style.setProperty("--track", h + "px");
      rail.hidden = range < 2;
      thumb.style.height = size + "px";
      thumb.style.transform =
        "translateY(" + ((h - size) * box.scrollTop) / (range || 1) + "px)";
    }
    const watch = new ResizeObserver(sync),
      changes = new MutationObserver(sync);
    watch.observe(box);
    changes.observe(box, {
      childList: true,
      subtree: true,
      characterData: true,
    });
    box.addEventListener("scroll", sync);
    box.addEventListener("toggle", sync, true);
    sync();
    return () => {
      watch.disconnect();
      changes.disconnect();
      box.removeEventListener("scroll", sync);
      box.removeEventListener("toggle", sync, true);
    };
  }, []);
  function seek(e: PointerEvent<HTMLDivElement>) {
    const el = e.currentTarget,
      b = el.parentElement!,
      size = (el.firstElementChild as HTMLElement).offsetHeight;
    b.scrollTop =
      ((b.scrollHeight - b.clientHeight) *
        (e.clientY - el.getBoundingClientRect().top - grip.current)) /
      (b.clientHeight - 58 - size);
  }
  return (
    <div
      className="rail"
      ref={ref}
      onPointerDown={(e) => {
        const rect = e.currentTarget.firstElementChild!.getBoundingClientRect();
        grip.current =
          e.target === e.currentTarget ? rect.height / 2 : e.clientY - rect.top;
        e.currentTarget.setPointerCapture(e.pointerId);
        seek(e);
      }}
      onPointerMove={(e) => {
        if (e.currentTarget.hasPointerCapture(e.pointerId)) seek(e);
      }}
    >
      <i />
    </div>
  );
}

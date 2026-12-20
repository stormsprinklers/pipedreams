import { useEffect, useRef, useState } from "react";
import { calendar, initial, newStory, type Save } from "@/game/calls";
import { library, preferences, storeOptions } from "@/game/files";
import { VolumeControls, cue } from "./AudioScene";
import { Difficulty } from "./Difficulty";
import { Badge } from "./Identity";

const chapters: Record<string, string> = {
  company: "Name your business",
  technician: "Meet the owner",
  match: "Paintball",
  mail: "The letter",
  will: "The will",
  inheritance: "The inheritance",
  promise: "The promise",
  pack: "Packing up",
  airport: "At the airport",
  flight: "On the plane",
  keys: "The garage",
};
function Dawn() {
  const ref = useRef<HTMLCanvasElement>(null);
  useEffect(() => {
    const ctx = ref.current!.getContext("2d")!;
    const [birds, water, parts] = ["menu-birds", "water", "extras"].map((n) => {
      const img = new Image();
      img.src = "/assets/tiles/" + n + ".png";
      return img;
    });
    let frame = 0;
    const start = performance.now();
    function draw(now: number) {
      const t = now - start;
      ctx.clearRect(0, 0, 1672, 941);
      if (birds.naturalWidth) {
        for (const [i, dy] of [0, 62, 29, -28, 49].entries()) {
          const col = Math.floor(t / (81 + i * 3) + i * 2) % 6;
          const x = ((t * (0.106 + i * 0.003) + 620 - i * 112) % 2440) - 300;
          const y = 142 + dy + Math.sin(t / 1270 + i * 0.87) * 22;
          const size = 95 - i * 10;
          ctx.drawImage(
            birds,
            (col % 3) * 512,
            Math.floor(col / 3) * 512,
            512,
            512,
            x,
            y - size / 2,
            size,
            size,
          );
        }
      }
      if (water.naturalWidth && parts.naturalWidth) {
        const size = water.naturalWidth / 4;
        for (const [i, [x, y, w]] of [
          [385, 713, 446],
          [1280, 789, 510],
          [135, 627, 280],
          [1512, 637, 293],
        ].entries()) {
          const f = (Math.floor(t / 85) + i) % 4;
          const h = w * 0.105;
          // Register the tip of each fan to the blue opening of the nozzle.
          const tip = ([1204, 1208, 1212, 1206][f] - 3 * size - 3) / (size - 6);
          ctx.drawImage(parts, 839, 422, 411, 406, x - h * 0.5, y - h, h, h);
          ctx.drawImage(
            water,
            f * size + 3,
            3 * size + 3,
            size - 6,
            size - 6,
            x - w / 2,
            y - h * 0.84 - w * 0.45 * tip,
            w,
            w * 0.45,
          );
        }
      }
      frame = requestAnimationFrame(draw);
    }
    frame = requestAnimationFrame(draw);
    return () => cancelAnimationFrame(frame);
  }, []);
  return (
    <canvas
      className="titleSky"
      aria-hidden="true"
      width={1672}
      height={941}
      ref={ref}
    />
  );
}

type Shelf = ReturnType<typeof library>;
export function Title({
  files,
  s,
  change,
  play,
  returning,
}: {
  files: Shelf;
  s: Save;
  change: (s: Save) => void;
  play: (slot: number, s: Save) => void;
  returning: boolean;
}) {
  const [page, show] = useState<"start" | "main" | "new" | "load" | "settings">(
    returning ? "main" : "start",
  );
  const [replace, confirm] = useState(-1);
  const [error, warn] = useState(false);
  const { games, latest } = files;
  function back() {
    if (replace >= 0) confirm(-1);
    else show("main");
  }
  useEffect(() => {
    function key(e: KeyboardEvent) {
      if (e.repeat) return;
      if (page === "start" && (e.key === "Enter" || e.key === " ")) {
        e.preventDefault();
        show("main");
      } else if (e.key === "Escape") back();
    }
    window.addEventListener("keydown", key);
    return () => window.removeEventListener("keydown", key);
  });
  function choose(i: number, fresh = false) {
    const game = games[i];
    if (fresh && game && replace !== i) {
      confirm(i);
      return;
    }
    if (!fresh && (!game || game === "damaged")) return;
    cue("success");
    play(i, {
      ...(!fresh && game && game !== "damaged"
        ? game
        : newStory({ ...initial, difficulty: s.difficulty })),
      ...preferences(s),
    });
  }
  function settings(next: Save) {
    change(next);
    try {
      storeOptions(localStorage, next);
      localStorage.setItem("pipe-dreams-new-level", next.difficulty);
    } catch {
      warn(true);
    }
  }
  const front = page === "main" || page === "start";
  return (
    <section
      className="titleScene"
      aria-label="Pipe Dreams main menu"
      onClick={() => {
        if (page === "start") show("main");
        cue("click");
      }}
    >
      <Dawn />
      {front ? (
        <div className="titleFront">
          <h1 aria-label="Pipe Dreams" />
          {page === "start" ? (
            <button className="wood begin">Press Start</button>
          ) : (
            <div className="titleActions">
              {latest >= 0 && (
                <button className="wood" onClick={() => choose(latest)}>
                  Continue
                </button>
              )}
              <button className="wood" onClick={() => show("new")}>
                New Game
              </button>
              <button className="wood" onClick={() => show("load")}>
                Save Files
              </button>
              <button className="wood" onClick={() => show("settings")}>
                Settings
              </button>
            </div>
          )}
        </div>
      ) : (
        <div className="fileShade">
          <article className="paper filePanel">
            <header>
              <h1>
                {page === "settings"
                  ? "Settings"
                  : replace >= 0
                    ? "Replace save?"
                    : page === "new"
                      ? "New Game"
                      : "Save Files"}
              </h1>
              <button onClick={back} aria-label="Back">
                ×
              </button>
            </header>
            {page === "settings" ? (
              <>
                <Difficulty s={s} update={settings} newGame />
                <VolumeControls save={s} update={settings} />
                <h2>Dialogue speed</h2>
                <div className="titleSpeeds">
                  {["Relaxed", "Normal", "Fast", "Instant"].map((name, i) => {
                    const speed = [60, 30, 13, 0][i];
                    return (
                      <button
                        key={name}
                        aria-pressed={s.speed === speed}
                        onClick={() => settings({ ...s, speed })}
                      >
                        {name}
                      </button>
                    );
                  })}
                </div>
                {error && (
                  <small>These settings will only last for this session.</small>
                )}
              </>
            ) : replace >= 0 ? (
              <>
                <p>
                  Starting over in File {replace + 1} will permanently replace
                  the business and story progress in this file.
                </p>
                <button onClick={() => choose(replace, true)}>
                  Replace File {replace + 1} and start
                </button>
              </>
            ) : (
              <>
                <p>
                  {page === "new"
                    ? "Choose a file for your new business."
                    : "Choose a game to continue. Progress saves automatically on this device."}
                </p>
                {games.map((game, i) => {
                  const save = game === "damaged" ? null : game;
                  const date = calendar(save?.day ?? 1);
                  return (
                    <button
                      className="fileRow"
                      key={i}
                      disabled={page === "load" && !save}
                      onClick={() => choose(i, page === "new")}
                    >
                      <strong>{i + 1}</strong>
                      {save && <Badge profile={save.profile} />}
                      <span>
                        <b>
                          {save
                            ? save.profile.company
                            : game
                              ? "Unreadable file"
                              : "Empty file"}
                        </b>
                        {save && (
                          <small>
                            {save.loan.bankrupt
                              ? "Bankrupt · Game over"
                              : save.chapter === "ready" ||
                                  save.chapter === "legacy"
                                ? date.season +
                                  " " +
                                  date.date +
                                  " · Year " +
                                  date.year +
                                  " · $" +
                                  save.cash.toLocaleString() +
                                  " · " +
                                  save.difficulty
                                : "Prologue · " +
                                  (chapters[save.chapter] ?? "Springville") +
                                  " · " +
                                  save.difficulty}
                          </small>
                        )}
                      </span>
                      {save && latest === i && <em>Latest</em>}
                    </button>
                  );
                })}
              </>
            )}
            <button className="primary" onClick={back}>
              {replace >= 0 ? "Cancel" : "Back to menu"}
            </button>
          </article>
        </div>
      )}
    </section>
  );
}

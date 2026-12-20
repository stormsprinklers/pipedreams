import { useEffect, useEffectEvent, useRef, useState } from "react";
import {
  approach,
  distance,
  districts,
  goTo,
  landing,
  openGround,
  pathTo,
  townAction,
  whereabouts,
  type Point,
  type Place,
  type Stop,
} from "@/game/town";
import { calendar, clock, type Save } from "@/game/calls";
import { sunlight, tint, shadowPainter } from "@/game/sunlight";
import { precipitation } from "@/game/seasons";
import { walkingSheet, drawWalker } from "@/game/yard";
import { dress } from "@/game/appearance";
import { cue } from "./AudioScene";
import { Motor } from "./Motion";
import { Neighbor, TownPanel } from "./TownPanel";
import { Sky } from "./Weather";

import { neighbors, townTime, lastMinute } from "@/game/village";

// Six stride cels per row. Anchor at the hips horizontally and at the
// planted shoe vertically. Each 18 pixels travelled advances one cel.
const soles = [
  [314, 320, 320],
  [657, 664, 664],
  [1011, 1018, 1018],
  [322, 322, 320],
  [668, 668, 668],
  [1009, 1009, 1009],
];
const sheetsByName = new Map<string, HTMLCanvasElement>();
function walkingArt(name: string) {
  const cached = sheetsByName.get(name);
  if (cached) return cached;
  const atlas = load(name);
  const sheet = document.createElement("canvas");
  atlas.onload = () => {
    sheet.width = atlas.width;
    sheet.height = atlas.height;
    const c = sheet.getContext("2d")!;
    c.drawImage(atlas, 0, 0);
    const frame = c.getImageData(0, 0, sheet.width, sheet.height);
    // Reject faint matte left in the transparent gutters of the walk sheet.
    for (let k = 3; k < frame.data.length; k += 4)
      if (frame.data[k] < 64) frame.data[k] = 0;
    c.putImageData(frame, 0, 0);
    sheet.dataset.loaded = "1";
  };
  sheetsByName.set(name, sheet);
  return sheet;
}
function walker(el: HTMLButtonElement, i: number, sheet: HTMLCanvasElement) {
  const vertical = walkingArt("town-ns-" + (i < 3 ? "a" : "b"));
  const canvas = el.querySelector("canvas.striding") as HTMLCanvasElement;
  const c = canvas.getContext("2d")!;
  let drawn = -1;
  return (p: ReturnType<typeof whereabouts>[number], talking: boolean) => {
    el.style.left = (p.at[0] * 100) / W + "%";
    el.style.top = (p.at[1] * 100) / H + "%";
    el.style.zIndex = String(Math.round(p.at[1]));
    const walking = p.walking && !talking && !!sheet.dataset.loaded;
    el.classList.toggle("moving", walking);
    if (!walking) return;
    const verticalStep = p.vertical && vertical.dataset.loaded;
    const north = p.vertical < 0;
    const f = verticalStep
      ? (north ? [3, 4, 5, 4] : [0, 1, 2, 1])[p.step % 4]
      : p.step;
    const flip = verticalStep ? !north && p.step >= 2 && p.step <= 3 : p.flip;
    const cell = f + Number(flip) * 6 + (verticalStep ? 12 : 0);
    if (drawn === cell) return;
    drawn = cell;
    c.clearRect(0, 0, 256, 340);
    c.save();
    c.translate(128, 340);
    if (flip) c.scale(-1, 1);
    if (verticalStep) {
      const bottom = [
        [320, 315, 320, 320, 316, 320],
        [665, 658, 665, 665, 658, 665],
        [1014, 1010, 1014, 1014, 1010, 1014],
        [323, 321, 323, 323, 322, 323],
        [670, 669, 670, 674, 674, 674],
        [1008, 1005, 1008, 1008, 1006, 1008],
      ][i][f];
      const height = bottom - [10, 345, 685][i % 3];
      c.drawImage(
        vertical,
        256 * f,
        bottom - height,
        256,
        height,
        -128 - (i < 3 ? 0 : 15),
        -height,
        256,
        height,
      );
      c.restore();
      return;
    }
    const offset = i < 3 ? 0 : 16;
    const bottom = soles[i][f % 3],
      height = Math.min(333, bottom);
    c.drawImage(
      sheet,
      256 * f,
      bottom - height,
      256,
      height,
      -128 - offset,
      -height,
      256,
      height,
    );
    c.restore();
  };
}

type Props = { save: Save; update: (s: Save) => void };
const W = 1672,
  H = 941;
function at([x, y]: Point) {
  return { left: (x / W) * 100 + "%", top: (y / H) * 100 + "%" };
}
function load(name: string) {
  const image = new Image();
  image.src = "/assets/tiles/" + name + ".png";
  return image;
}

function townPainting(place: Place) {
  return (
    "/assets/tiles/town-" +
    place +
    (districts[place].lane ? "-lane" : "") +
    ".png"
  );
}

export function Town({ save: s, update }: Props) {
  const place = s.town.place as Place;
  const label = (p: Stop) =>
    p.id === "bed" && s.town.watered ? "West bed" : p.name;
  const d = districts[place],
    date = calendar(s.day);
  const [from, setFrom] = useState<Place>();
  const [panel, open] = useState<Stop | "map" | null>(null);
  const [near, focus] = useState<Stop>();
  const stage = useRef<HTMLDivElement>(null),
    actor = useRef<HTMLCanvasElement>(null),
    ground = useRef<HTMLCanvasElement>(null),
    sky = useRef<HTMLCanvasElement>(null);
  const walk = useRef<(p: Point, stop?: Stop) => void>(() => {});
  const minute = useRef(townTime(s));
  const locals = useRef<Stop[]>([]);
  const sync = useEffectEvent(() => {
    const value = townTime(s);
    if (value > minute.current) minute.current = value;
    if (Math.floor(minute.current) > value)
      update({ ...s, town: { ...s.town, minute: Math.floor(minute.current) } });
  });
  const closed = useEffectEvent(() => !!panel);
  function move(next: Place) {
    cue("click");
    open(null);
    if (next === place) return;
    setFrom(place);
    focus(undefined);
    update(goTo(s, next));
  }
  function exit() {
    cue("knock");
    update(goTo(s, ""));
  }
  function interact(p: Stop) {
    if (p.to) return move(p.to);
    if (p.id === "door") return exit();
    const people = whereabouts(minute.current);
    const visitor = people.find((n) => n.id === (p.owner ?? p.id));
    if (p.owner) cue("knock");
    if (visitor) {
      const cafe = p.id === "judy" && p.resident === undefined;
      if (
        (p.owner && visitor.inside !== "inside") ||
        (cafe && visitor.inside !== "counter")
      ) {
        open({ ...p, id: "away", owner: visitor.id });
        return;
      }
      if (!cafe)
        p = {
          id: visitor.id,
          resident: visitor.resident,
          name: visitor.name,
          at: p.at,
        };
    }
    const after = visitor
      ? townAction({ ...s, town: { ...s.town, minute: minute.current } }, p.id)
      : townAction(s, p.id);
    if (after !== s) update(after);
    if (p.resident !== undefined || p.id === "judy")
      cue("happy", p.id === "judy" ? 1.15 : 0.93);
    else if (p.id === "pump" && after !== s) cue("spray", 1.5);
    else cue(p.id === "bed" && after !== s ? "success" : "paper");
    open(p);
  }
  const activateStop = useEffectEvent(interact);
  const menu = useEffectEvent((k: string) => {
    if (k === "escape" || k === "m") {
      open(panel ? null : "map");
      cue("paper");
    }
  });
  const draw = useEffectEvent(
    (
      ctx: CanvasRenderingContext2D,
      idle: HTMLImageElement,
      now: number,
      dir: number,
      flip: boolean,
      step: number,
      moving: boolean,
    ) => {
      const sheet = walkingSheet();
      ctx.clearRect(0, 0, 120, 160);
      ctx.save();
      ctx.translate(60, 159);
      const hero = sheet.dataset.ready
        ? (dress(sheet, "walk", s.profile) as HTMLCanvasElement)
        : sheet;
      drawWalker(
        ctx,
        hero,
        idle,
        s.profile,
        now,
        dir,
        flip,
        step,
        moving && !!sheet.dataset.ready,
      );
      ctx.restore();
    },
  );

  useEffect(() => {
    // Warm adjacent streets and rooms while the player walks to a doorway.
    for (const stop of d.stops) {
      if (stop.to) {
        const next = new Image();
        next.fetchPriority = "low";
        next.src = townPainting(stop.to);
      }
    }
    const area = stage.current!,
      player = actor.current!,
      ctx = player.getContext("2d")!,
      weather = sky.current!.getContext("2d")!,
      shadows = ground.current!.getContext("2d")!,
      cast = shadowPainter(),
      car = area.querySelector<HTMLCanvasElement>(".townCar");
    const idle = load("idle"),
      climate = load("climate"),
      extras = load("extras");
    const sheets = ["town-walk-a", "town-walk-b"].map(walkingArt);
    const people = neighbors.map((n, i) => {
      const el = area.querySelector<HTMLButtonElement>(
        "[data-neighbor=" + n.id + "]",
      )!;
      return {
        el,
        idle: el.querySelector<HTMLCanvasElement>(".townPerson")!,
        stride: el.querySelector<HTMLCanvasElement>(".striding")!,
        paint: walker(el, i, sheets[Math.floor(i / 3)]),
      };
    });
    const keys = new Set<string>();
    let feet = landing(place, from),
      dir = 0,
      flip = false,
      stride = 0,
      last = 0,
      frame = 0;
    let path: Point[] = [],
      target: Stop | undefined,
      nearest: Stop | undefined;
    let scale = 1,
      wide = W,
      tall = H,
      camera = 0;
    const resize = () => {
      const { clientWidth: w, clientHeight: h } = area.parentElement!;
      // Keep paths within reach on portrait screens and pan with the player.
      scale = Math.max(w / W, Math.min(h / H, w / 530));
      wide = w / scale;
      tall = h / scale;
      area.style.width = W * scale + "px";
      area.style.height = H * scale + "px";
    };
    resize();
    const observer = new ResizeObserver(resize);
    observer.observe(area.parentElement!);
    function reset() {
      keys.clear();
      path = [];
      target = undefined;
    }
    walk.current = (goal, stop) => {
      reset();
      if (closed()) return;
      target = stop;
      path = pathTo(place, feet, goal);
      if (!path.length && target && distance(feet, goal) < 35)
        activateStop(target);
    };
    function down(e: KeyboardEvent) {
      if (e.altKey || e.ctrlKey || e.metaKey) return;
      const k = e.key.toLowerCase();
      if (k === "escape" || k === "m") {
        if (!e.repeat) {
          reset();
          menu(k);
        }
        return;
      }
      if (closed()) return;
      if ((k === "e" || k === " ") && !e.repeat) {
        if (k === " " && e.target instanceof HTMLButtonElement) return;
        e.preventDefault();
        reset();
        if (nearest) activateStop(nearest);
        return;
      }
      if (
        ![
          "arrowup",
          "arrowdown",
          "arrowleft",
          "arrowright",
          "w",
          "a",
          "s",
          "d",
        ].includes(k)
      )
        return;
      e.preventDefault();
      keys.add(k);
      target = undefined;
      path = [];
    }
    function up(e: KeyboardEvent) {
      keys.delete(e.key.toLowerCase());
    }
    const pressed = (a: string, b: string) =>
      Number(keys.has(a) || keys.has(b));
    function run(t: number) {
      const elapsed = last ? Math.min(1, (t - last) / 1000) : 0;
      const dt = Math.min(0.05, elapsed);
      last = t;
      if (closed()) reset();
      const paused =
        closed() || target?.resident !== undefined || document.hidden;
      if (!paused)
        minute.current = Math.min(lastMinute, minute.current + elapsed);
      const light = sunlight(s.day, minute.current);
      shadows.clearRect(0, 0, W, H);
      if (car)
        cast(
          shadows,
          light,
          car,
          W * 0.193,
          H * 0.55 - 6,
          W * 0.22,
          (W * 0.22 * 2) / 3,
        );
      const active: Stop[] = [];
      whereabouts(minute.current).forEach((p, i) => {
        const { el, paint } = people[i];
        const hidden = p.place !== place || !!p.inside;
        if (el.hidden !== hidden) el.hidden = hidden;
        if (el.hidden) return;
        paint(p, paused);
        const walking = el.classList.contains("moving");
        cast(
          shadows,
          light,
          walking ? people[i].stride : people[i].idle,
          p.at[0],
          p.at[1],
          walking ? 115 : p.resident >= 8 ? 90 : 75,
          150,
        );
        active.push(p);
      });
      locals.current = active;
      const speed = dt * 370;
      const before = feet;
      const point = path[0];
      let dx = pressed("d", "arrowright") - pressed("a", "arrowleft"),
        dy = pressed("s", "arrowdown") - pressed("w", "arrowup");
      if (point) {
        dx = point[0] - feet[0];
        dy = point[1] - feet[1];
      }
      const length = Math.hypot(dx, dy);
      if (length) {
        const step = Math.min(speed, point ? length : Infinity);
        const x = feet[0] + (dx / length) * step,
          y = feet[1] + (dy / length) * step;
        if (openGround(place, [x, y])) feet = [x, y];
        else if (openGround(place, [x, feet[1]])) feet = [x, feet[1]];
        else if (openGround(place, [feet[0], y])) feet = [feet[0], y];
        if (dx) flip = dx < 0;
        dir = Math.abs(dx) > Math.abs(dy) ? 1 : dy < 0 ? 2 : 0;
      }
      const moved = distance(feet, before);
      if (moved) {
        const prev = Math.floor(stride / 6);
        stride += moved / 15;
        if (prev !== Math.floor(stride / 6))
          cue(
            d.inside
              ? place === "archives"
                ? "wood"
                : "concrete"
              : place === "garden"
                ? "gravel"
                : Math.abs(feet[1] - d.path) < 47 ||
                    d.stops.some(
                      (stop) =>
                        (stop.exit === "south" || stop.exit === "north") &&
                        Math.abs(feet[0] - stop.at[0]) < 67,
                    )
                  ? "concrete"
                  : "grass",
          );
      }
      if (point && distance(feet, point) < 1) path.shift();
      if (point && !moved && length > 1 && speed > 0) reset();
      const [x, y] = feet;
      const proximity = (p: Stop) =>
        distance(feet, p.resident !== undefined ? p.at : approach(p));
      const close = active
        .concat(d.stops)
        .filter((p) => proximity(p) < 112)
        .sort((a, b) => proximity(a) - proximity(b))[0];
      if (close?.id !== nearest?.id) focus(close);
      nearest = close;
      const crossing =
        keys.size &&
        d.stops.find(
          (p) =>
            p.exit &&
            distance(feet, p.at) < 88 &&
            (p.exit === "west"
              ? dx < 0 && x <= 62
              : p.exit === "east"
                ? dx > 0 && x >= 1610
                : p.exit === "north"
                  ? dy < 0 && y <= d.floor + 17
                  : dy > 0 && y >= 878),
        );
      if (crossing) {
        reset();
        activateStop(crossing);
      } else if (!path.length && target) {
        const stop = target;
        target = undefined;
        if (distance(feet, approach(stop)) < 36) activateStop(stop);
      } else if (!paused) sync();
      const scrollX = Math.max(0, Math.min(W - wide, x - wide / 2));
      camera = wide >= W ? 0 : scrollX;
      const top =
        tall >= H
          ? (H - tall) / 2
          : Math.max(0, Math.min(H - tall, y - tall * 0.67));
      area.style.transform =
        "translate(" +
        Math.round(-camera * scale) +
        "px," +
        Math.round(-top * scale) +
        "px)";
      player.style.left = (x / W) * 100 + "%";
      player.style.top = (y / H) * 100 + "%";
      player.style.zIndex = String(Math.round(y));
      draw(ctx, idle, t, dir, flip, stride, !!moved);
      if (!d.inside) cast(shadows, light, player, x, y, 110, 146);
      weather.clearRect(0, 0, W, H);
      if (
        !d.inside &&
        place !== "garden" &&
        extras.naturalWidth &&
        light.direct > 0.5 &&
        date.season !== "Winter"
      ) {
        for (let i = 0; i < 3; i++) {
          const wing = Math.floor((t + i * 451) / (88 + i * 8)) % 2;
          weather.drawImage(
            extras,
            418 + wing * 418,
            836,
            418,
            418,
            240 + 555 * i + Math.cos(t / 1400 + i) * 62,
            730 - 147 * (i % 2) + Math.sin(t / 670 + i) * 36,
            29,
            29,
          );
        }
      }
      if (!d.inside) {
        precipitation(weather, climate, s.day, t, W, H);
        tint(weather, light);
      }
      frame = requestAnimationFrame(run);
    }
    window.addEventListener("keydown", down);
    window.addEventListener("keyup", up);
    window.addEventListener("blur", reset);
    frame = requestAnimationFrame(run);
    return () => {
      observer.disconnect();
      cancelAnimationFrame(frame);
      window.removeEventListener("keydown", down);
      window.removeEventListener("keyup", up);
      window.removeEventListener("blur", reset);
    };
  }, [place, d, from, s.day, date.weather, date.season]);
  const garden = s.town,
    evening = townTime(s) >= 600;
  return (
    <section className="town" aria-label="Springville">
      <div className="townViewport" key={place} inert={!!panel}>
        <div
          ref={stage}
          className={"townWorld " + (d.inside ? "indoors" : date.season)}
          style={{
            backgroundImage: "url(" + townPainting(place) + ")",
          }}
          onClick={(e) => {
            const box = e.currentTarget.getBoundingClientRect();
            const aim: Point = [
              ((e.clientX - box.left) * W) / box.width,
              ((e.clientY - box.top) * H) / box.height,
            ];
            const stop = d.stops.find(
              (p) =>
                Math.abs(aim[0] - p.at[0]) < 87 &&
                Math.abs(aim[1] - p.at[1]) < 105,
            );
            walk.current(stop ? approach(stop) : aim, stop);
          }}
        >
          <canvas ref={ground} className="townShadows" width={W} height={H} />
          {place === "home" && (
            <Motor id={s.vehicle} className="townCar" parked={evening} />
          )}
          {place === "garden" &&
            Array.from({ length: garden.watered }, (_, i) => (
              <span
                key={i}
                className="gardenBloom"
                style={at(
                  [
                    [285, 839],
                    [412, 863],
                    [164, 861],
                  ][i] as Point,
                )}
              />
            ))}
          {d.stops.map((p) => (
            <button
              key={p.id}
              aria-label={
                p.to
                  ? (p.exit ? "Walk to " : "Enter ") + districts[p.to].name
                  : label(p)
              }
              className={
                "townStop " +
                (p.exit ? "gate " + p.exit : "landmark") +
                (near === p ? " nearby" : "")
              }
              style={{
                ...at(p.exit === "south" ? [p.at[0], 812] : p.at),
                zIndex: 970,
              }}
              onClick={(e) => {
                e.stopPropagation();
                walk.current(approach(p), p);
              }}
            >
              <span>
                {p.exit === "west" ? "‹ " : p.exit === "north" ? "↑ " : ""}
                {label(p)}
                {p.exit === "east" ? " ›" : p.exit === "south" ? " ↓" : ""}
              </span>
            </button>
          ))}
          {neighbors.map((n) => (
            <button
              key={n.id}
              hidden
              data-neighbor={n.id}
              aria-label={"Talk to " + n.name}
              className={
                "townStop local" + (near?.id === n.id ? " nearby" : "")
              }
              onClick={(e) => {
                e.stopPropagation();
                const person = locals.current.find((p) => p.id === n.id);
                if (person) walk.current(approach(person), person);
              }}
            >
              <Neighbor id={n.resident} />
              <canvas className="striding" width={256} height={340} />
              <span>{n.name}</span>
            </button>
          ))}
          <canvas ref={actor} className="townHero" width={120} height={160} />
          <canvas ref={sky} className="townWeather" width={W} height={H} />
        </div>
      </div>
      <div className="townHud" inert={!!panel}>
        <div className="paper townTitle">
          <Sky day={s.day} />
          <div>
            <b>{d.name}</b>
            <small>
              {date.season} {date.date} · {clock(townTime(s))} · ${s.cash}
            </small>
          </div>
        </div>
        <button
          className="wood"
          onClick={() => {
            open("map");
            cue("paper");
          }}
        >
          <MapIcon /> Town map
        </button>
        <button className="wood" onClick={exit}>
          {s.shop.tier ? "Warehouse" : "Garage"}
        </button>
      </div>
      {!panel && (
        <div
          className={
            place === "home" || place === "diner"
              ? "townHints rightHints"
              : "townHints"
          }
        >
          {near ? (
            <button className="wood" onClick={() => interact(near)}>
              <kbd>E</kbd>{" "}
              {near.to
                ? (near.exit ? "Walk to " : "Enter ") + districts[near.to].name
                : near.resident !== undefined
                  ? "Talk to " + near.name
                  : label(near)}
            </button>
          ) : (
            <span>
              {garden.fullCan && place === "garden"
                ? "Full can · Water the west bed"
                : "Click to walk or use WASD · E to interact · M for map"}
            </span>
          )}
        </div>
      )}
      {panel && (
        <TownPanel
          stop={panel}
          s={s}
          update={(next) => {
            minute.current = townTime(next);
            update(next);
          }}
          move={move}
          close={() => open(null)}
        />
      )}
    </section>
  );
}
export function MapIcon() {
  return (
    <svg
      viewBox="0 0 24 24"
      width="23"
      height="23"
      aria-hidden="true"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinejoin="round"
    >
      <path d="m2 5 7-3 6 3 7-3v17l-7 3-6-3-7 3zM9 2v17M15 5v17" />
    </svg>
  );
}

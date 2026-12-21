import { sunlight } from "@/game/sunlight";
import { staffPose, indoorPose } from "@/game/motion";
import { Car, useActor } from "./Motion";
import { useState, useRef, useCallback } from "react";
import { indoorArt, drawIndoor } from "@/game/indoor";
import { useEffect } from "react";
import { Actor, Plaque } from "./Identity";
import { sickChance } from "@/game/difficulty";
import { goods, requirements, repairCount } from "@/game/calls";
import { cue } from "./AudioScene";
import {
  activeUnit,
  allowsManager,
  assign,
  availableCandidates,
  candidates,
  canLease,
  driver,
  fire,
  hire,
  lease,
  managed,
  managerId,
  model,
  owned,
  renting,
  respond,
  roster,
  sites,
  spare,
  type Worker,
} from "@/game/crew";
import {
  bill,
  buyUnit,
  clock,
  dispatch,
  distribute,
  dollars,
  driveUnit,
  dueNow,
  gas,
  interval,
  jobs,
  offers,
  OWNER,
  PASS,
  qualified,
  rate,
  readyWorkers,
  resale,
  sellUnit,
  service,
  vehicles,
  type Save,
} from "@/game/calls";

type Props = { s: Save; update: (s: Save) => void };
const money = (amount: number) => dollars(Math.round(amount * 100));
const unitName = (s: Save, u: number) =>
  u < 0 ? "No vehicle" : "#" + (u + 1) + " " + vehicles[model(s, u)].name;

// Keep the full assignment array in ShiftBoard, but mount only one page
// of selects, portraits or truck canvases at a time.
function usePage<T>(all: T[], label: string) {
  const size = 12;
  const [index, setIndex] = useState(0);
  const count = Math.ceil(all.length / size);
  const page = Math.max(0, Math.min(index, count - 1));
  const start = page * size;
  const controls = count > 1 && (
    <div className="crewPages">
      <button disabled={!page} aria-label={"Previous " + label} onClick={() => setIndex(page - 1)}>‹</button>
      <select aria-label={label + " page"} value={page} onChange={e => setIndex(+e.target.value)}>
        {Array.from({length: count}, (_, n) => (
          <option key={n} value={n}>
            {n * size + 1}–{Math.min((n+1) * size, all.length)} of {all.length}
          </option>
        ))}
      </select>
      <button disabled={page === count - 1} aria-label={"Next " + label} onClick={() => setIndex(page + 1)}>›</button>
    </div>
  );
  return { items: all.slice(start, start + size), start, controls, reset: () => setIndex(0) };
}
const bands = [
  [
    [0, 210, 398, 605, 798, 1024],
    [0, 205, 399, 609, 798, 1024],
  ],
  [
    [0, 211, 420, 611, 817, 1024],
    [0, 202, 419, 603, 813, 1024],
  ],
  [
    [0, 211, 411, 612, 799, 1024],
    [0, 207, 427, 609, 812, 1024],
  ],
  [
    [0, 209, 410, 606, 805, 1024],
    [0, 190, 420, 602, 815, 1024],
  ],
];
// Each greeting swaps two complete drawings with the soles aligned.
// Subtle variations in gutters make fixed 20% crops bleed at the elbows.
function Person({ id }: { id: number }) {
  const portrait = candidates[id].portrait,
    sheet = Math.floor(portrait / 10),
    row = Number(portrait % 10 >= 5),
    col = portrait % 5;
  const edges = bands[sheet][row],
    left = edges[col],
    width = edges[col + 1] - left;
  const ref = useRef<HTMLCanvasElement>(null);
  const drawings = useCallback(
    (src: HTMLImageElement) =>
      [0, 1].map((pose) => ({
        src,
        x: left,
        y: (row * 2 + pose) * 384,
        w: width,
        h: 384,
        pose: staffPose(portrait, left, !!pose),
      })),
    [left, row, width, portrait],
  );
  useActor(ref, "crew" + sheet, id, drawings);
  return (
    <canvas
      className="staffSprite"
      style={portrait !== id ? { transform: "scaleX(-1)" } : undefined}
      ref={ref}
      width={224}
      height={384}
      aria-hidden="true"
    />
  );
}
const bayWidth = 512;
export function Depot({
  s,
  startOnFloor = false,
  ride,
}: {
  s: Save;
  startOnFloor?: boolean;
  ride: (id: number) => React.ReactNode;
}) {
  const [overview, zoomOut] = useState(false);
  const strip = useRef<HTMLDivElement>(null);
  const [tour, explore] = useState(startOnFloor),
    [here, locate] = useState(0);
  const stage = useRef<HTMLDivElement>(null),
    owner = useRef<HTMLDivElement>(null),
    steps = useRef<HTMLCanvasElement>(null);
  const destination = useRef<number | null>(null);
  const jump = useRef<number | null>(null);
  const site = renting(s);
  // Keep the floor, its lighting layer and the thumbnail strip bounded.
  // The global bay number follows the vehicle across wing changes.
  const count = site.bays / site.wings;
  const [section, setSection] = useState(0);
  const wing = Math.min(section, site.wings - 1);
  const offset = wing * count;
  const leaveFloor = () => {
    zoomOut(false);
    explore(false);
    setSection(0);
    locate(0);
    jump.current = 0;
  };
  useEffect(() => {
    const row = strip.current!;
    const button = row.children[here] as HTMLButtonElement | undefined;
    if (!button) return;
    const reveal = () =>
      button.scrollIntoView({ block: "nearest", inline: "nearest" });
    const size = new ResizeObserver(reveal);
    size.observe(row);
    return () => size.disconnect();
  }, [here, overview, tour, wing]);
  useEffect(() => {
    const row = strip.current!;
    function wheel(e: WheelEvent) {
      if (
        overview ||
        !e.deltaY ||
        Math.abs(e.deltaX) >= Math.abs(e.deltaY) ||
        e.ctrlKey ||
        row.scrollWidth <= row.clientWidth
      )
        return;
      e.preventDefault();
      row.scrollLeft += e.deltaY * (e.deltaMode === 1 ? 28 : 1);
    }
    row.addEventListener("wheel", wheel, { passive: false });
    return () => row.removeEventListener("wheel", wheel);
  }, [overview]);

  const units = owned(s).sort(
    (a, b) => Number(b === activeUnit(s)) - Number(a === activeUnit(s)),
  );
  const drivers = new Map(s.shop.people.map(w => [w.unit, w]));
  const floor = Array.from({ length: site.bays }, (_, i) => ({
    unit: units[i],
    worker: drivers.get(units[i]),
  }));
  for (const w of s.shop.people) {
    if (w.unit >= 0) continue;
    const free = floor.find((b, i) => i > 0 && !b.worker);
    if (free) free.worker = w;
  }
  const bays = floor.slice(offset, offset + count);
  const describe = (i: number) => {
    const b = bays[i];
    if (!b) return "";
    return (
      "Bay " +
      (offset + i + 1) +
      " · " +
      (b.unit === undefined ? "Empty" : unitName(s, b.unit)) +
      (b.worker
        ? " · " +
          candidates[b.worker.id].name +
          (b.worker.absent
            ? " (sick)"
            : b.worker.starts > s.day
              ? " (pending)"
              : "")
        : offset + i === 0
          ? " · " + s.profile.name
          : "")
    );
  };
  useEffect(() => {
    const world = stage.current!,
      actor = owner.current!,
      c = steps.current!.getContext("2d")!;
    let walk: Awaited<ReturnType<typeof indoorArt>> | undefined;
    void indoorArt(s.profile).then(
      (art) => {
        walk = art;
      },
      () => {
        /* Keep the standing portrait if offline. */
      },
    );
    let lastPose = -1,
      flipped = false;
    const keys = new Set<string>();
    let x = 317,
      y = 462,
      last = 0,
      stride = 0,
      left = false,
      frame = 0,
      slot = -1;
    const down = (e: KeyboardEvent) => {
      if (
        !tour ||
        e.altKey ||
        e.metaKey ||
        e.ctrlKey ||
        e.target instanceof HTMLSelectElement
      )
        return;
      const k = e.key.toLowerCase();
      if (k === "escape") {
        if (world.parentElement?.classList.contains("overview")) zoomOut(false);
        else {
          explore(false);
          setSection(0);
          locate(0);
          jump.current = 0;
        }
        return;
      }
      if (world.parentElement?.classList.contains("overview")) return;
      if (
        ![
          "w",
          "s",
          "a",
          "d",
          "arrowleft",
          "arrowright",
          "arrowup",
          "arrowdown",
        ].includes(k)
      )
        return;
      e.preventDefault();
      keys.add(k);
      destination.current = null;
    };
    const up = (e: KeyboardEvent) => keys.delete(e.key.toLowerCase());
    const release = () => keys.clear();
    const held = (a: string, b: string) => Number(keys.has(a) || keys.has(b));
    let lastSideStep = -Infinity;
    let previousLayout = "";
    function draw(now: number) {
      const H = world.offsetHeight,
        sc = H / 512;
      if (!sc || world.parentElement!.classList.contains("overview")) {
        frame = requestAnimationFrame(draw);
        return;
      }
      if (jump.current !== null) {
        lastSideStep = -Infinity;
        x = jump.current * bayWidth + 317;
        jump.current = null;
        destination.current = null;
        keys.clear();
      }
      const target = destination.current;
      const step = Math.min(0.06, (now - last) / 1000) * 280;
      last = now;
      const dx =
        target === null
          ? step * (held("d", "arrowright") - held("a", "arrowleft"))
          : Math.min(step, Math.max(-step, target - x));
      const dy = step * (held("s", "arrowdown") - held("w", "arrowup"));
      const prev = x,
        py = y;
      x = Math.max(48, Math.min(count * bayWidth - 48, x + dx));
      y = Math.max(411, Math.min(492, y + dy));
      if (target !== null && Math.abs(target - x) < 1)
        destination.current = null;
      const dist = Math.hypot(x - prev, y - py);
      if (dist) {
        if (dx) left = dx < 0;
        const foot = Math.floor(stride);
        stride += dist / (dx ? 91 : 43);
        if (foot !== Math.floor(stride)) cue("concrete", 0.8);
      } else stride = 0;
      const next = Math.floor(x / bayWidth);
      if (slot !== next) {
        slot = next;
        locate(slot);
      }
      const width = world.parentElement!.clientWidth;
      const pan = tour
        ? Math.max(
            0,
            Math.min(sc * count * bayWidth - width, x * sc - width / 2),
          )
        : Math.max(0, (bayWidth * sc - width) / 2);
      const layout = [pan, x, y, sc].join(",");
      if (previousLayout !== layout) {
        previousLayout = layout;
        world.style.transform = "translateX(" + -pan + "px)";
        actor.style.left = x * sc + "px";
        actor.style.top = y * sc + "px";
      }
      // The same two planted-foot drawings used on arrival in the garage
      // bridge the final side stride to the standing portrait.
      if (dist) lastSideStep = dx ? now : -Infinity;
      const stopping = !dist && now - lastSideStep < 150;
      actor.classList.toggle("walking", (!!dist || stopping) && !!walk);
      if ((dist || stopping) && walk) {
        const pose = stopping
          ? now - lastSideStep < 68
            ? 14
            : 15
          : indoorPose(stride, dx ? "side" : dy > 0 ? "front" : "back");
        const mirror = (!!dx || stopping) && left;
        if (pose !== lastPose || flipped !== mirror) {
          drawIndoor(c, walk, pose, mirror);
          lastPose = pose;
          flipped = mirror;
        }
      }
      frame = requestAnimationFrame(draw);
    }
    destination.current = null;
    window.addEventListener("keydown", down);
    window.addEventListener("keyup", up);
    window.addEventListener("blur", release);
    frame = requestAnimationFrame(draw);
    return () => {
      cancelAnimationFrame(frame);
      window.removeEventListener("keydown", down);
      window.removeEventListener("keyup", up);
      window.removeEventListener("blur", release);
    };
  }, [tour, count, s.profile]);
  const go = (i: number) => {
    if (i < 0 || i >= count) {
      switchWing(wing + (i < 0 ? -1 : 1), i < 0 ? count - 1 : 0);
      return;
    }
    destination.current = Math.min(count - 1, Math.max(0, i)) * bayWidth + 317;
  };
  function switchWing(next: number, bay = 0) {
    if (next < 0 || next >= site.wings) return;
    setSection(next);
    jump.current = bay;
    locate(bay);
    destination.current = null;
    strip.current?.scrollTo(0, 0);
  }
  function page(direction: number) {
    const row = strip.current!;
    row.scrollBy({
      left: direction * row.clientWidth * 0.85,
      behavior: "smooth",
    });
  }
  const focusBay = (i: number) => {
    zoomOut(false);
    jump.current = i;
    locate(i);
    explore(true);
  };
  return (
    <div
      className={
        "depot" + (tour ? " touring" : "") + (overview ? " overview" : "")
      }
    >
      <div
        className="aisle"
        ref={stage}
        style={{
          filter:
            "brightness(" +
            sunlight(s.day, Math.max(s.minute, s.town.minute)).shopLight +
            ")",
          aspectRatio: count + "/1",
          backgroundPosition: "0 " + site.row * 50 + "%",
        }}
        onPointerDown={(e) => {
          if (!tour) return;
          const rect = e.currentTarget.getBoundingClientRect();
          destination.current = Math.min(
            count * 512 - 48,
            Math.max(48, ((e.clientX - rect.left) / rect.height) * 512),
          );
        }}
      >
        {!overview && bays.map(
          ({ worker, unit }, i) =>
            Math.abs(i - here) <= 4 && (
              <div
                key={offset + i}
                className="fleetBay"
                style={{
                  left: (i * 100) / count + "%",
                  width: 100 / count + "%",
                }}
              >
                {i + offset === 0 && <Plaque profile={s.profile} />}
                <span className="bayNumber">
                  {String(offset + i + 1).padStart(2, "0")}
                </span>
                {unit !== undefined && (
                  <div className="bayTruck">{ride(model(s, unit))}</div>
                )}
                {worker &&
                  worker.starts <= s.day &&
                  (!worker.absent || managed(s)) && (
                    <div className="bayWorker">
                      <Person id={worker.id} />
                    </div>
                  )}
              </div>
            ),
        )}
        <div ref={owner} className="aisleOwner">
          <Actor profile={s.profile} />
          <canvas width={384} height={512} ref={steps} className="aisleWalk" />
        </div>
      </div>
      {tour ? (
        <div className="tourControls">
          <b>{site.name}</b>
          {site.wings > 1 && (
            <select className="wingSelect" aria-label="Warehouse wing" value={wing}
              onChange={e => { switchWing(+e.target.value); e.currentTarget.blur(); }}>
              {Array.from({ length: site.wings }, (_, n) => (
                <option key={n} value={n}>
                  Wing {String.fromCharCode(65 + n)} · {n * count + 1}–{(n + 1) * count}
                </option>
              ))}
            </select>
          )}
          <button
            disabled={overview || here + offset === 0}
            aria-label="Previous bay"
            className="wood"
            onClick={() => go(here - 1)}
          >
            ‹
          </button>
          <select
            aria-label="Go to bay"
            value={here}
            onChange={(e) => {
              focusBay(Number(e.target.value));
              e.currentTarget.blur();
            }}
          >
            {bays.map((_, i) => (
              <option value={i} key={i}>
                {describe(i)}
              </option>
            ))}
          </select>
          <button
            disabled={overview || here + offset >= site.bays - 1}
            aria-label="Next bay"
            className="wood"
            onClick={() => go(here + 1)}
          >
            ›
          </button>
          <button
            className="wood"
            onClick={() => {
              destination.current = null;
              zoomOut(!overview);
            }}
          >
            {overview ? "Floor" : site.wings > 1 ? "Wing map" : "All bays"}
          </button>
          <button className="wood" onClick={leaveFloor}>
            Office
          </button>
        </div>
      ) : null}
      <div className="bayDock">
        {tour && (
          <small>
            WASD or arrows
            <br />
            Click to walk
          </small>
        )}
        <button
          className="wood pageBays"
          aria-label="Scroll bays left"
          onClick={() => page(-1)}
        >
          {"\u2039"}
        </button>
        <div
          ref={strip}
          className={"bayStrip" + (count === 6 ? " compactFleet" : "")}
          role="group"
          aria-label="Warehouse bays"
        >
          {bays.map(({ unit, worker }, i) => {
            return (
              <button
                key={offset + i}
                aria-label={"View " + describe(i)}
                title={describe(i)}
                aria-pressed={here === i}
                onClick={() => focusBay(i)}
              >
                <span>{String(offset + i + 1).padStart(2, "0")}</span>
                {unit === undefined ? (
                  <em>Empty</em>
                ) : (
                  <Car id={model(s, unit)} />
                )}
                {overview && unit !== undefined && (
                  <small>
                    {worker
                      ? candidates[worker.id].name
                      : offset + i === 0
                        ? s.profile.name
                        : "Spare"}
                  </small>
                )}
              </button>
            );
          })}
        </div>
        <button
          className="wood pageBays"
          aria-label="Scroll bays right"
          onClick={() => page(1)}
        >
          {"\u203a"}
        </button>
        {tour ? (
          <small>
            {units.length} / {site.bays} bays
            <br />
            occupied
          </small>
        ) : (
          <button className="wood tourStart" onClick={() => explore(true)}>
            Walk floor
          </button>
        )}
      </div>
    </div>
  );
}
export function Leases({ s, update }: Props) {
  const [confirm, prompt] = useState(-1);
  return (
    <div className="companyPane">
      <p>
        Staff including you · {s.shop.people.length + 1}　 Fleet ·{" "}
        {owned(s).length}
      </p>
      <p>
        First month up front, then every 30 days. Moving starts a fresh lease
        without a refund. Shortfalls carry over.
      </p>
      {sites.map((site, i) => {
        const current = s.shop.tier === i;
        return (
          <div key={i} className={"hireCard " + (current ? "chosen" : "")}>
            <div
              className="propertyPhoto"
              style={
                i
                  ? { backgroundPosition: (site.wings > 1 ? "100% " : "0 ") + site.row * 50 + "%" }
                  : {
                      backgroundImage: "url(/assets/tiles/garage.png)",
                      backgroundSize: "cover",
                    }
              }
            />
            <div className="details">
              <b>{site.name}</b>
              <span>
                {site.people} staff · {site.bays} vehicles
              </span>
              <small>
                {site.wings > 1 && site.wings + " wings · "}
                {allowsManager(i)
                  ? "Manager available"
                  : i === 0
                    ? "Owner only"
                    : "Hiring unlocked"}
              </small>
              {current ? (
                <strong>
                  {i
                    ? "$" +
                      site.rent.toLocaleString() +
                      " due day " +
                      s.shop.rentDay
                    : "Current base"}
                </strong>
              ) : (
                <button
                  disabled={!canLease(s, i)}
                  onClick={() => {
                    if (confirm !== i) return prompt(i);
                    prompt(-1);
                    cue("cash");
                    update(lease(s, i));
                  }}
                >
                  {confirm === i
                    ? "Confirm move"
                    : i
                      ? "Rent · $" + site.rent.toLocaleString() + "/mo"
                      : "Return home"}
                </button>
              )}
              {!current && !canLease(s, i) && (
                <small>
                  {site.rent > s.cash
                    ? "Need more cash"
                    : "Reduce staff or fleet first"}
                </small>
              )}
            </div>
          </div>
        );
      })}
    </div>
  );
}
export function Fleet({ s, update }: Props) {
  const [shop, browse] = useState(owned(s).length === 1),
    [confirm, prompt] = useState(-1);
  const units = owned(s),
    full = units.length >= renting(s).bays;
  const fleet = usePage(units, "vehicles");
  return (
    <div className="companyPane">
      <div className="officeTabs">
        <button aria-pressed={!shop} onClick={() => browse(false)}>
          Fleet · {units.length}/{renting(s).bays}
        </button>
        <button aria-pressed={shop} onClick={() => browse(true)}>
          Dealership
        </button>
      </div>
      {shop ? (
        <>
          <p>
            {full
              ? "No space left. Sell a vehicle or move to a larger warehouse."
              : "Buy as many of each model as you have bays. New vehicles stay available for hiring."}
          </p>
          {vehicles.map(
            (v, id) =>
              id > 0 && (
                <div className="hireCard" key={id}>
                  <Car id={id} />
                  <div className="details">
                    <b>{v.name}</b>
                    <span>
                      {v.slots} slots · Owned ×
                      {units.filter((u) => model(s, u) === id).length}
                    </span>
                    <small>
                      {v.age} years old · Service every {interval(id)} days
                    </small>
                    <button
                      disabled={full || s.cash < v.price}
                      onClick={() => {
                        cue("cash");
                        update(buyUnit(s, id));
                        browse(false);
                      }}
                    >
                      Buy · ${v.price.toLocaleString()}
                    </button>
                  </div>
                </div>
              ),
          )}
        </>
      ) : (
        <>
          <p>
            Excess inventory goes to storage. Resale is 50% of the purchase
            price.
          </p>
          {fleet.controls}
          {fleet.items.map((u) => {
            const id = model(s, u),
              worker = driver(s, u),
              you = activeUnit(s) === u;
            return (
              <div className={"hireCard " + (you ? "chosen" : "")} key={u}>
                <Car id={id} />
                <div className="details">
                  <b>{unitName(s, u)}</b>
                  <span>
                    {you
                      ? "Your vehicle"
                      : worker
                        ? candidates[worker.id].name
                        : "Available"}{" "}
                    · {vehicles[id].slots} slots
                  </span>
                  {dueNow(s, u) ? (
                    <button
                      onClick={() => {
                        cue("ratchet");
                        update(service(s, u));
                      }}
                    >
                      Service now · ${bill(s, u)}
                    </button>
                  ) : (
                    <small>Service due day {s.due[u]}</small>
                  )}
                  <div className="inlineActions">
                    {!worker && !you && (
                      <button
                        onClick={() => {
                          prompt(-1);
                          update(driveUnit(s, u));
                        }}
                      >
                        Drive
                      </button>
                    )}
                    {u > 0 ? (
                      <button
                        onClick={() => {
                          if (confirm !== u) return prompt(u);
                          cue("cash");
                          update(sellUnit(s, u));
                          prompt(-1);
                        }}
                      >
                        {confirm === u ? "Confirm sale" : "Sell"} · $
                        {resale(id).toLocaleString()}
                      </button>
                    ) : (
                      <small>Family pickup · Protected</small>
                    )}
                    {confirm === u && (
                      <button onClick={() => prompt(-1)}>Cancel</button>
                    )}
                  </div>
                  {confirm === u && (worker || you) && (
                    <small>
                      {worker
                        ? "This driver will need another vehicle."
                        : "You’ll switch back to the family pickup. Its driver will need a new vehicle."}
                    </small>
                  )}
                </div>
              </div>
            );
          })}
        </>
      )}
    </div>
  );
}

function VehicleSelect({
  s,
  worker,
  update,
  id,
}: {
  s: Save;
  worker?: Worker;
  id: number;
  update: Props["update"];
}) {
  const [choice, choose] = useState(-1);
  const free = spare(s),
    unit = free.includes(choice) ? choice : free[0];
  if (!free.length)
    return (
      <small>
        {worker && worker.unit >= 0
          ? "No spare vehicles"
          : "Needs a spare vehicle"}
      </small>
    );
  return (
    <>
      <select
        aria-label={"Vehicle for " + candidates[id].name}
        value={unit}
        onChange={(e) => choose(+e.target.value)}
      >
        {free.map((u) => (
          <option key={u} value={u}>
            {unitName(s, u)}
            {dueNow(s, u) ? " · service due" : ""}
          </option>
        ))}
      </select>
      <button
        className="primary"
        onClick={() => {
          cue("happy");
          update(worker ? assign(s, id, unit) : hire(s, id, unit));
        }}
      >
        {worker
          ? "Reassign"
          : "Hire " +
            candidates[id].name.split(" ")[0] +
            " \u00b7 Starts day " +
            (s.day + 7)}
      </button>
    </>
  );
}
export function Staff({
  s,
  update,
  go,
}: { go: (tab: number) => void } & Props) {
  const { people, tier, lockedUntil, message } = s.shop;
  const [applicants, view] = useState(!people.length),
    [confirm, prompt] = useState(-1);
  const capacity = renting(s).people - 1,
    full = people.length >= capacity;
  const hires = availableCandidates(s)
    .filter((c) => !people.some((w) => w.id === c.id))
    .sort((a, b) => Number(b.id === managerId) - Number(a.id === managerId));
  const attention = (w: Worker) =>
    Number(w.unit < 0 || dueNow(s, w.unit) || (!!w.ask && !managed(s)));
  const list = applicants
    ? hires
    : [...people]
        .sort((a, b) => attention(b) - attention(a))
        .map((w) => candidates[w.id]);
  const [filter, search] = useState("");
  const staff = usePage(list.filter(c =>
    c.name.toLowerCase().includes(filter.trim().toLowerCase())
  ), "employees");
  const [help, showHelp] = useState(false);
  const blocked = !tier || full || lockedUntil > s.day;
  return (
    <div className="companyPane">
      <div className="officeTabs">
        <button
          onClick={() => {
            search("");
            staff.reset();
            view(false);
          }}
          aria-pressed={!applicants}
        >
          Team · {people.length}/{capacity}
        </button>
        <button
          onClick={() => {
            search("");
            staff.reset();
            view(true);
          }}
          aria-pressed={applicants}
        >
          Applicants ({hires.length})
        </button>
        <button
          className="hiringHelp"
          aria-label="Hiring help"
          aria-expanded={help}
          onClick={() => showHelp(!help)}
        >
          ?
        </button>
      </div>
      {!!s.shop.notices.length && (
        <p className="note">{s.shop.notices.join(" ")}</p>
      )}
      {message && (
        <p role="status" className="note">
          {message}
        </p>
      )}
      {!tier ? (
        <button onClick={() => go(8)}>
          Rent a warehouse to start hiring →
        </button>
      ) : lockedUntil > s.day ? (
        <p>Hiring paused until day {lockedUntil}.</p>
      ) : full && applicants ? (
        <p>At capacity. The owner occupies one spot.</p>
      ) : (
        !spare(s).length && (
          <button onClick={() => go(4)}>Buy an extra company vehicle →</button>
        )
      )}
      {managed(s) && (
        <p className="note">
          Ana covers absences and resolves pay requests. No quits over raises.
        </p>
      )}
      {help && (
        <p className="note">
          Pick an applicant and assign a spare vehicle. New hires start in seven
          days. Risk per call for mistakes and delays, per day for illness and
          raise requests. Raises have a one-week cooldown.
        </p>
      )}
      {!list.length && (
        <p>{applicants ? "No more applicants here." : "Nobody hired yet."}</p>
      )}
      {list.length > 6 && (
        <input
          className="teamSearch"
          placeholder="Find by name"
          aria-label="Find by name"
          value={filter}
          onChange={(e) => { search(e.target.value); staff.reset(); }}
        />
      )}
      {staff.controls}
      {staff.items.map((c) => {
          const w = people.find((v) => v.id === c.id),
            manager = c.id === managerId;
          return (
            <div className="hireCard staff" key={c.id}>
              <Person id={c.id} />
              <div className="details">
                <b>
                  {c.name} · ${w?.wage ?? c.wage}/h
                </b>
                <small>
                  {manager
                    ? "Operations manager · 8 hours per crew day"
                    : c.id === 4
                      ? "Irrigation master · Age 60"
                      : c.wage < 25
                        ? "Apprentice"
                        : c.wage < 50
                          ? "Technician"
                          : "Senior technician"}
                </small>
                {(!w || w.ask > 0) && <span>“{c.line}”</span>}
                {!manager && (
                  <small>
                    Mistakes {c.mistake}% · Delays {c.delay}%<br />
                    Sick {sickChance(c.sick, s.nextDifficulty ?? s.difficulty)}%
                    · Raise {c.ask}%
                  </small>
                )}
                {w ? (
                  <>
                    <strong>
                      {w.starts > s.day
                        ? "Starts day " + w.starts
                        : manager && managed(s)
                          ? "Managing operations"
                          : w.absent && !managed(s)
                            ? "Out sick today"
                            : "On staff"}
                    </strong>
                    <span>{unitName(s, w.unit)}</span>
                    {dueNow(s, w.unit) && (
                      <button onClick={() => update(service(s, w.unit))}>
                        Service · ${bill(s, w.unit)}
                      </button>
                    )}
                    {w.ask > 0 && !managed(s) && (
                      <div className="payTalk">
                        “Can I get another ${w.ask} an hour?”
                        <small>Refuse · 50% chance of quitting</small>
                        <div className="inlineActions">
                          <button
                            onClick={() => update(respond(s, c.id, true))}
                          >
                            Approve
                          </button>
                          <button
                            onClick={() => update(respond(s, c.id, false))}
                          >
                            Refuse
                          </button>
                        </div>
                      </div>
                    )}
                    <details open={w.unit < 0 || undefined}>
                      <summary>Manage employee</summary>
                      <VehicleSelect
                        s={s}
                        worker={w}
                        id={c.id}
                        update={update}
                      />
                      <button
                        onClick={() => {
                          if (confirm !== c.id) return prompt(c.id);
                          update(fire(s, c.id));
                          prompt(-1);
                          cue("annoyed");
                        }}
                      >
                        {confirm === c.id ? "Confirm dismissal" : "Fire"}
                      </button>
                      {confirm === c.id && (
                        <button onClick={() => prompt(-1)}>Cancel</button>
                      )}
                    </details>
                  </>
                ) : (
                  !blocked && (
                    <VehicleSelect
                      s={s}
                      id={c.id}
                      update={(next) => {
                        update(next);
                        search("");
                        staff.reset();
                        view(false);
                      }}
                    />
                  )
                )}
              </div>
            </div>
          );
        })}
    </div>
  );
}
export function ShiftBoard({
  s,
  update,
  go,
}: Props & { go: (tab: number) => void }) {
  const list = offers(s),
    ready = readyWorkers(s);
  const [pick, choose] = useState(() => list.map(() => PASS));
  const stops = usePage(list, "appointments");
  const counts = new Map<number, number>();
  for (const id of pick) counts.set(id, (counts.get(id) ?? 0) + 1);
  const total = list.length - (counts.get(PASS) ?? 0);
  return (
    <div className="companyPane">
      <p>
        Assign up to four stops per technician. Auto-assign leaves tight stops
        open for you. Sick calls go to you. Crew-only routes skip to evening.
      </p>
      {ready.length < roster(s).length && (
        <button onClick={() => go(7)}>Resolve pay or vehicle issues →</button>
      )}
      <div className="officeTabs">
        <button disabled={!ready.length} onClick={() => choose(distribute(s))}>
          Auto-assign crew
        </button>
        <button disabled={!total} onClick={() => choose(list.map(() => PASS))}>
          Clear assignments
        </button>
      </div>
      {stops.controls}
      {stops.items.map(({ job, time }, local) => {
        const i = stops.start + local;
        return (
        <div className="assignment" key={i}>
          <div>
            <small>
              {clock(time)} · {jobs[job].client}
            </small>
            <b>
              {jobs[job].title} · ${rate(s, job)}
              {repairCount(s, job) > 1 &&
                " · " + repairCount(s, job) + " repairs"}
            </b>
            {pick[i] === OWNER && (
              <small>
                {requirements(job)
                  .flatMap((n, k) =>
                    n
                      ? [
                          goods[k].name +
                            " ×" +
                            n +
                            (s.inventory[k] < n ? " (missing)" : ""),
                        ]
                      : [],
                  )
                  .join(", ") || "Basic kit"}
              </small>
            )}
          </div>
          {qualified(s, job) ? (
            <select
              aria-label={"Driver for stop " + (i + 1)}
              value={pick[i]}
              onChange={(e) =>
                choose(pick.map((v, k) => (k === i ? +e.target.value : v)))
              }
            >
              <option value={PASS}>Pass</option>
              <option value={OWNER}>Me</option>
              {ready.map((w) => (
                <option
                  value={w.id}
                  key={w.id}
                  disabled={(counts.get(w.id) ?? 0) >= 4 && w.id !== pick[i]}
                >
                  {candidates[w.id].name} · {counts.get(w.id) ?? 0}/4
                </option>
              ))}
            </select>
          ) : (
            <small>Certification required</small>
          )}
        </div>
        );
      })}
      {dueNow(s) ? (
        <button onClick={() => go(6)}>Visit mechanic before leaving</button>
      ) : (
        <button
          className="primary dispatchGo"
          disabled={!total}
          onClick={() => {
            const next = dispatch(s, pick);
            cue(next.shop.callouts.length ? "annoyed" : "success");
            update(next);
          }}
        >
          {total
            ? "Start routes · You " +
              (counts.get(OWNER) ?? 0) +
              " · Crew " +
              (total - (counts.get(OWNER) ?? 0))
            : "Assign a job to start"}
        </button>
      )}
    </div>
  );
}
export function CrewReport({ s }: { s: Save }) {
  const runs = s.shop.runs;
  const report = usePage(runs, "crew results");
  if (!runs.length) return null;
  const paid = runs.filter((r) => r.settled);
  const pay = paid.reduce((a, r) => a + r.pay, 0),
    parts = paid.reduce((a, r) => a + r.parts, 0),
    trips = paid.reduce((a, r) => a + r.trips, 0);
  return (
    <div className="companyPane">
      <h2>
        Crew · {paid.filter((r) => !r.missed).length}/{runs.length} finished ·{" "}
        {money(pay - parts - trips * gas - s.shop.wages)} net
      </h2>
      <p>
        {money(pay)} billed · {money(s.shop.wages)} payroll · {money(parts)}{" "}
        parts · {trips} supply runs ({money(trips * gas)})
      </p>
      {report.controls}
      {report.items.map((r, i) => (
        <div className="hireCard slip" key={i}>
          <Person id={r.id} />
          <div className="details">
            <b>
              {candidates[r.id].name} · {clock(r.finish)}
            </b>
            <span>{jobs[r.job].title}</span>
            {r.settled ? (
              <>
                <strong>
                  {r.missed
                    ? "Missed"
                    : r.mistake
                      ? r.late ? "Late + rework" : "Rework"
                      : r.late
                        ? "Late"
                        : "Completed"}{" "}
                  · ${r.pay} {r.stars ? "· " + r.stars + "★" : ""}
                </strong>
                <small>
                  {r.minutes} min · {money(r.wages)} wages · ${r.parts} parts ·{" "}
                  {r.trips} {r.trips === 1 ? "trip" : "trips"}
                </small>
              </>
            ) : (
              <small>On route</small>
            )}
          </div>
        </div>
      ))}
    </div>
  );
}

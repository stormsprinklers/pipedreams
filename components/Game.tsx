"use client";

import { Difficulty } from "./Difficulty";
import { Title } from "./Title";
import { library, storeOptions, writeGame } from "@/game/files";
import { loadHair } from "@/game/appearance";
import { facesReady, loadFaces } from "@/game/technician";
import { Winterize, winterGoal } from "./Winterize";
import { Story } from "./Story";
import { Ledger } from "./Ledger";
import { newStory, statement, dollars } from "@/game/calls";
import { Sky } from "./Weather";
import { firstContract, venues } from "@/game/layout";
import { AudioScene, VolumeControls, cue } from "./AudioScene";
import { PartIcon } from "./PartIcon";
import { Activity, useEffect, useEffectEvent, useRef, useState } from "react";
import {
  goods,
  tomorrow,
  calendar,
  winterization,
  winterReady,
  initial,
  jobs,
  activeJob,
  repairKind,
  pipeKnock,
  testZone,
  taskFor,
  workOrder,
  repairCount,
  hasNextIssue,
  nextIssue,
  canLogRepair,
  ratingLabel,
  reward,
  current,
  missing,
  buy,
  collect,
  travel,
  tick,
  finish,
  unfinished,
  driveMinutes,
  beforeRoute,
  supplyCost,
  visitSupplier,
  visitGarage,
  closing,
  capacity,
  load,
  clock,
  requirements,
  type Save,
} from "@/game/calls";
import { flowing, site, systems, venueFor } from "@/game/water";
import { Porch, ScrollRail, Customer, Rosa, StopKey } from "./Field";
import { reusable, certificate, vehicles } from "@/game/calls";
import { Controller } from "./Controller";
import { splashDuration } from "@/game/splash";
import { TravelIcons } from "./Travel";
import { Workbench } from "./Workbench";
import { FieldView } from "./FieldView";
import {
  programStep,
  practiceRepair,
  toggleBleed,
  syncWater,
  checkProgram,
  learning,
  markerSpot,
  repairSpot,
} from "@/game/repairs";
import { Dispatch, Stock, Schedule, GarageStop } from "./Dispatch";
import { CrewReport } from "./Team";
import { buyUnit } from "@/game/calls";
import { hire, lease, spare } from "@/game/crew";
import { yard, names } from "@/game/yard";
import { SiteMap } from "./SiteMap";
import { minuteMs, validLevel } from "@/game/difficulty";

function Icon({ id }: { id: number }) {
  return (
    <span
      className="icon"
      style={{ backgroundImage: "url(/assets/ui/item" + id + ".png)" }}
    />
  );
}

const captions = [
  "Wet patch",
  "Exposed lateral",
  "Repaired lateral",
  "Spray nozzle",
  "Broken casing",
  "Spray pattern",
  "Valve box",
  "Solenoid",
  "Valve diaphragm",
  "Mist",
  "Pressure regulator",
  "Dry turf",
  "Standing water",
  "Backflow assembly",
  "Flooded valve box",
  "Stop and waste",
  "Buried box",
  "Drip line",
  "Controller",
  "Field wiring",
  "Filter screen",
];
const views = [
  [0, 0, 1, 2],
  [5, 3, 3, 5],
  [4, 4, 3, 3],
  [6, 7, 7, 6],
  [6, 6, 8, 6],
  [0, 0, 1, 2],
];
const categories = ["Tools", "Parts", "Training"];
const menu = ["Job book", "Backpack", "Settings"];
const hints = [
  "This spot is dry.",
  "Drip tubing runs between the plants.",
  "The east head is intact.",
  "The bleed screw is closed.",
  "",
  "Job requests arrive here.",
  "",
];
type Panel =
  | "Front door"
  | "Controller"
  | "Main shutoff"
  | "Trip"
  | "Garage trip"
  | "Clock out"
  | ""
  | "Job book"
  | "Backpack"
  | "Settings"
  | "Supply House"
  | "Repair"
  | "Work truck"
  | "Invoice"
  | "Reset"
  | "Inspect";

export default function Game() {
  const [save, setSave] = useState<Save>(initial);
  const [files, shelf] = useState<ReturnType<typeof library>>();
  const [slot, file] = useState(-1);
  const [failed, warning] = useState(false);
  const title = !!files;
  function showTitle() {
    try {
      const data = library(localStorage);
      shelf(data);
      setSave({ ...initial, ...data.options });
    } catch {
      shelf({ games: [null, null, null], latest: -1, options: initial });
      warning(true);
    }
    setPanel("");
    showAccounts(false);
    tell("");
    setReady(false);
  }
  function play(which: number, next: Save) {
    file(which);
    shelf(undefined);
    setSave(next);
    if (next.mode === "supplier") setPanel("Supply House");
    setReady(true);
  }
  function homeScreen() {
    if (preview) return window.location.assign("/");
    try {
      writeGame(localStorage, slot, save);
    } catch {
      warning(true);
      return;
    }
    showTitle();
  }

  const [splash, playSplash] = useState(false);
  useEffect(() => {
    if (!splash) return;
    const end = setTimeout(() => playSplash(false), splashDuration);
    return () => clearTimeout(end);
  }, [splash]);
  const [category, browse] = useState(0);
  const [panel, setPanel] = useState<Panel>("");
  const [ready, setReady] = useState(false);
  const [portraits, setPortraits] = useState<HTMLImageElement | null>();
  function fetchPortraits() {
    void loadFaces().then(setPortraits, () => setPortraits(null));
  }
  const [daylightPreview, showDaylight] = useState(false);
  const [previewFloor, setPreviewFloor] = useState(false);
  const [preview, setPreview] = useState(false);
  const [practiceCode, setPracticeCode] = useState("");
  const [accounts, showAccounts] = useState(false);
  const ledger = accounts || save.loan.bankrupt;
  const intro = save.chapter !== "ready";
  const [feedback, tell] = useState("");
  const [selected, select] = useState(0);
  const [valveZone, selectValve] = useState(0);
  const { day, cash, inventory: bag, stage, done } = save;
  const index = current(save),
    plan = systems[site(index, save.coverageRound)];
  const { mode, zone, main, minute, rep, call } = save;
  const driving =
    mode === "depart" || mode === "shopping" || mode === "incoming";
  const atGarage = mode === "restocking";
  const baseName = save.shop.tier ? "Warehouse" : "Garage";
  const shoppingEarly = beforeRoute(save) && panel === "Supply House";
  const locked = mode === "schedule" || mode === "garage" || atGarage;
  const [breakTime, setBreakTime] = useState({ since: 0, elapsed: 0 });
  const onBreak = breakTime.since !== 0;
  function pauseDay() {
    const now = performance.now();
    setBreakTime((b) => b.since ? b : { ...b, since: now });
  }
  function resumeDay() {
    const now = performance.now();
    setBreakTime((b) => b.since ? { since: 0, elapsed: b.elapsed + now - b.since } : b);
  }
  const required = missing(save);
  const needed = required < 0 ? undefined : required;
  const time = clock(minute),
    date = calendar(day),
    winterizing = repairKind(save) === winterization;
  const job = activeJob(save);
  const venue = venueFor(index),
    task = taskFor(save),
    kind = repairKind(save),
    station = testZone(save);
  const previousFlow = useRef<typeof save | null>(null);
  useEffect(() => {
    if (pipeKnock(previousFlow.current, save)) cue("hammer");
    previousFlow.current = save;
  }, [save]);
  const walkingToHead =
    kind === 8 && stage < 3 && !programStep(save) && !save.located;
  const searching = !!task && !save.located;
  const count = repairCount(save);
  const another = hasNextIssue(save);
  const equipment = repairSpot(save);
  const box = plan.boxes.find((b) => b.spot === selected);
  const valve = box?.valves.find((v) => v.zone === valveZone);
  const targetName =
    "position" in job
      ? job.position
      : plan.boxes.some((b) => b.spot === equipment)
        ? "Valve box"
        : (names[equipment] ?? "Sprinkler head");
  const pay = reward(save);
  const remaining = unfinished(save);

  const verified =
    !done &&
    stage === 3 &&
    save.tested &&
    (winterizing ? winterReady(save) : main && (another || save.enabled)) &&
    !zone &&
    !save.bleeds.length &&
    needed === undefined;
  const billable = verified && !another;
  const logging = canLogRepair(save);
  function logRepair() {
    if (!logging) return;
    cue("success");
    enter(nextIssue(save));
  }
  const goal =
    save.work.values.blast && save.main
      ? "Close the main shutoff"
      : !save.greeted && !done
        ? "Knock at the front door"
        : save.bleeds.length && (stage === 3 || winterizing)
          ? "Close bleed screw · Z" + save.bleeds[0]
          : billable
            ? "Collect at the front door"
            : done
              ? "Return to your truck"
              : winterizing
                ? winterGoal(save)
                : walkingToHead
                  ? "Visit sprinkler " +
                    (save.work.step + 1) +
                    " · Zone " +
                    station
                  : searching && task
                    ? "Find " + task.area + " · Z" + station
                    : logging
                      ? "Log repair →"
                      : stage === 3
                        ? save.tested &&
                          !zone &&
                          !save.enabled &&
                          !winterizing &&
                          !another
                          ? "Return controller to RUN"
                          : "Verify zone " + station
                        : stage
                          ? "Finish the repair"
                          : ([
                              "Find the leak",
                              "Check the " + targetName,
                              venue
                                ? "Check the spray head"
                                : "Check the west head",
                              "Inspect the valve",
                              "Inspect the valve",
                              "Check the main",
                            ][kind] ?? "Inspect " + targetName.toLowerCase());
  function open(p: Panel) {
    if (
      winterizing &&
      p === "Main shutoff" &&
      (save.work.values.connected || stage === 3)
    ) {
      setPanel(stage === 3 ? "" : "Repair");
      return;
    }
    if (mode === "supplier" && p === "") {
      setSave(travel);
    }
    if (
      !save.greeted &&
      !done &&
      ["Repair", "Supply House", "Garage trip"].includes(p)
    )
      p = "Job book";
    if (p === "Supply House") p = "Trip";
    tell("");
    setPanel(p);
  }
  function tone(good = true) {
    cue(good ? "success" : "error");
  }
  function inspect(id: number) {
    select(id);
    const landed = plan.boxes.find((b) => b.spot === id);
    if (
      landed &&
      !(
        [13, 16].includes(job.tile) &&
        id === equipment &&
        save.greeted &&
        stage < 3
      )
    ) {
      selectValve(
        landed.valves.find((v) => v.zone === station)?.zone ??
          landed.valves[0].zone,
      );
      open("Inspect");
      return;
    }
    if (id === 7) {
      open("Controller");
      return;
    }
    if (id === 6) {
      cue("knock");
      open("Front door");
      return;
    }
    if (id === 4) open("Work truck");
    else if (id === 5) open("Job book");
    else if (
      id === equipment &&
      save.greeted &&
      !done &&
      !(stage === 3 && (id === 7 || id === 8))
    ) {
      if ((task || kind === 8) && save.greeted)
        setSave({ ...save, located: true });
      open("Repair");
    } else if (id === 8) open("Main shutoff");
    else open("Inspect");
  }
  const read = useEffectEvent(() => ({
    save: save.shop.covering ? { ...save, mode: "schedule" as const } : save,
    spot: markerSpot(save),
    splash,
    frozen: onBreak,
    paused:
      onBreak || intro || ledger || splash || !!panel || locked || mode === "supplier",
    driving,
  }));
  const action = useEffectEvent(inspect);
  const keys = useEffectEvent((e: KeyboardEvent) => {
    const pauseKey = e.key.toLowerCase() === "p" && !e.ctrlKey && !e.metaKey && !e.altKey;
    if (onBreak) {
      if (!e.repeat && (pauseKey || e.key === "Escape")) {
        e.preventDefault();
        resumeDay();
      }
      return;
    }
    if (canPause && pauseKey && !e.repeat && !(e.target instanceof HTMLInputElement)) {
      e.preventDefault();
      pauseDay();
      return;
    }
    if (!ready || document.querySelector(".depot.touring")) return;
    if (
      !intro &&
      !driving &&
      !splash &&
      !save.loan.bankrupt &&
      !(e.target instanceof HTMLInputElement) &&
      !(e.target instanceof HTMLSelectElement) &&
      !e.repeat &&
      ((e.key.toLowerCase() === "l" && !e.ctrlKey && !e.metaKey && !e.altKey) ||
        (ledger && e.key === "Escape"))
    ) {
      showAccounts(!ledger);
      return;
    }
    if (shoppingEarly && !ledger && e.key === "Escape") open("");
    if (intro || ledger || splash || driving || locked || e.repeat) return;
    const k = e.key.toLowerCase();
    if (k === "escape") open(panel ? "" : "Settings");
    if (
      logging &&
      (k === "e" || (k === " " && !panel)) &&
      (!panel || panel === "Job book" || panel === "Repair")
    ) {
      e.preventDefault();
      e.stopImmediatePropagation();
      logRepair();
      return;
    }
    if (panel) return;
    if (k === "c") open("Controller");
    if (k === "m") open("Main shutoff");
    if (k === "j") open("Job book");
    if (k === "b") open("Backpack");
    if (k === "t") open("Work truck");
  });
  const arrive = useEffectEvent(() => {
    if (mode === "shopping" && !save.garageTrip) {
      browse(
        needed === undefined
          ? 0
          : certificate(needed)
            ? 2
            : reusable(needed)
              ? 0
              : 1,
      );
      tell("");
      setPanel("Supply House");
    }
    setSave(travel);
    tone();
  });
  const canPause = !(
    daylightPreview ||
    intro ||
    ledger ||
    splash ||
    driving ||
    (locked && !atGarage) ||
    !ready ||
    panel === "Settings" ||
    panel === "Reset"
  );
  const paused = onBreak || !canPause;
  useEffect(() => {
    if (paused) return;
    const away = () => {
      if (document.hidden) pauseDay();
    };
    away();
    document.addEventListener("visibilitychange", away);
    return () => document.removeEventListener("visibilitychange", away);
  }, [paused]);
  useEffect(() => {
    if (paused) return;
    const minuteLength = minuteMs(save.difficulty);
    let last = performance.now();
    const timer = window.setInterval(() => {
      if (document.hidden) return;
      const now = performance.now(),
        delta = Math.floor((now - last) / minuteLength);
      if (delta > 0) {
        last += delta * minuteLength;
        setSave((s) => tick(s, delta));
      }
    }, 250);
    return () => clearInterval(timer);
  }, [paused, save.difficulty]);
  useEffect(() => {
    fetchPortraits();
    void loadHair().catch(() => warning(true));
    const restoreFrame = requestAnimationFrame(() => {
      try {
        const params = new URLSearchParams(window.location.search);
        const practice = params.get("practice");
        const difficulty = params.get("difficulty");
        const session = practiceRepair(
          practice ?? "",
          validLevel(difficulty) ? difficulty : initial.difficulty,
        );
        if (session && practice) {
          setPreview(true);
          setPracticeCode(practice);
          setSave(session);
          select(repairSpot(session));
          setPanel("Repair");
          setReady(true);
          return;
        }
        if (practice === "daylight") {
          setPreview(true);
          showDaylight(true);
          setSave({ ...initial, cash: 500, minute: 0 });
          setReady(true);
          return;
        }
        if (
          practice === "crew" ||
          practice === "northstar" ||
          practice === "warehouse" ||
          practice === "fleet"
        ) {
          let demo: Save = {
            ...initial,
            cash: 250000,
            completedJobs: 10,
            rep: 100,
            reviews: Array(10).fill(5),
            inventory: initial.inventory.map((v, i) =>
              certificate(i) ? 1 : v,
            ),
          };
          if (practice === "northstar") {
            setPreviewFloor(true);
            demo = lease({ ...demo, cash: 5000000 }, 4);
            for (let id = 0; id < 99; id++) {
              demo = buyUnit(demo, 2);
              demo = hire(demo, id, spare(demo)[0]);
            }
            for (let i = 0; i < 7; i++) demo = tomorrow(demo);
          }
          if (practice === "fleet") {
            setPreviewFloor(true);
            demo = lease({ ...demo, cash: 5000000 }, 3);
            for (let i = 1; i <= 40; i++) {
              demo = buyUnit(demo, 1 + ((i - 1) % 5));
              if (i <= 39) demo = hire(demo, i - 1, i);
            }
            for (let i = 0; i < 7; i++) demo = tomorrow(demo);
            demo = { ...demo, cash: 250000 };
          }
          if (practice === "crew") {
            setPreviewFloor(true);
            demo = lease(demo, 1);
            for (const [id, car] of [
              [0, 1],
              [1, 2],
              [4, 2],
            ]) {
              demo = buyUnit(demo, car);
              demo = hire(demo, id, car === 2 && id === 4 ? 6 : car);
            }
            for (let i = 0; i < 7; i++) demo = tomorrow(demo);
            demo = { ...buyUnit(demo, 3), cash: 250000 };
          }
          setPreview(true);
          setSave(demo);
          setReady(true);
          return;
        }
        if (practice === "arrival") {
          setPreview(true);
          setSave({ ...newStory(), chapter: "flight" });
          setReady(true);
          return;
        }
        if (practice === "story" || practice === "loan") {
          setPreview(true);
          setSave(
            practice === "story"
              ? newStory()
              : {
                  ...newStory(),
                  chapter: "ready",
                  day: 27,
                  due: [41, 0, 0, 0, 0, 0],
                },
          );
          setReady(true);
          return;
        }
        if (practice === "vehicles") {
          setPreview(true);
          setSave({
            ...initial,
            mode: "garage",
            day: 2,
            minute: closing,
            vehicle: 3,
            due: vehicles.map(() => 22),
          });
          setReady(true);
          return;
        }
        if (
          practice === "rotor" ||
          practice === "valves" ||
          practice === "sunken"
        ) {
          const id = practice === "valves" ? 3 : practice === "sunken" ? 32 : 2;
          const stem = id === 32;
          setPreview(true);
          setSave({
            ...initial,
            route: [id],
            coverageRound: 1,
            appointments: [90],
            mode: "work",
            results: ["On time"],
            inventory: requirements(id),
            greeted: true,
            located: true,
            main: id !== 2,
            enabled: id === 2,
            zone: 0,
            stage: stem ? 2 : 0,
            work: { step: stem ? 1 : 0, values: {} },
          });
          if (id === 3) {
            select(3);
            selectValve(1);
            setPanel("Inspect");
          } else setPanel("Repair");
          setReady(true);
          return;
        }
        if (practice === "arc" || practice === "pipe" || practice === "pressure") {
          const level = params.get("difficulty");
          const arc = practice === "arc";
          const id = arc ? 1 : practice === "pressure" ? 10 : 0;
          const pipe = practice === "pipe";
          setPreview(true);
          setSave({
            ...initial,
            difficulty: validLevel(level) ? level : initial.difficulty,
            route: [id],
            coverageRound: arc ? 3 : 0,
            appointments: [90],
            mode: "work",
            results: ["On time"],
            inventory: requirements(id),
            greeted: true,
            located: true,
            main: !pipe,
            enabled: true,
            zone: pipe ? 0 : 1,
            stage: pipe ? 2 : 0,
            work: !pipe
              ? initial.work
              : { step: 2, values: { cutL: 212, cutR: 388, bonded: 1 } },
          });
          setPanel("Repair");
          setReady(true);
          return;
        }
        if (practice === "commercial" || practice === "wiring") {
          const site = Number(params.get("site"));
          const single =
            practice === "commercial" &&
            Number.isInteger(site) &&
            site >= 1 &&
            site <= venues.length;
          const route = single
            ? [firstContract + site - 1]
            : practice === "commercial"
              ? venues.map((_, i) => firstContract + i)
              : [29];
          const log = Number(params.get("log"));
          setPreview(true);
          setSave({
            ...initial,
            route,
            ...(single ? { mode: "work" as const, results: ["On time"] } : {}),
            ...(single &&
            Number.isInteger(log) &&
            log >= 1 &&
            log < venues[site - 1].order.length
              ? {
                  issue: log - 1,
                  greeted: true,
                  located: true,
                  stage: 3,
                  tested: true,
                  main: true,
                  enabled: true,
                  zone: 0,
                }
              : {}),
            appointments: route.map((_, i) => 90 + i * 120),
            cash: 650,
            inventory: goods.map((_, k) =>
              route.reduce(
                (sum, id) =>
                  reusable(k)
                    ? Math.max(sum, requirements(id)[k])
                    : sum + requirements(id)[k],
                0,
              ),
            ),
            completedJobs: 10,
            rep: 100,
            reviews: [5, 5, 5],
          });
          setReady(true);
          return;
        }
        const day = Number(params.get("previewDay"));
        if (Number.isInteger(day) && day >= 1 && day <= 120) {
          setPreview(true);
          setSave(
            tomorrow({
              ...initial,
              day: day - 1,
              due: [day + 20, 0, 0, 0, 0, 0],
              cash: 650,
              inventory: goods.map((_, i) => Number(i < 9 || i === 13)),
              completedJobs: 10,
              rep: 100,
              reviews: [5, 5, 5],
            }),
          );
          setReady(true);
          return;
        }
      } catch {
        // A preview parameter can be malformed. Leave existing files alone.
      }
      showTitle();
    });
    const listener = (e: KeyboardEvent) => keys(e);
    window.addEventListener("keydown", listener);
    return () => {
      cancelAnimationFrame(restoreFrame);
      window.removeEventListener("keydown", listener);
    };
  }, []);
  // Do not decode the field atlases or run a hidden game loop in the
  // title, film, garage or warehouse. Keep the yard mounted through repairs.
  const loadingPortrait = save.profile.female && (!portraits || !facesReady(portraits));
  const inYard =
    ready && !loadingPortrait && !intro && !locked && mode !== "supplier" && !save.shop.covering;
  useEffect(() => {
    if (!inYard) return;
    return yard(
      document.querySelector<HTMLCanvasElement>("canvas.fieldCanvas")!,
      () => read(),
      (i) => action(i),
      () => arrive(),
      cue,
    );
  }, [inYard]);
  useEffect(() => {
    if (!ready || preview || slot < 0) return;
    try {
      writeGame(localStorage, slot, save);
    } catch {
      const id = requestAnimationFrame(() => warning(true));
      return () => cancelAnimationFrame(id);
    }
  }, [save, ready, preview, slot]);
  useEffect(() => {
    if (!ready || preview || slot < 0) return;
    try {
      storeOptions(localStorage, {
        ...initial,
        music: save.music,
        effects: save.effects,
        speed: save.speed,
      });
    } catch {}
  }, [ready, preview, slot, save.music, save.effects, save.speed]);
  function purchase(i: number) {
    const after = buy(save, i);
    if (after === save) return;
    setSave(after);
    cue("cash");
    tell(
      goods[i].name +
        (after.shelf !== save.shelf
          ? " sent to the " + baseName.toLowerCase() + "."
          : " added!"),
    );
  }
  function complete() {
    const after = collect(save);
    if (after === save) return;
    setSave(after);
    cue("cash");
    open("Invoice");
  }
  const { minutes, price } = supplyCost(save);
  const nextCall = save.route[call + 1];
  function leave(mode: "shopping" | "depart") {
    setSave(
      mode === "shopping"
        ? panel === "Garage trip"
          ? visitGarage(save)
          : visitSupplier(save)
        : { ...save, mode },
    );
    open("");
  }
  function water(on: boolean, z: number) {
    setSave(
      syncWater({
        ...save,
        main: on,
        work:
          !on && save.work.values.blast
            ? { ...save.work, values: { ...save.work.values, blast: 0 } }
            : save.work,
        zone: z,
      }),
    );
    cue("ratchet");
  }
  function bleed(z: number) {
    selectValve(z);
    setSave((s) => toggleBleed(s, z));
    cue("ratchet");
  }
  const shop = <TravelIcons s={save} open={open} />;
  const proceed = (
    <>
      {call + 1 < save.route.length && (
        <button
          className="primary"
          disabled={minute + driveMinutes >= closing}
          onClick={() => leave("depart")}
        >
          Next call · {jobs[nextCall].title} · {driveMinutes} min
        </button>
      )}
      <button onClick={() => open("Clock out")}>End day</button>
    </>
  );
  const logButton = logging && (
    <button className="primary" onClick={logRepair}>
      Log repair → {workOrder(save)[save.issue + 1].area}
    </button>
  );
  const repair =
    !save.greeted || billable || searching || walkingToHead ? (
      <button className="primary" onClick={() => open("")}>
        Back to yard
      </button>
    ) : (
      <button
        className="primary"
        onClick={() => {
          select(equipment);
          open("Repair");
        }}
      >
        {stage ? "Resume repair" : "Inspect " + targetName.toLowerCase()}
      </button>
    );
  const controls = (
    <>
      <button onClick={() => open("Controller")}>
        Controller · {zone ? "Zone " + zone : save.enabled ? "RUN" : "Off"}
      </button>
      <button onClick={() => open("Main shutoff")}>
        Main shutoff · {main ? "Open" : "Closed"}
      </button>
    </>
  );
  const head = selected >= 9 ? plan.heads[selected - 9] : null;
  const programming = programStep(save);
  const controller =
    panel === "Controller" || (panel === "Repair" && !!programming);
  const working = panel === "Repair" && stage < 3 && !controller;
  const closeup = panel === "Repair" || panel === "Inspect";
  const tile =
    panel === "Repair"
      ? (views[kind]?.[stage] ?? job.tile)
      : selected === 1
        ? 17
        : selected === 3
          ? 6
          : selected === 0
            ? 2
            : head && flowing(save, head.zone)
              ? 5
              : 3;
  const store = mode === "supplier" || shoppingEarly;

  const msg =
    feedback ||
    (category === 2
      ? "Training takes a full day. Sign up at your " +
        baseName.toLowerCase() +
        "."
      : category === 1
        ? "Let’s get you stocked up. Check the counts under each part."
        : "") ||
    (shoppingEarly
      ? "Morning! Take your time. You only pay for the supplies."
      : !done && needed !== undefined
        ? "You’ll need a " +
          goods[needed].name.toLowerCase() +
          " for this call."
        : "Welcome in! What can I get you?");
  function enter(s: Save) {
    setPreviewFloor(false);
    setSave(s);
    setPanel("");
    tell("");
  }
  return (
    <main>
      {failed && (
        <div role="alert" className="saveWarning">
          Unable to save. Check browser storage.
        </div>
      )}
      {practiceCode && !onBreak && (
        <div className="previewDay practiceLinks">
          <a href={"/repair-guide.html#repair-" + practiceCode.slice(0, 2)}>‹ Gallery</a>
          <button onClick={() => window.location.reload()}>Retry #{practiceCode.slice(0, 2)}</button>
        </div>
      )}
      {preview && !practiceCode && !intro && !onBreak && (
        <button
          className="previewDay"
          onClick={() => window.location.assign("/")}
        >
          Practice · Exit
        </button>
      )}
      {daylightPreview && !panel && !ledger && !driving && (
        <div className="daylightPreview">
          <button
            onClick={() =>
              setSave({
                ...initial,
                minute: save.minute,
                cash: save.cash,
                inventory: save.inventory,
                shelf: save.shelf,
                ...(locked
                  ? {
                      mode: "work" as const,
                      greeted: true,
                      results: ["On time"],
                    }
                  : {}),
              })
            }
          >
            {locked ? "Show yard" : "Show garage"}
          </button>
          <input
            type="range"
            aria-label="Time of day"
            min={0}
            max={720}
            step={15}
            value={minute}
            onChange={(e) => setSave({ ...save, minute: +e.target.value })}
          />
          <output>{time}</output>
        </div>
      )}
      <AudioScene
        song={title ? "title" : store ? "supply" : locked ? "garage" : "yard"}
        music={onBreak || save.chapter === "match" ? 0 : save.music}
        effects={onBreak ? 0 : save.effects}
        spray={
          !intro &&
          mode === "work" &&
          ((!!save.work.values.blast && main && stage < 3) ||
            flowing(save, station) ||
            (main && save.bleeds.length > 0) ||
            flowing(save, zone || station) ||
            (kind === 5 && main && stage < 3))
        }
      />
      <canvas
        className="fieldCanvas"
        width="1600"
        height="900"
        style={{ visibility: inYard ? "visible" : "hidden" }}
        aria-label="Neighborhood sprinkler repair yard"
      />
      {files ? (
        <Title
          files={files}
          s={save}
          play={play}
          change={setSave}
          returning={slot >= 0}
        />
      ) : loadingPortrait ? (
        <div className="paper" role="status">
          {portraits === null ? (
            <button className="wood" onClick={fetchPortraits}>
              Retry loading technician
            </button>
          ) : "Loading technician…"}
        </div>
      ) : intro ? (
        <>
          <Story save={save} update={setSave} />
          {!preview &&
            ["company", "technician", "legacy"].includes(save.chapter) && (
              <button className="wood editorMenu" onClick={homeScreen}>
                Main menu
              </button>
            )}
        </>
      ) : (
        ready && (
          <>
            {save.shop.covering && (
              <div
                className="ledger"
                role="dialog"
                aria-label="Morning call-out"
              >
                <section className="paper">
                  <h2>Morning call-out</h2>
                  <p>
                    {save.shop.callouts.join(", ")} called in sick. You’re
                    covering their appointments today.
                  </p>
                  {save.route.map((id, n) => (
                    <div className="assignment" key={n}>
                      <b>{clock(save.appointments[n])}</b>
                      {jobs[id].title}
                    </div>
                  ))}
                  <button
                    className="wood"
                    onClick={() =>
                      setSave({
                        ...save,
                        shop: { ...save.shop, covering: false },
                      })
                    }
                  >
                    Start my updated route
                  </button>
                </section>
              </div>
            )}
            {ledger && (
              <Ledger
                save={save}
                update={setSave}
                close={() =>
                  save.loan.bankrupt ? homeScreen() : showAccounts(false)
                }
              />
            )}
            {onBreak && (
              <div className="shade pauseScreen" role="dialog" aria-modal="true" aria-label="Game paused">
                <article className="paper">
                  <h1>Game paused</h1>
                  <p>{date.season} {date.date} · {time}</p>
                  <button autoFocus className="primary" onClick={resumeDay}>Resume</button>
                </article>
              </div>
            )}
            {canPause && !onBreak && (panel || locked || store) && (
              <button className="wood pauseTab" aria-label="Pause game" title="Pause (P)" onClick={pauseDay}>
                <span className="pauseIcon" />
              </button>
            )}
            <Activity mode={onBreak ? "hidden" : "visible"}>
            <div
              className={driving ? "leaving" : ""}
              inert={ledger}
            >
              <div
                hidden={locked || store}
                inert={splash || locked || !!panel || driving}
              >
                <section className="status wood">
                  <div>
                    <Sky day={day} />
                    {date.season} {date.date}
                    <span className="divider" />
                    {time}
                  </div>
                  <div>
                    <Icon id={3} />${cash}
                    <span className="divider" />
                    <Icon id={11} />
                    {save.completedJobs < 10
                      ? save.completedJobs + "/10"
                      : rep
                        ? ratingLabel(rep)
                        : "—"}
                  </div>
                  {statement(save).warning && (
                    <button
                      className="loanWarning"
                      onClick={() => showAccounts(true)}
                    >
                      {dollars(statement(save).payment)} due{" "}
                      {statement(save).remaining
                        ? "in " + statement(save).remaining + "d"
                        : "tonight"}
                    </button>
                  )}
                </section>
                <button
                  className={"quest paper" + (logging ? " logReady" : "")}
                  onClick={logging ? logRepair : () => open("Job book")}
                >
                  <b>
                    {done
                      ? "Job Complete"
                      : count > 1
                        ? (venue?.title ?? job.title) +
                          " · " +
                          (save.issue + 1) +
                          "/" +
                          count
                        : job.title}
                  </b>
                  <span>
                    {logging && <kbd>E</kbd>} {goal}
                  </span>
                </button>
                <nav>
                  {canPause && !panel && (
                    <button className="wood" aria-label="Pause game" title="Pause (P)" onClick={pauseDay}>
                      <span className="pauseIcon" />
                    </button>
                  )}
                  {menu.map((label, i) => (
                    <button
                      key={label}
                      aria-label={label}
                      title={label}
                      className="wood"
                      onClick={() => open(label as Panel)}
                    >
                      <Icon id={i} />
                    </button>
                  ))}
                </nav>
                <div className="water">
                  {!!save.bleeds.length && (
                    <button
                      className="paper"
                      onClick={() =>
                        inspect(
                          plan.boxes.find((b) =>
                            b.valves.some((v) => v.zone === save.bleeds[0]),
                          )!.spot,
                        )
                      }
                    >
                      Bleed · Z{save.bleeds.join(", Z")}
                    </button>
                  )}
                  <button
                    className="paper"
                    title="Controller (C)"
                    onClick={() => open("Controller")}
                  >
                    Timer ·{" "}
                    {zone ? "Zone " + zone : save.enabled ? "RUN" : "Off"}
                  </button>
                  <button
                    className="paper"
                    title="Main shutoff (M)"
                    onClick={() => open("Main shutoff")}
                  >
                    Main · {main ? "Open" : "Closed"}
                  </button>
                </div>
                <div className="help">
                  <span>
                    <kbd>WASD</kbd> Move
                  </span>
                  <span>
                    <kbd>E</kbd> {logging ? "Log repair" : "Interact"}
                  </span>
                </div>

                <TravelIcons s={save} open={open} hud />
              </div>
              {driving && (
                <div className="route paper">
                  {mode === "shopping"
                    ? save.garageTrip
                      ? baseName
                      : "Supply House"
                    : mode === "incoming"
                      ? job.client
                      : "Next call"}{" "}
                  • {time}
                </div>
              )}
              {atGarage && <GarageStop save={save} update={enter} />}
              {!locked && working && winterizing && (
                <Winterize
                  pauseMs={breakTime.elapsed}
                  s={save}
                  update={(next) => {
                    setSave(next);
                    if (next.stage === 3) open("");
                  }}
                  open={open}
                />
              )}
              {!locked && working && !winterizing && (
                <Workbench
                  key={kind + "-" + save.issue}
                  save={save}
                  pauseMs={breakTime.elapsed}
                  update={(next) => {
                    if (next.work.values.blast && !save.work.values.blast) {
                      setPanel("");
                      playSplash(true);
                    }
                    setSave(next);
                  }}
                  open={open}
                  tone={tone}
                />
              )}
              {locked && !atGarage && (
                <Dispatch
                  startOnFloor={previewFloor}
                  shopping={shoppingEarly}
                  supplies={() => {
                    browse(1);
                    tell("");
                    cue("paper");
                    setPanel("Supply House");
                  }}
                  homeScreen={homeScreen}
                  ledger={() => showAccounts(true)}
                  key={day + mode + preview}
                  save={save}
                  update={enter}
                  checklist={
                    preview &&
                    day === 1 &&
                    !daylightPreview &&
                    !save.loan.principal &&
                    !save.completedJobs
                  }
                />
              )}
              {!locked && controller && (
                <div className="shade machine" onClick={() => open("")}>
                  <Controller
                    save={save}
                    initialStation={valve?.zone}
                    update={(s) => {
                      setSave(s);
                      tone();
                    }}
                    exit={() => open("")}
                    isolate={() => open("Main shutoff")}
                    resume={() => {
                      if (winterizing && stage === 3) {
                        open("");
                        return;
                      }
                      if (walkingToHead) {
                        open("");
                        return;
                      }
                      select(equipment);
                      if (programming) {
                        const after = checkProgram(save);
                        tone(after !== save);
                        setSave(after);
                        if (after === save) return;
                      }
                      open("Repair");
                    }}
                  />
                </div>
              )}
              {(!locked || shoppingEarly) &&
                !working &&
                panel &&
                !controller && (
                  <div
                    className={
                      "shade " +
                      (closeup
                        ? "inspection"
                        : store
                          ? "vendor"
                          : panel === "Front door"
                            ? "doorVisit"
                            : "")
                    }
                    onClick={() => open("")}
                  >
                    {panel === "Front door" && <Porch save={save} />}
                    {panel === "Inspect" && box ? (
                      <figure
                        className="wood"
                        onClick={(e) => e.stopPropagation()}
                      >
                        <div
                          className="valveBank"
                          style={{
                            backgroundPosition:
                              (box.valves.length % 2 === 0 ? "100%" : "0%") +
                              " " +
                              (box.valves.length > 2 ? "100%" : "0%"),
                          }}
                        >
                          {box.valves.map(({ zone: z }, i) => (
                            <div
                              className="valveStation"
                              key={z}
                              style={{
                                left:
                                  [
                                    [],
                                    [50],
                                    [34.5, 66.5],
                                    [26, 50, 74.5],
                                    [21.5, 41, 60.5, 80],
                                  ][box.valves.length][i] + "%",
                              }}
                            >
                              <button
                                aria-label={"Inspect zone " + z + " valve"}
                                aria-pressed={valveZone === z}
                                onClick={() => selectValve(z)}
                              >
                                <span>
                                  Z{z}
                                  {save.bleeds.includes(z) ? " •" : ""}
                                </span>
                              </button>
                              <button
                                className="bleedScrew"
                                aria-label={"Zone " + z + " bleed screw"}
                                aria-pressed={save.bleeds.includes(z)}
                                title={
                                  (save.bleeds.includes(z) ? "Close" : "Open") +
                                  " zone " +
                                  z +
                                  " bleed screw"
                                }
                                disabled={done || !!save.work.values.connected}
                                onClick={() => bleed(z)}
                              />
                            </div>
                          ))}
                        </div>
                        <figcaption>
                          Box {box.number} of {plan.boxes.length} · Tap a black
                          bleed screw
                        </figcaption>
                      </figure>
                    ) : panel === "Repair" && stage === 3 ? (
                      <figure
                        className="wood"
                        onClick={(e) => e.stopPropagation()}
                      >
                        <FieldView s={save} />
                        <figcaption>
                          {job.title} · Zone {station}
                        </figcaption>
                      </figure>
                    ) : (
                      closeup && (
                        <figure
                          className="wood"
                          onClick={(e) => e.stopPropagation()}
                        >
                          <div
                            key={tile}
                            className="detail"
                            role="img"
                            aria-label={captions[tile]}
                            style={
                              tile >= 9
                                ? {
                                    backgroundImage:
                                      "url(/assets/tiles/more.png)",
                                    backgroundSize: "400% 300%",
                                    backgroundPosition:
                                      (((tile - 9) % 4) * 100) / 3 +
                                      "% " +
                                      Math.floor((tile - 9) / 4) * 50 +
                                      "%",
                                  }
                                : {
                                    backgroundPosition:
                                      (tile % 3) * 50 +
                                      "% " +
                                      Math.floor(tile / 3) * 50 +
                                      "%",
                                  }
                            }
                          />
                          <figcaption>{captions[tile]}</figcaption>
                        </figure>
                      )
                    )}
                    {store && (
                      <Rosa
                        key={msg + category + save.spent}
                        line={msg}
                        speed={save.speed}
                      />
                    )}
                    <article
                      key={panel}
                      className="paper"
                      role="dialog"
                      aria-modal="true"
                      aria-label={panel}
                      onClick={(e) => e.stopPropagation()}
                    >
                      <ScrollRail />
                      <header>
                        <h1>
                          {panel === "Settings"
                            ? "Pipe Dreams"
                            : panel === "Repair"
                              ? job.title
                              : panel === "Inspect"
                                ? box
                                  ? "Valve box " + box.number
                                  : head
                                    ? "Sprinkler head"
                                    : names[selected]
                                : panel}
                        </h1>
                        <button aria-label="Close" onClick={() => open("")}>
                          ×
                        </button>
                      </header>
                      <div className="shiftTime">
                        Day {day} {"\u00b7"} {time} {"\u00b7"}{" "}
                        {shoppingEarly
                          ? "No gas or travel time"
                          : "Call " + (call + 1)}
                      </div>
                      {panel === "Front door" && (
                        <>
                          <Customer
                            key={String(billable)}
                            save={save}
                            payment={billable || done}
                          />
                          {billable ? (
                            <button className="primary" onClick={complete}>
                              Collect ${pay}
                            </button>
                          ) : (
                            <button
                              className="primary"
                              onClick={() => enter({ ...save, greeted: true })}
                            >
                              {save.greeted
                                ? "Back to yard"
                                : "I’ll take a look"}
                            </button>
                          )}
                        </>
                      )}
                      {panel === "Settings" && (
                        <>
                          <p>
                            Walk with WASD or the arrow keys. Press E to inspect
                            nearby objects, or click anywhere to walk and
                            interact. Follow the gold ! to your next task.
                          </p>
                          <p>
                            C Controller · M Main · J Jobs · B Backpack · T
                            Truck · Esc Menu · L Ledger
                          </p>
                          <button onClick={() => open("Clock out")}>
                            End day
                          </button>
                          <Difficulty s={save} update={setSave} />
                          <VolumeControls save={save} update={setSave} />
                          <button onClick={() => showAccounts(true)}>
                            Company ledger
                          </button>
                          <button onClick={homeScreen}>Main menu</button>
                          <button onClick={() => open("Reset")}>
                            Start over
                          </button>
                          <button className="primary" onClick={() => open("")}>
                            Resume
                          </button>
                        </>
                      )}
                      {panel === "Reset" && (
                        <>
                          <p>
                            Erase your saved business and start again on day
                            one?
                          </p>
                          <button
                            onClick={() => {
                              setSave(
                                newStory({
                                  ...initial,
                                  difficulty:
                                    save.nextDifficulty ?? save.difficulty,
                                }),
                              );
                              open("");
                            }}
                          >
                            Erase progress
                          </button>
                          <button onClick={() => open("")}>Cancel</button>
                        </>
                      )}
                      {panel === "Inspect" && (
                        <>
                          {valve ? (
                            <>
                              <h2>
                                Zone {valve.zone} ·{" "}
                                {flowing(save, valve.zone)
                                  ? "Flowing"
                                  : "No flow"}
                              </h2>
                              <p>
                                {valve.heads.length} sprinkler heads ·{" "}
                                {main ? "Main open" : "Main closed"}
                              </p>
                              <button
                                aria-pressed={save.bleeds.includes(valve.zone)}
                                disabled={done || !!save.work.values.connected}
                                onClick={() => bleed(valve.zone)}
                              >
                                {save.bleeds.includes(valve.zone)
                                  ? "↷ Close"
                                  : "↶ Open"}{" "}
                                bleed screw · Z{valve.zone}
                              </button>
                              <p>
                                {save.bleeds.includes(valve.zone)
                                  ? main
                                    ? "Open · Running manually"
                                    : "Open · Waiting for water"
                                  : flowing(save, valve.zone)
                                    ? zone === valve.zone
                                      ? "Closed · Controller running"
                                      : "Closed · Water still flowing"
                                    : "Closed · Manual flow off"}
                              </p>
                              {!save.greeted && !done && (
                                <p>
                                  Knock at the front door before starting
                                  repairs.
                                </p>
                              )}
                              {save.greeted &&
                                !done &&
                                selected === equipment &&
                                (valve.zone === station ? (
                                  <button
                                    className="primary"
                                    onClick={() => {
                                      if (venue)
                                        setSave({ ...save, located: true });
                                      open("Repair");
                                    }}
                                  >
                                    {winterizing
                                      ? "Winterization"
                                      : stage
                                        ? "Resume repair"
                                        : kind === 11
                                          ? "Expose main line"
                                          : "Inspect zone " + station + " valve"}
                                  </button>
                                ) : (
                                  <p>Service call · Zone {station}</p>
                                ))}
                            </>
                          ) : head ? (
                            <>
                              <h2>
                                Zone {head.zone} ·{" "}
                                {flowing(save, head.zone) ? "Running" : "Off"}
                              </h2>
                              <p>
                                {Math.round((head.arc * 180) / Math.PI)}° arc ·{" "}
                                {head.flow} GPM
                              </p>
                              <p>
                                {kind === 0 &&
                                stage < 3 &&
                                head.zone === station
                                  ? "Weak spray. Look for escaping water."
                                  : "The nozzle is intact."}
                              </p>
                            </>
                          ) : (
                            <p>
                              {done
                                ? "Everything is running smoothly."
                                : hints[selected]}
                            </p>
                          )}
                          {controls}
                          <button onClick={() => open("")}>Back to yard</button>
                        </>
                      )}
                      {(panel === "Trip" || panel === "Garage trip") && (
                        <>
                          <h2>
                            {done
                              ? panel === "Garage trip"
                                ? baseName + " stop"
                                : "Supply stop"
                              : "Round trip"}{" "}
                            · ${price} gas · {minutes} min
                          </h2>
                          {done && (
                            <p>
                              {nextCall === undefined
                                ? "Then finish your day at the " +
                                  baseName.toLowerCase() +
                                  "."
                                : "Then drive to " +
                                  jobs[nextCall].client +
                                  " · " +
                                  driveMinutes +
                                  " min more (" +
                                  (minutes + driveMinutes) +
                                  " min total)."}
                            </p>
                          )}
                          <p>
                            ${cash} available · Truck {load(bag)}/
                            {capacity(save)}. Time continues during your visit.
                          </p>
                          <button
                            className="primary"
                            disabled={
                              cash < price || minute + minutes >= closing
                            }
                            onClick={() => leave("shopping")}
                          >
                            {cash < price
                              ? "Not enough gas money"
                              : minute + minutes >= closing
                                ? "Too late for this trip"
                                : panel === "Garage trip"
                                  ? "Drive to " + baseName.toLowerCase()
                                  : "Drive to Supply House"}
                          </button>
                          <button onClick={() => open("")}>Stay on site</button>
                          <button onClick={() => open("Clock out")}>
                            End day
                          </button>
                        </>
                      )}
                      {panel === "Clock out" && (
                        <>
                          <p>
                            {remaining
                              ? "You have " +
                                remaining +
                                " unfinished accepted " +
                                (remaining === 1 ? "call" : "calls") +
                                ". Each missed customer may leave a one-star review."
                              : "All accepted calls complete. Return to the " +
                                baseName.toLowerCase() +
                                "?"}
                          </p>
                          {!done && (
                            <p>
                              Leaving early will upset {job.client}. They may
                              cancel the call.
                            </p>
                          )}
                          <button
                            onClick={() =>
                              enter(finish(save, Math.random() < 0.35))
                            }
                          >
                            Finish day
                          </button>
                          <button onClick={() => open("")}>Keep working</button>
                        </>
                      )}

                      {panel === "Main shutoff" && (
                        <>
                          <StopKey
                            guided={learning(save)}
                            open={main}
                            turn={() => water(!main, zone)}
                          />

                          <button onClick={() => open("Controller")}>
                            Controller
                          </button>
                          {!done && repair}
                          <button onClick={() => open("")}>View yard</button>
                        </>
                      )}
                      {panel === "Job book" && (
                        <>
                          <h2>
                            {venue?.title ?? job.title} · ${pay}
                          </h2>
                          {logButton}
                          {venue && <SiteMap venue={venue} />}
                          <p>
                            {save.greeted
                              ? job.client + " — “" + job.note + "”"
                              : "Click the front door or walk up and press E to knock."}
                          </p>
                          {save.greeted && !logging && (
                            <p>
                              {goal}.{" "}
                              {needed !== undefined &&
                                !done &&
                                "Needed: " + goods[needed].name}
                            </p>
                          )}
                          {count > 1 &&
                            workOrder(save).map((t, i) => (
                              <p key={i}>
                                {done ||
                                i < save.issue ||
                                (i === save.issue && verified)
                                  ? "✓"
                                  : i === save.issue
                                    ? "▶"
                                    : "○"}{" "}
                                {t.area} ·{" "}
                                {t.zone ? "Zone " + t.zone + " · " : ""}
                                {t.title}
                              </p>
                            ))}
                          {done ? proceed : !logging && repair}
                          {(save.greeted || done) && (
                            <>
                              {shop}
                              {controls}
                            </>
                          )}
                          {!!save.shop.callouts.length && (
                            <p>
                              Out sick · {save.shop.callouts.join(", ")}. Their
                              stops are on your route.
                            </p>
                          )}
                          <h2>Today’s route</h2>
                          <Schedule save={save} />
                          <CrewReport s={save} />
                          <button onClick={() => open("Clock out")}>
                            End day
                          </button>
                        </>
                      )}
                      {panel === "Backpack" && (
                        <>
                          <p>
                            Truck {load(bag)}/{capacity(save)}
                          </p>
                          <div className="row">
                            <PartIcon name="shovel" />
                            Shovel
                          </div>
                          <div className="row">
                            <PartIcon name="toolbox" />
                            Toolbox
                          </div>
                          <div className="row">
                            <PartIcon name="key" />
                            T-key
                          </div>
                          {goods.map(
                            (g, i) =>
                              bag[i] > 0 && (
                                <div className="row" key={i}>
                                  <PartIcon name={g.icon} />
                                  {g.name} × {bag[i]}
                                </div>
                              ),
                          )}
                          {shop}
                        </>
                      )}
                      {panel === "Work truck" && (
                        <>
                          <h2>{vehicles[save.vehicle].name}</h2>
                          <p>
                            {capacity(save)} storage slots.{" "}
                            {done
                              ? "Ready for the next call?"
                              : "Your tools are in the bed. Finish this call to move on."}
                          </p>
                          {done ? proceed : repair}
                          {shop}
                        </>
                      )}
                      {panel === "Supply House" && (
                        <>
                          <h2>
                            <Icon id={3} /> ${cash} available
                          </h2>
                          <div className="departments">
                            {categories.map((label, id) => (
                              <button
                                key={id}
                                aria-pressed={id === category}
                                onClick={() => {
                                  browse(id);
                                  tell("");
                                }}
                              >
                                {label}
                              </button>
                            ))}
                          </div>
                          {goods.map(
                            (g, i) =>
                              category ===
                                (certificate(i) ? 2 : reusable(i) ? 0 : 1) && (
                                <div className="row" key={i}>
                                  <PartIcon name={g.icon} />
                                  <div>
                                    <b>{g.name}</b>
                                    {!shoppingEarly &&
                                    (done
                                      ? nextCall !== undefined &&
                                        requirements(nextCall)[i] > bag[i]
                                      : requirements(index)[i] > bag[i])
                                      ? done
                                        ? " • Next call"
                                        : " • Needed"
                                      : ""}
                                    <small>{g.use}</small>
                                    <small className="counts">
                                      {certificate(i)
                                        ? bag[i]
                                          ? "Certified"
                                          : "Full day · " +
                                            baseName +
                                            " training"
                                        : "Truck ×" +
                                          bag[i] +
                                          " · " +
                                          baseName +
                                          " ×" +
                                          save.shelf[i]}
                                    </small>
                                  </div>
                                  <button
                                    disabled={buy(save, i) === save}
                                    onClick={() => purchase(i)}
                                  >
                                    {reusable(i) && (bag[i] || save.shelf[i])
                                      ? "Owned"
                                      : "$" + g.price}
                                  </button>
                                </div>
                              ),
                          )}
                          <details>
                            <summary>
                              Truck {load(bag)}/{capacity(save)} · Manage stock
                            </summary>
                            <Stock save={save} update={setSave} />
                          </details>
                          <details>
                            <summary>
                              {shoppingEarly
                                ? "Today\u2019s offers"
                                : "Check route"}
                            </summary>
                            <Schedule save={save} />
                          </details>
                          <button className="primary" onClick={() => open("")}>
                            {shoppingEarly
                              ? "Back to " + baseName.toLowerCase()
                              : !done
                                ? "Drive back to yard"
                                : nextCall === undefined
                                  ? "Return to " + baseName.toLowerCase()
                                  : minute + driveMinutes >= closing
                                    ? "Return to " +
                                      baseName.toLowerCase() +
                                      " · Too late for next call"
                                    : "Drive to " +
                                      jobs[nextCall].client +
                                      " · " +
                                      driveMinutes +
                                      " min"}
                          </button>
                        </>
                      )}
                      {panel === "Repair" && (
                        <>
                          <h2>
                            {task ? task.area + " · Z" + station : job.client} ·
                            ${pay}
                          </h2>
                          {needed !== undefined ? (
                            <>
                              <p>
                                Reload the truck with {goods[needed].name}{" "}
                                before invoicing.
                              </p>
                              {shop}
                              <button onClick={() => open("Clock out")}>
                                End day
                              </button>
                            </>
                          ) : winterizing ? (
                            <button onClick={() => open("")}>
                              Return to the front door for payment
                            </button>
                          ) : !verified ? (
                            <>
                              <p>
                                Main {main ? "open" : "closed"} · Zone {station}{" "}
                                {save.tested ? "tested" : "untested"} ·{" "}
                                {save.bleeds.length
                                  ? "Bleed open · Z" + save.bleeds.join(", Z")
                                  : zone
                                    ? "Running Z" + zone
                                    : save.enabled
                                      ? "RUN · Idle"
                                      : "Off"}
                              </p>
                              <details open={learning(save)}>
                                <summary>Hint</summary>
                                {save.bleeds.length
                                  ? "Close the bleed screw in the valve box."
                                  : !main
                                    ? "Restore the main supply."
                                    : !save.tested
                                      ? "Run zone " +
                                        station +
                                        " using its bleed screw or the controller's manual station. Stop the flow after testing."
                                      : zone
                                        ? "Select System off to stop the test, then return the dial to RUN."
                                        : "Return the controller to RUN for scheduled watering."}
                              </details>
                              {controls}
                            </>
                          ) : logging ? (
                            logButton
                          ) : (
                            <button
                              className="primary"
                              onClick={() => open("")}
                            >
                              Return to the front door for payment
                            </button>
                          )}
                        </>
                      )}
                      {panel === "Invoice" && (
                        <>
                          <h2>Job complete!</h2>
                          {save.revenue >= 1000000 &&
                            save.revenue - save.lastPayment < 1000000 && (
                              <div className="million">
                                <b>One million dollars!</b>
                                <p>
                                  “Your uncle used to write that number in the
                                  dust on his windshield. Today you put it in
                                  the books. I’m proud of you, kid.” — Grandpa
                                </p>
                              </div>
                            )}
                          <p>
                            {job.client} paid ${save.lastPayment}.{" "}
                            {count > 1
                              ? "All " + count + " repairs complete."
                              : "Zone " +
                                station +
                                " passed its run and shutoff test."}
                          </p>
                          <p>
                            {save.completedJobs < 10
                              ? save.completedJobs +
                                "/10 jobs to publish rating"
                              : save.lastReview
                                ? save.lastReview + "-star review"
                                : "No review"}{" "}
                            · Balance ${cash}
                          </p>
                          {shop}
                          {proceed}
                        </>
                      )}
                    </article>
                  </div>
                )}
            </div>
            </Activity>
          </>
        )
      )}
    </main>
  );
}

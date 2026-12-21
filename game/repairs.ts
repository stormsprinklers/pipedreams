import {
  initial,
  requirements,
  travel,
  activeJob,
  winterization,
  nextPurge,
  hasNextIssue,
  canLogRepair,
  defaultProgram,
  startTimes,
  current,
  missing,
  repairKind,
  testZone,
  stationOpen,
  type Save,
} from "./calls";
import { site, systems, rotorProperty, nozzleHeads, zoneBox } from "./layout";
import { levels, type Difficulty } from "./difficulty";

export type Point = [number, number];
type Gate = "live" | "off" | "main" | "free" | "supply";
type Base = { label: string; hint: string; gate: Gate };
export type Op = Base &
  (
    | {
        type: "program";
        key: "runtime" | "start" | "cycle" | "starts";
        goal: number;
      }
    | {
        type: "probe";
        nodes: [number, number, string, string][];
        fault: number;
      }
    | { type: "drag"; from: Point; to: Point; item: string }
    | { type: "turn" | "wipe"; at: Point; amount: number }
    | {
        type: "tune";
        unit: string;
        min: number;
        max: number;
        start: number;
        goal: number;
        tol: number;
        key: string;
      }
    | {
        type:
          | "dig"
          | "cuts"
          | "pulse"
          | "strip"
          | "stem"
          | "mesh"
          | "bolts"
          | "clear"
          | "test"
          | "pattern"
          | "locate"
          | "lift";
      }
  );
const program = (
  key: "runtime" | "start" | "cycle" | "starts",
  goal: number,
  hint: string,
): Op => ({
  type: "program",
  key,
  goal,
  hint,
  gate: "off",
  label: "Controller",
});
const probe = (
  label: string,
  hint: string,
  nodes: [number, number, string, string][],
  fault: number,
  gate: Gate = "live",
): Op => ({ type: "probe", label, hint, nodes, fault, gate });
const drag = (
  item: string,
  from: Point,
  to: Point,
  hint: string,
  gate: Gate = "off",
): Op => ({ type: "drag", label: item, hint, item, from, to, gate });
const fit = (
  item: string,
  x: number,
  y: number,
  hint: string,
  gate: Gate = "off",
) => drag(item, [300, 328], [x, y], hint, gate);
const turn = (
  label: string,
  x: number,
  y: number,
  amount: number,
  hint: string,
  gate: Gate = "off",
): Op => ({ type: "turn", label, at: [x, y], amount, hint, gate });
const wipe = (
  label: string,
  x: number,
  y: number,
  hint: string,
  gate: Gate = "off",
): Op => ({ type: "wipe", label, at: [x, y], amount: 180, hint, gate });
const tune = (
  key: string,
  label: string,
  hint: string,
  unit: string,
  min: number,
  max: number,
  start: number,
  goal: number,
  tol = 0,
  gate: Gate = "off",
): Op => ({
  type: "tune",
  key,
  label,
  hint,
  unit,
  min,
  max,
  start,
  goal,
  tol,
  gate,
});
const simple = (
  type:
    | "dig"
    | "cuts"
    | "pulse"
    | "strip"
    | "stem"
    | "mesh"
    | "bolts"
    | "clear"
    | "test"
    | "pattern"
    | "locate"
    | "lift",
  label: string,
  hint: string,
  gate: Gate = "off",
): Op => ({ type, label, hint, gate });
const pressure = (
  a: number,
  b: number,
  c: number,
  fault: number,
  hint: string,
) =>
  probe(
    "Pressure gauge",
    hint,
    [
      [104, 202, "IN", a + " PSI"],
      [300, 202, a === 82 ? "BODY" : "FITTING", b + " PSI"],
      [496, 202, "OUT", c + " PSI"],
    ],
    fault,
  );
const voltage = (
  out: string,
  wire: string,
  solenoid: string,
  fault: number,
  hint: string,
  gate: Gate = "live",
) =>
  probe(
    "Multimeter",
    hint,
    [
      [118, 264, "OUTPUT", out],
      [295, 181, "SPLICE", wire],
      [522, 148, "SOLENOID", solenoid],
    ],
    fault,
    gate,
  );
const cap = turn(
  "Bonnet bolts",
  300,
  235,
  -150,
  "Turn the bonnet counterclockwise to lift it clear.",
  "main",
);
const seal = turn(
  "Seal bonnet",
  300,
  235,
  150,
  "Seat the bonnet evenly. Tighten clockwise.",
  "main",
);
const drain = turn(
  "Bleed port",
  381,
  139,
  -90,
  "Open the bleed a quarter turn to relieve trapped pressure.",
  "main",
);
const splice = fit(
  "Gel connector",
  192,
  190,
  "Join the stripped ends in a waterproof connector.",
);
const solenoidOut = turn(
  "Solenoid",
  358,
  167,
  -210,
  "The solenoid has failed. Unscrew the isolated solenoid.",
  "main",
);
const solenoidIn = drag(
  "New solenoid",
  [520, 290],
  [358, 167],
  "Seat the matching solenoid on the valve.",
  "main",
);
const stemOut = turn(
  "Pipe wrench",
  300,
  182,
  -240,
  "Unscrew the body from the sound riser.",
);
const stemIn = drag(
  "Pop-up body",
  [109, 192],
  [300, 192],
  "Lower the replacement into the open riser.",
);
const grade = simple(
  "lift",
  "Finish grade",
  "Drag the body vertically. The cap must retract level with the turf.",
);
const regulator = drag(
  "Pressure regulator",
  [128, 279],
  [300, 215],
  "Fit the regulator between the supply connections.",
  "main",
);
const setting = tune(
  "psi",
  "Set pressure",
  "Match the 30 PSI spray rating and check that all heads pop up.",
  "PSI",
  10,
  80,
  65,
  30,
  2,
  "main",
);
const retest = probe(
  "Certified retest",
  "Run the simulated tester across the assembly. Finish at the downstream test cock.",
  [
    [140, 162, "#1", "PASS"],
    [300, 162, "#2", "PASS"],
    [460, 162, "#3", "PASS"],
  ],
  2,
);
const pipe = (root = false): Op[] => {
  const gate = root ? "off" : "main";
  return [
    ...(root
      ? [
          probe(
            "Spray comparison",
            "Compare the three streams. Tap the head whose water falls short.",
            [
              [100, 240, "Left", "Full spray"],
              [295, 240, "Middle", "Full spray"],
              [490, 240, "Tree", "Weak spray"],
            ],
            2,
          ),
        ]
      : []),
    simple(
      "dig",
      "Shovel",
      root
        ? "Clear the soil around the pipe near the tree. Expose enough pipe on both sides to let it flex."
        : "Sweep the soil away from the split. A longer exposed run lets the ends flex farther.",
      gate,
    ),
    simple(
      "cuts",
      "PVC cutters",
      "Slice straight down through sound pipe on both sides of the damage. Leave room for the sockets.",
      gate,
    ),
    simple(
      "pulse",
      root ? "Fit the offset" : "Fit the coupling",
      "Tap about five times a second. Slow down if strain builds. A pause releases the bend.",
      gate,
    ),
  ];
};
const replaceHead: Op[] = [
  turn(
    "Unscrew by hand",
    300,
    182,
    -240,
    "Drag the dot counterclockwise around the sprinkler to unscrew it by hand.",
  ),
  drag(
    "Existing sprinkler",
    [300, 202],
    [300, 68],
    "Pull the whole sprinkler upward over about four seconds. A fast pull drops dirt into the riser.",
  ),
  stemIn,
  grade,
];
const installRegulator: Op[] = [
  simple("dig", "Expose the main line", "Drag across the soil to uncover the supply pipe.", "free"),
  simple("cuts", "Cut the main line", "Close the main shutoff first. Cut down through both marks to make room for the regulator.", "main"),
  drag("Valve box", [300, 326], [300, 200], "Lower the green valve box around the open pipe ends.", "main"),
  regulator,
  setting,
];

export const repairs: Op[][] = [
  pipe(),
  [
    simple(
      "pattern",
      "Nozzle & screwdriver",
      "Match the lawn boundary. Twist the outer ring for sweep and the center screw for reach.",
      "live",
    ),
  ],
  replaceHead,
  [
    simple(
      "test",
      "Solenoid test",
      "Drag one meter probe between the two red wire connections. OL means the solenoid has an open circuit.",
      "off",
    ),
    turn(
      "Solenoid",
      358,
      167,
      -210,
      "Turn the faulty solenoid counterclockwise to remove it.",
      "main",
    ),
    drag(
      "New solenoid",
      [520, 290],
      [358, 167],
      "Lower the new solenoid into the threaded socket. The waterproof connections are made automatically.",
      "main",
    ),
  ],
  [
    simple(
      "bolts",
      "Valve cover",
      "Loosen the four screws in opposite pairs. Tap the screw diagonally across from the one you just turned.",
      "main",
    ),
    simple(
      "clear",
      "Valve seat",
      "Slide the grit right, past the green rim. Avoid the center and the four screw holes.",
      "main",
    ),
    simple(
      "bolts",
      "Reseat cover",
      "Tighten the screws in opposite pairs so the cover seats evenly.",
      "main",
    ),
  ],
  pipe(),
  ["Red station wire", "White common wire"].map((label) =>
    simple(
      "strip",
      label,
      "Hold to close the jaws. Release in green to remove the insulation without nicking the copper.",
    ),
  ),
  [], // Retired. Keep the identifiers in player saves stable.
  [
    ...nozzleHeads.map((_, i) =>
      simple(
        "stem",
        "Sprinkler " + (i + 1) + " of " + nozzleHeads.length,
        "Pull up on the stem, then slide the replacement nozzle onto it before it retracts. If it seats, tap the cap rapidly to free it.",
      ),
    ),
    program(
      "runtime",
      20,
      "Run times • Set station 1 to 20 minutes for the matched nozzle set.",
    ),
  ],
  [
    probe(
      "Pressure gauge",
      "Compare pressure on both sides of the screen. Finish at the low reading.",
      [
        [155, 64, "INLET", "52 PSI"],
        [451, 64, "OUTLET", "19 PSI"],
      ],
      1,
    ),
    drag(
      "Screen cartridge",
      [306, 267],
      [306, 350],
      "After isolation, pull the cartridge down out of the housing.",
      "main",
    ),
    simple(
      "mesh",
      "Clean the screen",
      "Sweep the brush back and forth across the entire screen. Each patch needs two or three passes. Clean at least 95% to keep the customer happy.",
      "main",
    ),
    drag(
      "Refit screen",
      [306, 314],
      [306, 225],
      "Slide the cleaned cartridge back into the housing.",
      "main",
    ),
  ],
  [
    probe(
      "Pressure gauge",
      "Measure operating pressure at the misting head. The spray nozzle is rated for 30 PSI.",
      [[162, 187, "HEAD", "71 PSI"]],
      0,
    ),
    ...installRegulator,
  ],
  installRegulator,
  [
    tune(
      "radius",
      "Rotor radius screw",
      "Back the screw out counterclockwise to increase the throw. Reach the far edge while keeping the grass under the stream wet.",
      "ft",
      0,
      8,
      8,
      3,
      0,
      "live",
    ),
  ],
  [
    program(
      "cycle",
      5,
      "Run times • Split 15 minutes across three equal cycles on station 1.",
    ),
    program(
      "starts",
      3,
      "Select Start Times. Use ◀ ▶ for starts 1–3 and + / − to set each time. Leave at least 20 dry minutes between runs. Finish within one hour.",
    ),
  ],
  replaceHead,
  [
    drain,
    cap,
    drag(
      "Torn diaphragm",
      [300, 235],
      [493, 79],
      "Lift the torn rubber onto the parts tray.",
      "main",
    ),
    drag(
      "Diaphragm",
      [111, 292],
      [300, 235],
      "Align the bleed passage with the seat.",
      "main",
    ),
    drag(
      "Return spring",
      [111, 292],
      [300, 235],
      "Center the spring over the diaphragm.",
      "main",
    ),
    seal,
  ],
  [
    wipe("Stem brush", 300, 155, "Clear the grit around the wiper seal."),
    drag(
      "Spring test",
      [300, 140],
      [300, 239],
      "Press down the pop-up and release. Watch for spring return.",
    ),
    stemOut,
    stemIn,
    grade,
  ],
  [
    probe(
      "Differential test",
      "Trace the continuous relief discharge to the failing check.",
      [
        [140, 162, "#1", "FAIL"],
        [300, 162, "#2", "PASS"],
        [460, 162, "#3", "PASS"],
      ],
      0,
    ),
    turn(
      "Check cover",
      140,
      162,
      -160,
      "Open the isolated first check.",
      "main",
    ),
    wipe("Seat brush", 140, 162, "Clean the fouled first seat.", "main"),
    fit(
      "Check seal",
      140,
      162,
      "Seat a fresh seal and refit the cover.",
      "main",
    ),
    retest,
  ],
  [
    probe(
      "Casting inspection",
      "Find the freeze split along the assembly.",
      [
        [140, 162, "INLET", "DRY"],
        [300, 162, "BODY", "DRY"],
        [460, 162, "OUTLET", "SPLIT"],
      ],
      2,
    ),
    turn(
      "Union wrench",
      460,
      162,
      -180,
      "Release the damaged outlet union.",
      "main",
    ),
    fit(
      "Ball valve",
      460,
      162,
      "Install the approved matching shutoff.",
      "main",
    ),
    retest,
  ],
  [
    wipe(
      "Sump pump",
      300,
      185,
      "Move the intake through the flooded box until the jet is visible.",
      "live",
    ),
    drag(
      "Valve bank",
      [300, 185],
      [300, 70],
      "The casting is split and there are no unions. Lift out the bank.",
      "main",
    ),
    fit(
      "Sch 80 manifold",
      300,
      218,
      "Align the new manifold with the supply.",
      "main",
    ),
    ...[194, 300, 406].map((x) =>
      fit(
        "Union valve",
        x,
        164,
        "Install the serviceable valves from left to right.",
        "main",
      ),
    ),
  ],
  [
    turn(
      "T-key",
      300,
      58,
      -90,
      "Check full travel. Turn the key counterclockwise to full open.",
      "supply",
    ),
    wipe(
      "Drain inspection",
      334,
      239,
      "Clear the sleeve. Watch for continuous discharge at full opening.",
      "supply",
    ),
    simple(
      "dig",
      "Utility isolation",
      "Customer-owned valve. Upstream shutoff confirmed by utility. Uncover the buried housing.",
      "main",
    ),
    drag(
      "Failed stop",
      [300, 163],
      [138, 118],
      "Lift out the failed valve with the supply isolated.",
      "main",
    ),
    drag(
      "Stop and waste",
      [138, 118],
      [300, 163],
      "Align the replacement with the sleeve.",
      "main",
    ),
  ],
  [
    drag(
      "Locator clip",
      [118, 175],
      [304, 225],
      "Connect the transmitter between the isolated station and common.",
    ),
    simple(
      "locate",
      "Wire locator",
      "Sweep the receiver across the lawn and release at the strongest solenoid signal.",
    ),
    simple(
      "dig",
      "Hand trowel",
      "Expose the lid carefully without disturbing the shallow cable.",
    ),
    fit(
      "Marker flag",
      300,
      185,
      "Mark the uncovered valve for future service.",
    ),
  ],
  [
    fit("Goof plug", 122, 192, "Seal the unused emitter hole."),
    simple(
      "cuts",
      "Tube snips",
      "Cut through good tubing either side of the tear.",
    ),
    fit("Barbed coupling", 300, 200, "Push the barb between the trimmed ends."),
    wipe(
      "Flush line",
      486,
      200,
      "Sweep the flush stream until it runs clear.",
      "live",
    ),
    fit("Figure-eight", 486, 200, "Fold the clean end through the closure."),
  ],
  [
    simple(
      "cuts",
      "Tube snips",
      "Remove the crushed bend with two square cuts.",
    ),
    fit(
      "Barbed coupling",
      300,
      200,
      "Join the cut ends, leaving slack to avoid another kink.",
    ),
    tune(
      "split",
      "Divide laterals",
      "120 emitters draw 2 GPH each. Balance two separate runs within 20 GPH of one another.",
      "heads",
      1,
      119,
      110,
      60,
      5,
    ),
  ],
  [
    pressure(
      65,
      62,
      61,
      2,
      "Compare emitter inlet pressure to the 25 PSI tubing rating.",
    ),
    fit("Drip reducer", 410, 202, "Install after the drip valve and filter."),
    tune(
      "psi",
      "Drip reducer",
      "Match the tubing’s 25 PSI rating.",
      "PSI",
      10,
      55,
      45,
      25,
      2,
    ),
  ],
  [
    voltage(
      "24 VAC",
      "0.3 Ω",
      "1 Ω",
      2,
      "Isolated solenoid should read 20–60 Ω. Find the short.",
      "off",
    ),
    solenoidOut,
    solenoidIn,
    splice,
    turn(
      "Fault reset",
      362,
      189,
      90,
      "Turn the isolated controller reset dial clockwise.",
    ),
  ],
  [
    probe(
      "Multimeter",
      "Compare the outlet, the disconnected adapter leads and the board. Find where power disappears.",
      [
        [76, 119, "OUTLET", "120 VAC"],
        [102, 210, "ADAPTER", "0 VAC"],
        [475, 214, "BOARD", "0 VAC"],
      ],
      1,
      "off",
    ),
    drag(
      "Adapter plug",
      [102, 210],
      [275, 220],
      "Unplug the failed low-voltage adapter.",
    ),
    drag(
      "24 VAC adapter",
      [290, 295],
      [102, 210],
      "Seat the specified replacement at the power jack.",
    ),
    program("start", 15, "Start time • Restore the backed-up 8:15 AM start."),
  ],
  [
    program("start", 15, "Start time • Set the first morning slot at 8:15 AM."),
    program("runtime", 15, "Run times • Restore station 1 to 15 minutes."),
  ],
  [
    voltage(
      "24 VAC",
      "OL",
      "32 Ω",
      1,
      "All valves share one return. Find the open path with isolated continuity readings.",
      "off",
    ),
    drag(
      "Common return",
      [490, 175],
      [192, 190],
      "Bring the group return back to the broken joint.",
    ),
    splice,
  ],
  [
    probe(
      "Station map",
      "Check the station assignment. Which terminal runs the front lawn?",
      [
        [164, 136, "1", "Back lawn"],
        [308, 136, "2", "Front lawn"],
      ],
      1,
    ),
    turn(
      "Station 1",
      164,
      136,
      -135,
      "Loosen screw 1 to release the red lead.",
    ),
    turn(
      "Station 2",
      308,
      136,
      -135,
      "Loosen screw 2 to release the yellow lead.",
    ),
    drag(
      "Red lead",
      [164, 248],
      [115, 309],
      "Pull the red wire down and left, clear of terminal 1.",
    ),
    drag(
      "Yellow lead",
      [308, 248],
      [357, 309],
      "Pull the yellow wire down and right, clear of terminal 2.",
    ),
    drag(
      "Yellow lead",
      [357, 309],
      [164, 248],
      "Seat the yellow front-lawn wire in station 1.",
    ),
    drag(
      "Red lead",
      [115, 309],
      [308, 248],
      "Seat the red back-lawn wire in station 2. Leave COM alone.",
    ),
    turn("Station 1", 164, 136, 135, "Secure the yellow wire under screw 1."),
    turn("Station 2", 308, 136, 135, "Secure the red wire under screw 2."),
  ],
  [
    probe(
      "Seam inspection",
      "Locate the escaping water on the housing.",
      [
        [140, 162, "CHECK", "DRY"],
        [300, 162, "SEAM", "WET"],
        [460, 162, "VENT", "DRY"],
      ],
      1,
    ),
    turn("Housing", 300, 162, -180, "Open the isolated housing.", "main"),
    drag(
      "Pinched O-ring",
      [300, 162],
      [500, 66],
      "Lift the pinched O-ring clear.",
      "main",
    ),
    fit(
      "Housing seal",
      300,
      162,
      "Center the fresh seal in the groove.",
      "main",
    ),
    turn("Housing", 300, 162, 180, "Close the housing evenly.", "main"),
    retest,
  ],
  pipe(true),
  [
    simple(
      "dig",
      "Hand trowel",
      "Clear built-up soil around the retracted cap.",
    ),
    drag(
      "Travel test",
      [300, 196],
      [300, 118],
      "Lift the stem. Check for free travel.",
    ),
    grade,
  ],
  [
    wipe(
      "Sump pump",
      300,
      185,
      "Drain the box to expose the source.",
      "supply",
    ),
    probe(
      "Leak trace",
      "Locate the source of fresh water.",
      [
        [299, 205, "BLEED", "DRY"],
        [394, 258, "BONNET", "DRY"],
        [407, 141, "SOLENOID", "SPLIT"],
      ],
      2,
      "supply",
    ),
    solenoidOut,
    solenoidIn,
    splice,
  ],
];

export type Work = Save["work"];
// Match the permanent field book numbers. Retired calls and commercial
// routes don't have a standalone bench, so never remap those links.
export function practiceRepair(code: string, difficulty: Difficulty = "PVC"): Save | null {
  const match = /^(\d{2})(-rotor)?$/.exec(code);
  if (!match) return null;
  const id = Number(match[1]) - 1;
  if (id !== winterization && !repairs[id]?.length) return null;
  if (match[2] && id !== 1 && id !== 2) return null;
  const winter = id === winterization;
  const gate = repairs[id]?.[0].gate;
  const arrival = travel({
    ...initial,
    mode: "incoming",
    day: winter ? 70 : 1,
    difficulty,
    route: [id],
    appointments: [90],
    coverageRound: id === 1 ? (match[2] ? 3 : 4) : Number(!!match[2]),
    inventory: requirements(id),
  });
  return {
    ...arrival,
    issue: winter ? levels[difficulty].extra : 0,
    greeted: true,
    located: true,
    main: !winter && gate !== "main",
    zone: gate === "live" ? testZone(arrival) : 0,
    enabled: !winter,
  };
}

export type Values = Work["values"];
export type Stroke = Point[];
export const clamp = (n: number, a: number, b: number) =>
  Math.max(a, Math.min(b, n));
export const dist = (a: Point, b: Point) =>
  Math.hypot(a[0] - b[0], a[1] - b[1]);
export const center: Point = [300, 196];
export const operation = (s: Save) => {
  const op = repairs[repairKind(s)]?.[s.work.step];
  return op?.type === "pulse"
    ? {
        ...op,
        hint: `Stay in green for ${levels[s.difficulty].pullSeconds} seconds. ${op.hint}`,
      }
    : op;
};
export const learning = (s: Save) =>
  !s.learnedRepairs.includes(repairKind(s)) || !!s.work.values.tutorial;
export function programStep(s: Save) {
  const op = operation(s);
  return s.stage < 3 && op?.type === "program" ? op : null;
}
// Aim at the equipment for the current step, including programming after a head run.
export function repairSpot(s: Save) {
  const k = repairKind(s);
  if (k === 13) return 7;
  if (activeJob(s).tile === 17) return 1;
  if (s.stage < 3) {
    if (programStep(s) || (k === 21 && s.work.step === 0)) return 7;
    if (
      (k === 25 && [1, 2, 3].includes(s.work.step)) ||
      (k === 28 && s.work.step > 0)
    )
      return 3;
  }
  const spot = k === 10 && s.work.step > 0 ? 3 : activeJob(s).spot;
  if (spot === 3)
    return zoneBox(site(current(s), s.coverageRound), testZone(s)).spot;
  return spot === 1 || spot === 2 ? 9 : spot;
}
export function markerSpot(s: Save) {
  // Logging happens in the job book. There is no longer a fault on site.
  if (canLogRepair(s)) return null;
  if (s.done) return 4;
  if (!s.greeted) return 6;
  if (s.bleeds.length && (s.stage === 3 || repairKind(s) === winterization))
    return zoneBox(site(current(s), s.coverageRound), s.bleeds[0]).spot;
  if (repairKind(s) === winterization) {
    if (s.main) return 8;
    const z = nextPurge(s);
    if (s.work.values.connected && z) return s.zone === z ? 3 : 7;
    if (s.enabled || s.zone) return 7;
    return s.stage === 3 ? 6 : 3;
  }
  if (s.work.values.blast && s.main) return 8;
  if (s.stage === 3) {
    if (!s.main) return 8;
    if (!s.tested || s.zone || (!hasNextIssue(s) && !s.enabled)) return 7;
    if (missing(s) >= 0) return 4;
    if (!hasNextIssue(s)) return 6;
  }
  return repairSpot(s);
}
export function checkProgram(s: Save) {
  const op = programStep(s);
  if (!op) return s;
  const settings =
    s.programs[site(current(s), s.coverageRound)] ?? defaultProgram;
  if (op.key === "starts") {
    const times = startTimes(settings),
      duration = settings.durations[0];
    if (
      !settings.days.some(Boolean) ||
      duration !== 5 ||
      Math.round((duration * settings.season) / 100) !== 5 ||
      times.length !== 3 ||
      times.some(
        (time, i) =>
          time < 0 ||
          time + duration > 720 ||
          (i > 0 && time - times[i - 1] - duration < 20),
      ) ||
      times[2] + duration - times[0] > 60
    )
      return s;
    const next = commit(s, { ...s.work.values, cycle: duration }, true);
    return next === s ? s : { ...next, enabled: true };
  }
  const value =
    op.key === "start" ? settings.start : settings.durations[testZone(s) - 1];
  if (value !== op.goal) return s;
  return commit(s, { ...s.work.values, [op.key]: value }, true);
}
export function toggleBleed(s: Save, z: number): Save {
  if (
    s.mode !== "work" ||
    s.done ||
    s.work.values.connected ||
    !Number.isInteger(z) ||
    z < 1 ||
    z > systems[site(current(s), s.coverageRound)].zones.length
  )
    return s;
  const bleeds = s.bleeds.includes(z)
    ? s.bleeds.filter((n) => n !== z)
    : [...s.bleeds, z];
  return syncWater({ ...s, bleeds });
}
export function syncWater(s: Save): Save {
  // A live bleed on this issue counts even if the screw is closed before
  // the last repair action. Changing issues or properties clears tested.
  const z = testZone(s);
  const tested =
    s.tested ||
    (s.main &&
      repairKind(s) !== winterization &&
      (s.bleeds.includes(z) || (s.stage === 3 && s.zone === z)));
  return { ...s, tested, work: flushWork(s, s.zone) };
}
export function flushWork(s: Save, station: number) {
  const { values } = s.work;
  if (!values.dirty) return s.work;
  const open = station === testZone(s) || s.bleeds.includes(testZone(s));
  if (!open && values.flushed)
    return { ...s.work, values: { ...values, dirty: 0, flushed: 0 } };
  if (s.main && open) return { ...s.work, values: { ...values, flushed: 1 } };
  return s.work;
}
export function unsealing(s: Save) {
  const k = repairKind(s);
  return (k === 3 && s.work.step === 1) || (k === 4 && s.work.step === 0);
}
export function interlock(s: Save, op: Op) {
  if (s.work.values.dirty)
    return (
      "Flush the open line. Start zone " +
      testZone(s) +
      " with the main open, then stop the zone."
    );
  if (unsealing(s)) return "";
  const kind = repairKind(s);
  // Isolating the supply stops flow even with a timer or bleed still on.
  if ([9, 10, 11].includes(kind) && op.gate === "main") {
    if (!s.main) return "";
    if (op.type === "cuts" && !s.work.values.cutL && !s.work.values.cutR) return "";
    return "Close the main shutoff.";
  }
  if (
    s.bleeds.length &&
    op.gate !== "live" &&
    op.gate !== "free" &&
    (kind !== 0 || s.bleeds.includes(testZone(s)))
  )
    return (
      "Close the bleed screw for zone " +
      (kind === 0 ? testZone(s) : s.bleeds[0]) +
      " in the valve box."
    );
  if (kind === 0 && s.zone === testZone(s))
    return "Stop zone " + testZone(s) + " before repairing its pipe.";
  if (kind === 29 && s.work.step > 0 && (s.enabled || s.zone))
    return "Set the controller to System off.";
  if (op.gate === "live" && (!s.main || !stationOpen(s, testZone(s))))
    return (
      "Open the main and run zone " + testZone(s) + " to observe the fault."
    );
  if (op.gate === "main" && s.main)
    return "Isolate the main and relieve the water pressure first.";
  if (kind === 0 || kind === 5) return "";
  if (op.gate === "supply" && !s.main)
    return "Open the main to check for flow.";
  if (op.gate !== "live" && op.gate !== "free" && s.zone)
    return "Switch the controller off before continuing.";
  return "";
}
export const soil = Array.from(
  { length: 36 },
  (_, i): Point => [80 + (i % 12) * 40, 161 + Math.floor(i / 12) * 42],
);
export function exposure(v: Values) {
  let left = 6,
    right = 5;
  const clear = (x: number) =>
    v["d" + x] && v["d" + (x + 12)] && v["d" + (x + 24)];
  while (left > 0 && clear(left - 1)) left--;
  while (right < 11 && clear(right + 1)) right++;
  return { left, right, flex: Math.max(0, Math.min(6 - left, right - 5)) * 5 };
}
export const terminals: Point[] = [
  [194, 85],
  [238, 85],
];
export const bolts: Point[] = [
  [243, 204],
  [305, 164],
  [367, 267],
  [260, 268],
];
export const holes: Point[] = [
  [243, 199],
  [381, 199],
  [366, 265],
  [258, 265],
  [300, 159],
];
export const seat: Point = [312, 234],
  grit: Point = [353, 233];
export const rim = 90;
export const gritPosition = (grab: Point, pointer: Point): Point => [
  grit[0] + pointer[0] - grab[0],
  grit[1] + pointer[1] - grab[1],
];
// Horizontal movement is ignored. Keep the highest lift even if the finger
// slips back down while releasing the stem.
export function liftedStem(path: Stroke) {
  const start = path[0];
  if (!start || dist(start, [300, 238]) > 90) return 238;
  return path.reduce((y, point) => Math.min(y, Math.max(84, 238 + point[1] - start[1])), 238);
}
export function rotation(path: Stroke, at: Point) {
  let angle = 0;
  for (let i = 1; i < path.length; i++) {
    const a = path[i - 1],
      b = path[i];
    if (dist(a, at) < 5 || dist(b, at) < 5) continue;
    const d =
      Math.atan2(b[1] - at[1], b[0] - at[0]) -
      Math.atan2(a[1] - at[1], a[0] - at[0]);
    angle += (Math.atan2(Math.sin(d), Math.cos(d)) * 180) / Math.PI;
  }
  return angle;
}
export const locator = (s: Save): Point => [
  160 + ((s.day * 71) % 300),
  126 + ((s.day * 23) % 121),
];
export function targetPattern(s: Save) {
  const j = activeJob(s);
  if (!("badArc" in j)) throw Error("Missing spray geometry");
  return j;
}
export function checkPattern(s: Save, v: Values) {
  const j = targetPattern(s);
  const arc = (v.arc ?? j.badArc) - j.degrees,
    radius = (v.radius ?? j.feet * 0.74) - j.feet;
  return Math.abs(arc) > 5
    ? arc > 0
      ? "Overspray beyond the border."
      : "A dry wedge remains."
    : Math.abs(radius) > 0.45
      ? radius > 0
        ? "Water lands past the next head."
        : "The stream falls short of the next head."
      : "";
}
export function probeIndex(op: Extract<Op, { type: "probe" }>, point: Point) {
  return op.nodes.findIndex(([x, y]) => dist(point, [x, y]) < 43);
}
export function canWork(s: Save, op: Op) {
  const needed = missing(s);
  return (
    needed >= 0 &&
    (needed === activeJob(s).tool ||
      op.type === "stem" ||
      op.type === "strip" ||
      op.label === "Pressure regulator" ||
      (op.type === "drag" &&
        (op.from[1] > 300 ||
          ["Pop-up body", "New solenoid"].includes(op.label))) ||
      op.type === "pulse" ||
      op.type === "cuts" ||
      (op.type === "turn" && s.work.step > 0))
  );
}
export function commit(s: Save, v: Values, complete: boolean): Save {
  const op = operation(s);
  if (
    s.mode !== "work" ||
    s.done ||
    !s.greeted ||
    s.stage === 3 ||
    !op ||
    interlock(s, op) ||
    canWork(s, op)
  )
    return s;
  const step = s.work.step + Number(complete);
  const finished = step === repairs[repairKind(s)].length;
  const stage = finished ? 3 : step ? 2 : 0;
  const blast = s.main && ((complete && unsealing(s)) ||
    (op.type === "cuts" && [10, 11].includes(repairKind(s)) && !!(v.cutL || v.cutR)));
  const next = {
    ...s,
    stage,
    work: { step, values: blast ? { ...v, blast: 1 } : v },
  };
  if (complete && op.type === "stem") next.located = false;
  if (complete && op.type === "mesh" && cleanliness(v) < 95)
    next.mood = Math.max(s.mood, 1);
  if (!finished) return next;
  if (!s.learnedRepairs.includes(repairKind(s))) {
    next.learnedRepairs = [...s.learnedRepairs, repairKind(s)];
    next.work.values = { ...v, tutorial: 1 };
  }
  const id = site(current(s), s.coverageRound);
  if (
    v.start !== undefined ||
    v.runtime !== undefined ||
    v.cycle !== undefined
  ) {
    const program = s.programs[id] ?? defaultProgram;
    const durations = [...program.durations];
    durations[testZone(s) - 1] =
      v.runtime ?? v.cycle ?? durations[testZone(s) - 1];
    next.programs = {
      ...s.programs,
      [id]: {
        ...program,
        durations,
        start: v.start ?? program.start,
      },
    };
  }
  return {
    ...next,
    zone: 0,
    automatic: false,
    until: 0,
    tested: s.tested || (s.main && s.bleeds.includes(testZone(s))),
  };
}
export function signalLevel(ms: number) {
  const phase = ms % 1800;
  return Math.min(phase, 1800 - phase) / 9;
}
export const signalBand = { low: 60, high: 94, rise: 900 };
const pressureBand = { low: 72, high: 80, rise: 2400 };
export const meterBand = (s: Save) => repairKind(s) === 10 ? pressureBand : signalBand;
export const meterLevel = (ms: number, rise: number) => signalLevel(ms * 900 / rise);
export const tuneCenter = (key: string): Point => [300, key === "radius" ? 325 : 260];
export const replacingHead = (s: Save) => [2, 14].includes(repairKind(s));
// The pipe sockets are the alignment point, even when grabbing the gauge.
export function regulatorAnchor(
  op: Extract<Op, { type: "drag" }>, start: Point, end: Point,
): Point | null {
  const dx = start[0] - op.from[0], dy = start[1] - op.from[1];
  if (op.item === "Valve box") {
    if (Math.abs(dx) > 108 || Math.abs(dy) > 64 || Math.abs(end[0] - start[0]) > 175) return null;
    // The box follows the trench and stays centered even when grabbed by a corner.
    return [op.to[0], Math.max(op.to[1], Math.min(op.from[1], end[1] - dy))];
  }
  if (Math.abs(dx) > 117 || dy < -203 || dy > 83 ||
      (Math.abs(dx) > 56 && (dy < -52 || dy > 43))) return null;
  return [end[0] - dx, end[1] - dy];
}
export function stableSignal(level: number, band = signalBand) {
  return level >= band.low && level <= band.high;
}
export function sprayPressure(s: Save, level: number) {
  if (!s.main || !stationOpen(s, testZone(s))) return 0;
  // The dial settles at operating pressure while the probe is stable.
  if (stableSignal(level, meterBand(s))) return 71;
  return Math.round(71 + 5 * Math.sin(level * 0.36));
}
export function meterReading(s: Save, path: Stroke, displayed: number) {
  const op = operation(s);
  if (op.type !== "probe" || !path.length || !stableSignal(displayed, meterBand(s)))
    return null;
  // A single gauge is already connected. With multiple test points, keep
  // contact with the point pressed even if the pointer drifts on release.
  const index = op.nodes.length === 1 ? 0 : probeIndex(op, path[0]);
  if (index < 0) return trace(s, path);
  const [x, y] = op.nodes[index];
  return trace(s, [[x, y]]);
}
// Timings in milliseconds. Four recent intervals absorb natural variations
// between fingers. Only measured time in the target band earns progress.
export const rhythm = {
  fast: 184,
  slow: 216,
  danger: 168,
  debounce: 45,
  gap: 365,
  overload: 570,
  slack: 450,
};
export type Pull = {
  last: number;
  interval: number;
  samples: number[];
  held: number;
  strain: number;
  slack: number;
};
export const resting: Pull = {
  last: -1,
  interval: 0,
  samples: [],
  held: 0,
  strain: 0,
  slack: 0,
};
export function pullGauge(pull: Pull, now = pull.last) {
  if (!pull.interval || now - pull.last >= rhythm.gap) return 0;
  const pace = Math.max(pull.interval, now - pull.last);
  // Keep the needle and the painted bands on the same time scale.
  return gaugeAt(pace);
}
const gaugeAt = (ms: number) => clamp(50 + (200 - ms) / 2, 0, 100);
export const pipeBands = {
  slow: gaugeAt(rhythm.slow),
  fast: gaugeAt(rhythm.fast),
  danger: gaugeAt(rhythm.danger),
};
export const pullDuration = (difficulty: Difficulty) =>
  levels[difficulty].pullSeconds * 1000;
export function pullBeat(prev: Pull, now: number, difficulty: Difficulty) {
  const duration = pullDuration(difficulty);
  const elapsed = now - prev.last;
  if (prev.strain >= rhythm.overload || prev.held >= duration) return prev;
  if (prev.last < 0 || elapsed >= rhythm.gap) return { ...resting, last: now };
  if (elapsed < rhythm.debounce) return prev;
  const samples = [...prev.samples.slice(-3), elapsed];
  const interval = samples.reduce((a, b) => a + b, 0) / samples.length;
  const fast = interval < rhythm.fast,
    slow = interval > rhythm.slow;
  // A corrected stroke relieves load immediately, even while the rolling
  // needle is catching up. Progress still requires the full pace window.
  const strain =
    fast && elapsed < rhythm.fast
      ? Math.min(rhythm.overload, prev.strain + elapsed)
      : Math.max(0, prev.strain - elapsed * 1.5);
  const slack =
    slow && elapsed > rhythm.slow
      ? prev.slack + elapsed
      : Math.max(0, prev.slack - elapsed);
  if (slack >= rhythm.slack) return { ...resting, last: now };
  const held = Math.min(duration, prev.held + (fast || slow ? 0 : elapsed));
  return { last: now, interval, samples, held, strain, slack };
}
export function snapPipe(s: Save): Save {
  const op = operation(s);
  if (
    op?.type !== "pulse" ||
    s.stage === 3 ||
    interlock(s, op) ||
    canWork(s, op)
  )
    return s;
  const v = s.work.values;
  const values: Values = { snaps: (v.snaps || 0) + 1 };
  // A fresh break extends beyond the old trench. Keep the center exposed.
  soil.forEach((_, i) => {
    if (i % 12 >= 3 && i % 12 <= 8) values["d" + i] = 1;
  });
  return { ...s, stage: 2, work: { step: s.work.step - 2, values } };
}
export const isRotor = (s: Save) =>
  [1, 2, 14].includes(repairKind(s)) && rotorProperty(current(s), s.coverageRound);
// Read and score the same whole degree. A full circle is a 360° setting,
// never an instant win at zero even though the two bearings coincide.
export function sweepAngle(ms: number, difficulty: Difficulty) {
  const travel =
    ((Math.max(0, ms) * levels[difficulty].rotorSpeed) / 1000) % 720;
  return Math.round(360 - Math.abs(travel - 360));
}
export function rotorWindow(degrees: number, difficulty: Difficulty) {
  const tolerance = levels[difficulty].arcTolerance;
  return {
    low: Math.max(0, degrees - tolerance),
    high: Math.min(360, degrees + tolerance),
  };
}
// The two wires have different insulation. The same band drives art and scoring.
export function stripBand(s: Save) {
  const middle = s.work.step === 0 ? 68 : 53;
  const tolerance = { PVC: 6, Galvanized: 5, Brass: 4 }[s.difficulty];
  return { low: middle - tolerance, high: middle + tolerance };
}
export const stripDepth = (ms: number) => clamp(ms / 10, 0, 100);
export const mesh = Array.from(
  { length: 60 },
  (_, i): Point => [
    146 + (i % 10) * 34 + ((i * 7) % 11),
    127 + Math.floor(i / 10) * 27 + (i % 5),
  ],
);
export const passes = (i: number) => 2 + Number(i % 3 === 0);
export const cleanliness = (v: Values) =>
  Math.floor(
    (100 * mesh.filter((_, i) => (v["m" + i] || 0) >= passes(i)).length) /
      mesh.length,
  );
export function stemY(v: Values, now: number) {
  return v.raised ? clamp(84 + (now - v.raised) * 0.057, 84, 238) : 238;
}
// Travel is measured from the grab point. The riser guides the body, so
// fingers can drift horizontally and overshoot the top of the workbench.
export const liftTime = 4000;
export function headTravel(start: Point, end: Point, inserting: boolean) {
  const dx = end[0] - start[0],
    dy = end[1] - start[1];
  if (inserting) {
    if (Math.abs(start[0] - 109) > 92 || start[1] < 6 || start[1] > 374)
      return -1;
    return clamp(Math.max(dx / Math.min(166, 292 - start[0]), dy / 120), 0, 1);
  }
  if (Math.abs(start[0] - 300) > 100 || start[1] < 114 || start[1] > 275)
    return -1;
  if (Math.abs(dx) > 210) return 0;
  return clamp(-dy / 110, 0, 1);
}
// Only the displayed frame can end a timed gesture. A new lift or a tap
// starts at the input timestamp, independently of the previous animation.
export function releaseRepair(
  s: Save, path: Stroke, start: number, frame: number, released: number,
) {
  const op = operation(s);
  const timed = op.type === "strip" || (op.type === "drag" && replacingHead(s));
  const falling = op.type === "stem" && s.work.values.raised;
  return trace(
    s, path,
    Math.max(0, (timed ? frame : released) - start),
    falling ? Math.max(s.work.values.raised, frame) : released,
  );
}
export function trace(s: Save, path: Stroke, elapsed = 1100, now = 10000) {
  const op = operation(s),
    kind = repairKind(s);
  const v = { ...s.work.values };
  const result = (complete: boolean, msg = "") => ({ v, complete, msg });
  const fail = (msg: string) => result(false, msg);
  const start = path[0],
    end = path[path.length - 1];
  if (!start || !op) return fail("");

  const progress = "p" + s.work.step;
  switch (op.type) {
    case "program":
      return fail("Use the controller.");
    case "strip": {
      const depth = stripDepth(elapsed);
      const band = stripBand(s);
      if (depth < band.low) return fail("Insulation still attached. Hold longer.");
      if (depth > band.high) {
        v.nicks = (v.nicks || 0) + 1;
        return fail("Wire cut! Move down to fresh insulation.");
      }
      v.nicks = 0;
      return result(true);
    }
    case "mesh": {
      mesh.forEach((pt, i) => {
        let inside = false;
        for (const p of path) {
          if (dist(pt, p) < 25 && !inside) {
            v["m" + i] = Math.min(passes(i), (v["m" + i] || 0) + 1);
            inside = true;
          }
          if (dist(pt, p) > 36) inside = false;
        }
      });
      return fail(cleanliness(v) + "% clean");
    }
    case "stem": {
      const y = stemY(v, now);
      if (v.raised && y >= 238) {
        v.seated = 1;
        v.raised = 0;
        v.taps = 0;
      }
      if (v.seated) {
        if (dist(start, [300, 240]) > 68)
          return fail("Tap the cap quickly to free the stem.");
        v.taps = now - v.lastTap < 355 ? v.taps + 1 : 1;
        v.lastTap = now;
        if (v.taps >= 5) {
          v.seated = 0;
          return fail("Stem freed. Pull it up again.");
        }
        return fail("Free the stem · " + v.taps + " / 5");
      }
      if (v.raised) {
        if (dist(start, [485, 118]) > 54 || dist(end, [300, y]) > 50)
          return fail("Slide the nozzle onto the moving stem.");
        v.raised = 0;
        v.taps = 0;
        return result(true);
      }
      if (liftedStem(path) > 193) return fail("Pull up on the center of the sprinkler.");
      v.raised = now;
      return fail("Fit the nozzle before the stem drops!");
    }
    case "pattern": {
      if (isRotor(s)) {
        const j = targetPattern(s),
          angle = sweepAngle(elapsed, s.difficulty);
        const { low, high } = rotorWindow(j.degrees, s.difficulty);
        if (angle < low || angle > high)
          return fail(`Stopped at ${angle}°. Aim for ${low}°–${high}°.`);
        v.arc = j.degrees;
        v.radius = j.feet;
        return result(true);
      }
      const j = targetPattern(s),
        r = dist(start, center);
      if (r > 83) return fail("Drag the arc bead or the center screw.");
      const angle = rotation(path, center);
      if (r > 20) v.arc = clamp((v.arc ?? j.badArc) + angle, 30, 360);
      else v.radius = clamp((v.radius ?? j.feet * 0.74) - angle / 36, 4, 17);
      return fail("");
    }
    case "dig": {
      for (const p of path)
        soil.forEach((a, i) => {
          if (dist(a, p) < 51) v["d" + i] = 1;
        });
      const { flex } = exposure(v);
      if ([0, 5, 31].includes(kind))
        return result(
          flex >= (v.snaps ? 30 : 20),
          "Clear more soil on both sides of the pipe.",
        );
      return result(flex >= 10, "Clear the center of the opening.");
    }
    case "cuts": {
      if (
        end[1] - start[1] < 74 ||
        start[1] > 171 ||
        end[1] < 236 ||
        Math.abs(start[0] - end[0]) > 22
      )
        return fail("Draw a square cut from above to below the pipe.");
      const x = Math.round((start[0] + end[0]) / 2);
      if (Math.abs(x - 300) < 57 || Math.abs(x - 300) > 113)
        return fail("Cut within the sound bands beyond the damaged section.");
      v[x < 300 ? "cutL" : "cutR"] = x;
      if (v.cutL && v.cutR && [0, 5, 31].includes(kind)) v.bonded = 1;
      return result(
        Boolean(v.cutL && v.cutR),
        "One cut made. Remove the other end.",
      );
    }
    case "pulse":
      return fail("");
    case "test": {
      const connected = (a: Point, b: Point) =>
        dist(start, a) < 21 && dist(end, b) < 21;
      return result(
        connected(terminals[0], terminals[1]) ||
          connected(terminals[1], terminals[0]),
        "Touch both wire connections in one stroke.",
      );
    }
    case "bolts": {
      const index = bolts.findIndex(([x, y]) => dist(end, [x, y - (s.work.step === 2 ? 24 : 0)]) < 30);
      if (index < 0) return fail("Aim for a cover screw.");
      const mask = v[progress] || 0;
      if (mask & (1 << index)) return fail("That screw is done.");
      const last = v[progress + "last"];
      if (
        last !== undefined &&
        !(mask & (1 << (last ^ 2))) &&
        index !== (last ^ 2)
      ) {
        v[progress] = 0;
        delete v[progress + "last"];
        return fail("Uneven tension. Start a fresh diagonal pair.");
      }
      v[progress] = mask | (1 << index);
      v[progress + "last"] = index;
      return result(v[progress] === 15, "Pair the screws diagonally.");
    }
    case "clear": {
      if (dist(start, grit) > 36) return fail("Start on the brown grit.");
      for (const point of path) {
        const pos = gritPosition(start, point);
        if (dist(pos, seat) < 18 || holes.some((hole) => dist(pos, hole) < 12))
          return fail("The grit caught. Slide it to the right between the holes.");
        if (dist(pos, seat) >= rim) return result(true);
      }
      return fail("Slide the grit past the green rim.");
    }
    case "locate": {
      const d = dist(end, locator(s));
      v.rx = end[0];
      v.ry = end[1];
      return result(
        d < 22 && path.length > 1,
        "Follow the growing signal to its peak.",
      );
    }
    case "probe": {
      const index = probeIndex(op, end);
      if (kind === 31) {
        if (index < 0) return fail("Tap the black cap at the base of a spray.");
        v[progress] = index;
        return result(
          index === op.fault,
          "That spray reaches the next patch of grass. Look for a shorter stream.",
        );
      }
      if (index < 0)
        return fail("Place the instrument on a marked test point.");
      const node = op.nodes[index];
      v[progress + "." + index] = 1;
      v[progress] = index;
      const all = op.nodes.every((_, i) => v[progress + "." + i]);
      return result(
        all && index === op.fault,
        node[2] +
          " · " +
          node[3] +
          (!all
            ? " — Check the remaining points."
            : index !== op.fault
              ? " — Recheck the suspect point."
              : ""),
      );
    }
    case "drag": {
      if (op.item === "Valve box") {
        const box = regulatorAnchor(op, start, end);
        if (!box) return fail("Grab the green frame below the pipe.");
        return result(box[1] <= op.to[1] + 32, "Slide the box up around the pipe.");
      }
      if (op.item === "Pressure regulator") {
        const anchor = regulatorAnchor(op, start, end);
        if (!anchor) return fail("Grab the brass regulator.");
        return result(dist(anchor, op.to) < 36, "Line up both ends with the pipe sockets.");
      }
      if (op.item === "Travel test" || op.item === "Spring test") {
        if (dist(start, op.from) > 55)
          return fail("Grab the nozzle at the center of the cap.");
        const up = op.item === "Travel test";
        return result(
          Math.abs(end[0] - 300) < 120 &&
            (up ? end[1] <= op.to[1] + 10 : end[1] >= op.to[1] - 10),
          up ? "Lift the stem farther." : "Press the stem down to the cap.",
        );
      }
      if (replacingHead(s)) {
        const inserting = s.work.step === 2;
        const travel = headTravel(start, end, inserting);
        if (travel < 0)
          return fail(
            inserting
              ? "Grab the replacement on the left."
              : "Grab the sprinkler cap.",
          );
        if (travel < 1)
          return fail(
            inserting
              ? "Slide the replacement farther toward the hole."
              : "Pull up farther to clear the riser.",
          );
        if (!inserting && elapsed < liftTime * 0.9) v.dirty = 1;
        return result(true);
      }
      if (dist(start, op.from) > (kind === 29 ? 44 : 66))
        return fail("Start on the part you want to move.");
      const gap = dist(end, op.to);
      if (gap > (op.item === "New solenoid" ? 21 : 36))
        return fail("The connection doesn’t line up. Try another position.");
      return result(true);
    }
    case "turn": {
      if (dist(start, op.at) > (replacingHead(s) ? 215 : kind === 29 ? 70 : 88))
        return fail("Grab the rim of the fitting.");
      const delta = rotation(path, op.at);
      v[progress] = clamp((v[progress] || 0) + delta / op.amount, 0, 1);
      return result(
        v[progress] >= 0.98,
        delta / op.amount < 0
          ? "Turn the other way."
          : "Keep turning from the rim.",
      );
    }
    case "wipe": {
      let n = v[progress] || 0;
      for (let i = 1; i < path.length; i++)
        if (dist(path[i], op.at) < 79)
          n += dist(path[i], path[i - 1]) / op.amount;
      v[progress] = Math.min(n, 1);
      return result(n >= 1, "Sweep back and forth over the affected surface.");
    }
    case "lift": {
      if (Math.abs(start[0] - 300) > 85)
        return fail("Grab the sprinkler body.");
      v.grade = clamp((v.grade ?? 48) + end[1] - start[1], -60, 85);
      return result(
        Math.abs(v.grade) <= 7,
        v.grade > 0 ? "The cap is below grade." : "The cap will catch a mower.",
      );
    }
    case "tune": {
      const angle = rotation(path, tuneCenter(op.key));
      if (dist(start, tuneCenter(op.key)) > 98)
        return fail("Rotate the adjustment knob.");
      const raw = clamp(
        (v[op.key + "Raw"] ?? op.start) + (angle * (op.max - op.min)) / 300,
        op.min,
        op.max,
      );
      v[op.key + "Raw"] = raw;
      v[op.key] = Math.round(raw);
      return result(
        Math.abs(v[op.key] - op.goal) <= op.tol,
        "Check the readout and adjust again.",
      );
    }
  }
}

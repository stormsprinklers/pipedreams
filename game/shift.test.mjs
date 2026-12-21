// Run with node --test game/shift.test.mjs on Node 24+.
import { test } from "node:test";
import assert from "node:assert/strict";
import { registerHooks } from "node:module";
import { levels, minuteMs } from "./difficulty.ts";
registerHooks({
  resolve(id, context, next) {
    return next(
      [
        "./calls",
        "./crew",
        "./cases",
        "./layout",
        "./footsteps",
        "./trees",
        "./perimeter",
        "./difficulty",
        "./village",
        "./files",
      ].includes(id)
        ? id + ".ts"
        : id,
      context,
    );
  },
});
const {
  initial,
  buyUnit,
  driveUnit,
  sellUnit,
  dispatch,
  offers,
  distribute,
  readyWorkers,
  dueNow,
  OWNER,
  PASS,
  newStory,
  statement,
  payOff,
  calendar,
  nextOpening,
  winterization,
  airWindow,
  blowout,
  nextPurge,
  clock,
  armTimer,
  tick,
  finish,
  travel,
  visitSupplier,
  visitGarage,
  net,
  unfinished,
  collect,
  load,
  shift,
  buy,
  tomorrow,
  missing,
  book,
  train,
  service,
  vehicleChange,
  vehicleFrame,
  vehicles,
  jobs,
  goods,
  requirements,
  rate,
  restore,
  activeJob,
  nextIssue,
  canLogRepair,
  testZone,
  tasksFor,
  repairCount,
  workOrder,
  taskFor,
  setDifficulty,
  repairKind,
  pipeKnock,
  certificate,
  reputationStars,
  ratingLabel,
  reviewsToCommercial,
  crewMood,
  capacity,
} = await import("./calls.ts");
const {
  hire,
  assign,
  respond,
  fire,
  lease,
  candidates,
  managed,
  spare,
  activeUnit,
  owned,
  availableCandidates,
  renting,
  managerId,
  round,
} = await import("./crew.ts");
const advanceDays = (s, n) =>
  Array.from({ length: n }).reduce((a) => tomorrow(a), s);
const capital = { ...initial, cash: 2000000 };
function shopWithWorker(id = 4, model = 2, tier = 1) {
  const pending = hire(buyUnit(lease(capital, tier), model), id, model);
  return advanceDays(pending, 7);
}
test("warehouse leases charge up front and on the 30th anniversary, with the owner in capacity", () => {
  assert.equal(lease(initial, 1), initial);
  const car = buyUnit(capital, 2);
  assert.equal(hire(car, 0, 2), car);
  const home = lease(capital, 1);
  assert.equal(hire(home, 0, 0), home);
  assert.equal(availableCandidates(home).length, 5);
  assert.equal(advanceDays(home, 29).cash, capital.cash - 2000);
  const renewed = advanceDays(home, 30);
  assert.equal(renewed.shop.rentDay, 61);
  assert.equal(renewed.cash, capital.cash - 4000);
  assert.equal(renewed.profit + net(renewed), -4000);
  for (const [tier, limit] of [
    [1, 4],
    [2, 13],
    [3, 39],
    [4, 99],
  ]) {
    let s = lease(capital, tier);
    for (const c of availableCandidates(s)) {
      s = buyUnit(s, 1);
      s = hire(s, c.id, spare(s)[0]);
    }
    assert.equal(s.shop.people.length, limit);
    assert.equal(new Set(s.shop.people.map((w) => w.unit)).size, limit);
    assert.equal(lease(s, 0), s);
    if (tier === 1) {
      assert.equal(owned(s).length, 6);
      assert.equal(buyUnit(s, 1), s);
    }
  }
});
test("Northstar has five wings, counts the owner and keeps the manager through a move", () => {
  const old = buyUnit(lease(capital, 3), 2);
  const managedShop = advanceDays(hire(old, managerId, 2), 7);
  const short = { ...managedShop, cash: 99999 };
  assert.equal(lease(short, 4), short);
  const depot = lease(managedShop, 4);
  assert.equal(depot.cash, managedShop.cash - 100000);
  assert.equal(renting(depot).wings, 5);
  assert.equal(renting(depot).bays, 100);
  assert.ok(managed(depot));
  assert.ok(managed(lease(depot, 3)));
  assert.equal(lease(depot, 2), depot);
  const renewal = advanceDays(depot, 30);
  assert.equal(renewal.shop.rent, 100000);
  assert.equal(renewal.cash, depot.cash - 100000);
  assert.equal(renewal.shop.rentDay, depot.day + 60);
});
test("a full depot restores every driver and settles the entire dispatch once", () => {
  let s = lease({ ...capital, inventory: goods.map(() => 1) }, 4);
  assert.equal(availableCandidates(s).length, 100);
  assert.equal(new Set(candidates.map(c => c.name)).size, 100);
  for (const c of candidates) {
    assert.ok(Number.isInteger(c.portrait) && c.portrait >= 0 && c.portrait < 40);
    if (c.id === 0) continue;
    s = buyUnit(s, 2);
    s = hire(s, c.id, spare(s)[0]);
  }
  s = restore(JSON.parse(JSON.stringify(advanceDays(s, 7))));
  assert.equal(owned(s).length, 100);
  assert.equal(activeUnit(s), 0);
  assert.equal(buyUnit(s, 1), s);
  assert.equal(spare(s).length, 0);
  assert.equal(s.shop.people.length, 99);
  assert.equal(readyWorkers(s).length, 98);
  assert.equal(lease(s, 3), s);
  assert.equal(offers(s).length, 200);
  const report = dispatch(s, distribute(s));
  assert.equal(report.mode, "garage");
  assert.equal(report.shop.runs.length, 200);
  assert.ok(report.shop.runs.every(r => r.settled && r.id !== managerId));
  assert.ok(report.shop.runs.some(r => r.id === 99));
  assert.equal(report.completedJobs, report.shop.runs.filter(r => !r.missed).length);
  assert.deepEqual(finish(restore(report)).reviews, report.reviews);
});
test("crew customers distinguish on-time rework from missed appointments", () => {
  assert.equal(crewMood(false, false, -1), 0);
  assert.equal(crewMood(false, false, 0), 0);
  assert.equal(crewMood(false, true, 0), 1);
  assert.equal(crewMood(false, false, 240), 1);
  assert.equal(crewMood(false, false, 241), 2);
  assert.equal(crewMood(false, true, 110), 2);
  assert.equal(crewMood(true, false, -15), 2);
  assert.equal(ratingLabel(79.99), "3.9");
  assert.equal(ratingLabel(80), "4.0");
  assert.equal(ratingLabel(59.99), "2.9");
});
test("a mixed crew can recover from 3.9 and unlock contracts without replacing earlier reviews", () => {
  const history = [...Array(45).fill(5), ...Array(55).fill(3)];
  let s = lease({ ...capital, completedJobs: 160, reviews: history, rep: 78,
    inventory: goods.map(() => 1) }, 3);
  for (let id = 0; id < 14; id++) {
    s = buyUnit(s, 2);
    s = hire(s, id, spare(s)[0]);
  }
  s = advanceDays(s, 7);
  assert.equal(reviewsToCommercial(s), 10);
  assert.ok(offers(s).every(o => o.job < 34));
  for (let day = 0; day < 15 && s.rep < 80; day++) {
    const paid = dispatch(s, distribute(s));
    s = tomorrow(restore(paid));
  }
  assert.deepEqual(s.reviews.slice(0, history.length), history);
  assert.equal(reviewsToCommercial(s), 0);
  assert.ok(s.rep >= 80);
  assert.ok(offers(s).some(o => o.job >= 34));
});
test("identical vehicles have independent drivers, maintenance, resale, and saved ownership", () => {
  let s = buyUnit(lease(capital, 1), 2);
  s = buyUnit(tomorrow(s), 2);
  assert.equal(s.due[2] + 1, s.due[6]);
  s = hire(s, 0, 2);
  assert.equal(hire(s, 1, 2), s);
  assert.equal(driveUnit(s, 2), s);
  s = driveUnit(s, 6);
  assert.equal(activeUnit(restore(s)), 6);
  s = { ...s, day: s.due[2] };
  assert.equal(dueNow(s), false);
  assert.equal(dueNow(s, 2), true);
  assert.equal(readyWorkers(s).length, 0);
  s = service(s, 2);
  assert.ok(s.due[2] > s.due[6]);
  assert.equal(sellUnit(s, 0), s);
  const sold = sellUnit(s, 2);
  assert.equal(sold.cash, s.cash + 8250);
  assert.equal(sold.shop.people[0].unit, -1);
  assert.equal(activeUnit(sold), 6);
  assert.equal(readyWorkers(sold).length, 0);
  const back = assign(sold, 0, 0);
  assert.equal(back.shop.people[0].unit, 0);
  assert.equal(fire(back, 0).shop.people.length, 0);
});
test("new hires wait a week, get an hourly payroll and hand an entire sick route to the owner", () => {
  const s = hire(buyUnit(lease(capital, 1), 1), 0, 1);
  assert.equal(readyWorkers(advanceDays(s, 6)).length, 0);
  const first = advanceDays(s, 7);
  assert.equal(readyWorkers(first).length, 1);
  const absent = {
    ...first,
    shop: {
      ...first.shop,
      people: [{ ...first.shop.people[0], absent: true }],
    },
  };
  const mix = offers(absent).map((_, i) =>
    i < 2 ? 0 : i === 2 ? OWNER : PASS,
  );
  const routed = dispatch(absent, mix);
  assert.equal(routed.mode, "incoming");
  assert.deepEqual(
    routed.route,
    offers(absent)
      .slice(0, 3)
      .map((o) => o.job),
  );
  assert.equal(routed.shop.covering, true);
  assert.equal(routed.shop.wages, 0);
  assert.equal(routed.shop.runs.length, 0);
  assert.equal(restore(routed).shop.covering, true);
});
test("delegated jobs settle once, early return and reload preserve payroll, receipts and reviews", () => {
  const s = shopWithWorker();
  const choices = offers(s).map((_, i) =>
    i === 0 ? OWNER : i === 1 ? 4 : PASS,
  );
  const booked = dispatch(s, choices);
  assert.equal(booked.route.length, 1);
  const run = booked.shop.runs[0];
  assert.equal(run.wages, round((100 * run.minutes) / 60));
  const before = tick(booked, run.finish - 1);
  assert.equal(before.completedJobs, 0);
  const paid = tick(restore(before), 1);
  assert.equal(paid.completedJobs, 1);
  assert.equal(paid.revenue, run.pay);
  assert.equal(
    paid.cash,
    round(s.cash + run.pay - run.wages - run.parts - 8 * run.trips),
  );
  assert.equal(paid.shop.runs[0].settled, true);
  assert.equal(tick(paid, 1).cash, paid.cash);
  assert.equal(finish(before).cash, paid.cash);
  const all = dispatch(s, distribute(s));
  assert.equal(all.mode, "garage");
  assert.ok(all.shop.runs.every((r) => r.settled));
  assert.equal(all.earned, all.revenue);
  assert.deepEqual(
    all.reviews,
    all.shop.runs.map((r) => r.stars).filter(Boolean),
  );
  assert.equal(tomorrow(all).shop.runs.length, 0);
});
test("a larger employee vehicle cuts resupply stops and paid travel time", () => {
  const results = [1, 3].map((id) => {
    const s = shopWithWorker(4, id);
    return dispatch(s, distribute(s)).shop.runs;
  });
  const total = (runs, key) => runs.reduce((sum, r) => sum + r[key], 0);
  assert.ok(total(results[0], "trips") > total(results[1], "trips"));
  assert.ok(total(results[0], "minutes") > total(results[1], "minutes"));
});
test("a refused raise has a 50 percent quit chance, a hiring pause, and a full start delay", () => {
  const s = shopWithWorker(0);
  const request = {
    ...s,
    shop: { ...s.shop, people: [{ ...s.shop.people[0], ask: 2 }] },
  };
  assert.equal(readyWorkers(request).length, 0);
  assert.equal(respond(request, 0, true).shop.people[0].wage, 17);
  assert.equal(respond(request, 0, false, () => 0.5).shop.people.length, 1);
  const quit = respond(request, 0, false, () => 0.499);
  assert.equal(quit.shop.people.length, 0);
  assert.equal(hire(advanceDays(quit, 6), 1, 2).shop.people.length, 0);
  assert.equal(
    hire(advanceDays(quit, 7), 1, 2).shop.people[0].starts,
    s.day + 14,
  );
});
test("Summit manager takes over absences and pay requests and earns eight hours on dispatch days", () => {
  const low = buyUnit(lease(capital, 2), 3);
  assert.equal(hire(low, managerId, 3), low);
  const s = hire(buyUnit(shopWithWorker(0, 2, 3), 3), managerId, 3);
  assert.equal(managed(s), false);
  const ready = advanceDays(s, 7);
  assert.equal(managed(ready), true);
  assert.ok(ready.shop.people.every((w) => !w.ask && !w.absent));
  const end = dispatch(ready, distribute(ready));
  assert.equal(
    end.shop.wages,
    round(
      end.shop.runs.reduce(
        (sum, r) => sum + r.wages,
        8 * candidates[managerId].wage,
      ),
    ),
  );
  assert.equal(managed(fire(ready, managerId)), false);
  for (const field of ["mistake", "delay", "sick", "ask"])
    assert.ok(candidates[0][field] > candidates[4][field]);
});
const {
  repairs,
  practiceRepair,
  releaseRepair,
  learning,
  trace,
  pullBeat: beatForLevel,
  pullDuration,
  pullGauge,
  resting,
  rhythm,
  snapPipe,
  bolts,
  terminals,
  grit,
  flushWork,
  toggleBleed,
  syncWater,
  signalLevel,
  meterLevel,
  meterBand,
  tuneCenter,
  meterReading,
  sprayPressure,
  mesh,
  cleanliness,
  isRotor,
  rotorWindow,
  sweepAngle,
  commit,
  operation,
  interlock,
  exposure,
  checkPattern,
  checkProgram,
  markerSpot,
  repairSpot,
  locator,
  soil,
} = await import("./repairs.ts");
const {
  systems,
  site,
  budget,
  maxHeads,
  flowing,
  blocked,
  venueFor,
  directionMarker,
} = await import("./water.ts");

const { facingFixture } = await import("./layout.ts");
test("interaction favors the facing direction over a fixture underfoot", () => {
  const spots = [
    [198, 201],
    [200, 266],
    [261, 213],
    [201, 149],
    [142, 200],
    [185, 183],
  ];
  assert.equal(facingFixture(spots, 200, 200, 0, false), 1);
  assert.equal(facingFixture(spots, 200, 200, 1, false), 2);
  assert.equal(facingFixture(spots, 200, 200, 2, true), 3);
  assert.equal(facingFixture(spots, 200, 200, 1, true), 4);
  assert.equal(
    facingFixture(spots, 200, 200, 1, false, (i) => i !== 2),
    -1,
  );
  assert.equal(
    facingFixture(
      [
        [200, 200],
        [200, 360],
        [200, 158],
      ],
      200,
      200,
      0,
      false,
    ),
    -1,
  );
});

const start = { ...initial, mode: "incoming" };
const active = travel(start);
test("clock rounds down and stops at 8 PM, even at the supplier", () => {
  assert.equal(clock(14), "8:00 AM");
  assert.equal(clock(15), "8:15 AM");
  assert.equal(clock(240), "12:00 PM");
  assert.equal(clock(719), "7:45 PM");
  assert.equal(tick(initial, 60), initial);
  const s = tick({ ...active, mode: "supplier" }, 722);
  assert.equal(s.mode, "garage");
  assert.equal(s.rep, 0);
  assert.equal(s.minute, 720);
  assert.equal(finish(s), s);
  assert.equal(tomorrow(s).minute, 0);
});
test("late arrivals count once, the truck returns to the same call", () => {
  const s = travel(tick(start, 91));
  assert.equal(s.rep, 0);
  const back = travel({ ...s, mode: "incoming", stage: 2 });
  assert.equal(back.late, 1);
  assert.equal(back.stage, 2);
  const paid = collect({
    ...back,
    greeted: true,
    stage: 3,
    tested: true,
    zone: 0,
  });
  assert.equal(paid.cash, 175);
  assert.equal(paid.revenue, 125);
  assert.equal(tomorrow(finish(paid)).revenue, 125);
  assert.equal(collect(paid), paid);
  assert.equal(finish(paid).missed, 3);
  const next = travel(travel({ ...paid, mode: "depart" }));
  assert.equal(next.call, 1);
  assert.equal(next.day, 1);
  assert.equal(next.minute, 121);
});
test("owner name, haircut and color survive save, reload and the next morning", () => {
  const profile = { ...initial.profile, name: "Jess", style: 2, hair: 3 };
  const loaded = restore(JSON.parse(JSON.stringify({ ...initial, profile })));
  assert.deepEqual(tomorrow(loaded).profile, profile);
  const old = restore({ profile: { hair: 2, company: "Valley" } });
  assert.equal(old.profile.style, 0);
  assert.equal(old.profile.hair, 2);
  assert.equal(old.profile.company, "Valley");
  assert.equal(old.profile.name, "Alex");
  assert.equal(old.profile.female, false);
});
test("the female technician keeps her appearance across reloads and days", () => {
  for (const style of [0, 1, 2, 3]) {
    const profile = { ...initial.profile, female: true, name: "Mia", skin: 4, hair: 3, eyes: 2, style, outfit: 5 };
    const loaded = restore(JSON.parse(JSON.stringify({ ...initial, profile })));
    assert.deepEqual(tomorrow(loaded).profile, profile);
  }
});
test("the chosen difficulty sets the original principal only once", () => {
  for (const [difficulty, amount] of [
    ["PVC", 10000],
    ["Galvanized", 20000],
    ["Brass", 50000],
  ]) {
    let s = newStory({ ...initial, difficulty });
    assert.equal(s.loan.principal, amount * 100);
    const payment = statement(s).payment;
    s = setDifficulty(s, "PVC");
    assert.equal(statement(s).payment, payment);
    s = { ...s, cash: amount * 2 };
    for (let n = 0; n < 12; n++) {
      s = restore(tomorrow({ ...s, day: s.loan.dueDay }));
      assert.equal(s.loan.paid, n + 1);
      if (n < 10) assert.equal(statement(s).payment, payment);
    }
    assert.equal(s.loan.principal, 0);
  }
  const old = restore({ loan: { principal: 500000, paid: 0, dueDay: 30 } });
  assert.equal(statement(old).payment, 45129);
});
test("the family loan amortizes over twelve season ends with no balance left", () => {
  let s = {
    ...newStory(),
    cash: 12000,
    chapter: "ready",
    profile: { ...initial.profile, company: "Green Valley", hair: 2, mark: 4 },
  };
  assert.equal(statement(s).interest, 12500);
  let cents = 1200000;
  for (let day = 1; day <= 360; day++) {
    const { warning, payment } = statement(s);
    assert.equal(warning, day % 30 === 0 || day % 30 >= 27);
    if (day % 30 === 0) cents -= payment;
    s = tomorrow(restore(JSON.parse(JSON.stringify(s))));
    assert.equal(s.cash, cents / 100);
    assert.equal(s.loan.paid, Math.floor(day / 30));
    assert.equal(s.profile.company, "Green Valley");
    assert.equal(s.profile.hair, 2);
  }
  assert.equal(s.loan.principal, 0);
  assert.equal(statement(s).payment, 0);
  assert.equal(tomorrow({ ...s, day: 390 }).cash, s.cash);
});
test("early settlement and skipped winter days respect the ledger", () => {
  const s = newStory();
  assert.equal(payOff(s), s);
  assert.equal(payOff({ ...s, cash: 10000 }).cash, 0);
  const paid = payOff({ ...s, day: 16, cash: 11000 });
  assert.equal(paid.cash, 937.5);
  assert.equal(tomorrow({ ...paid, day: 30 }).cash, 937.5);
  const winter = {
    ...s,
    day: 115,
    route: [],
    loan: { ...s.loan, dueDay: 120 },
  };
  assert.equal(nextOpening(winter).day, 117);
  assert.equal(nextOpening({ ...winter, day: 120 }).loan.bankrupt, true);
});
test("missed loan payments permanently close the business even with a fleet", () => {
  const s = { ...newStory(), day: 30, chapter: "ready" };
  for (const before of [s, vehicleChange({ ...s, cash: 24500 }, 3)]) {
    const over = tomorrow(before);
    assert.equal(over.loan.bankrupt, true);
    assert.equal(over.day, 30);
    assert.equal(over.loan.paid, 0);
    assert.equal(tomorrow(over), over);
    assert.equal(restore(over).loan.bankrupt, true);
    assert.equal(book(over, [0]), over);
    assert.equal(nextOpening(over), over);
  }
  const just = tomorrow({ ...s, cash: statement(s).payment / 100 });
  assert.equal(just.loan.bankrupt, false);
  assert.equal(just.cash, 0);
});
test("stock overflow, mainline materials and garage transfers", () => {
  let s = { ...initial, mode: "supplier", route: [5], cash: 500 };
  s = buy(s, 0);
  assert.equal(missing(s), 4);
  for (let i = 0; i < 15; i++) s = buy(s, 4);
  assert.equal(missing(s), -1);
  assert.equal(load(s.inventory), 16);
  assert.equal(s.shelf[4], 1);
  assert.equal(shift(s, 4, 1), s);
  assert.deepEqual(shift(shift(s, 4, -1), 4, 1), s);
});
test("coverage rotates through measured head positions only after completion", async () => {
  const { adjustments } = await import("./layout.ts");
  let s = { ...active, route: [1] };
  const arcs = new Set(),
    distances = new Set();
  for (const setup of adjustments) {
    assert.equal(activeJob(restore(s)), setup);
    assert.equal(tomorrow(finish(s)).coverageRound, s.coverageRound);
    const plan = systems[site(1, s.coverageRound)];
    const h = plan.heads[setup.spot - 9];
    assert.equal(h.zone, 1);
    const arc = Math.round((h.arc * 180) / Math.PI);
    assert.equal(setup.degrees, arc);
    assert.notEqual(arc, setup.badArc);
    assert.ok(
      plan.heads.some((b) => Math.hypot(h.x - b.x, h.y - b.y) === setup.reach),
    );
    const feet = Math.round(setup.reach / 13);
    assert.ok(feet >= 8 && feet <= 15);
    assert.equal(setup.feet, feet);
    arcs.add(arc);
    distances.add(feet);
    s = travel(
      book(
        tomorrow(
          finish(
            collect({
              ...s,
              cash: 0,
              greeted: true,
              stage: 3,
              tested: true,
              zone: 0,
            }),
          ),
        ),
        [0],
      ),
    );
  }
  assert.ok([90, 180, 360].every((a) => arcs.has(a)));
  assert.ok(distances.size >= 5);
  assert.equal(activeJob(s), adjustments[0]);
});
test("certified calls only appear from three stars, even with training", () => {
  const certified = (id) => certificate(jobs[id].tool);
  const low = { ...initial, cash: 500, rep: 59, inventory: goods.map(() => 1) };
  assert.equal(reputationStars(60), 3);
  for (let day = 1; day <= jobs.length; day++) {
    const { route } = tomorrow({ ...low, day });
    assert.equal(new Set(route).size, 4);
    assert.ok(!route.some(certified));
  }
  const old = { ...low, route: [4, 5, 6, 7] };
  assert.ok(!restore(old).route.some(certified));
  assert.deepEqual(restore({ ...old, mode: "work" }).route, [4, 5, 6, 0]);
  assert.ok(!tomorrow({ ...old, leftEarly: true }).route.some(certified));
  assert.equal(book(old, [0]), old);
  assert.ok(tomorrow({ ...low, rep: 60 }).route.some(certified));
});
test("runoff targets the wet patch on the left lawn in zone 1", () => {
  const id = jobs.findIndex((job) => job.title === "Runoff");
  const plan = systems[site(id)];
  const target = plan.heads[jobs[id].spot - 9];
  assert.equal(target, plan.heads[0]);
  assert.equal(target.zone, 1);
  assert.ok(target.x < 800);
});
test("per-zone flow, corner geometry and main isolation", () => {
  for (const plan of systems) {
    for (const z of plan.zones) {
      assert.ok(z.length <= maxHeads);
      assert.ok(z.reduce((a, h) => a + h.flow, 0) <= budget);
      for (const h of z)
        assert.ok(h.arc > 0 && h.arc <= 2 * Math.PI && h.radius > 0);
    }
  }
  assert.equal(systems[1].heads[0].arc, Math.PI / 2);
  const stuck = { ...active, route: [4], zone: 0, stage: 1 };
  assert.ok(flowing(stuck, 1));
  assert.ok(!flowing({ ...stuck, main: false }, 1));
  assert.ok(blocked(stuck));
  assert.ok(!blocked({ ...stuck, main: false }));
  assert.ok(!flowing({ ...active, route: [3] }, 1));
});
test("arrivals are idle and final verification leaves the timer in RUN", () => {
  for (const id of jobs.keys()) {
    const s = travel({
      ...start,
      route: [id],
      zone: 1,
      until: 15,
      automatic: true,
    });
    assert.equal(s.zone, 0);
    assert.equal(s.until, 0);
    assert.equal(s.automatic, false);
    assert.equal(s.enabled, true);
  }
  const off = {
    ...active,
    greeted: true,
    stage: 3,
    tested: true,
    enabled: false,
  };
  assert.equal(markerSpot(off), 7);
  assert.equal(collect(off), off);
  const ready = armTimer(off);
  assert.equal(ready.zone, 0);
  assert.equal(markerSpot(ready), 6);
  assert.equal(collect(ready).done, true);
  assert.equal(travel({ ...active, mode: "depart" }).zone, 0);
  assert.equal(
    travel({ ...active, mode: "supplier", zone: 2, until: 90 }).zone,
    0,
  );
});
test("manual stations stop at the set minute and automatic cycles sequence one at a time", () => {
  assert.equal(tick({ ...active, zone: 1, until: 15 }, 14).zone, 1);
  assert.equal(tick({ ...active, zone: 1, until: 15 }, 15).zone, 0);
  const cycle = {
    ...active,
    zone: 0,
    programs: {
      0: { start: 30, days: [true], durations: [10, 20], season: 50 },
    },
  };
  assert.equal(tick(cycle, 29).zone, 0);
  assert.equal(tick(cycle, 30).zone, 1);
  assert.equal(tick(cycle, 35).zone, 2);
  assert.equal(tick(cycle, 45).zone, 0);
  assert.equal(tick({ ...cycle, enabled: false }, 31).zone, 0);
  const off = { ...cycle, enabled: false };
  assert.equal(armTimer({ ...off, minute: 29 }).zone, 0);
  assert.equal(armTimer({ ...off, minute: 30 }).zone, 1);
  assert.equal(armTimer({ ...off, minute: 31 }).zone, 0);
  assert.equal(armTimer({ ...off, minute: 30, day: 2 }).zone, 0);
});

test("repair markers follow the active equipment", () => {
  const at = (k, step = 0) =>
    markerSpot({
      ...active,
      greeted: true,
      route: [k],
      work: { values: {}, step },
    });
  assert.equal(at(13), 7);
  assert.equal(at(8, repairs[8].length - 1), 7);
  assert.ok(at(1) >= 9);
  for (const k of [22, 23, 24]) assert.equal(at(k), 1);
});
test("runoff uses three distinct starts with time to soak", () => {
  const slope = {
    ...active,
    mode: "work",
    route: [13],
    stage: 2,
    greeted: true,
    zone: 0,
    enabled: true,
    work: { step: 1, values: { cycle: 5 } },
  };
  const schedule = (repeats) => ({
    ...slope,
    programs: {
      [site(13)]: {
        start: 15,
        repeats,
        days: [true],
        durations: [5, 10],
        season: 100,
      },
    },
  });
  for (const times of [
    [-1, -1],
    [30, 65],
    [40, 90],
  ])
    assert.equal(checkProgram(schedule(times)).stage, 2);
  const good = checkProgram(schedule([40, 65]));
  assert.equal(good.stage, 3);
  assert.deepEqual(
    [15, 20, 40, 45, 65].map((t) => tick(good, t).zone),
    [1, 0, 1, 0, 1],
  );
});
test("the repaired slope soaks between three passes before advancing", () => {
  const s = {
    ...active,
    route: [13],
    zone: 0,
    programs: {
      [site(13)]: {
        start: 15,
        days: [true],
        durations: [5, 10],
        season: 100,
        soak: 20,
      },
    },
  };
  assert.deepEqual(
    [15, 20, 40, 45, 65, 70, 80].map((t) => tick(s, t).zone),
    [1, 0, 1, 0, 1, 2, 0],
  );
});
test("booked calls retain their appointment and only those calls count", () => {
  const route = book(initial, [2]);
  assert.deepEqual(route.route, [2]);
  assert.deepEqual(route.appointments, [450]);
  assert.equal(finish(route).missed, 1);
  assert.equal(travel(route).mood, 0);
  assert.equal(travel({ ...route, minute: 690 }).mood, 1);
  assert.equal(travel({ ...route, minute: 691 }).mood, 2);
  assert.equal(finish(active, true).mood, 2);
  assert.equal(finish(active, true).canceled, true);
  assert.ok(tomorrow(finish(active)).route.includes(0));
});
test("training is a full day, only qualified calls can be booked", () => {
  const s = { ...initial, rep: 60, cash: 500, route: [4] };
  assert.equal(book(s, [0]), s);
  const end = train(s, 2);
  assert.equal(end.mode, "garage");
  assert.equal(end.minute, 720);
  assert.equal(end.cash, 360);
  assert.equal(end.missed, 0);
  assert.equal(book({ ...tomorrow(end), route: [4] }, [0]).mode, "incoming");
  assert.ok(rate({ ...initial, rep: 10 }, 0) > rate(initial, 0));
});
test("each selected vehicle keeps its own sprite overnight and on trips", () => {
  const cells = new Set();
  for (const [id, vehicle] of vehicles.entries()) {
    const selected = vehicleChange(
      { ...initial, cash: vehicle.price + 500 },
      id,
    );
    const morning = tomorrow(finish(selected));
    assert.equal(morning.vehicle, id);
    const yard = travel(book({ ...morning, route: [0] }, [0]));
    assert.equal(yard.mode, "work");
    const back = travel(travel(travel(visitSupplier(yard))));
    assert.equal(back.mode, "work");
    assert.equal(back.vehicle, id);
    const frame = vehicleFrame(back.vehicle);
    assert.equal(frame.x / 627 + (frame.y / 418) * 2, id);
    cells.add(frame.position);
  }
  assert.equal(cells.size, vehicles.length);
});
test("vehicle purchase, storage and age-dependent service", () => {
  assert.equal(vehicleChange(initial, 3), initial);
  const van = vehicleChange({ ...initial, cash: 24550 }, 3);
  assert.equal(capacity(van), 48);
  [16, 12, 32, 48, 6, 22].forEach((slots, vehicle) => {
    assert.equal(capacity(restore({ vehicle })), slots);
  });
  assert.equal(van.cash, 50);
  assert.equal(van.due[3], 39);
  assert.equal(service(van), van);
  const old = { ...initial, day: 21 };
  assert.equal(book(old, [0]), old);
  const fixed = service(old);
  assert.equal(fixed.due[0], 41);
  assert.ok(fixed.cash < old.cash);
  assert.equal(service(fixed), fixed);
});
test("smaller vehicles automatically store overflow and owned switches are free", () => {
  const inventory = initial.inventory.slice();
  inventory[0] = inventory[1] = inventory[2] = inventory[13] = 1;
  inventory[4] = 13;
  inventory[5] = 1;
  const full = { ...initial, inventory, cash: 4250 };
  const car = vehicleChange(full, 1);
  assert.equal(car.cash, 0);
  assert.equal(load(car.inventory), 12);
  assert.equal(car.shelf[4], 4);
  assert.equal(car.inventory[5], 1);
  assert.equal(load(full.inventory), 16);
  const pickup = vehicleChange(car, 0);
  const loaded = [1, 2, 3, 4].reduce((s) => shift(s, 4, 1), pickup);
  assert.equal(load(loaded.inventory), 16);
  assert.deepEqual(vehicleChange(loaded, 1), car);
  const small = vehicleChange({ ...full, cash: 185000 }, 4);
  assert.equal(load(small.inventory), 6);
  assert.equal(small.inventory[2], 1);
  assert.equal(small.inventory[13], 1);
  assert.deepEqual(
    small.inventory.map((n, i) => n + small.shelf[i]),
    inventory,
  );
});
test("all cases have complete steps and bill once after greeting and testing", () => {
  assert.equal(new Set(jobs.map((j) => j.client)).size, 13);
  assert.equal(jobs.length, 40);
  assert.equal(restore({ inventory: [1] }).inventory.length, goods.length);
  jobs.slice(0, 34).forEach((j, i) => {
    if (i === 7) return assert.equal(repairs[i].length, 0);
    assert.ok(repairs[i].length);
    assert.ok(!("steps" in j));
    const s = {
      ...active,
      route: [i],
      inventory: requirements(i),
      zone: 0,
      stage: 3,
      tested: true,
    };
    assert.equal(collect(s), s);
    const paid = collect({ ...s, greeted: true });
    assert.ok(paid.done);
    assert.equal(collect(paid), paid);
  });
});

test("two accepted jobs paid out of four offers have no clock-out penalty", () => {
  const first = travel(book(initial, [0, 1]));
  const pay = (s) =>
    collect({ ...s, greeted: true, stage: 3, tested: true, zone: 0 });
  const paid = pay(first);
  assert.equal(unfinished(paid), 1);
  const second = travel(travel({ ...paid, mode: "depart" }));
  assert.equal(second.minute, 30);
  const done = pay(second);
  assert.equal(unfinished(done), 0);
  assert.equal(finish(done).missed, 0);
  assert.equal(finish(done).completedJobs, 2);
});
test("supplier returns during a repair and drives onward after payment", () => {
  const mid = travel(visitSupplier({ ...active, stage: 1, greeted: true }));
  assert.equal(mid.minute, 60);
  assert.equal(mid.cash, 42);
  const back = travel(travel(mid));
  assert.equal(back.stage, 1);
  assert.equal(back.call, 0);
  const stop = travel(visitSupplier({ ...back, done: true }));
  assert.equal(stop.minute, 90);
  assert.equal(stop.cash, 38);
  assert.equal(net(stop), -12);
  const next = travel(stop);
  assert.equal(next.mode, "incoming");
  assert.equal(next.minute, 120);
  assert.equal(next.call, 1);
  assert.equal(next.greeted, false);
  assert.equal(travel({ ...stop, route: [0] }).mode, "garage");
  assert.equal(travel({ ...stop, minute: 695 }).mode, "garage");
});
test("older saves credit known paid jobs without inventing reviews", () => {
  const old = restore({
    rep: 8,
    late: 1,
    missed: 1,
    cash: 238,
    mode: "garage",
  });
  assert.equal(old.completedJobs, 10);
  assert.equal(old.cash, 238);
  assert.equal(old.rep, 0);
  assert.deepEqual(old.reviews, []);
  assert.deepEqual(restore(old), old);
});
test("review thresholds, exact averages and ten-job publication", () => {
  const ready = {
    ...active,
    route: [0],
    greeted: true,
    stage: 3,
    zone: 0,
    tested: true,
  };
  for (const [mood, odds, stars] of [
    [0, 0.5, 5],
    [1, 0.6, 3],
    [2, 0.7, 1],
  ]) {
    assert.deepEqual(collect({ ...ready, mood }, () => odds - 0.001).reviews, [
      stars,
    ]);
    assert.deepEqual(collect({ ...ready, mood }, () => odds).reviews, []);
  }
  const ninth = collect(
    { ...ready, completedJobs: 8, reviews: [5, 3] },
    () => 1,
  );
  assert.equal(ninth.rep, 0);
  const tenth = collect(
    { ...ready, completedJobs: 9, reviews: [5, 3] },
    () => 1,
  );
  assert.equal(reputationStars(tenth.rep), 4);
  assert.equal(restore(tomorrow(tenth)).rep, 80);
  assert.equal(
    collect(tenth, () => 0),
    tenth,
  );
  const bad = finish(
    { ...ready, completedJobs: 10, reviews: [5, 3] },
    false,
    () => 0.69,
  );
  assert.deepEqual(bad.reviews, [5, 3, 1]);
  assert.equal(bad.rep, 60);
  assert.equal(bad.completedJobs, 10);
  assert.deepEqual(finish(bad).reviews, bad.reviews);
});
test("four-star rotation includes all five large contracts with three distinct field repairs", () => {
  const unlocked = {
    ...initial,
    completedJobs: 10,
    reviews: [5, 3],
    rep: 80,
    cash: 800,
  };
  const seen = new Set();
  for (let day = 1; day <= 5; day++) {
    const offers = tomorrow({ ...unlocked, day });
    const id = offers.route[2];
    assert.ok(id >= 34);
    seen.add(id);
    assert.ok(
      tomorrow({ ...unlocked, day, rep: 79.99 }).route.every((i) => i < 34),
    );
    assert.equal(book({ ...offers, rep: 79.99 }, [2]).mode, "schedule");
    const plan = systems[site(id)];
    assert.ok(plan.zones.length > 9);
    const { width, height } = venueFor(id);
    assert.ok(
      plan.heads.every(
        ({ x, y }) =>
          x >= 115 && x <= width - 120 && y >= 358 && y <= height - 168,
      ),
    );
    assert.ok(Math.max(...plan.heads.map((h) => h.x)) > width - 420);
    assert.ok(
      Math.max(...plan.heads.map((h) => h.y)) -
        Math.min(...plan.heads.map((h) => h.y)) >
        900,
    );
    assert.equal(new Set(tasksFor(id).map((t) => t.zone)).size, 3);
    let s = travel(book({ ...offers, inventory: requirements(id) }, [2]));
    for (let i = 0; i < 3; i++) {
      const t = activeJob(s);
      assert.equal(t.client, jobs[id].client);
      assert.equal(t.zone, testZone(s));
      if (t.spot >= 9) assert.equal(plan.heads[t.spot - 9].zone, t.zone);
      assert.equal(nextIssue(s), s);
      s = {
        ...s,
        greeted: true,
        located: true,
        stage: 3,
        zone: 0,
        tested: true,
      };
      if (i < 2) {
        assert.equal(collect(s), s);
        s = restore(nextIssue(s));
        assert.equal(s.issue, i + 1);
        assert.ok(!s.tested && !s.located);
      }
    }
    const paid = collect(s, () => 0);
    assert.equal(paid.completedJobs, 11);
    assert.equal(paid.reviews.length, 3);
    assert.equal(paid.lastPayment, rate(s, id));
    assert.ok(paid.lastPayment > 700);
    assert.equal(collect(paid), paid);
  }
  assert.equal(seen.size, 5);
});

test("garage trip keeps work and clock, can load stock and depart after payment", () => {
  const work = { step: 2, values: { cutL: 219, cutR: 380 } };
  const s = {
    ...active,
    greeted: true,
    stage: 2,
    work,
    shelf: goods.map((_, i) => Number(i === 5)),
  };
  const stop = travel(visitGarage(s));
  assert.equal(stop.mode, "restocking");
  assert.equal(stop.cash, s.cash - 8);
  assert.equal(stop.minute, 60);
  const back = travel(travel(shift(tick(restore(stop), 12), 5, 1)));
  assert.deepEqual(back.work, work);
  assert.equal(back.inventory[5], 1);
  assert.equal(back.minute, 72);
  assert.equal(back.call, 0);
  assert.equal(back.greeted, true);
  const after = travel(visitGarage({ ...back, done: true }));
  assert.equal(after.minute, 102);
  assert.equal(after.cash, s.cash - 12);
  assert.equal(travel(after).call, 1);
  assert.equal(travel(after).minute, 132);
  assert.equal(travel({ ...after, route: [0] }).mode, "garage");
  for (const locked of [
    { ...s, cash: 7 },
    { ...s, minute: 660 },
  ])
    assert.equal(visitGarage(locked), locked);
});
const arcPath = ([x, y], deg, r = 46) =>
  Array.from({ length: 65 }, (_, i) => {
    const a = (deg * Math.PI * i) / 64 / 180;
    return [x + r * Math.cos(a), y + r * Math.sin(a)];
  });
function solve(start) {
  let s = start;
  const play = (path) => {
    const result = trace(
      s,
      path,
      operation(s).item === "Existing sprinkler" ? 4000 : 1100,
    );
    s = commit(s, result.v, result.complete);
  };
  while (s.stage < 3) {
    const op = operation(s),
      step = s.work.step;
    s = {
      ...s,
      main: op.gate !== "main",
      enabled: false,
      zone: op.gate === "live" ? testZone(s) : 0,
    };
    assert.equal(interlock(s, op), "");
    if (op.type === "program") {
      const property = site(s.route[0]);
      const program = s.programs[property] ?? {
        start: -1,
        durations: [0],
        days: [true],
        season: 100,
      };
      s = checkProgram({
        ...s,
        programs: {
          [property]:
            op.key === "starts"
              ? {
                  ...program,
                  start: 15,
                  repeats: [40, 65],
                  durations: [5],
                  season: 100,
                }
              : op.key === "start"
                ? { ...program, start: op.goal }
                : { ...program, durations: [op.goal] },
        },
      });
    } else if (op.type === "strip") {
      const a = trace(s, [[240, 110]], step ? 530 : 680);
      s = commit(s, a.v, a.complete);
    } else if (op.type === "stem") {
      s = { ...s, located: true };
      play([
        [300, 238],
        [300, 84],
      ]);
      play([
        [485, 118],
        [300, 84],
      ]);
    } else if (op.type === "mesh") {
      play([...mesh, ...mesh, ...mesh]);
      assert.equal(cleanliness(s.work.values), 100);
      s = commit(s, s.work.values, true);
    } else if (op.type === "probe") {
      for (let i = 0; i < op.nodes.length; i++)
        if (i !== op.fault) play([op.nodes[i].slice(0, 2)]);
      play([op.nodes[op.fault].slice(0, 2)]);
    } else if (op.type === "drag") {
      play([op.from, [0, 0]]);
      assert.equal(s.work.step, step);
      play([op.from, op.to]);
    } else if (op.type === "dig") {
      play(soil);
      if (s.work.step === step) {
        assert.equal(exposure(s.work.values).flex, 30);
        s = commit(s, s.work.values, true);
      }
    } else if (op.type === "turn") play(arcPath(op.at, op.amount * 1.1));
    else if (op.type === "wipe") {
      const [x, y] = op.at;
      play(
        Array.from({ length: 81 }, (_, i) => [
          x + 100 * Math.cos((i * Math.PI) / 10),
          y,
        ]),
      );
    } else if (op.type === "cuts") {
      play([
        [300, 100],
        [300, 291],
      ]);
      assert.equal(s.work.values.cutL, undefined);
      for (const x of [216, 386])
        play([
          [x, 143],
          [x, 241],
        ]);
    } else if (op.type === "pulse") {
      let beat = resting;
      const duration = pullDuration(s.difficulty);
      for (let t = 0; t <= duration; t += 200)
        beat = beatForLevel(beat, t, s.difficulty);
      assert.equal(beat.held, duration);
      s = commit(s, { ...s.work.values, seated: 1 }, true);
    } else if (op.type === "bolts") {
      for (const n of [0, 2, 1, 3]) play([bolts[n]]);
    } else if (op.type === "clear") play([grit, [504, 200]]);
    else if (op.type === "test") play(terminals);
    else if (op.type === "lift")
      play([
        [300, 180],
        [300, 132],
      ]);
    else if (op.type === "tune")
      play(
        arcPath(tuneCenter(op.key), ((op.goal - op.start) * 300) / (op.max - op.min)),
      );
    else if (op.type === "locate") play([[20, 100], locator(s)]);
    else if (op.type === "pattern") {
      const j = activeJob(s);
      if (isRotor(s)) {
        const r = trace(
          s,
          [[300, 196]],
          (j.degrees * 1000) / levels[s.difficulty].rotorSpeed,
        );
        s = commit(s, r.v, r.complete);
        assert.equal(s.stage, 3);
        continue;
      }
      assert.ok(checkPattern(s, s.work.values));
      play(arcPath([300, 196], j.degrees - j.badArc));
      assert.ok(checkPattern(s, s.work.values));
      play(arcPath([300, 196], -36 * j.feet * 0.26, 18));
      assert.equal(checkPattern(s, s.work.values), "");
      s = commit(s, s.work.values, true);
    }
    assert.equal(s.work.step, step + 1, activeJob(s).title + " · " + op.label);
    s = restore(s);
  }
  assert.equal(s.zone, 0);
  assert.ok(!s.tested);
  assert.equal(collect(s), s);
  return armTimer({ ...s, main: true, tested: true });
}
test("real gestures solve every residential repair and all commercial sequences", () => {
  assert.equal(repairs.length, 34);
  for (const [id, job] of jobs.entries()) {
    if (id === 7 || id === winterization) continue;
    let s = {
      ...active,
      route: [id],
      greeted: true,
      inventory: requirements(id),
    };
    for (let issue = 0; issue < (tasksFor(id)?.length ?? 1); issue++) {
      s = solve({ ...s, located: true });
      if (issue + 1 < tasksFor(id)?.length) {
        assert.equal(canLogRepair(s), true);
        assert.equal(markerSpot(s), null);
        assert.equal(canLogRepair({ ...s, zone: 1 }), false);
        assert.equal(canLogRepair({ ...s, tested: false }), false);
        s = nextIssue(s);
        assert.equal(s.issue, issue + 1);
        assert.equal(canLogRepair(s), false);
        assert.equal(nextIssue(s), s);
        assert.equal(markerSpot(s), repairSpot(s));
      }
    }
    assert.equal(collect(s).done, true, job.title);
  }
});

test("extra repairs use actual heads and zones, finish in order and invoice once", () => {
  for (const difficulty of ["Galvanized", "Brass"]) {
    for (const [id, job] of jobs.entries()) {
      if (id === 7) continue;
      let s = {
        ...active,
        route: [id],
        greeted: true,
        difficulty,
        inventory: requirements(id),
      };
      const count = repairCount(s);
      assert.equal(
        count,
        (tasksFor(id)?.length ?? 1) + (difficulty === "Brass" ? 2 : 1),
      );
      assert.equal(workOrder(s).length, count);
      assert.ok(rate(s, id) < rate({ ...s, difficulty: "PVC" }, id));
      for (let i = 0; i < count; i++) {
        assert.equal(s.issue, i);
        if (repairKind(s) === winterization) {
          assert.equal(i, count - 1);
          break;
        }
        const task = taskFor(s);
        if (task?.spot >= 9)
          assert.equal(systems[site(id)].heads[task.spot - 9].zone, task.zone);
        s = solve({ ...s, located: true });
        if (i < count - 1) {
          assert.equal(collect(s), s);
          s = restore(nextIssue(s));
        }
      }
      if (id === winterization) continue;
      const paid = collect(s);
      assert.equal(paid.done, true, job.title);
      assert.equal(paid.lastPayment, rate(s, id));
      assert.equal(collect(paid), paid);
    }
  }
});
test("difficulty locks the accepted route and increases repeatable fleet and staff risks", () => {
  const original = setDifficulty(initial, "Brass");
  const route = travel(book(original, [0]));
  const changed = restore(setDifficulty(route, "PVC"));
  assert.equal(repairCount(changed), 3);
  assert.equal(tomorrow(finish(changed)).difficulty, "PVC");
  assert.equal(restore({}).difficulty, "PVC");
  const shop = shopWithWorker(0);
  const totals = ["PVC", "Galvanized", "Brass"].map((difficulty) => {
    let sick = 0,
      repairs = 0;
    for (let d = 1; d <= 400; d++) {
      const base = {
        ...shop,
        day: d,
        difficulty,
        due: [d + 10, 0, d + 15, 0, 0, 0],
      };
      const next = tomorrow(base);
      assert.deepEqual(next.due, tomorrow(base).due);
      repairs += next.due.filter((t) => t === d + 1).length;
      sick += Number(next.shop.people[0].absent);
    }
    return [sick, repairs];
  });
  for (const k of [0, 1])
    assert.ok(totals[2][k] > totals[1][k] && totals[1][k] > totals[0][k]);
});

test("volume preferences survive saves and overnight changes", () => {
  assert.equal(restore({}).music, initial.music);
  const s = restore({ ...active, music: 0, effects: 20 });
  const next = tomorrow(finish(s));
  assert.equal(next.music, 0);
  assert.equal(next.effects, 20);
});
test("first repair guides persist through verification, then become optional by repair type", () => {
  for (let id = 0; id < repairs.length; id++) {
    if (id === 7) continue;
    const s = {
      ...active,
      route: [id],
      greeted: true,
      inventory: requirements(id),
    };
    assert.equal(learning(s), true);
    const fixed = solve(s);
    assert.equal(learning(fixed), true);
    const next = restore(tomorrow(finish(collect(fixed))));
    assert.equal(
      learning({ ...s, learnedRepairs: next.learnedRepairs }),
      false,
    );
    assert.equal(
      learning({
        ...s,
        route: [(id + 1) % repairs.length],
        learnedRepairs: next.learnedRepairs,
      }),
      true,
    );
  }
});
test("weak spray diagnosis is visual and only the short stream identifies the fault", () => {
  const s = {
    ...active,
    route: [31],
    greeted: true,
    inventory: requirements(31),
    zone: 1,
  };
  assert.equal(operation(s).label, "Spray comparison");
  assert.equal(trace(s, [[100, 240]]).complete, false);
  assert.equal(trace(s, [[490, 240]]).complete, true);
});
test("all vehicle capacities apply to existing saves", () => {
  [16, 12, 32, 48, 6, 22].forEach((slots, vehicle) =>
    assert.equal(capacity(restore({ vehicle })), slots),
  );
});
test("pipe pulls require the exact difficulty target at the same five-tap tempo", () => {
  for (const [difficulty, seconds] of [
    ["PVC", 7],
    ["Galvanized", 11],
    ["Brass", 15],
  ]) {
    const target = seconds * 1000;
    assert.equal(pullDuration(difficulty), target);
    for (const id of [0, 5, 31]) {
      const step = repairs[id].findIndex((op) => op.type === "pulse");
      const op = operation({
        ...initial,
        route: [id],
        difficulty,
        work: { step, values: {} },
      });
      assert.ok(op.hint.includes(seconds + " seconds"));
    }
    let beat = resting;
    for (let t = 0; t < target; t += 200) {
      beat = beatForLevel(beat, t, difficulty);
      assert.equal(beat.held, t);
    }
    assert.equal(beatForLevel(beat, target + 400, difficulty).held, 0);
    const seated = beatForLevel(beat, target, difficulty);
    assert.equal(seated.held, target);
    assert.equal(beatForLevel(seated, target + 500, difficulty), seated);
  }
});
const pullBeat = (beat, now) => beatForLevel(beat, now, "Galvanized");
test("a late pause drops the full bend and a short burst can be rescued", () => {
  let b = pullBeat(resting, 0);
  for (let n = 1; n <= 53; n++) b = pullBeat(b, n * 200);
  assert.equal(b.held, 10600);
  const paused = pullBeat(b, b.last + 500);
  assert.equal(paused.held, 0);
  let burst = b;
  for (const gap of [110, 110, 110]) burst = pullBeat(burst, burst.last + gap);
  assert.ok(burst.strain > 0 && burst.strain < rhythm.overload);
  const rescued = pullBeat(burst, burst.last + 200);
  assert.ok(rescued.strain < burst.strain);
  assert.equal(pullBeat(rescued, rescued.last + 200).strain, 0);
  for (const gap of [110, 110, 110, 110])
    burst = pullBeat(burst, burst.last + gap);
  assert.equal(burst.strain, rhythm.overload);
  assert.equal(pullBeat(burst, burst.last + 200), burst);
});
test("pipe rhythm stalls, snaps and allows a fresh repair", () => {
  const first = pullBeat(resting, 100);
  assert.equal(pullGauge(first), 0);
  assert.equal(pullBeat(first, 115), first);
  let beat = first;
  for (let n = 0; n < 54; n++) {
    beat = pullBeat(beat, beat.last + (n % 2 ? 214 : 186));
    assert.equal(beat.strain, 0);
    assert.ok(pullGauge(beat) >= 42 && pullGauge(beat) <= 58);
    assert.ok(beat.held < pullDuration("Galvanized"));
  }
  assert.equal(pullBeat(beat, beat.last + 200).held, 11000);
  assert.equal(pullGauge(beat, beat.last + 370), 0);
  assert.equal(pullBeat(beat, beat.last + 380).held, 0);
  for (const interval of [
    170, 180, 183, 184, 200, 216, 217, 230, 250, 300, 400, 115, 140,
  ]) {
    let p = pullBeat(resting, 0);
    for (let t = interval; t < 15000; t += interval) {
      p = pullBeat(p, t);
      if (t < 11000) assert.ok(p.held < 11000);
    }
    assert.equal(p.held === 11000, interval >= 184 && interval <= 216);
    assert.equal(p.strain === rhythm.overload, interval < 184);
  }
  const warning = pullBeat(first, 220);
  assert.ok(warning.strain > 0 && warning.strain < rhythm.overload);
  assert.equal(pullBeat(warning, 460).strain, 0);
  const s = {
    ...active,
    mode: "work",
    route: [0],
    greeted: true,
    zone: 0,
    main: false,
    enabled: false,
    work: { step: 2, values: { cutL: 219, cutR: 389, bonded: 1 } },
    inventory: requirements(0),
  };
  const snapped = snapPipe(s);
  assert.equal(snapped.work.step, 0);
  assert.equal(exposure(snapped.work.values).flex, 15);
  assert.equal(trace(snapped, soil).complete, true);
  assert.equal(interlock({ ...s, enabled: true }, operation(s)), "");
  assert.ok(interlock({ ...s, main: true }, operation(s)));
});
test("pipe work distinguishes scheduled RUN from the affected station", () => {
  for (const [id, issue] of [
    [0, 0],
    [5, 0],
    [34, 1],
  ]) {
    for (const step of [0, 1, 2]) {
      const s = {
        ...active,
        route: [id],
        issue,
        main: false,
        enabled: true,
        zone: 0,
        work: { step, values: {} },
      };
      const op = operation(s);
      const z = testZone(s);
      assert.equal(interlock(s, op), "");
      assert.equal(interlock({ ...s, zone: z + 1 }, op), "");
      assert.equal(Boolean(interlock({ ...s, zone: z }, op)), id !== 5);
      assert.ok(interlock({ ...s, main: true }, op));
    }
  }
});
test("each station has one accessible valve and commercial markers select its box", async () => {
  const { zoneBox } = await import("./layout.ts");
  for (const [k, plan] of systems.entries()) {
    assert.deepEqual(
      plan.boxes.flatMap((b) => b.valves.map((v) => v.zone)),
      plan.zones.map((_, i) => i + 1),
    );
    for (const [i, box] of plan.boxes.entries()) {
      assert.ok(box.valves.length >= 1 && box.valves.length <= 4);
      assert.equal(box.spot, i ? 8 + plan.heads.length + i : 3);
      for (const v of box.valves) {
        assert.equal(zoneBox(k, v.zone), box);
        assert.equal(v.heads, plan.zones[v.zone - 1]);
      }
    }
    if (k >= 5) {
      const id = k + 29;
      for (const [issue, task] of tasksFor(id).entries()) {
        if (task.kind !== 3) continue;
        const s = { ...active, route: [id], greeted: true, issue };
        assert.equal(markerSpot(s), zoneBox(k, task.zone).spot);
      }
    }
  }
});
test("valve cover resets on adjacent screws and the solenoid requires isolation", () => {
  const valve = {
    ...active,
    mode: "work",
    route: [4],
    main: false,
    zone: 0,
    greeted: true,
    work: { step: 0, values: {} },
    inventory: requirements(4),
  };
  const first = trace(valve, [bolts[0]]);
  assert.equal(first.v.p0, 1);
  const adjacent = trace(commit(valve, first.v, false), [bolts[1]]);
  assert.equal(adjacent.v.p0, 0);
  const solenoid = {
    ...valve,
    route: [3],
    main: true,
    inventory: requirements(3),
  };
  assert.equal(trace(solenoid, [terminals[0]]).complete, false);
  const check = trace(solenoid, terminals);
  assert.equal(check.complete, true);
  const replacement = commit(solenoid, check.v, true);
  assert.equal(interlock(replacement, operation(replacement)), "");
  assert.ok(
    !interlock({ ...replacement, main: false }, operation(replacement)),
  );
});
test("meter sweeps back through its contact window", () => {
  assert.deepEqual(
    [0, 450, 900, 1350, 1800].map(signalLevel),
    [0, 50, 100, 50, 0],
  );
});

const bench = (id, step = 0, values = {}) => ({
  ...active,
  greeted: true,
  main: false,
  zone: 0,
  route: [id],
  work: { step, values },
  inventory: requirements(id),
});
test("misting head accepts both green passes and advances from the visible reading", () => {
  const s = { ...bench(10), zone: 1, main: true };
  const drift = [[201, 157], [406, 294]];
  const level = ms => meterLevel(ms, meterBand(s).rise);
  for (const ms of [1728, 1800, 1920, 2880, 3000, 3072, 6600]) {
    const displayed = level(ms);
    assert.equal(sprayPressure(s, displayed), 71);
    const reading = meterReading(s, drift, displayed);
    assert.ok(reading.complete);
    const next = commit(s, reading.v, reading.complete);
    assert.equal(next.work.values["p0.0"], 1);
    assert.equal(operation(next).type, "dig");
  }
  for (const ms of [0, 540, 900, 1727, 1921, 2400, 2879, 3073])
    assert.equal(meterReading(s, drift, level(ms)), null);
  assert.equal(meterReading(s, [], 75), null);
  for (const off of [{ ...s, main: false }, { ...s, zone: 0 }]) {
    assert.equal(sprayPressure(off, 75), 0);
    assert.equal(commit(off, {}, true), off);
  }
  assert.equal(sprayPressure({ ...s, zone: 0, bleeds: [1] }, 75), 71);
});
test("both regulator jobs require excavation, two cuts and a box, independent of the timer", () => {
  for (const kind of [10, 11]) {
    const start = kind === 10 ? 1 : 0;
    const sequence = repairs[kind].slice(start);
    assert.deepEqual(sequence.map(op => op.type), ["dig","cuts","drag","drag","tune"]);
    assert.equal(sequence[2].item, "Valve box");
    for (const [i, op] of sequence.entries()) {
      assert.equal(interlock({...bench(kind,start+i), zone:1, bleeds:[2]}, op), "");
    }
    const wet = {...bench(kind, start+1), main:true, zone:1};
    const cut = trace(wet, [[210,132],[210,270]]);
    const hit = commit(wet, cut.v, cut.complete);
    assert.equal(hit.work.values.blast, 1);
    assert.ok(interlock(hit, operation(hit)));
    const isolated = {...hit, main:false};
    const second = trace(isolated, [[390,132],[390,270]]);
    assert.equal(operation(commit(isolated, second.v, second.complete)).item, "Valve box");
  }
});
test("in-progress saves retain installed parts across the regulator and drainage changes", () => {
  for (const [kind, old, step] of [[10,1,1],[10,2,5],[11,1,0],[11,2,4],[14,2,2],[14,4,3]]) {
    const before = {...bench(kind, old), stage:2, repairVersion:3};
    const loaded = restore(before);
    assert.equal(loaded.work.step,step);
    assert.equal(loaded.cash,before.cash);
    assert.deepEqual(loaded.inventory,before.inventory);
    assert.equal(restore(loaded).work.step,step);
  }
});
test("knocks follow changes in flow from timer or bleed until repaired", () => {
  const off = {...bench(11), main:true, mode:"work", stage:0};
  const flow = {...off, zone:1};
  for (const running of [flow, {...off, bleeds:[2]}]) {
    assert.ok(pipeKnock(off,running));
    assert.ok(pipeKnock(running,off));
    assert.ok(!pipeKnock(running,running));
    assert.ok(!pipeKnock({...off,main:false},{...running,main:false}));
    assert.ok(!pipeKnock({...running, stage:3},{...off,stage:3}));
  }
  assert.ok(!pipeKnock(flow, {...flow,bleeds:[1]}));
  assert.ok(pipeKnock(flow, {...flow,zone:2}));
});
test("backing the radius screw out extends the throw and low drainage uses body replacement", () => {
  const s = {...bench(12), zone:1, main:true};
  const center = tuneCenter("radius");
  assert.ok(!trace(s,arcPath(center, 180)).complete);
  assert.ok(trace(s,arcPath(center,-187.5)).complete);
  assert.deepEqual(repairs[14].map(op=>op.type), ["turn","drag","drag","lift"]);
});
test("a regulator grabbed by its gauge tracks the sockets through installation", () => {
  const s = bench(10, 4);
  assert.equal(trace(s, [[128, 143], [300, 215]]).complete, false);
  const fit = trace(s, [[128, 143], [300, 79]]);
  assert.ok(fit.complete);
  const tuning = commit(s, fit.v, true);
  const dial = operation(tuning);
  const angle = ((30 - dial.start) * 300) / (dial.max - dial.min);
  const adjusted = trace(tuning, arcPath([300, 260], angle));
  assert.equal(adjusted.v.psi, 30);
  assert.equal(commit(tuning, adjusted.v, adjusted.complete).stage, 3);
});
test("separate pressure gauges keep the point pressed when a finger drifts", () => {
  const s = { ...bench(9), main: true, zone: 1 };
  const first = meterReading(s, [[155, 64], [451, 64]], 72);
  assert.equal(first.v["p0.0"], 1);
  assert.equal(first.v["p0.1"], undefined);
  assert.equal(first.complete, false);
  const next = commit(s, first.v, false);
  assert.ok(meterReading(next, [[451, 64], [290, 300]], 80).complete);
  assert.equal(meterReading(next, [[290, 300]], 80).complete, false);
});
test("rotor unscrews by hand, then lifts, seats and grades without a wrench", () => {
  let s = { ...bench(2), coverageRound: 1 };
  assert.equal(requirements(2)[0], 0);
  assert.equal(operation(s).label, "Unscrew by hand");
  const turn = trace(s, arcPath([300, 182], -250, 175));
  assert.ok(turn.complete);
  s = commit(s, turn.v, true);
  assert.ok(
    !trace(
      s,
      [
        [306, 187],
        [306, 156],
      ],
      4000,
    ).complete,
  );
  const lift = trace(
    s,
    [
      [360, 244],
      [340, 130],
      [321, 10],
    ],
    4000,
  );
  assert.ok(lift.complete);
  assert.ok(!lift.v.dirty);
  s = commit(s, lift.v, true);
  assert.ok(
    !trace(
      s,
      [
        [300, 181],
        [300, 260],
      ],
      4000,
    ).complete,
  );
  const seat = trace(
    s,
    [
      [85, 315],
      [269, 289],
    ],
    4000,
  );
  assert.ok(seat.complete);
  assert.ok(
    trace(
      s,
      [
        [122, 65],
        [300, 190],
      ],
      4000,
    ).complete,
  );
  s = commit(s, seat.v, true);
  const level = trace(s, [
    [300, 215],
    [300, 167],
  ]);
  assert.equal(commit(s, level.v, level.complete).stage, 3);
});
test("bleed screws independently bypass a bad solenoid and respect main isolation", () => {
  const off = { ...bench(3), main: true, enabled: false };
  const one = toggleBleed(off, 1),
    both = toggleBleed(one, 2);
  assert.equal(one.zone, 0);
  assert.equal(one.enabled, false);
  assert.ok(flowing(one, 1) && !flowing(one, 2));
  assert.ok(flowing(both, 1) && flowing(both, 2));
  assert.ok(!flowing({ ...both, main: false }, 1));
  assert.ok(flowing(restore(tick(both, 25)), 2));
  assert.ok(!flowing(toggleBleed(both, 1), 1));
  assert.ok(flowing(toggleBleed({ ...both, zone: 2 }, 2), 2));
  assert.ok(flowing(toggleBleed({ ...both, route: [4] }, 1), 1));
  assert.equal(toggleBleed(off, 999), off);
});
test("a bleed test survives closing the screw and finishing this issue", () => {
  const base = {
    ...bench(0, repairs[0].length - 1),
    main: true,
    enabled: true,
  };
  const run = toggleBleed(base, 1);
  const closed = toggleBleed(run, 1);
  assert.equal(toggleBleed(base, 2).tested, false);
  assert.equal(toggleBleed({ ...base, main: false }, 1).tested, false);
  assert.equal(closed.tested, true);
  const fixed = commit({ ...closed, main: false }, { seated: 1 }, true);
  assert.equal(fixed.stage, 3);
  assert.equal(fixed.tested, true);
  assert.ok(collect({ ...fixed, main: true }).done);
  const live = toggleBleed({ ...bench(1), main: true, enabled: true }, 1);
  const adjusted = commit(live, {}, true);
  assert.equal(adjusted.stage, 3);
  assert.ok(collect(toggleBleed(adjusted, 1)).done);
  assert.equal(
    travel({ ...fixed, route: [1, 0], mode: "depart" }).tested,
    false,
  );
});
test("manual flushing, live tests and payment track open screws", () => {
  const dirty = toggleBleed(bench(2, 2, { dirty: 1 }), 1);
  const run = syncWater({ ...dirty, main: true });
  assert.ok(flushWork(run, 0).values.dirty);
  assert.ok(!toggleBleed(run, 1).work.values.dirty);
  const on = toggleBleed({ ...bench(1), main: true }, 1);
  assert.equal(interlock(on, operation(on)), "");
  const check = toggleBleed(
    { ...bench(3), main: true, enabled: true, stage: 3 },
    1,
  );
  assert.ok(check.tested);
  assert.equal(collect(check), check);
  assert.ok(collect(toggleBleed(check, 1)).done);
  assert.deepEqual(
    travel({ ...check, mode: "depart", route: [3, 0] }).bleeds,
    [],
  );
});
test("all valve boxes, labeled mains and raised heads have separate footprints", () => {
  for (const plan of systems) {
    const items = [
      [...plan.main, 34, 18, 39],
      ...plan.boxes.map((b) => [...b.at, 36, 28, 18]),
      ...plan.heads.map((h) => [h.x, h.y, 16, 28, 6]),
    ];
    for (const [i, [x, y, w, t, b]] of items.entries())
      for (const [a, c, d, e, f] of items.slice(i + 1))
        assert.ok(
          Math.abs(x - a) >= w + d + 4 ||
            y - t >= c + f + 4 ||
            c - e >= y + b + 4,
        );
  }
});
test("dirty riser needs flow through the right station then system off", () => {
  const s = bench(2, 1),
    op = operation(s);
  const pull = trace(s, [op.from, op.to], 400);
  let dirty = commit(s, pull.v, pull.complete);
  assert.ok(interlock(dirty, operation(dirty)));
  assert.equal(flushWork(dirty, 1).values.flushed, undefined);
  dirty.main = true;
  assert.equal(flushWork(dirty, 2).values.flushed, undefined);
  dirty.work = flushWork(dirty, 1);
  assert.ok(interlock(dirty, operation(dirty)));
  dirty.work = flushWork(dirty, 0);
  assert.ok(!interlock(dirty, operation(dirty)));
});
test("the main must close after a geyser on either valve", () => {
  for (const [id, step] of [
    [3, 1],
    [4, 0],
  ]) {
    const s = { ...bench(id, step), main: true };
    const next = commit(s, {}, true);
    assert.equal(next.work.values.blast, 1);
    assert.ok(interlock(next, operation(next)));
    assert.equal(interlock({ ...next, main: false }, operation(next)), "");
  }
});
test("scrubbing passes and customer satisfaction threshold", () => {
  const s = bench(9, 2);
  assert.equal(cleanliness(trace(s, mesh).v), 0);
  for (const n of [56, 57]) {
    const pts = mesh.slice(0, n);
    const clean = trace(s, [...pts, ...pts, ...pts]).v;
    assert.equal(commit(s, clean, true).mood, n === 57 ? 0 : 1);
  }
});
test("workday clock scales by difficulty while travel remains fixed", () => {
  for (const [difficulty, seconds] of [
    ["PVC", 900],
    ["Galvanized", 720],
    ["Brass", 640],
  ]) {
    assert.equal(Math.round(720 * minuteMs(difficulty)), seconds * 1000);
    const trip = visitSupplier({
      ...active,
      mode: "work",
      minute: 10,
      difficulty,
    });
    assert.equal(trip.minute, 70);
  }
});

test("the visible rotor arc and the stop window agree on each difficulty, in both directions", () => {
  let previousSpeed = 0,
    previousWindow = Infinity;
  for (const difficulty of ["PVC", "Galvanized", "Brass"]) {
    const rotor = { ...bench(1), coverageRound: 3, difficulty };
    const degrees = activeJob(rotor).degrees;
    assert.ok(isRotor(rotor));
    const speed = levels[difficulty].rotorSpeed;
    const { low, high } = rotorWindow(degrees, difficulty);
    assert.ok(speed > previousSpeed);
    assert.ok(high - low < previousWindow);
    previousSpeed = speed;
    previousWindow = high - low;
    for (const target of [low - 1, low, degrees, high, high + 1, 0, 360].filter(
      (a) => a >= 0 && a <= 360,
    )) {
      for (const phase of [target, 720 - target]) {
        const elapsed = (phase * 1000) / speed;
        assert.equal(sweepAngle(elapsed, difficulty), target);
        const result = trace(rotor, [[300, 196]], elapsed);
        assert.equal(result.complete, target >= low && target <= high);
        if (!result.complete) {
          assert.match(result.msg, /Stopped at/);
          assert.deepEqual(result.v, rotor.work.values);
        }
      }
    }
    assert.equal(rotorWindow(360, difficulty).high, 360);
    assert.ok(rotorWindow(360, difficulty).low > 0);
  }
});

test("wire timing and retracted stem recovery", () => {
  const s = bench(6);
  assert.ok(!trace(s, [[0, 0]], 200).complete);
  assert.equal(trace(s, [[0, 0]], 1200).v.nicks, 1);
  assert.ok(trace(s, [[0, 0]], 680).complete);
  const head = bench(8, 0, { raised: 1 });
  for (let i = 0; i < 5; i++)
    head.work.values = trace(head, [[300, 238]], 0, 4000 + i * 180).v;
  assert.equal(head.work.values.seated, 0);
});
test("the valve reaction plays once and stays registered to the valve", async () => {
  const { splashFrames, splashEnds, splashDuration, splashIndex } =
    await import("./splash.ts");
  assert.equal(splashFrames.length, 12);
  for (const [i, [x, y, w, h, ax, ay]] of splashFrames.entries()) {
    assert.ok(x >= 0 && y >= 0 && x + w <= 1448 && y + h <= 1086);
    assert.ok(ax > x && ax < x + w && ay > y && ay < y + h);
    assert.equal(splashIndex(splashEnds[i] - 1), i);
  }
  assert.equal(splashIndex(splashDuration * 2), 11);
});

test("seasons wrap after 120 days with stable forecasts and weekly winter calls", () => {
  let s = initial;
  const winter = [],
    weather = [new Set(), new Set(), new Set(), new Set()];
  for (let day = 1; day <= 120; day++) {
    const index = Math.floor((day - 1) / 30),
      date = calendar(s.day);
    assert.equal(date.season, ["Spring", "Summer", "Fall", "Winter"][index]);
    assert.equal(date.date, ((day - 1) % 30) + 1);
    weather[index].add(date.weather);
    assert.equal(s.route.includes(winterization), index === 2);
    if (index === 3) {
      if (s.route.length) {
        assert.equal(s.route.length, 1);
        assert.ok([0, 5].includes(s.route[0]));
        winter.push(date.date);
      } else {
        assert.equal(unfinished(s), 0);
        assert.equal(book(s, [0]), s);
        assert.ok(nextOpening(s).day > s.day);
        assert.deepEqual(restore(s).route, []);
      }
    } else assert.equal(s.route.length, 4);
    s = tomorrow(s);
  }
  assert.deepEqual(winter, [3, 10, 17, 24]);
  assert.ok(
    weather[0].has("Rain") && weather[2].has("Rain") && weather[2].has("Snow"),
  );
  assert.equal(s.day, 121);
  assert.equal(calendar(s.day).year, 2);
  assert.equal(calendar(s.day).season, "Spring");
});
test("winterization requires isolation, each manual zone, correct timing and disconnection", () => {
  let s = travel(book(tomorrow({ ...initial, day: 60, due: [100] }), [1]));
  assert.equal(s.route[0], winterization);
  s = { ...s, greeted: true };
  assert.equal(markerSpot(s), 8);
  assert.equal(blowout(s, "connect"), s);
  s = { ...s, main: false };
  assert.equal(markerSpot(s), 7);
  assert.equal(blowout(s, "connect"), s);
  s = blowout({ ...s, enabled: false }, "connect");
  assert.equal(s.work.values.connected, 1);
  assert.equal(blowout(s, "disconnect"), s);
  for (let z = systems[site(winterization)].zones.length; z; z--) {
    assert.equal(nextPurge(s), z);
    const { mist, limit } = airWindow(z);
    s = restore({ ...s, zone: z, enabled: true });
    assert.equal(markerSpot(s), 3);
    assert.equal(blowout(s, "purge", mist - 1), s);
    assert.equal(blowout(s, "purge", limit + 1), s);
    s = blowout(s, "purge", mist + 100);
  }
  assert.equal(blowout(s, "disconnect"), s);
  s = blowout({ ...s, zone: 0, enabled: false }, "disconnect");
  assert.equal(markerSpot(s), 6);
  assert.equal(collect({ ...s, main: true }).done, false);
  assert.equal(collect(s).done, true);
});

test("swapped station leads release before crossing, COM is untouched and the lawn follows the repaired wiring", () => {
  let s = {
    ...active,
    route: [29],
    greeted: true,
    inventory: requirements(29),
    zone: 1,
    work: { step: 0, values: {} },
  };
  assert.equal(flowing(s, 1), false);
  assert.equal(flowing(s, 2), true);
  function play(path) {
    const r = trace(s, path);
    s = commit(s, r.v, r.complete);
  }
  play([[164, 136]]);
  play([[308, 136]]);
  assert.ok(interlock(s, operation(s)));
  s = { ...s, zone: 0, enabled: false };
  for (const x of [164, 308]) play(arcPath([x, 136], -145));
  assert.equal(s.work.step, 3);
  assert.equal(
    trace(s, [
      [453, 248],
      [115, 309],
    ]).complete,
    false,
  );
  for (const [from, to] of [
    [
      [164, 248],
      [115, 309],
    ],
    [
      [308, 248],
      [357, 309],
    ],
    [
      [357, 309],
      [164, 248],
    ],
    [
      [115, 309],
      [308, 248],
    ],
  ]) {
    assert.equal(trace(s, [from, [453, 248]]).complete, false);
    play([from, to]);
  }
  assert.equal(s.work.step, 7);
  for (const x of [164, 308]) play(arcPath([x, 136], 145));
  assert.equal(s.stage, 3);
  assert.equal(flowing({ ...s, zone: 1 }, 1), true);
  assert.equal(flowing({ ...s, zone: 1 }, 2), false);
  assert.equal(flowing({ ...s, zone: 2 }, 2), true);
});

test("a rotor reverses at its programmed stops and a full circle keeps turning", async () => {
  const { rotorAngle, rotorProperty } = await import("./layout.ts");
  const q = Math.PI / 2;
  const angles = [0, 1500, 3000, 4500, 6000].map((t) => rotorAngle(-q, q, t));
  assert.deepEqual(angles, [-q, -q / 2, 0, -q / 2, -q]);
  for (const t of [0, 3000, 6000, 9000])
    assert.equal(rotorAngle(0, 4 * q, t), (q * t) / 3000);
  for (let id = 34; id <= 38; id++) assert.equal(rotorProperty(id, 0), true);
  assert.equal(rotorProperty(1, 0), false);
  assert.equal(rotorProperty(1, 1), true);
});

test("commercial marker follows a two-axis camera and returns to the actual head", () => {
  assert.equal(directionMarker(2080, 1730, 1500, 0, 1200).icon, "▼");
  assert.equal(directionMarker(2080, 1730, 1500, 1150, 1200), null);
  assert.equal(directionMarker(2080, 420, 1500, 1150, 1200).icon, "▲");
  assert.equal(directionMarker(800, 420, 1500, 1150, 1200).icon, "◀");
  assert.equal(directionMarker(3200, 1430, 1500, 1150, 1200).icon, "▶");
});

test("boots follow the painted residential surfaces before seasonal tinting", async () => {
  const { groundSampler } = await import("./footsteps.ts");
  const { default: sharp } = await import("sharp");
  const samples = [
    [
      [800, 432, "concrete"],
      [800, 455, "grass"],
      [800, 712, "concrete"],
      [703, 582, "grass"],
    ],
    [
      [1040, 608, "wood"],
      [1030, 390, "grass"],
    ],
    [
      [800, 375, "concrete"],
      [950, 533, "grass"],
    ],
    [
      [803, 631, "concrete"],
      [465, 545, "grass"],
      [673, 652, "grass"],
      [700, 680, "gravel"],
    ],
    [
      [800, 562, "concrete"],
      [751, 694, "concrete"],
      [700, 570, "grass"],
      [310, 490, "gravel"],
      [310, 508, "concrete"],
      [310, 531, "grass"],
    ],
  ];
  for (const [index, points] of samples.entries()) {
    const file = index ? "yard" + index : "driveway";
    const data = await sharp("public/assets/tiles/" + file + ".png")
      .resize(1600, 900, { fit: "fill" })
      .ensureAlpha()
      .raw()
      .toBuffer();
    const ground = groundSampler(index, { data, width: 1600, height: 900 });
    for (const {
      at: [vx, vy],
    } of systems[index].boxes)
      for (let dx = -36; dx <= 36; dx += 3)
        for (let dy = -28; dy <= 18; dy += 2)
          assert.equal(ground(vx + dx, vy + dy), "grass", file + " valve box");
    data.fill(0);
    for (const [x, y, expected] of [
      [180, 486, "gravel"],
      [960, 756, "concrete"],
      ...points,
    ])
      assert.equal(ground(x, y), expected, file + " " + x + "," + y);
  }
});
test("commercial decks and sidewalks use world coordinates", async () => {
  const { groundSampler } = await import("./footsteps.ts");
  for (const [property, x, y] of [
    [5, 800, 650],
    [7, 1925, 1500],
    [9, 2000, 1880],
  ]) {
    const { width, height } = venueFor(34 + property - 5);
    const ground = groundSampler(property, {
      width,
      height,
      data: new Uint8ClampedArray(width * height * 4),
    });
    assert.equal(ground(x, y), "wood");
    assert.equal(ground(x, height - 140), "concrete");
    assert.equal(ground(x, y - 300), "grass");
  }
});
test("footsteps vary between contacts, decay to silence and leave mixing headroom", async () => {
  const { renderFootstep } = await import("./footsteps.ts");
  const rendered = new Set();
  for (const surface of ["grass", "wood", "concrete", "gravel"]) {
    for (let i = 0; i < 5; i++) {
      const samples = new Float32Array(4800);
      renderFootstep(samples, 24000, surface, i);
      assert.ok(samples.every((v) => Math.abs(v) < 0.26));
      assert.ok(samples.some((v) => Math.abs(v) > 0.035));
      assert.ok(Math.abs(samples.at(-1)) < 0.001);
      rendered.add(samples.slice(100, 120).join());
    }
  }
  assert.equal(rendered.size, 20);
});

test("commercial valve footprints stay inside their own lawn and clear of heads", () => {
  for (const plan of systems.slice(5)) {
    for (const {
      at: [x, y],
    } of plan.boxes) {
      const inside = (px, py) =>
        plan.edges.some((ring) => {
          let hits = 0;
          for (const [i, [a, b]] of ring.entries()) {
            const [c, d] = ring[(i + 1) % ring.length];
            if (b > py !== d > py && px < a + ((py - b) * (c - a)) / (d - b))
              hits++;
          }
          return hits % 2 === 1;
        });
      for (const dx of [-36, 36])
        for (const dy of [-28, 18])
          assert.ok(inside(x + dx, y + dy), [x, y].join(","));
      assert.ok(
        plan.heads.every((head) => Math.hypot(x - head.x, y - head.y) > 80),
      );
    }
  }
});
test("outer grass stations work with nine-station commercial saves", async () => {
  const { turfHead } = await import("./layout.ts");
  for (let k = 5; k < 10; k++) {
    const plan = systems[k],
      route = [34 + k - 5];
    const state = {
      ...active,
      route,
      call: 0,
      minute: 0,
      stage: 3,
      main: true,
      enabled: true,
      programs: {
        [k]: {
          start: 1,
          days: Array(7).fill(true),
          durations: Array(9).fill(1),
          season: 100,
        },
      },
    };
    const running = tick(state, 10);
    assert.equal(running.zone, 10);
    assert.equal(running.until, 25);
    assert.ok(flowing(running, 10));
    for (const [i, heads] of plan.zones.entries())
      for (const h of heads) {
        assert.equal(h.zone, i + 1);
        assert.ok(plan.heads.includes(h));
        const angle = h.start + h.arc / 2;
        assert.equal(
          plan.heads[
            turfHead(k, h.x + Math.cos(angle) * 3, h.y + Math.sin(angle) * 3)
          ],
          h,
        );
      }
  }
});
test("walking routes dodge trunks, stop outside them and recognize bushes", async () => {
  const { walkingGround, inBush } = await import("./trees.ts");
  const ground = walkingGround(
    [
      [800, 609, 240],
      [1060, 589, 220],
    ],
    1600,
    900,
  );
  const start = [560, 600];
  assert.equal(ground.open([800, 600]), false);
  assert.equal(ground.clear(start, [1300, 600]), false);
  for (const goal of [
    [1300, 600],
    [800, 600],
    [248, 485],
    [950, 358],
  ]) {
    const route = ground.route(start, goal);
    assert.ok(route.length);
    let p = start;
    for (const q of route) {
      assert.ok(ground.open(q) && ground.clear(p, q));
      p = q;
    }
    if (ground.open(goal)) assert.deepEqual(p, goal);
    else assert.ok(Math.hypot(p[0] - goal[0], p[1] - goal[1]) < 65);
  }
  assert.equal(inBush([[140, 700, 240, 825]], 190, 790), true);
  assert.equal(inBush([[140, 700, 240, 825]], 190, 830), false);
});
test("tree placement rejects shrub beds, paving and painted non-turf", async () => {
  const { trees } = await import("./trees.ts");
  const width = 4450,
    height = 2500,
    data = new Uint8ClampedArray(width * height * 4);
  const pixels = { width, height, data };
  assert.equal(trees(9, () => "grass", [], pixels).length, 0);
  for (let i = 1; i < data.length; i += 4) data[i] = 160;
  for (let k = 5; k < 10; k++) {
    assert.ok(trees(k, () => "grass", [], pixels).length >= 3);
    assert.equal(
      trees(k, () => "grass", [[0, 0, width, height]], pixels).length,
      0,
    );
    for (const surface of ["wood", "concrete", "gravel"])
      assert.equal(trees(k, () => surface, [], pixels).length, 0);
  }
});
test("planting checks the entire flower patch for hard surfaces and equipment", async () => {
  const { clearPlanting } = await import("./seasons.ts");
  for (const material of ["wood", "concrete", "gravel"]) {
    const ground = (x, y) => (x >= 414 && y >= 414 ? material : "grass");
    assert.equal(clearPlanting(ground, 0, 390, 390, 42), false);
    assert.equal(clearPlanting(ground, 0, 300, 300, 42), true);
  }
  for (const [index, plan] of systems.entries()) {
    const [x, y] = plan.valve;
    assert.equal(
      clearPlanting(() => "grass", index, x - 40, y - 40, 36),
      false,
    );
  }
});

const town = await import("./town.ts");
test("a suspended town visit returns to base without losing history or booking expired calls", async () => {
  const { resumeBusiness } = await import("./files.ts");
  const visit = town.townAction(town.visitTown(initial), "mail");
  const resumed = resumeBusiness({
    ...visit,
    town: { ...visit.town, minute: 120 },
  });
  assert.equal(resumed.town.place, "");
  assert.deepEqual(resumed.town.stories, ["mail"]);
  assert.equal(resumed.minute, 120);
  assert.deepEqual(resumed.route, initial.route.slice(1));
  assert.equal(resumeBusiness(resumed), resumed);
  assert.equal(
    resumeBusiness({ ...visit, town: { ...visit.town, minute: 790 } }).mode,
    "garage",
  );
});

test("both kinds of restock preserve concurrent crew receipts, wages, parts and fuel exactly once", () => {
  const start = {
    ...initial,
    mode: "work",
    cash: 100,
    shop: {
      ...initial.shop,
      runs: [
        {
          finish: 42,
          pay: 210,
          wages: 37.25,
          parts: 15,
          trips: 1,
          missed: false,
          stars: 5,
          settled: false,
        },
      ],
    },
  };
  for (const travel of [visitSupplier, visitGarage]) {
    const trip = travel(start);
    assert.equal(trip.cash, 241.75);
    assert.equal(trip.fuel, 16);
    assert.equal(net(trip), 141.75);
    assert.equal(tick(trip, 1).cash, trip.cash);
  }
});

test("scheduled and early loan payments reduce cash by the full payment but profit only by interest", () => {
  const start = newStory({ ...initial, cash: 20000, difficulty: "PVC" });
  const end = tomorrow({ ...start, day: 30 });
  assert.equal(end.profit, -125);
  assert.equal(end.cash, 20000 - statement(start).payment / 100);
  assert.equal(net(payOff({ ...start, day: 16 })), -62.5);
});

test("every active invoice pays more per repair on easier settings", () => {
  for (const [id, job] of jobs.entries()) {
    if (!job || !job.pay) continue;
    const each = ["PVC", "Galvanized", "Brass"].map((difficulty) => {
      const save = { ...initial, difficulty };
      return rate(save, id) / repairCount(save, id);
    });
    assert.ok(each[0] > each[1] && each[1] > each[2] && each[2] > 0, job.title);
  }
});
test("Springville is available on days off, after an early finish and at closing", () => {
  const free = town.visitTown(initial);
  assert.equal(free.mode, "schedule");
  assert.equal(free.missed, 0);
  assert.deepEqual(free.reviews, []);
  assert.equal(free.town.place, "home");
  assert.equal(tick(free, 240), free);
  assert.equal(town.goTo(free, "").mode, "schedule");
  const later = town.goTo({ ...free, town: { ...free.town, minute: 120 } }, "");
  assert.equal(later.minute, 120);
  assert.deepEqual(later.appointments, [270, 450, 630]);
  assert.deepEqual(later.route, initial.route.slice(1));
  assert.equal(book(later, [0]).minute, 120);
  assert.equal(book(later, [0]).mode, "incoming");
  const again = town.goTo(town.visitTown(later), "");
  assert.deepEqual(again.appointments, later.appointments);
  assert.equal(again.minute, 120);
  assert.equal(restore(town.visitTown(later)).town.place, "home");
  assert.equal(
    town.goTo({ ...free, town: { ...free.town, minute: 726 } }, "").mode,
    "garage",
  );

  const onRoute = travel(book(initial, [0]));
  assert.equal(town.visitTown(onRoute), onRoute);
  for (const minute of [198, 720]) {
    const closed = finish({ ...onRoute, done: true, minute });
    const evening = town.visitTown(closed);
    assert.equal(evening.minute, minute);
    assert.deepEqual(town.goTo(evening, ""), closed);
  }
  assert.equal(restore({ day: 6 }).town.place, "");
});

test("Judy's meal is a personal purchase once a day, and town discoveries persist", () => {
  const home = town.visitTown(initial);
  const dinner = town.goTo(town.townAction(home, "mail"), "diner");
  const poor = { ...dinner, cash: 1 };
  assert.equal(town.eat(poor), poor);
  const served = town.eat(town.townAction(dinner, "judy"));
  assert.equal(served.cash, home.cash - 8);
  assert.equal(net(served), net(home));
  assert.equal(town.eat(served), served);
  const loaded = restore(JSON.parse(JSON.stringify(served)));
  assert.deepEqual(loaded.town, served.town);
  const next = tomorrow(town.goTo(loaded, ""));
  assert.equal(next.town.place, "");
  assert.deepEqual(next.town.met, ["judy"]);
  assert.deepEqual(next.town.stories, ["mail"]);
  const nextMeal = town.eat(town.goTo(town.visitTown(next), "diner"));
  assert.equal(nextMeal.cash, served.cash - 8);
});

test("restoring the west bed takes three separate watering days", () => {
  let s = initial;
  for (let day = 1; day <= town.bloomDays; day++) {
    const garden = town.goTo(town.visitTown(s), "garden");
    assert.equal(town.townAction(garden, "bed"), garden);
    const can = town.townAction(garden, "pump");
    assert.ok(can.town.fullCan);
    const wet = town.townAction(
      restore(JSON.parse(JSON.stringify(can))),
      "bed",
    );
    assert.equal(wet.town.watered, day);
    assert.equal(wet.town.fullCan, false);
    assert.equal(town.townAction(wet, "pump"), wet);
    s = tomorrow(town.goTo(wet, ""));
  }
  const garden = town.goTo(town.visitTown(s), "garden");
  assert.equal(town.townAction(garden, "pump"), garden);
});

test("interiors open through their own door, persist stories and return to the street", () => {
  for (const [place, street, door] of [
    ["archives", "square", "enterArchives"],
    ["glasshouse", "garden", "enterGlasshouse"],
  ]) {
    const outside = town.goTo(town.visitTown(initial), street);
    let s = restore(town.townAction(outside, door));
    assert.equal(s.town.place, place);
    for (const stop of town.districts[place].stops.filter((p) => !p.to)) {
      s = town.townAction(town.townAction(s, stop.id), stop.id);
    }
    assert.equal(restore(s).town.stories.length, 3);
    assert.equal(town.townAction(s, "south").town.place, street);
  }
});
test("every Springville gate is reciprocal and every stop has an unobstructed approach", () => {
  for (const [place, area] of Object.entries(town.districts)) {
    for (const stop of area.stops) {
      if (stop.to) {
        const dest = town.districts[stop.to];
        const back = dest.stops.find((p) => p.to === place);
        assert.ok(back);
        assert.ok(town.openGround(stop.to, town.landing(stop.to, place)));
        if (area.inside || dest.inside) {
          assert.equal(area.inside ? stop.exit : back.exit, "south");
          assert.ok((area.inside ? back : stop).stand);
        } else
          assert.equal(
            back.exit,
            { north: "south", south: "north", east: "west", west: "east" }[
              stop.exit
            ],
          );
      }
      const end = town.approach(stop);
      assert.ok(town.openGround(place, end), stop.name);
      for (const start of [
        town.landing(place),
        ...area.stops.map(town.approach),
      ]) {
        const path = town.pathTo(place, start, end);
        assert.deepEqual(path.at(-1), end, place + " " + stop.name);
        let [x, y] = start;
        for (const [a, b] of path) {
          const n = Math.ceil(Math.hypot(a - x, b - y));
          for (let i = 1; i <= n; i++) {
            assert.ok(
              town.openGround(place, [
                x + ((a - x) * i) / n,
                y + ((b - y) * i) / n,
              ]),
              place + " " + stop.name + " via " + start,
            );
          }
          x = a;
          y = b;
        }
      }
    }
  }
});
test("each neighbor walks on open paths, has a unique front door and goes home", () => {
  const homes = Object.values(town.districts).flatMap((d) =>
    d.stops.filter((p) => p.owner),
  );
  const morning = town.whereabouts(0);
  assert.equal(morning.length, 6);
  assert.equal(homes.length, morning.length);
  const directions = new Map(morning.map((n) => [n.id, new Set()]));
  const routes = new Map(morning.map((n) => [n.id, new Set()]));
  for (let time = 0; time <= 945; time += 0.25) {
    for (const n of town.whereabouts(time)) {
      assert.ok(
        town.openGround(n.place, n.at),
        n.id + " at " + time + " " + n.place + " " + n.at,
      );
      if (n.walking) {
        routes.get(n.id).add(n.place);
        directions.get(n.id).add(n.vertical);
      }
      if (time === 945) {
        assert.equal(n.inside, "inside");
        assert.equal(n.place, n.street);
        assert.deepEqual(n.at, homes.find((h) => h.owner === n.id).stand);
        assert.ok(routes.get(n.id).size >= 2);
        assert.deepEqual(directions.get(n.id), new Set([-1, 0, 1]), n.name);
      }
    }
  }
  assert.equal(
    town.whereabouts(0).find((n) => n.id === "judy").inside,
    "counter",
  );
  assert.equal(
    town.whereabouts(300).find((n) => n.id === "judy").place,
    "square",
  );
  const base = town.visitTown(initial);
  const late = restore({
    ...base,
    town: { ...base.town, minute: 915, place: "willow" },
  });
  assert.equal(late.town.place, "willow");
  assert.equal(town.townAction(late, "peterson").town.met[0], "peterson");
  assert.equal(town.townAction(late, "chen"), late);
  assert.equal(tomorrow(town.goTo(late, "")).town.minute, 0);
});
test("pre-character-update saves retain all progress through the first autosave", async () => {
  const { slots, library, writeGame } = await import("./files.ts");
  const profile = { ...initial.profile, name: "Lee", company: "Valley", style: 2, beard: 1 };
  delete profile.female;
  const previous = {
    ...initial, profile, day: 42, minute: 173, cash: 12530, revenue: 38600,
    mode: "work", greeted: true, route: [1, 0, 3], call: 1, stage: 2,
    work: { step: 2, values: { depth: 3 } }, learnedRepairs: [1, 3],
    completedJobs: 58, reviews: [5, 5, 3, 5], rep: 90,
    inventory: initial.inventory.map((n, i) => i === 4 ? 6 : n),
    loan: { ...initial.loan, original: 1000000, principal: 920000, dueDay: 60 },
    shop: { ...initial.shop, tier: 1, rentDay: 55 }, due: [55, 64, 0, 0, 0, 0],
  };
  const data = new Map(slots.map((key, i) => [key, JSON.stringify({ ...previous, cash: previous.cash + i })]));
  const storage = {
    getItem: (k) => data.get(k) ?? null,
    setItem: (k, v) => data.set(k, v),
  };
  for (const [slot, key] of slots.entries()) {
    const before = new Map(data);
    const expected = JSON.parse(before.get(key));
    expected.profile.female = false;
    const loaded = library(storage).games[slot];
    assert.deepEqual(data, before);
    assert.deepEqual(loaded, expected);
    writeGame(storage, slot, loaded);
    assert.deepEqual(library(storage).games[slot], expected);
    for (const other of slots) {
      if (other !== key) assert.equal(data.get(other), before.get(other));
    }
  }
});

test("title menu isolates new games, respects mute and preserves the original file", async () => {
  const { slots, library, writeGame, storeOptions } = await import(
    "./files.ts"
  );
  const data = new Map([[slots[0], JSON.stringify({ ...initial, day: 9 })]]);
  const storage = {
    getItem: (k) => data.get(k) ?? null,
    setItem: (k, v) => data.set(k, v),
  };
  assert.equal(library(storage).latest, 0);
  const story = newStory();
  writeGame(storage, 1, story);
  storeOptions(storage, { ...story, music: 0, effects: 0 });
  const files = library(storage);
  assert.equal(files.options.music, 0);
  assert.equal(files.options.effects, 0);
  assert.equal(files.latest, 1);
  assert.equal(files.games[1].chapter, "company");
  assert.equal(files.games[0].day, 9);
  assert.equal(files.games[2], null);
  data.set(slots[2], "broken");
  assert.equal(library(storage).games[2], "damaged");
  assert.equal(library(storage).games[0].day, 9);
});

test("morning stock costs only the parts and leaves all dispatch choices and travel untouched", () => {
  const morning = { ...initial, cash: 500 };
  const s = buy(morning, 4);
  assert.equal(s.cash, morning.cash - goods[4].price);
  assert.equal(s.inventory[4], morning.inventory[4] + 1);
  assert.equal(s.spent, goods[4].price);
  for (const key of [
    "minute",
    "mode",
    "trips",
    "fuel",
    "call",
    "route",
    "appointments",
    "rep",
    "shop",
    "reviews",
    "missed",
  ])
    assert.deepEqual(s[key], morning[key]);
  assert.deepEqual(tick(s, 90), s);
  assert.equal(restore(s).inventory[4], s.inventory[4]);
  const onSite = travel(book(s, [0, 1]));
  assert.equal(onSite.minute, 0);
  assert.equal(buy(onSite, 4), onSite);
  assert.equal(visitSupplier(onSite).minute, 60);
  assert.equal(visitSupplier(onSite).cash, s.cash - 8);
  const empty = { ...morning, route: [], appointments: [] };
  assert.equal(buy(empty, 4).cash, s.cash);
  const closed = { ...morning, mode: "garage" };
  assert.equal(buy(closed, 4), closed);
});
test("the clock drives the window, shadows, sunset and weather together", async () => {
  const { sunlight } = await import("./sunlight.ts");
  const am = sunlight(1, 0),
    noon = sunlight(1, 285),
    pm = sunlight(1, 540),
    night = sunlight(1, 720);
  assert.ok(am.sunX < noon.sunX && noon.sunX < pm.sunX);
  assert.ok(noon.sunY < am.sunY && noon.sunY < pm.sunY);
  assert.ok(am.shadowX > 0 && pm.shadowX < 0);
  assert.ok(Math.abs(noon.shadowX) < 0.1 && noon.shadowY < am.shadowY);
  assert.ok(noon.shade < am.shade && pm.shade < night.shade);
  assert.equal(night.strength, 0);
  assert.equal(night.windowLight, 0);
  assert.equal(sunlight(3, 300).direct, 0);
  assert.ok(sunlight(45, 300).sunset > sunlight(105, 300).sunset);
});

test("all field book links enter the requested repair with supplies", () => {
  const ids = repairs.flatMap((ops, i) => ops?.length ? [String(i + 1).padStart(2, "0")] : []);
  assert.equal(ids.length, 33);
  for (const code of [...ids, "02-rotor", "03-rotor", "40"]) {
    for (const difficulty of Object.keys(levels)) {
      const s = practiceRepair(code, difficulty);
      assert.equal(s.mode, "work", code);
      assert.equal(repairKind(s), parseInt(code) - 1, code + difficulty);
      assert.equal(s.difficulty, difficulty);
      assert.ok(s.greeted && s.located);
      if (code === "40") {
        assert.ok(blowout(s, "connect").work.values.connected);
        continue;
      }
      assert.equal(interlock(s, operation(s)), "", code);
      if (["02", "03"].includes(code.slice(0, 2)))
        assert.equal(isRotor(s), code.endsWith("-rotor"), code);
      assert.equal(solve(s).stage, 3, code + difficulty);
    }
  }
  for (const code of ["00", "08", "35", "41", "12-rotor", "2", "crew"])
    assert.equal(practiceRepair(code), null);
});
test("late pointer delivery scores the visible wire depth, lift and falling stem", () => {
  const wire = bench(6), hold = ms => releaseRepair(wire, [[220, 110]], 1000, 1000 + ms, 2100);
  for (const ms of [620, 680, 740]) assert.ok(hold(ms).complete);
  assert.equal(hold(619).complete, false);
  assert.equal(hold(741).v.nicks, 1);
  const head = bench(2, 1), pull = [[300, 182], [300, 25]];
  assert.ok(releaseRepair(head, pull, 1000, 4599, 5100).v.dirty);
  assert.ok(!releaseRepair(head, pull, 1000, 4600, 5100).v.dirty);
  const stem = bench(8, 0, { raised: 1000 }), fit = [[485, 118], [300, 226]];
  assert.ok(releaseRepair(stem, fit, 2800, 3500, 4100).complete);
  assert.ok(!releaseRepair(stem, fit, 2800, 3900, 4100).complete);
});
test("grit clears across the rim with an off-center grab and a sampled stroke", () => {
  const valve = bench(4, 1);
  for (const [dx, dy] of [[0, 0], [-19, 9], [8, -13]]) {
    const path = Array.from({ length: 16 }, (_, n) => [grit[0] + dx + n * 4, grit[1] + dy]);
    assert.ok(trace(valve, path).complete);
  }
  assert.ok(!trace(valve, [grit, [312, 234], [195, 235]]).complete);
  assert.ok(!trace(valve, [grit, [365, 233]]).complete);
  let close = bench(4, 2);
  for (const i of [0, 2, 1, 3]) {
    const [x, y] = bolts[i];
    const r = trace(close, [[x, y - 24]]);
    close = commit(close, r.v, r.complete);
  }
  assert.equal(close.stage, 3);
});
test("each wire has its own narrower release window on harder modes", () => {
  for (const [difficulty, half] of [["PVC", 60], ["Galvanized", 50], ["Brass", 40]]) {
    for (const [step, middle] of [[0, 680], [1, 530]]) {
      const s = { ...bench(6, step), difficulty };
      for (const delta of [-half - 1, -half, 0, half, half + 1]) {
        const r = trace(s, [[220, 110]], middle + delta);
        assert.equal(r.complete, Math.abs(delta) <= half);
      }
    }
  }
});
test("a diagonal stem lift stays up even if the pointer slips back on release", () => {
  const s = bench(8);
  for (const x of [25, 300, 574]) {
    const lift = trace(s, [[294, 241], [x, 172], [x, 219]], 600, 1234);
    assert.equal(lift.v.raised, 1234);
  }
  assert.ok(!trace(s, [[300, 238], [450, 238]]).v.raised);
});
test("an isolated filter can be removed, cleaned and refitted with the timer still running", () => {
  for (const step of [1, 2, 3]) {
    const s = { ...bench(9, step), main: false, enabled: true, zone: 1 };
    assert.equal(interlock(s, operation(s)), "");
    assert.equal(interlock({ ...s, zone: 0, bleeds: [1] }, operation(s)), "");
    assert.ok(interlock({ ...s, main: true }, operation(s)));
    assert.equal(commit(s, {}, true).work.step, step + 1);
  }
});

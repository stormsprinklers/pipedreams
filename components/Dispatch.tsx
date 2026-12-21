import { GarageWindow, Sky } from "./Weather";
import { Actor, Badge, Plaque, GarageEntrance } from "./Identity";
import { statement, dollars, type Profile } from "@/game/calls";
import { activeUnit, managed, renting, roster } from "@/game/crew";
import { Depot, Fleet, Staff, Leases, ShiftBoard, CrewReport } from "./Team";
import { Motor, Car } from "./Motion";
import { Difficulty } from "./Difficulty";
import { VolumeControls } from "./AudioScene";
import { PartIcon } from "./PartIcon";
import { Customer, ScrollRail } from "./Field";
import { sunlight } from "@/game/sunlight";
import { useMemo, useState } from "react";

import {
  vehicles,
  book,
  qualified,
  rate,
  net,
  train,
  service,
  dueNow,
  bill,
  certificate,
  reputationStars,
  ratingLabel,
  reviewsToCommercial,
  tasksFor,
  repairCount,
  workOrder,
  travel,
  finish,
  missing,
  driveMinutes,
  closing,
} from "@/game/calls";
import {
  clock,
  goods,
  jobs,
  load,
  capacity,
  requirements,
  shift,
  tomorrow,
  calendar,
  nextOpening,
  winterization,
  type Save,
} from "@/game/calls";

type Props = { save: Save; update: (s: Save) => void };
export function Stock({ save, update }: Props) {
  return (
    <>
      <h2>
        Truck {load(save.inventory)}/{capacity(save)} slots used
      </h2>
      {goods.map(
        (g, i) =>
          !certificate(i) && (
            <div className="cargo" key={g.name}>
              <span>
                <PartIcon name={g.icon} />
                {g.name}
                <small className="counts">
                  {save.shop.tier ? "Warehouse" : "Garage"} ×{save.shelf[i]}
                </small>
              </span>
              <button
                aria-label={"Unload " + g.name}
                disabled={!save.inventory[i]}
                onClick={() => update(shift(save, i, -1))}
              >
                −
              </button>
              <b>Truck ×{save.inventory[i]}</b>
              <button
                aria-label={"Load " + g.name}
                disabled={
                  !save.shelf[i] || load(save.inventory) >= capacity(save)
                }
                onClick={() => update(shift(save, i, 1))}
              >
                +
              </button>
            </div>
          ),
      )}
      <small>
        − stores one at your base. + loads one. Your basic kit and training use
        no slots.
      </small>
    </>
  );
}

export function Schedule({ save }: { save: Save }) {
  return (
    <>
      {save.route.map((id, n) => {
        const req = requirements(id).flatMap((v, i) =>
          v ? [goods[i].name + (v > 1 ? " ×" + v : "")] : [],
        );
        return (
          <div className="booking" key={n}>
            <span>{clock(save.appointments[n])}</span>
            <div>
              <b>{jobs[id].title}</b> · {jobs[id].client}
              <small>{req.join(", ") || "Basic kit"}</small>
            </div>
            <strong>
              {n < save.call || (n === save.call && save.done)
                ? "✓"
                : save.results[n] || "$" + rate(save, id)}
            </strong>
          </div>
        );
      })}
    </>
  );
}

export function GarageStop({ save: s, update }: Props) {
  const next = s.route[s.call + 1],
    needed = missing(s);
  return (
    <section className="dispatch">
      <Base s={s} planning={false} />
      <article className="paper">
        <ScrollRail />
        <header>
          <h1>{s.shop.tier ? "Warehouse" : "Garage"}</h1>
          <b>
            {clock(s.minute)} · ${s.cash}
          </b>
        </header>
        {!s.done && needed >= 0 && (
          <p>Missing on truck · {goods[needed].name}</p>
        )}
        <button className="primary" onClick={() => update(travel(s))}>
          {!s.done
            ? "Drive back to " + jobs[s.route[s.call]].client
            : next === undefined || s.minute + driveMinutes >= closing
              ? "Finish day at base"
              : "Drive to " + jobs[next].client + " · " + driveMinutes + " min"}
        </button>
        <details>
          <summary>Check route</summary>
          <Schedule save={s} />
        </details>
        <Stock save={s} update={update} />
        {(!s.done || next !== undefined) && (
          <details>
            <summary>End day early</summary>
            <p>Unfinished accepted calls may receive poor reviews.</p>
            <button onClick={() => update(finish(s, Math.random() < 0.35))}>
              Confirm end of day
            </button>
          </details>
        )}
      </article>
    </section>
  );
}
// Authored three-quarter views. Anchor the nearest tire at the floor,
// compensating for transparent padding without stretching the illustration.
const parked = [
  null,
  { art: "hatch", width: 39, tire: 912, w: 1583, h: 994, tech: 39 },
  { art: "utility", width: 50, tire: 927, w: 1583, h: 994, tech: 37 },
  { art: "van", width: 51, tire: 963, w: 1583, h: 994, tech: 38 },
  { art: "countach", width: 42, tire: 814, w: 1774, h: 887, tech: 39 },
  { art: "wagon", width: 49, tire: 877, w: 1774, h: 887, tech: 36 },
];
function ParkedVehicle({
  id,
  stopped = false,
  outside = false,
}: {
  id: number;
  outside?: boolean;
  stopped?: boolean;
}) {
  const frame = parked[id];
  if (outside) {
    const width = frame ? frame.width * 0.32 : 16;
    const art = frame ? "bay-" + frame.art : "pickup-glass";
    return (
      <div
        className="dawnCar"
        style={{
          width: width + "%",
          aspectRatio: frame ? frame.w + "/" + frame.h : "1.5",
          backgroundImage: "url(/assets/tiles/" + art + ".png)",
          translate:
            "0 " +
            (frame ? ((frame.h - frame.tire) / frame.h) * 100 : 10) +
            "%",
        }}
      />
    );
  }
  if (!frame)
    return (
      <Motor
        id={0}
        parked={stopped}
        art="pickup-glass"
        label={vehicles[0].name}
        className="rustyRide"
      />
    );
  const width = frame.width;
  return (
    <>
      <div className="parkingShadow" style={{ width: width + "%" }} />
      <Motor
        id={id}
        parked={stopped}
        art={"bay-" + frame.art}
        className="parkedCar"
        label={vehicles[id].name}
        style={{
          width: width + "%",
          aspectRatio: frame.w + "/" + frame.h,
          translate: "0 " + ((frame.h - frame.tire) / frame.h) * 100 + "%",
        }}
      />
    </>
  );
}

function Base({
  s,
  planning,
  startOnFloor,
}: {
  s: Save;
  planning: boolean;
  startOnFloor?: boolean;
}) {
  const stopped = Math.max(s.minute, s.town.minute) >= 600;
  if (!s.shop.tier)
    return (
      <Bay
        stopped={stopped}
        profile={s.profile}
        minute={Math.max(s.minute, s.town.minute)}
        day={s.day}
        id={s.vehicle}
        planning={planning}
      />
    );
  return (
    <Depot
      s={s}
      startOnFloor={startOnFloor}
      ride={(id) => <ParkedVehicle id={id} stopped={stopped} />}
    />
  );
}
export function Bay({
  minute = 0,
  stopped = false,
  profile,
  entering,
  id,
  planning,
  day,
}: {
  id: number;
  planning: boolean;
  day: number;
  minute?: number;
  profile: Profile;
  entering?: (walking: false) => void;
  stopped?: boolean;
}) {
  const light = useMemo(() => sunlight(day, minute), [day, minute]);
  const pose = planning ? 2 : [0, 1, 2, 1, 0, 2][id];
  const car = parked[id];
  // The side window stays to the left of the truck. Low sunlight throws
  // a long shadow across the concrete, high sunlight lands near the tires.
  const reach = 0.13 + 0.63 * (1 - light.altitude);
  const shadow = {
    transform: "matrix(1, 0, " + -reach + ", -0.16, 0, 0)",
    opacity: light.strength * 1.4,
  };

  return (
    <div aria-hidden="true" className={"garageScene" + (id ? " upgraded" : "")}>
      <div className="bayLamps" style={{ opacity: 1 - light.windowLight }} />
      <GarageWindow day={day} light={light} />
      <Plaque profile={profile} />
      <div
        className="garageFleet"
        data-model={id}
        style={{ filter: "brightness(" + light.shopLight + ")" }}
      >
        <div
          className="bayCast"
          style={{
            ...shadow,
            maskImage:
              "url(/assets/tiles/" +
              (car ? "bay-" + car.art : "pickup-glass") +
              ".png)",
            width: (car ? car.width : 42.5) + "%",
            left: (car ? 28 - car.width / 2 : 1.1) + "%",
            bottom: car ? "0%" : "19.3%",
            aspectRatio: car ? car.w + "/" + car.tire : "1536/950",
            maskSize:
              "100% " +
              (car ? (car.h / car.tire) * 100 : (1024 / 950) * 100) +
              "%",
          }}
        />
        {!entering && (
          <div
            className="bayCast"
            style={{
              ...shadow,
              maskImage: "url(/assets/tiles/bay-poses.png)",
              maskSize: "300% 100%",
              maskPosition: pose * 50 + "% 0",
              height: "48%",
              aspectRatio: "1/2",
              left: (car?.tech ?? 33) - 6.75 + "%",
              bottom: car ? "-4%" : "15.8%",
            }}
          />
        )}
        <ParkedVehicle id={id} stopped={stopped} />
        {entering ? (
          <GarageEntrance profile={profile} done={entering} />
        ) : (
          <div
            className="garageTech"
            style={{ left: (parked[id]?.tech ?? 33) + "%" }}
          >
            <Actor profile={profile} frame={pose} />
          </div>
        )}
      </div>
    </div>
  );
}
const tabs = [
  "Checklist",
  "Inventory",
  "Business card",
  "Settings",
  "Vehicles",
  "Training",
  "Mechanic",
  "Employees",
  "Warehouse",
  "Crew report",
];
const icons = [
  "M5 4h14v18H5z M9 2h6v4H9z M8 11l1 1 2-3M14 11h2M8 17l1 1 2-3M14 17h2",
  "M2 8h20v13H2zM8 8V4h8v4M2 13h20M10 12h4v4h-4z",
  "M2 5h20v15H2zM7 10h2v2H7zM5 17v-2h6v2M14 10h5M14 14h5",
  "M3 6h18M3 12h18M3 18h18M7 4h3v4H7zM15 10h3v4h-3zM6 16h3v4H6z",
  "M2 9h10v7h-2a3 3 0 1 1-6 0H2z M12 5h5l5 7v4h-1a3 3 0 1 1-6 0h-3z",
  "M2 8l10-5 10 5-10 5zM6 11v6l6 3 6-3v-6M22 8v9",
  "M21 5a6 6 0 0 1-7 8L6 21l-4-4 8-8a6 6 0 0 1 8-7l-5 5 3 3z",
  "M16 4a3.5 3.5 0 1 1 0 7 3.5 3.5 0 1 1 0-7ZM13 14q1-1 3-1 6 0 6 6v1h-9ZM8 3a4 4 0 1 1 0 8 4 4 0 1 1 0-8ZM2 21v-2a6 6 0 0 1 12 0v2Z",
  "M2 21V8l10-6 10 6v13zM6 21V10h12v11M6 14h12M6 18h12",
  "M3 21V4m0 17h19M7 17V9h3v8zM15 17V5h3v12z",
];
function Reputation({ save }: { save: Save }) {
  const points = save.rep;
  // Five stars corresponds to the existing maximum repair-rate bonus.
  const rating = reputationStars(points);
  const label =
    save.completedJobs < 10
      ? save.completedJobs + " of 10 jobs before your rating appears"
      : rating
        ? ratingLabel(points) +
          " out of 5 stars from " +
          save.reviews.length +
          " reviews"
        : "No reviews yet";
  const star =
    "M12 2 15 8.5 22 9.5 17 14.5 18.2 22 12 18.5 5.8 22 7 14.5 2 9.5 9 8.5Z";
  return (
    <span className="garageRating" role="img" aria-label={label} title={label}>
      <b>{rating ? ratingLabel(points) : "—"}</b>
      {[0, 1, 2, 3, 4].map((i) => (
        <svg key={i} viewBox="0 0 24 24" aria-hidden="true">
          <path d={star} fill="#e7d1a4" />
          <path
            d={star}
            fill="#ffb500"
            style={{
              clipPath: `inset(0 ${((2 + 20 * Math.min(1, Math.max(0, i + 1 - rating))) * 100) / 24}% 0 0)`,
            }}
          />
          <path
            d={star}
            fill="none"
            stroke="#935220"
            strokeWidth="1.6"
            strokeLinejoin="round"
          />
        </svg>
      ))}
    </span>
  );
}

const money = new Intl.NumberFormat("en-US", {
  style: "currency",
  currency: "USD",
  maximumFractionDigits: 0,
});
const marks = {
  finished: ["#a9d76c", "M3 3H21V21H3Z M6 12L10 16L18 8"],
  late: ["#ffc75b", "M8 2H16L22 8V16L16 22H8L2 16V8Z M12 6V12L16 14"],
  missed: ["#ef9678", "M3 3H21V21H3Z M8 8L16 16M16 8L8 16"],
  billed: [
    "#a9d76c",
    "M5 2H19V22L15 20L12 22L9 20L5 22Z M9 7H15M9 11H15M9 15H12",
  ],
  purchases: ["#f5b564", icons[1]],
  fuel: ["#e88d68", "M4 21V3H15V21M2 21H17M7 6H12V11H7ZM15 13H18V18H21V8L18 5"],
  today: ["#fff3bb", icons[0]],
  reviews: [
    "#ffca4a",
    "M12 2L15 9L22 10L17 15L18 22L12 18L6 22L7 15L2 10L9 9Z",
  ],
};
function Mark({ name }: { name: keyof typeof marks }) {
  const [fill, d] = marks[name];
  return (
    <svg aria-hidden="true" viewBox="0 0 24 24" className="bizMark">
      <path
        d={d}
        stroke="#532e21"
        strokeWidth="1.8"
        strokeLinejoin="round"
        strokeLinecap="round"
        fill={fill}
        fillRule="evenodd"
      />
    </svg>
  );
}
function BusinessCard({
  s,
  completed,
  vehiclesPage,
}: {
  s: Save;
  completed: number;
  vehiclesPage: () => void;
}) {
  const [reviews, selectReviews] = useState(false);
  const profit = net(s),
    lifetime = Math.round((s.profit + profit) * 100) / 100;
  const rated = s.completedJobs >= 10;
  const needed = reviewsToCommercial(s);
  const car = vehicles[s.vehicle];
  const counts = [5, 3, 1].map((n) => ({
    n,
    count: s.reviews.filter((r) => r === n).length,
  }));
  return (
    <div className="businessCard">
      <div className="bizIdentity">
        <span className="bizPortrait" aria-hidden="true">
          <Actor profile={s.profile} />
        </span>
        <div>
          <b className="bizName">
            <Badge profile={s.profile} />
            {s.profile.company}
          </b>
          <span>
            {s.profile.name} · {s.completedJobs}{" "}
            {s.completedJobs === 1 ? "job" : "jobs"} completed
          </span>
        </div>
        <div>
          <span>Lifetime profit</span>
          <b className={lifetime < 0 ? "loss" : ""}>{money.format(lifetime)}</b>
        </div>
      </div>
      <div role="group" aria-label="Business details" className="bizTabs">
        <button aria-pressed={!reviews} onClick={() => selectReviews(false)}>
          <Mark name="today" />
          Today
        </button>
        <button aria-pressed={reviews} onClick={() => selectReviews(true)}>
          <Mark name="reviews" />
          Reviews
        </button>
      </div>
      {reviews ? (
        <div className="bizReviews">
          <div className="bizLine">
            <b>Repair rate bonus</b>
            <b>+{Math.round(s.rep)}%</b>
          </div>
          {!rated ? (
            <div className="ratingProgress">
              <span>{s.completedJobs} / 10 jobs to unlock your rating</span>
              <progress
                value={s.completedJobs}
                max={10}
                aria-label="Jobs toward rating"
              />
            </div>
          ) : (
            <>
              <div>
                {s.reviews.length === 0
                  ? "Waiting for your first review"
                  : s.reviews.length +
                    (s.reviews.length === 1 ? " review" : " reviews")}
              </div>
              {counts.map(({ n, count }) => (
                <div className="bizReviewBar" key={n}>
                  <span>{n} ★</span>
                  <span>
                    <i
                      style={{
                        width:
                          (count / Math.max(1, s.reviews.length)) * 100 + "%",
                      }}
                    />
                  </span>
                  <strong>{count}</strong>
                </div>
              ))}
            </>
          )}
          {[3, 4].map((n) => (
            <div className="bizLine" key={n}>
              <span>
                {n} ★ · {n === 3 ? "Certified calls" : "Commercial calls"}
              </span>
              <strong>
                {reputationStars(s.rep) >= n ? "Unlocked" : "Locked"}
              </strong>
            </div>
          ))}
          {rated && needed > 0 && (
            <p>
              {needed} more 5★ {needed === 1 ? "review" : "reviews"} to reach 4.0
              if no lower reviews come in. Leave time for restocking between jobs.
            </p>
          )}
        </div>
      ) : (
        <>
          <div className="bizJobs">
            {(
              [
                [
                  "finished",
                  "Finished",
                  completed +
                    s.shop.runs.filter((r) => r.settled && !r.missed).length,
                ],
                [
                  "late",
                  "Late",
                  s.late +
                    s.shop.runs.filter((r) => r.settled && r.late && !r.missed)
                      .length,
                ],
                [
                  "missed",
                  "Missed",
                  s.missed +
                    s.shop.runs.filter((r) => r.settled && r.missed).length,
                ],
              ] as const
            ).map(([id, label, n]) => (
              <div key={id}>
                <Mark name={id} />
                <b>{n}</b>
                <span>{label}</span>
              </div>
            ))}
          </div>
          <div className="bizLedger">
            {(
              [
                ["billed", "Billed", s.earned],
                ["billed", "Vehicle sales", s.shop.sales],
                ["purchases", "Rent", -s.shop.rent],
                ["purchases", "Payroll", -s.shop.wages],
                [
                  "purchases",
                  "Purchases & service",
                  -(s.spent - s.shop.wages - s.shop.rent - s.interestPaid),
                ],
                ...(s.interestPaid
                  ? [["purchases", "Loan interest", -s.interestPaid] as const]
                  : []),
                ["fuel", "Fuel", -s.fuel],
              ] as const
            ).map(([id, label, n]) => (
              <div className="bizLine" key={label}>
                <Mark name={id} />
                <span>{label}</span>
                <strong className={n < 0 ? "loss" : ""}>
                  {money.format(n || 0)}
                </strong>
              </div>
            ))}
            <div className="bizLine bizTotal">
              <b>Today’s profit</b>
              <b className={profit < 0 ? "loss" : ""}>{money.format(profit)}</b>
            </div>
          </div>
        </>
      )}
      <button className="bizVehicle" onClick={vehiclesPage}>
        <Car id={s.vehicle} />
        <span>
          <b>{car.name}</b>
          <span>
            {dueNow(s)
              ? "Service due now"
              : "Service due · Day " + s.due[activeUnit(s)]}
          </span>
        </span>
        <span aria-hidden="true">›</span>
      </button>
    </div>
  );
}

export function Dispatch({
  startOnFloor,
  supplies,
  shopping,
  homeScreen,
  save: s,
  update,
  checklist,
  ledger,
}: Props & {
  supplies: () => void;
  shopping: boolean;
  startOnFloor?: boolean;
  checklist?: boolean;
  ledger: () => void;
  homeScreen: () => void;
}) {
  const end = s.mode === "garage",
    next = end ? tomorrow(s) : s;
  const today = calendar(s.day),
    quiet = !s.route.length,
    opening = quiet ? nextOpening(s) : next;
  const [wake, setWake] = useState<Save | null>(null);
  const [tab, show] = useState(
      !end && dueNow(s) ? 6 : !end && checklist ? 0 : -1,
    ),
    [picked, pick] = useState<number[]>([]);
  function sleepUntil(nextDay: Save) {
    if (nextDay.loan.bankrupt) update(nextDay);
    else setWake(nextDay);
  }
  const completed = s.training ? 0 : s.call + Number(s.done);
  const car = vehicles[s.vehicle];
  const morningStore = !end && (
    <button
      className="morningStore travelIcon"
      onClick={supplies}
      aria-label="Supply House"
      title="Stock up before dispatch"
    >
      <span aria-hidden="true" style={{ backgroundPosition: "50% center" }} />
      <div>
        Supply House<small>No gas or travel time</small>
      </div>
    </button>
  );
  const useTeam = !end && !quiet && roster(s).length > 0;
  const needs = s.shop.people.filter(
    (w) => w.unit < 0 || dueNow(s, w.unit) || (w.ask && !managed(s)),
  ).length;
  return (
    <section className="dispatch" inert={shopping} hidden={shopping}>
      <Base
        s={s}
        startOnFloor={startOnFloor}
        planning={tab === 0 || tab === 2}
      />
      <article className="paper" key={tab} inert={!!wake}>
        <ScrollRail />
        <header>
          {tab >= 0 && (
            <button aria-label="Back to garage" onClick={() => show(-1)}>
              ×
            </button>
          )}
          <h1>
            {tab < 0 ? (s.shop.tier ? renting(s).name : "Garage") : tabs[tab]}
          </h1>
          <Reputation save={s} />
        </header>
        <div className="garageBalance">
          <b>
            {today.season} {today.date} · Y{today.year}
          </b>
          <b className="garageCash">
            {s.cash.toLocaleString("en-US", {
              style: "currency",
              currency: "USD",
              maximumFractionDigits: 2,
            })}
          </b>
        </div>
        {(tab === -1 || tab === 2 || statement(s).warning) && (
          <button className="loanLink" onClick={ledger}>
            {statement(s).warning
              ? dollars(statement(s).payment) +
                " due " +
                (statement(s).remaining
                  ? "in " + statement(s).remaining + "d"
                  : "tonight")
              : "Company ledger"}
          </button>
        )}
        {(tab === -1 || tab === 0) && (
          <div className="forecast">
            <Sky day={s.day} />
            <span>
              {clock(Math.max(s.minute, s.town.minute))} · {today.weather}
              <small>Tomorrow · {calendar(s.day + 1).weather}</small>
            </span>
          </div>
        )}
        {tab === -1 && (
          <>
            {s.leftEarly && <Customer save={s} />}
            {!end && !!s.shop.notices.length && (
              <small className="staffNotice">
                {s.shop.notices.length > 2
                  ? s.shop.notices.length + " team updates · Check Employees"
                  : s.shop.notices.join(" ")}
              </small>
            )}
            {needs > 0 && (
              <button onClick={() => show(7)}>
                Employees · {needs} need attention
              </button>
            )}
            {!!s.shop.runs.length && (
              <button onClick={() => show(9)}>
                Crew report · {s.shop.runs.filter((r) => !r.missed).length}/
                {s.shop.runs.length} finished · {dollars(s.shop.wages * 100)}{" "}
                payroll
              </button>
            )}
            {end ? (
              <p>
                {s.training
                  ? s.training + " earned"
                  : completed +
                    " personal jobs finished · " +
                    s.missed +
                    " missed · Net $" +
                    net(s)}
              </p>
            ) : (
              <p>
                {quiet
                  ? "No field calls today. The shop is open for training and truck prep. "
                  : "Pick today’s calls on the checklist. "}
                {s.completedJobs < 10
                  ? s.completedJobs + "/10 jobs toward your first rating."
                  : !s.reviews.length
                    ? "Your rating will appear with your first review."
                    : s.rep >= 80
                      ? "Commercial calls unlocked."
                      : "Commercial calls unlock at 4★."}
              </p>
            )}
            {!end && <div className="morningTrips">{morningStore}</div>}
            <div className="garageGrid">
              {tabs.map(
                (label, i) =>
                  i !== 9 &&
                  (i !== 6 || (!end && dueNow(s))) && (
                    <button key={i} onClick={() => show(i)}>
                      <svg viewBox="0 0 24 24">
                        <path d={icons[i]} />
                      </svg>
                      {label}
                    </button>
                  ),
              )}
            </div>
            {!end && dueNow(s) && (
              <button onClick={() => show(6)}>
                Repair required · ${bill(s)}
              </button>
            )}
            {end && (
              <button className="primary" onClick={() => sleepUntil(next)}>
                Go to sleep until 8 AM
              </button>
            )}
          </>
        )}
        {tab === 0 && morningStore}
        {tab === 0 && useTeam && <ShiftBoard s={s} update={update} go={show} />}
        {tab === 0 && !useTeam && (
          <>
            <p>
              {end
                ? "Tomorrow’s offers · Choose after sleeping"
                : "Only accepted calls count. Late or missed appointments can lead to poor reviews. Work ends at 8 PM."}
            </p>
            {!next.route.length && <p>No field calls scheduled.</p>}
            {next.route.map((id, n) => {
              const j = jobs[id],
                training = requirements(id).findIndex(
                  (count, i) => certificate(i) && count > s.inventory[i],
                ),
                locked =
                  !qualified(next, id) ||
                  (!end && next.appointments[n] < s.minute);
              return (
                <button
                  className="offer"
                  key={n}
                  aria-pressed={picked.includes(n)}
                  disabled={locked || end}
                  onClick={() =>
                    pick(
                      picked.includes(n)
                        ? picked.filter((i) => i !== n)
                        : [...picked, n],
                    )
                  }
                >
                  <b>
                    {picked.includes(n) ? "☑" : "☐"}{" "}
                    {clock(next.appointments[n])} · {j.title} · $
                    {rate(next, id)}
                  </b>
                  {locked && (
                    <small>
                      {training >= 0
                        ? "Training required · " + goods[training].name
                        : next.appointments[n] < s.minute && !end
                          ? "Appointment has passed"
                          : "Higher reputation required"}
                    </small>
                  )}
                  {repairCount(next, id) > 1 && (
                    <small>
                      {workOrder(next, id)
                        .map((t) => t.title)
                        .join(" · ")}
                    </small>
                  )}
                  <small>
                    {tasksFor(id) && "Commercial · "}
                    {repairCount(next, id) > 1 &&
                      repairCount(next, id) + " repairs · "}
                    {j.client} ·{" "}
                    {requirements(id)
                      .flatMap((count, i) =>
                        count
                          ? [
                              goods[i].name +
                                " ×" +
                                count +
                                (count > s.inventory[i] ? " (missing)" : ""),
                            ]
                          : [],
                      )
                      .join(", ") ||
                      (id === winterization
                        ? "Compressor rental included"
                        : "Basic kit")}
                  </small>
                </button>
              );
            })}
            {!end &&
              !quiet &&
              (dueNow(s) ? (
                <button onClick={() => show(6)}>
                  Visit mechanic before leaving
                </button>
              ) : (
                <button
                  className="primary"
                  disabled={!picked.length}
                  onClick={() => update(book(s, picked))}
                >
                  Start route · {picked.length} accepted
                </button>
              ))}
          </>
        )}
        {!end && (tab === -1 || tab === 0) && (
          <>
            {quiet && (
              <button
                className="primary"
                onClick={() => {
                  sleepUntil(opening);
                }}
              >
                Skip to {calendar(opening.day).season}{" "}
                {calendar(opening.day).date} ·{" "}
                {opening.route.length ? "Next calls" : "Loan notice"}
              </button>
            )}
            <button onClick={() => sleepUntil(tomorrow(s))}>
              Take the day off · Sleep until 8 AM
            </button>
          </>
        )}
        {tab === 1 && (
          <>
            <p>
              <PartIcon name="shovel" />
              Shovel · <PartIcon name="toolbox" />
              Toolbox · <PartIcon name="key" />
              T-key
            </p>
            <Stock save={s} update={update} />
          </>
        )}
        {tab === 2 && (
          <BusinessCard
            s={s}
            completed={completed}
            vehiclesPage={() => show(4)}
          />
        )}
        {tab === 3 && (
          <>
            <Difficulty s={s} update={update} />
            <VolumeControls save={s} update={update} />
            <button onClick={homeScreen}>Main menu</button>
            <h2>Dialogue speed</h2>
            {["Relaxed", "Normal", "Fast", "Instant"].map((label, i) => (
              <button
                key={i}
                aria-pressed={s.speed === [60, 30, 13, 0][i]}
                onClick={() => update({ ...s, speed: [60, 30, 13, 0][i] })}
              >
                {label}
              </button>
            ))}
          </>
        )}
        {tab === 4 && <Fleet s={s} update={update} />}
        {tab === 7 && <Staff s={s} update={update} go={show} />}
        {tab === 8 && <Leases s={s} update={update} />}
        {tab === 9 && <CrewReport s={s} />}
        {tab === 5 && (
          <>
            <p>
              Each class takes a full workday. Enroll before accepting calls.
            </p>
            {goods.map(
              (g, i) =>
                certificate(i) && (
                  <div key={i} className="row">
                    <div>
                      <PartIcon name={g.icon} />
                      {g.name}
                      <small>{g.use}</small>
                    </div>
                    <button
                      disabled={train(s, i) === s}
                      onClick={() => update(train(s, i))}
                    >
                      {s.inventory[i] ? "Earned" : "$" + g.price}
                    </button>
                  </div>
                ),
            )}
          </>
        )}
        {tab === 6 && (
          <>
            <h2>Corner Auto · {car.name}</h2>
            <p>
              {
                [
                  "The alternator gave out.",
                  "You’ve got a leaking radiator.",
                  "The starter failed.",
                ][s.day % 3]
              }{" "}
              We’ll get you back on the road today.
            </p>
            {s.cash < bill(s) && (
              <p>
                We’ll put the balance on your account. Future jobs pay it down.
              </p>
            )}
            <button
              onClick={() => {
                update(service(s));
                show(-1);
              }}
            >
              Pay mechanic · ${bill(s)}
            </button>
          </>
        )}
      </article>
      {wake && (
        <div
          className="night"
          onAnimationEnd={(e) => {
            if (e.target === e.currentTarget) update(wake);
          }}
        >
          <div>
            <i />
            <div className="valley">
              <ParkedVehicle id={s.vehicle} outside />
            </div>
            <b>
              {calendar(wake.day).season} {calendar(wake.day).date} · 8 AM
            </b>
          </div>
        </div>
      )}
    </section>
  );
}

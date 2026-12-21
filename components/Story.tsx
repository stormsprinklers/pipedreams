import { useState, useEffect } from "react";
import { newStory, type Chapter, type Save, type Profile } from "@/game/calls";
import { levels } from "@/game/difficulty";
import { Actor, Badge, badges } from "./Identity";
import { Bay } from "./Dispatch";
import { cue } from "./AudioScene";
import { Packing } from "./Packing";
import { indoorArt } from "@/game/indoor";
import { Runway } from "./Runway";
import { Mail, Letter } from "./Mail";
import { Arena } from "./Arena";

type Props = { save: Save; update: (s: Save) => void };
const colors = [
  "#18616a",
  "#3264a0",
  "#863747",
  "#c85422",
  "#9a6711",
  "#28724c",
  "#414034",
  "#73498e",
  "#34253e",
  "#b43667",
];
const features = [
  ["skin", "Skin tone", ["Honey", "Light", "Tan", "Brown", "Deep"]],
  ["style", "Hairstyle", ["Tousled", "Side part", "Curls", "Spiked"]],
  ["hair", "Hair color", ["Chestnut", "Black", "Golden", "Silver"]],
  ["beard", "Facial hair", ["Beard", "Stubble", "Shaved"]],
  ["outfit", "Workwear", ["Denim", "Pine", "Brick", "Slate", "Gold", "Plum"]],
  ["eyes", "Eyes", ["Brown", "Blue", "Green", "Gray"]],
] as const;
const womenStyles = ["Ponytail", "Bob", "Curly bun", "Pixie"];
function Editor({ save: s, update }: Props) {
  const p = s.profile;
  const change = (patch: Partial<Profile>) =>
    update({ ...s, profile: { ...p, ...patch } });
  const next = (chapter: Chapter) => {
    cue("success");
    update({
      ...s,
      chapter,
      profile: { ...p, company: p.company.trim(), name: p.name.trim() },
    });
  };
  const company = s.chapter === "company";
  return (
    <div className="studio">
      <Bay day={1} id={0} profile={p} planning={false} />
      <section className="paper">
        <small>
          PIPE DREAMS　 /　 {company ? "01　BUSINESS" : "02　OWNER"}
        </small>
        {s.chapter === "legacy" ? (
          <>
            <h1>Welcome back</h1>
            <p>
              Keep your current day, equipment and cash. Play the new prologue
              to customize your business and take on the $
              {levels[s.difficulty].debt.toLocaleString("en-US")} family loan,
              or continue without the loan.
            </p>
            <button className="wood" onClick={() => update(newStory(s))}>
              Play the story
            </button>
            <button className="wood" onClick={() => next("ready")}>
              Continue existing game
            </button>
          </>
        ) : company ? (
          <>
            <h1>Name your company</h1>
            <label className="brandInput">
              <Badge profile={p} />
              <input
                aria-label="Company name"
                maxLength={23}
                value={p.company}
                onFocus={(e) => e.target.select()}
                onChange={(e) => change({ company: e.target.value })}
              />
            </label>
            <b>Brand color</b>
            <div className="brandGrid">
              {colors.map((color, i) => (
                <button
                  key={color}
                  style={{ backgroundColor: color }}
                  aria-pressed={color === p.color}
                  aria-label={
                    [
                      "Teal",
                      "Blue",
                      "Wine",
                      "Orange",
                      "Amber",
                      "Green",
                      "Olive",
                      "Violet",
                      "Ink",
                      "Pink",
                    ][i]
                  }
                  onClick={() => {
                    cue("click");
                    change({ color });
                  }}
                />
              ))}
            </div>
            <b>Company mark</b>
            <div className="brandGrid">
              {badges.map(([label], mark) => (
                <button
                  key={label}
                  aria-pressed={mark === p.mark}
                  aria-label={label}
                  title={label}
                  onClick={() => {
                    cue("click");
                    change({ mark });
                  }}
                >
                  <Badge profile={{ ...p, mark }} />
                </button>
              ))}
            </div>
            <button
              className="wood"
              disabled={!p.company.trim()}
              onClick={() => next("technician")}
            >
              Customize technician →
            </button>
          </>
        ) : (
          <>
            <h1>Meet the owner</h1>
            <label className="brandInput">
              Your name
              <input
                aria-label="Your name"
                maxLength={20}
                value={p.name}
                onFocus={(e) => e.target.select()}
                onChange={(e) => change({ name: e.target.value })}
              />
            </label>
            <div className="techBuilder">
              <div className="ownerPreview">
                <div className="headshot">
                  <Actor profile={p} frame={1} />
                </div>
                <div role="group" aria-label="Technician">
                  {[false, true].map((female) => (
                    <button
                      key={String(female)}
                      aria-pressed={female === p.female}
                      onClick={() => {
                        cue("click");
                        change({ female });
                      }}
                    >
                      {female ? "Female" : "Male"}
                    </button>
                  ))}
                </div>
              </div>
              <div>
                {features.map(([key, title, choices]) => {
                  if (key === "beard" && p.female) return null;
                  const labels =
                    key === "style" && p.female ? womenStyles : choices;
                  const cycle = (n: number) => {
                    cue("click");
                    change({
                      [key]: (p[key] + n + labels.length) % labels.length,
                    });
                  };
                  return (
                    <div className="customFeature" key={key}>
                      <small>{title}</small>
                      <div>
                        <button
                          aria-label={"Previous " + title}
                          onClick={() => cycle(-1)}
                        >
                          ‹
                        </button>
                        <span>{labels[p[key]]}</span>
                        <button
                          aria-label={"Next " + title}
                          onClick={() => cycle(1)}
                        >
                          ›
                        </button>
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
            <div className="storyActions">
              <button className="wood" onClick={() => next("company")}>
                Back
              </button>
              <button
                className="wood"
                disabled={!p.name.trim()}
                onClick={() => next("match")}
              >
                Start story →
              </button>
            </div>
          </>
        )}
      </section>
    </div>
  );
}
const dialogue = {
  mail: [
    "11:48 PM　 /　 At home",
    "Was that the mail slot? Who delivers a letter this late?",
    "Pick it up",
    "will",
  ],
  pack: [
    "The next morning",
    "One bag. A one-way ticket. And a whole lot to learn.",
    "Head to the airport",
    "airport",
  ],
  airport: [
    "Gate 7　 /　 Final call",
    "“Now boarding flight 304 to Springville.” That’s me. I hope that old pickup still starts.",
    "Board the plane",
    "flight",
  ],
  flight: [
    "Above Springville",
    "From up here I can see every lawn in town. Funny how many have a dry corner.",
    "Land in Springville",
    "keys",
  ],
  keys: [
    "The family garage",
    "There it is. Rust on every panel, a shovel in the bed and the customer book on the seat. Let’s see who needs a hand.",
    "Open the garage",
    "ready",
  ],
} as const;
function Prop({
  index,
  styleName = "",
}: {
  index: number;
  styleName?: string;
}) {
  return (
    <span
      aria-hidden="true"
      className={"filmProp " + styleName}
      style={{
        backgroundPosition:
          (index % 3) * 50 + "% " + Math.floor(index / 3) * 100 + "%",
      }}
    />
  );
}
function Caption({
  chapter,
  speed,
  advance,
}: {
  chapter: keyof typeof dialogue;
  speed: number;
  advance: (chapter: Chapter) => void;
}) {
  const [who, line, label, next] = dialogue[chapter];
  const [length, show] = useState(speed ? 0 : line.length);
  const complete = length >= line.length;
  useEffect(() => {
    if (complete) return;
    const start = performance.now();
    const timer = setInterval(() => {
      const count = Math.ceil(
        (performance.now() - start) / Math.max(5, speed * 0.65),
      );
      show(count);
      if (count >= line.length) clearInterval(timer);
    }, 26);
    return () => clearInterval(timer);
  }, [speed, line, complete]);
  return (
    <section className="paper storyWords" onClick={() => show(line.length)}>
      <small>{who}</small>
      <p aria-label={line}>
        {line.slice(0, length)}
        <span style={{ visibility: "hidden" }}>{line.slice(length)}</span>
      </p>
      <button
        className="wood"
        onClick={() => {
          if (length >= line.length) advance(next);
        }}
      >
        {length >= line.length ? label + " →" : "Show text"}
      </button>
    </section>
  );
}
export function Story({ save: s, update }: Props) {
  const [delivered, markDelivered] = useState(false);
  const [fetching, fetchLetter] = useState(false);
  const [lost, gameOver] = useState(false);
  const [score, scoreMatch] = useState<number | null>(null);
  const [packed, pack] = useState<number[]>([]);
  const [item, selectItem] = useState<number | null>(null);
  const [walk, enter] = useState(true);
  const p = s.profile,
    ch = s.chapter;
  const match = ch === "match",
    mail = ch === "mail";
  useEffect(() => {
    if (!match || score === null) return;
    const letter = setTimeout(() => update({ ...s, chapter: "mail" }), 2640);
    return () => {
      clearTimeout(letter);
    };
  }, [match, score, s, update]);
  useEffect(() => {
    if (ch === "airport" || ch === "flight") {
      const engine = cue("jet", ch === "airport" ? 1 : 0.76);
      return () => engine?.stop();
    }
  }, [ch]);
  useEffect(() => {
    if (ch === "flight") void indoorArt(p).catch(() => {});
  }, [ch, p]);
  if (ch === "company" || ch === "technician" || ch === "legacy")
    return <Editor save={s} update={update} />;
  if (ch === "ready") return null;
  function advance(chapter: Chapter) {
    cue(
      chapter === "ready" ? "success" : chapter === "keys" ? "knock" : "paper",
    );
    update({ ...s, chapter });
  }
  const movie =
    ch === "pack" ? 1 : ch === "airport" ? 2 : ch === "flight" ? 3 : 0;
  const reading = ch === "will" || ch === "inheritance" || ch === "promise";
  return (
    <div className={"film " + ch}>
      <div className="filmStage">
        {ch === "keys" ? (
          <Bay
            day={1}
            id={0}
            profile={p}
            planning={false}
            entering={walk ? enter : undefined}
          />
        ) : (
          <div
            key={movie}
            className={
              "room room" + movie + (match && score === null ? " zoomTV" : "")
            }
          >
            {movie === 0 && (
              <>
                <div className="tvScreen">
                  {(match || score !== null) && (
                    <Arena
                      finish={(tags, defeated) => {
                        gameOver(defeated);
                        scoreMatch(tags);
                      }}
                    />
                  )}
                  {(!match || score !== null) && (
                    <div className="scoreboard">
                      {lost ? "GAME OVER" : "ROUND OVER"}
                      <br />
                      {score !== null && score + " TAGS"}
                    </div>
                  )}
                </div>
                {match ? (
                  <div className="couch">
                    <Actor profile={p} kind="story" frame={0} />
                  </div>
                ) : (
                  <Mail
                    profile={p}
                    reading={reading}
                    fetching={fetching}
                    landed={() => markDelivered(true)}
                    read={() => advance("will")}
                  />
                )}
                {mail && delivered && !fetching && (
                  <button
                    className="letterTarget"
                    aria-label="Pick up the letter"
                    onClick={() => fetchLetter(true)}
                  />
                )}
              </>
            )}
            {ch === "pack" && (
              <Packing
                profile={p}
                packed={packed}
                item={item}
                finish={() => {
                  if (item === null) return;
                  pack([...packed, item]);
                  selectItem(null);
                }}
              />
            )}
            {ch === "airport" && (
              <>
                <Runway />
                <div className="waiting">
                  <Actor profile={p} kind="story" frame={4} />
                </div>
              </>
            )}
            {ch === "flight" && (
              <div className="windowSeat">
                <Actor profile={p} kind="story" frame={5} />
              </div>
            )}
          </div>
        )}
      </div>
      {reading ? (
        <Letter
          name={p.name}
          female={p.female}
          debt={s.loan.original}
          done={() => advance("pack")}
        />
      ) : mail && (!delivered || fetching) ? null : ch === "pack" &&
        packed.length < 3 ? (
        <section className="paper storyWords">
          <small>PACK FOR SPRINGVILLE　 {packed.length}/3</small>
          <p>What’s going in the bag?</p>
          <div className="packChoices">
            {["Shirts", "Boots", "Tools"].map((label, i) => (
              <button
                key={label}
                disabled={item !== null || packed.includes(i)}
                onClick={() => {
                  cue("paper");
                  selectItem(i);
                }}
              >
                <Prop index={i + 3} />
                {label}
              </button>
            ))}
          </div>
        </section>
      ) : (
        !match &&
        !(ch === "keys" && walk) && (
          <Caption
            key={ch}
            chapter={ch}
            speed={s.speed}
            advance={mail ? () => fetchLetter(true) : advance}
          />
        )
      )}
    </div>
  );
}

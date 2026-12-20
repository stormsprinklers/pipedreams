import { useCallback, useRef, useState } from "react";
import { useActor } from "./Motion";
import { doorPose } from "@/game/motion";
import {
  bloomDays,
  whereabouts,
  districts,
  eat,
  goTo,
  pancakeCost,
  places,
  type Stop,
  type Place,
} from "@/game/town";
import { townTime } from "@/game/village";
import { clock, type Save } from "@/game/calls";
import { cue } from "./AudioScene";
import { useSpeech } from "./Field";

export function Neighbor({ id }: { id: number }) {
  const ref = useRef<HTMLCanvasElement>(null);
  const commercial = id >= 8,
    col = commercial ? id - 8 : id % 4;
  const width = commercial ? 250 : 256,
    height = commercial ? 418 : 512;
  const cells = useCallback(
    (src: HTMLImageElement) => [
      {
        src,
        x: commercial ? [8, 249, 492, 753, 1004][col] : col * 256,
        y: 0,
        w: width,
        h: height,
        pose: doorPose(commercial, col, 0),
      },
    ],
    [col, commercial, width, height],
  );
  useActor(
    ref,
    commercial ? "clients" : "door" + Math.floor(id / 4),
    id,
    cells,
  );
  return (
    <canvas
      ref={ref}
      aria-hidden="true"
      className="townPerson"
      width={width}
      height={height}
    />
  );
}
type Talk = { hello: string; questions: [string, string][] };
const conversation: Record<string, Talk> = {
  peterson: {
    hello:
      "You’ve got your uncle’s keys! I’d recognize that brass ring anywhere. He kept a spare under my geranium for twenty years.",
    questions: [
      [
        "What was he like?",
        "He’d leave his muddy boots on the porch and fix a leaky tap while the kettle boiled. Never once let me pay him for that tap.",
      ],
      [
        "Where should I go?",
        "Look for the clock in Town Square. Ask Mr. Chen about the mill. And save eight dollars for Judy’s blueberry stack.",
      ],
    ],
  },
  chen: {
    hello:
      "Know the mill wheel in Town Square? My first job was pulling sticks out of it. I got a nickel for every bucket.",
    questions: [
      [
        "What did it power?",
        "First a flour mill, then a little generator. The library got electric lights before the mayor did. He took up reading that winter.",
      ],
      [
        "Where did the water go?",
        "Under our feet. A clay channel ran from the millpond right down to the glasshouse. There’s a plan of it in Town Hall.",
      ],
    ],
  },
  jo: {
    hello:
      "I’m drawing a map of all the places you can hear water in Springville. There used to be a lot more dots.",
    questions: [
      [
        "Any quiet spots?",
        "The old botanical garden. My choir sang under the dome as kids. One good high note used to shake drops right off the panes.",
      ],
      [
        "Can I help?",
        "Try the pump west of the glasshouse. If the handle still moves, take a can to that dry bed near the old iron cage.",
      ],
    ],
  },
  sam: {
    hello:
      "I met a friend for breakfast at Judy’s. He said he was two minutes away. Three coffees later, I was still waiting.",
    questions: [
      [
        "What’s good here?",
        "The blueberry pancakes. Judy sends the first one of the morning out to test the griddle. I’ve been volunteering for years.",
      ],
      [
        "Where’s the garden?",
        "South of Town Square. From Judy’s, take Orchard Way and head west past the apple trees.",
      ],
    ],
  },
  andres: {
    hello:
      "You can hear the glasshouse ticking in the sun these days. We used to have to shout over the water in there.",
    questions: [
      [
        "What happened?",
        "The old feed line failed under the square. By the time we found the plans, the last gardener had retired. That hand pump still draws from a well.",
      ],
      [
        "What can I do today?",
        "Fill the can by the pump on the left. Give the west bed one good soak on three different days. There are bulbs under all that straw.",
      ],
    ],
  },
  judy: {
    hello:
      "Grab a stool, honey. Your uncle used to sit right there. Said it was the only seat where he could keep an eye on his truck.",
    questions: [
      [
        "How did this place start?",
        "Grandma cooked breakfast for the night shift at the mill. When the mill closed, the crew brought their own stools and refused to stop coming.",
      ],
      [
        "Did my uncle eat here?",
        "Every Friday. He’d draw pipe layouts in syrup and then mop up the evidence with his last pancake. I miss that man.",
      ],
    ],
  },
};
const history: Record<string, [string, string]> = {
  mail: [
    "A postcard from 1968",
    "A faded photograph of a thousand orange blooms. On the back, in your uncle’s handwriting, “First day helping Dad with the garden sprinklers. Soaked my socks before breakfast.”",
  ],
  catalog: [
    "Drawer G / Garden",
    "The cards stop at 1912. Someone has slipped a seed packet in beside the last one. On the back, in your uncle's handwriting, it says 'West bed first. The rest can wait.'",
  ],
  register: [
    "A list of donors",
    "The same six families appear every spring. Most brought seeds or lumber. Beside your uncle's name, year after year, the clerk wrote 'Labor, no charge.'",
  ],
  journal: [
    "The last entry",
    "April 9. The fountain quit this morning. We carried cans from the hand pump until sunset. I promised the kids we'd have water for the flower show.",
  ],
  inlet: [
    "A tarnished tag",
    "The handwheel is stuck. A brass tag on the pipe reads 'Mill supply, 1887.' The same thin blue paint runs along the pipe and disappears under the square.",
  ],
  hall: [
    "The mill charter · 1887",
    "Springville began with a spring and a flour mill. In exchange for the water rights, the millers agreed to carry water under the square to a public garden. A thin blue line on the plan ends at the glasshouse.",
  ],
  glass: [
    "A brass plaque · 1912",
    "“Built by the people of Springville. Admission forever free.” Beside it hangs a sun-bleached ribbon from the last flower show. A ring of dried petals marks the old waterline.",
  ],
};
function Line({ text, speed }: { text: string; speed: number }) {
  const words = useSpeech(text, speed);
  const [skip, set] = useState(false);
  return (
    <p onClick={() => set(true)} aria-label={text}>
      {skip ? text : words}
    </p>
  );
}
type Props = {
  s: Save;
  update: (s: Save) => void;
  close: () => void;
  move: (p: Place) => void;
};
export function TownPanel({
  s,
  update,
  close,
  move,
  stop,
}: { stop: Stop | "map" } & Props) {
  const [reply, say] = useState("");
  const t = s.town;
  const street = (t.place && districts[t.place].inside) || t.place;
  const time = townTime(s);
  const people = whereabouts(time);
  const wait = [120, 240, 300, 420, 600, 720, 870, 930].find((m) => m > time);
  if (stop === "map")
    return (
      <div className="townShade" onClick={close}>
        <article
          className="paper townMap"
          role="dialog"
          aria-label="Springville town map"
          onClick={(e) => e.stopPropagation()}
        >
          <header>
            <h1>Springville · {clock(time)}</h1>
            <button onClick={close} aria-label="Close map">
              ×
            </button>
          </header>
          <div className="townAtlas">
            {places.map((p) => (
              <button
                key={p}
                className={"pin " + p}
                aria-current={street === p ? "location" : undefined}
                onClick={() => move(p)}
              >
                <b>{districts[p].name}</b>
                {p === street && <small>You’re here</small>}
                <em>
                  {people
                    .filter((n) => n.place === p)
                    .map(
                      (n) =>
                        n.name
                          .replace("Mrs. ", "")
                          .replace("Mr. ", "")
                          .split(" ")[0],
                    )
                    .join(" · ")}
                </em>
              </button>
            ))}
          </div>
          <footer>
            <span>{t.met.length}/6 neighbors</span>
            <span>
              {t.stories.length}/{Object.keys(history).length} stories
            </span>
            <span>
              {t.watered}/{bloomDays} waterings
            </span>
          </footer>
          <div className="mapButtons">
            {wait && (
              <button
                className="primary"
                onClick={() => {
                  cue("paper");
                  update({ ...s, town: { ...t, minute: wait } });
                }}
              >
                Wait until {clock(wait)}
              </button>
            )}
            <button onClick={() => update(goTo(s, ""))}>
              Return to {s.shop.tier ? "warehouse" : "garage"}
            </button>
          </div>
        </article>
      </div>
    );
  const { id } = stop;
  const diner = id === "judy" && stop.resident === undefined,
    talk = conversation[id],
    record = history[id];
  const fed = t.mealDay === s.day;
  let name = diner ? "Judy’s Pancakes" : (record?.[0] ?? stop.name);
  let message = talk?.hello ?? record?.[1] ?? "";
  if (id === "away") {
    const person = people.find((p) => p.id === stop.owner)!;
    const loc =
      person.inside === "counter"
        ? "behind the counter at Judy’s"
        : person.inside === "inside"
          ? "at home on " + districts[person.street].name
          : "out by " + districts[person.place].name;
    const back = person.day.find(([m, dest]) => m > time && dest === "counter");
    message =
      stop.name === "Enter diner"
        ? "The griddle is off. Judy is " +
          loc +
          ". " +
          (back
            ? "Lunch break ends around " + clock(back[0] + 15) + "."
            : "Open again tomorrow at 8 AM.")
        : "Nobody answers. " + person.name + " is " + loc + ".";
    if (stop.name === "Enter diner") name = "Judy’s Pancakes";
  }
  if (id === "judy" && !diner)
    message =
      "I finally took my apron out for a walk. If I smell like maple syrup, that’s just how it is now.";
  if (id === "board") {
    name = "Community notices";
    message =
      "Volunteers wanted at the botanical garden, south of the square. Andres has a hand pump and a few stubborn bulbs. Bring a little patience. Pancake supper at Judy’s, one block east.";
  }
  if (id === "pump" || id === "bed") {
    const bed = id === "bed";
    name = bed ? "West flower bed" : "Garden hand pump";
    message =
      t.watered >= bloomDays
        ? "The first flowers in years! Bees are already finding the west bed. The rest of the garden still needs work."
        : t.wateringDay === s.day
          ? "The soil is damp. Come back another day to give the bulbs another drink."
          : t.fullCan
            ? "You filled the watering can. Take it to the dry flower bed on the left, just below the path."
            : "Dry stems snap under your fingers. Try filling the watering can at the green pump in the upper left.";
    message += "  ·  " + t.watered + "/" + bloomDays + " waterings";
  }
  if (id === "andres" && t.watered >= bloomDays)
    message =
      "Look at those blooms! The garden’s got its first patch of color back. Let me show you where the fountain used to run.";
  if (diner && fed)
    message =
      "Clean plate! One more stack and you’ll need a bigger belt. Come back tomorrow, honey.";
  const resident = diner ? 8 : stop.resident;
  const line = reply || message;
  return (
    <div className={"townShade" + (diner ? " inDiner" : "")} onClick={close}>
      {diner && (
        <div className="counterArt">
          <div>
            <Neighbor id={8} />
          </div>
        </div>
      )}
      <article
        className={"paper townTalk" + (diner ? " cafeTalk" : "")}
        role="dialog"
        aria-label={name}
        onClick={(e) => e.stopPropagation()}
      >
        <header>
          <h1>{name}</h1>
          <button onClick={close} aria-label="Close conversation">
            ×
          </button>
        </header>
        <div className="townLine">
          {!diner && resident !== undefined && (
            <div className="neighborPortrait">
              <Neighbor id={resident} />
            </div>
          )}
          <Line key={line} text={line} speed={s.speed} />
        </div>
        {talk?.questions.map(([q, a]) => (
          <button
            key={q}
            onClick={() => {
              cue("happy", 0.88);
              say(a);
            }}
          >
            {q}
          </button>
        ))}
        {diner && !fed && (
          <button
            className="primary"
            disabled={s.cash < pancakeCost}
            onClick={() => {
              update(eat(s));
              cue("cash");
              say(
                "You finish a warm stack of blueberry pancakes. Judy slips an extra pat of butter onto the last one. “That’s how your uncle liked it.”",
              );
            }}
          >
            {s.cash < pancakeCost
              ? "Need $8 for pancakes"
              : "Eat blueberry pancakes · $8"}{" "}
            · Wallet ${s.cash}
          </button>
        )}
        {diner && fed && <small>Pancakes served · Wallet ${s.cash}</small>}
        <button onClick={close}>
          {diner ? "Back outside" : talk ? "See you around" : "Keep exploring"}
        </button>
      </article>
    </div>
  );
}

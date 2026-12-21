import { useEffect, useEffectEvent, useRef, useState } from "react";
import type { Profile } from "@/game/calls";
import { dress } from "@/game/appearance";
import { walkingSheet } from "@/game/yard";
import { cue } from "./AudioScene";
import { Actor } from "./Identity";

function picture(name: string) {
  const i = new Image();
  i.src = "/assets/tiles/" + name + ".png";
  return i;
}
const unit = (t: number) => Math.min(1, Math.max(t, 0));
export function Mail({
  profile,
  reading,
  fetching,
  landed,
  read,
}: {
  profile: Profile;
  reading: boolean;
  fetching: boolean;
  landed: () => void;
  read: () => void;
}) {
  const canvas = useRef<HTMLCanvasElement>(null);
  const finish = useEffectEvent(read);
  const arrived = useEffectEvent(landed);
  const [delivered, deliver] = useState(reading);
  const [stood, stand] = useState(reading);
  const stage = useEffectEvent(() => ({ fetching, reading }));
  useEffect(() => {
    const c = canvas.current!.getContext("2d")!;
    const fetch = picture("story-fetch"),
      open = picture("story-open"),
      walk = walkingSheet(2);
    const clean =
      !profile.female && profile.beard === 2
        ? picture("story-fetch-shaved")
        : null;
    let start = 0,
      reach = 0,
      frame = 0,
      beat = -1;
    let sheet: ReturnType<typeof dress>, walker: ReturnType<typeof dress>;
    function paint(now: number) {
      if (
        !fetch.complete ||
        !open.complete ||
        !fetch.naturalWidth ||
        !open.naturalWidth ||
        !walk.dataset.ready ||
        (clean && !clean.complete)
      ) {
        frame = requestAnimationFrame(paint);
        return;
      }
      if (!sheet) {
        sheet = dress(fetch, "fetch", profile, clean ?? undefined);
        walker = dress(walk, "walk", profile);
      }
      const { fetching, reading } = stage();
      if (!start) {
        start = performance.now();
        if (!reading) cue("paper");
      }
      const elapsed = Math.max(0, now - start);
      if (elapsed >= 1340 && fetching && !reach) reach = now;
      const t = reading ? 5000 : reach ? now - reach : 0;
      c.setTransform(2, 0, 0, 2, 0, 0);
      c.clearRect(0, 0, 836, 471);
      if (t < 1810) {
        // The door slot at (737,239) occludes the part still outside.
        const drop = unit((elapsed - 480) / 630),
          settle = unit((elapsed - 1110) / 230);
        c.save();
        c.beginPath();
        c.rect(0, 240, 836, 231);
        c.clip();
        c.translate(
          737 - drop * 31,
          226 + unit(elapsed / 480) * 26 + drop * drop * 117 + settle * 10,
        );
        c.rotate(0.15 * Math.sin(drop * 7) + 0.13 * settle);
        c.drawImage(open, 72, 142, 382, 245, -19, -12, 38, 24);
        c.restore();
      }
      if (elapsed > 1340 && beat < 0) {
        deliver(true);
        if (!reading) arrived();
        beat = 0;
        cue("paper", 0.78);
      }
      function seat(n: number) {
        const middle = [267, 768, 1267][n];
        c.drawImage(
          sheet,
          middle - 192,
          0,
          384,
          478,
          431 - 112.9,
          207,
          225.8,
          281,
        );
      }
      if (t > 0) {
        if (beat === 0) {
          stand(true);
          beat = 1;
          cue("wood");
        }
        if (t < 460) seat(t < 235 ? 1 : 2);
        else {
          if (t < 1810) {
            const u = unit((t - 460) / 1350);

            const step = Math.floor(u * 21);
            const h = 292 - u * 43;
            if (beat < 2 + Math.floor(step / 6)) {
              beat++;
              cue("wood", 0.86);
            }
            c.drawImage(
              walker,
              (step % 12) * 240,
              320,
              240,
              320,
              441 + 201 * u - h * 0.375,
              442 - u * 50 - h,
              h * 0.75,
              h,
            );
          } else {
            if (t < 2060)
              c.drawImage(sheet, 82, 563, 338, 446, 565, 155, 181, 239);
            else if (t < 2330)
              c.drawImage(sheet, 568, 575, 349, 432, 550, 165, 185, 229);
            else if (!reading)
              c.drawImage(sheet, 1130, 491, 252, 519, 581, 135, 126, 259.5);
          }
          seat(0);
        }
        if (t >= 2480 && !reading) {
          if (beat < 9) {
            cue("paper");
            beat = 9;
          }
          const zoom = unit((t - 2480) / 525),
            index = Math.floor(unit((t - 3005) / 840) * 5);
          const size = 39 + zoom * 323;
          c.drawImage(
            open,
            (index % 3) * 512,
            Math.floor(index / 3) * 512,
            512,
            512,
            672 - zoom * 256 - size / 2,
            246 - size / 2,
            size,
            size,
          );
          if (t >= 4050) {
            finish();
            frame = requestAnimationFrame(paint);
            return;
          }
        }
      }
      if (!reading) frame = requestAnimationFrame(paint);
    }
    frame = requestAnimationFrame(paint);
    return () => cancelAnimationFrame(frame);
  }, [profile]);
  return (
    <>
      {!stood && !reading && (
        <div className="couch">
          <Actor profile={profile} kind="story" frame={delivered ? 1 : 0} />
        </div>
      )}
      {reading && (
        <div className="reader">
          <Actor profile={profile} kind="story" frame={2} />
        </div>
      )}
      <canvas
        className="mailScene"
        aria-hidden="true"
        width={1672}
        height={942}
        ref={canvas}
      />
    </>
  );
}
export function Letter({
  name,
  female,
  debt,
  done,
}: {
  name: string;
  female: boolean;
  debt: number;
  done: () => void;
}) {
  const paper = useRef<HTMLDivElement>(null);
  const [paused, pause] = useState(false);
  useEffect(() => {
    if (paused) return;
    const el = paper.current!;
    const start = performance.now() + 1300,
      top = el.scrollTop;
    let frame = 0;
    function scroll(now: number) {
      if (now > start)
        el.scrollTop =
          top + ((now - start) * Math.max(15, el.clientHeight * 0.046)) / 1000;
      if (el.scrollTop + el.clientHeight < el.scrollHeight - 1)
        frame = requestAnimationFrame(scroll);
      else pause(true);
    }
    frame = requestAnimationFrame(scroll);
    return () => cancelAnimationFrame(frame);
  }, [paused]);
  return (
    <section className="willSheet" aria-label="The family letter">
      <div
        className="letterScroll"
        ref={paper}
        tabIndex={0}
        onWheel={() => pause(true)}
        onPointerDown={() => pause(true)}
        onKeyDown={() => pause(true)}
      >
        <div className="letterHead">Springville</div>
        <p>Dear {name},</p>
        <p>
          I wish I could tell you this in person. Your uncle died on Tuesday.
          What started as a routine case of chlamydia took a very bad turn.
        </p>
        <p>
          He left these papers with me last spring. I found your name on the
          envelope, in that crooked handwriting of his.
        </p>
        <p className="signed">Love, Grandpa</p>
        <hr />
        <h2>Last Will &amp; Testament</h2>
        <p>
          To my {female ? "niece" : "nephew"}, {name}, I leave my sprinkler
          business in Springville, together with the pickup, my tools, the
          customers in my green book and the outstanding loan of{" "}
          <strong>${(debt / 100).toLocaleString("en-US")}.</strong>
        </p>
        <p>
          Payments are due on the last day of each season for three years at 5%
          APR. Miss a payment and the bank takes the business.
        </p>
        <hr />
        <p>{name},</p>
        <p>
          The truck starts if you give the key a little wiggle. There’s a shovel
          in the bed and a spare house key under the blue flowerpot.
        </p>
        <p>
          I dreamed of making a million dollars fixing sprinklers. I never got
          there. Some mornings I was so busy chasing new work that I forgot who
          was waiting for me.
        </p>
        <p>
          Learn the trade. Pay down that loan. When you tell a neighbor you’ll
          be there at nine, be there at nine.
        </p>
        <p>Then do what I couldn’t. Make that million, kid.</p>
        <p className="signed">Your uncle</p>
      </div>
      <footer>
        <button
          className="wood"
          onClick={() => {
            const el = paper.current!;
            if (el.scrollTop + el.clientHeight >= el.scrollHeight - 1)
              el.scrollTop = 0;
            pause(!paused);
          }}
        >
          {paused ? "Read automatically" : "Pause scroll"}
        </button>
        <button className="wood" onClick={done}>
          I’ll take it on →
        </button>
      </footer>
    </section>
  );
}

import { Soundtrack, type Song } from "@/game/music";
import { useEffect, useRef } from "react";
import type { Save } from "@/game/calls";
import { renderFootstep, type Footing } from "@/game/footsteps";

const lengths = {
  paint: 0.16,
  tag: 0.23,
  paper: 0.53,
  jet: 5.5,
  dig: 0.38,
  cut: 0.18,
  flex: 0.095,
  stress: 0.134,
  snap: 0.82,
  release: 0.24,
  seat: 0.32,
  scrub: 0.28,
  ratchet: 0.17,
  knock: 0.34,
  hammer: 0.6,
  click: 0.07,
  success: 0.25,
  error: 0.2,
  cash: 0.53,
  probe: 0.18,
  happy: 0.41,
  annoyed: 0.71,
  angry: 0.46,
  arrive: 2.25,
  depart: 2.35,
  spray: 3,
};
type Cue = keyof typeof lengths;

const tau = Math.PI * 2;
const sin = (cycles: number) => Math.sin(cycles * tau);

// Render short mono effects on first use. Integrate the pitch for continuous
// engine revs and vowel glides, and filter noise for grass, soil and water.
function render(ctx: AudioContext, id: Cue) {
  const rate = 24000,
    d = lengths[id],
    b = ctx.createBuffer(1, Math.round(rate * d), rate),
    out = b.getChannelData(0);
  let phase = 0,
    low = 0,
    soft = 0;
  for (let i = 0; i < out.length; i++) {
    const t = i / rate,
      u = t / d,
      white = Math.random() * 2 - 1;
    low += (white - low) * 0.28;
    soft += (low - soft) * 0.07;
    const high = white - low;
    let v = 0;
    switch (id) {
      case "paint":
        v =
          (0.55 * sin(640 * t - 1730 * t * t) + 0.19 * low) * Math.exp(-20 * t);
        break;
      case "tag":
        v = (0.5 * sin(170 * t - 250 * t * t) + 0.5 * soft) * Math.exp(-11 * t);
        break;
      case "paper":
        v =
          (0.36 * low + 0.05 * high) *
          Math.sin(Math.PI * u) ** 2 *
          (0.65 + 0.35 * sin(6 * u));
        break;
      case "jet":
        phase += (76 + 35 * Math.sin(Math.PI * u)) / rate;
        v =
          (0.16 * sin(phase) +
            0.035 * sin(phase * 6) +
            soft * 1.55 +
            low * 0.24) *
          Math.sin(Math.PI * u);
        break;
      case "flex":
      case "stress": {
        const tight = id === "stress";
        phase += ((tight ? 385 : 162) + (tight ? 190 : 55) * u) / rate;
        v =
          (0.16 * sin(phase) + 0.07 * sin(phase * 2.03) + 0.13 * low) *
          Math.exp(-32 * t);
        if (tight) v += 0.13 * sin(phase * 1.34) * Math.exp(-18 * t);
        break;
      }
      case "release":
        phase += (300 - 220 * u) / rate;
        v = (0.17 * sin(phase) + 0.1 * low) * Math.exp(-11 * t);
        break;
      case "seat":
        v = (0.33 * sin(156 * t) + 0.27 * low) * Math.exp(-30 * t);
        if (t > 0.067)
          v +=
            (0.22 * sin(324 * t) + 0.18 * high) * Math.exp(-43 * (t - 0.067));
        break;
      case "snap": {
        // Stress creak, brittle double fracture, hollow PVC recoil and grit.
        const a = t - 0.085;
        if (a < 0)
          v =
            (0.16 * sin(t * (420 + 1550 * t)) + 0.22 * low) *
            Math.sin((Math.PI * t) / 0.085);
        else {
          v =
            (0.54 * white + 0.22 * sin(1870 * a) + 0.19 * sin(921 * a)) *
            Math.exp(-87 * a);
          const b = a - 0.031;
          if (b >= 0)
            v +=
              (0.37 * high + 0.27 * low) * Math.exp(-59 * b) +
              (0.31 * sin(190 * b) +
                0.18 * sin(382 * b) +
                0.11 * sin(725 * b)) *
                Math.exp(-19 * b);
          const r = a - 0.17;
          if (r > 0)
            v +=
              0.28 * low * Math.exp(-5 * r) +
              (0.32 * sin(116 * r) + 0.16 * soft) * Math.exp(-29 * r);
          for (const hit of [0.238, 0.293, 0.401, 0.476, 0.58]) {
            const h = a - hit;
            if (h > 0)
              v +=
                (high * 0.19 + 0.17 * sin(h * (1100 - hit * 1050))) *
                Math.exp(-75 * h - hit * 2);
          }
        }
        break;
      }
      case "dig":
        v =
          (0.4 * sin(98 * t) * Math.exp(-35 * t) +
            soft * 1.4 +
            low * 0.58 * (0.6 + 0.4 * sin(28 * t))) *
            Math.exp(-4 * t) +
          high * 0.16 * Math.exp(-38 * Math.abs(t - 0.24));
        break;
      case "cut":
      case "ratchet":
      case "click": {
        const age = id === "ratchet" ? t % 0.034 : id === "cut" ? t % 0.095 : t;
        v =
          (0.43 * white + 0.32 * sin(age * (id === "click" ? 580 : 1030))) *
          Math.exp(-age * 105);
        break;
      }
      case "scrub":
        v = (low + 0.14 * high) * (0.36 + 0.32 * sin(6 * t));
        break;
      case "hammer": {
        // Four progressively quieter pressure waves reflecting down the pipe.
        const hit = Math.min(3, Math.floor(t / 0.115));
        const r = t - hit * 0.115;
        v = Math.pow(0.79, hit) * (1 - Math.exp(-1600 * r)) * (
          0.84 * sin(82 * r + 0.38 * (1 - Math.exp(-115 * r))) * Math.exp(-35 * r) +
          (0.26 * sin(237 * r) + 0.14 * sin(459 * r)) * Math.exp(-44 * r) +
          1.2 * low * Math.exp(-115 * r));
        break;
      }
      case "knock": {
        const a = t % 0.175;
        v =
          (0.48 * sin(187 * a) + 0.29 * sin(352 * a) + low) * Math.exp(-a * 31);
        break;
      }
      case "spray":
        v =
          (high * 0.092 + low * 0.17 + soft * 0.15) *
          (0.75 + 0.15 * sin(4 * u) + 0.1 * sin(17 * u));
        break;
      case "depart":
      case "arrive": {
        const rev = id === "arrive" ? 1 - u : u;
        phase += (41 + 44 * rev + 1.7 * sin(7 * t) + 9 * sin(0.9 * rev)) / rate;
        v =
          (0.19 * sin(phase) +
            0.12 * sin(2 * phase) +
            0.11 * sin(3 * phase) +
            0.038 * sin(7 * phase) +
            0.37 * soft +
            0.07 * low) *
          Math.min(1, 4 * (1 - rev), 10 * u, 10 * (1 - u));
        break;
      }
      case "happy":
      case "annoyed":
      case "angry": {
        const bright = id === "happy",
          sigh = id === "annoyed";
        const f = bright
          ? 191 + 80 * sin(0.48 * u) + 20 * u
          : sigh
            ? 188 - 83 * u
            : 131 - 40 * u + 9 * sin(9 * u);
        phase += f / rate;
        const breath = sigh ? 0.5 : 0.16;
        const envelope =
          Math.sin(Math.PI * u) *
          (sigh ? 1 - u * 0.6 : 0.74 + 0.26 * sin(2 * u));
        v =
          envelope *
          (0.24 * sin(phase) +
            0.18 * sin(phase * 2) +
            0.12 * sin(phase * 3) +
            0.08 * sin(phase * 5) +
            breath * low);
        if (!bright && !sigh) v *= 0.8 + 0.3 * sin(phase * 0.5);
        break;
      }
      default: {
        const notes = {
          cash: [659, 988, 1318, 1568],
          success: [540, 810],
          error: [165, 110],
          probe: [1180],
        }[id];
        const tick = d / notes.length,
          a = t % tick;
        const f = notes[Math.floor(t / tick)];
        v =
          (0.24 * sin(a * f) + 0.07 * sin(3 * a * f)) *
          Math.exp(-13 * a) *
          Math.min(1, a * 400);
        break;
      }
    }
    out[i] =
      v * Math.min(1, i / 60, (out.length - i) / (id === "spray" ? 60 : 460));
  }
  return b;
}

class Mixer {
  ctx = new AudioContext();
  music = this.ctx.createGain();
  effects = this.ctx.createGain();
  cues = new Map<Cue, AudioBuffer>();
  steps = new Map<string, AudioBuffer>();
  lastStep = 0;
  soundtrack = new Soundtrack(this.ctx, this.music);
  water?: AudioBufferSourceNode;
  constructor() {
    this.music.gain.value = 0;
    this.effects.gain.value = 0;
    this.music.connect(this.ctx.destination);
    this.effects.connect(this.ctx.destination);
  }
  play(id: Cue | Footing, rate = 1) {
    let b: AudioBuffer;
    if (
      id === "grass" ||
      id === "concrete" ||
      id === "wood" ||
      id === "gravel"
    ) {
      this.lastStep = (this.lastStep + 1 + Math.floor(Math.random() * 4)) % 5;
      const key = id + this.lastStep;
      const cached = this.steps.get(key);
      if (cached) b = cached;
      else {
        b = this.ctx.createBuffer(1, 4800, 24000);
        renderFootstep(b.getChannelData(0), b.sampleRate, id, this.lastStep);
        this.steps.set(key, b);
      }
      rate *= 0.95 + 0.1 * Math.random();
    } else {
      b = this.cues.get(id) ?? render(this.ctx, id);
      this.cues.set(id, b);
    }
    const source = this.ctx.createBufferSource();
    source.buffer = b;
    source.loop = id === "spray";
    source.playbackRate.value = rate;
    source.connect(this.effects);
    source.start();
    return source;
  }
}
let mixer: Mixer | undefined;
export function cue(id: Cue | Footing, rate = 1) {
  if (mixer?.ctx.state === "running" && !document.hidden)
    return mixer.play(id, rate);
}
type Scene = { song: Song; music: number; effects: number; spray: boolean };
export function AudioScene({ song, music, effects, spray }: Scene) {
  useEffect(() => {
    const sync = () => {
      if (!mixer) return;
      const { ctx } = mixer;
      for (const [gain, level] of [
        [mixer.music.gain, music],
        [mixer.effects.gain, effects],
      ] as const) {
        gain.cancelScheduledValues(ctx.currentTime);
        if (level === 0) gain.setValueAtTime(0, ctx.currentTime);
        else gain.setTargetAtTime(level / 100, ctx.currentTime, 0.025);
      }
      void mixer.soundtrack.switchTo(music ? song : undefined);
      if (spray && effects && !mixer.water) mixer.water = mixer.play("spray");
      if ((!spray || !effects) && mixer.water) {
        mixer.water.stop();
        mixer.water = undefined;
      }
    };
    const unlock = () => {
      if (!window.AudioContext || document.hidden) return;
      const first = !mixer;
      mixer ??= new Mixer();
      if (mixer.ctx.state !== "running")
        void mixer.ctx.resume().catch(() => {});
      if (first || (music && !mixer.soundtrack.song)) sync();
    };
    sync();
    window.addEventListener("pointerdown", unlock);
    window.addEventListener("keydown", unlock);
    return () => {
      window.removeEventListener("pointerdown", unlock);
      window.removeEventListener("keydown", unlock);
    };
  }, [song, music, effects, spray]);
  useEffect(() => {
    const visibility = () => {
      const ctx = mixer?.ctx;
      if (!ctx || ctx.state === "closed") return;
      void (
        document.hidden || !document.hasFocus() ? ctx.suspend() : ctx.resume()
      ).catch(() => {});
    };
    window.addEventListener("blur", visibility);
    window.addEventListener("focus", visibility);
    document.addEventListener("visibilitychange", visibility);
    return () => {
      document.removeEventListener("visibilitychange", visibility);
      window.removeEventListener("blur", visibility);
      window.removeEventListener("focus", visibility);
      void mixer?.soundtrack.switchTo();
      void mixer?.ctx.close();
      mixer = undefined;
    };
  }, []);
  return null;
}

export function VolumeControls({
  save,
  update,
}: {
  save: Save;
  update: (s: Save) => void;
}) {
  const previous = useRef({
    music: save.music || 35,
    effects: save.effects || 65,
  });
  function change(key: "music" | "effects", value: number) {
    if (save[key]) previous.current[key] = save[key];
    update({ ...save, [key]: value });
  }
  return (
    <div className="volumes">
      {(["music", "effects"] as const).map((key) => (
        <div key={key} className="volumeRow">
          <button
            type="button"
            aria-pressed={save[key] > 0}
            onClick={() => change(key, save[key] ? 0 : previous.current[key])}
          >
            {key === "music" ? "Music" : "Effects"} {save[key] ? "on" : "off"}
          </button>
          <input
            aria-label={key === "music" ? "Music volume" : "Effects volume"}
            type="range"
            min="0"
            max="100"
            step="5"
            value={save[key]}
            onChange={(e) => change(key, Number(e.target.value))}
            onPointerUp={() => {
              if (key === "effects") cue("success");
            }}
          />
          <span>{save[key] ? save[key] + "%" : "Off"}</span>
        </div>
      ))}
    </div>
  );
}

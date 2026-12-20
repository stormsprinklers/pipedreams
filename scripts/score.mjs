// Render the original score with node scripts/score.mjs. Each row is a chord
// (lowest voice first) and eight melody ticks. A dash ties, a dot rests.
import { mkdirSync, writeFileSync } from "node:fs";
const scores = {
  // "First Light" · a call on electric piano answered by the reed.
  title: [
    96,
    `
36 52 55 59 62 / E4 - G4 - C5 - - B4
35 50 55 59 62 / A4 - G4 - - . D4 -
33 52 55 60 64 / E4 - - G4 A4 - C5 -
31 50 55 59 62 / B4 - - - . . G4 -
29 48 52 57 60 / A4 - - E4 G4 - E4 -
40 50 55 59 62 / D4 - E4 - - . C4 -
38 53 57 60 64 / F4 - A4 - E4 - D4 -
31 50 55 60 62 / G4 - - - . . . .
36 52 55 60 64 / E4 - G4 - C5 - - D5
40 50 55 59 62 / E5 - D5 - - B4 G4 -
41 48 52 57 60 / A4 - - C5 G4 - E4 -
36 52 55 60 64 / D4 - E4 - - . . .
33 52 55 60 64 / C4 - E4 - G4 - A4 -
35 50 55 59 62 / B4 - - D5 G4 - - .
29 48 52 57 60 / A4 - G4 - E4 - D4 -
31 50 53 59 62 / G4 - - - . . . .
38 53 57 60 64 / A4 - - - C5 - A4 -
40 52 55 59 62 / G4 - E4 - - . D4 -
41 53 57 60 64 / F4 - G4 - A4 - C5 -
33 52 55 60 64 / E5 - - D5 C5 - - .
38 53 57 60 64 / A4 - G4 - F4 - E4 -
31 50 55 59 62 / D4 - - B3 D4 - G4 -
36 52 55 60 64 / C4 - - - . . . .
31 50 55 60 62 / . . . . . . G3 -`,
  ],
  supply: [
    112,
    `
48 64 67 72 / E5 . G5 A5 - G5 E5 .
45 60 64 67 / C5 E5 . G5 - E5 C5 .
41 60 65 69 / A4 C5 F5 . A5 - G5 F5
43 59 62 67 / D5 - . B4 D5 . G4 .
48 64 67 72 / E5 . G5 A5 - C6 B5 G5
45 60 64 67 / E5 . C5 E5 - . A4 .
50 62 65 69 / F5 E5 D5 . A4 D5 - F5
43 59 62 67 / G5 - . . D5 E5 F5 .
41 60 64 69 / A5 - G5 E5 . C5 F5 .
40 59 62 67 / G5 - E5 . B4 C5 D5 .
38 57 60 65 / F5 . A5 C6 - A5 F5 D5
43 59 62 65 / B4 D5 F5 . G5 - . .
48 64 67 72 / E5 . G5 A5 - G5 E5 .
45 60 64 67 / C5 E5 . C6 - A5 G5 E5
50 60 65 69 / D5 F5 . A4 D5 - F5 .
43 59 62 67 / G5 - D5 B4 C5 - . G4`,
  ],
  // "Long Shadows" — six eight-bar scenes. Leave room for the sound of water.
  yard: [
    92,
    `
38 50 57 61 64 / . . A3 - D4 - - E4
42 49 57 62 66 / F#4 - - - E4 - D4 -
43 50 54 59 62 / B3 - - . . A3 B3 -
45 52 57 59 62 / E4 - - - - . . .
35 50 54 57 62 / . F#3 - A3 D4 - F#4 -
33 52 57 61 64 / E4 - - C#4 - . A3 -
31 50 54 59 62 / B3 - D4 - - A3 - -
38 50 57 62 64 / . . . . . . . .
43 50 54 59 62 / D4 - - A3 B3 - D4 -
42 49 54 57 61 / C#4 - - - A3 - . .
40 50 55 59 66 / . . G3 - B3 - E4 -
45 52 55 59 61 / C#4 - - B3 A3 - - .
38 50 57 61 64 / F#4 - - - E4 F#4 A4 -
36 52 55 59 64 / G4 - - - - E4 - .
43 50 55 59 62 / D4 - B3 - - . G3 -
45 52 57 61 64 / A3 - - - . . . .
35 50 54 57 61 / . . . . . . . .
42 49 54 57 64 / . . . . . . . .
43 50 54 59 62 / . . D4 - B3 - - -
38 50 54 57 64 / A3 - - - . . . .
40 50 55 59 66 / G3 - - B3 - F#4 - -
35 50 54 57 62 / . . D4 - - . B3 -
36 48 55 59 64 / E4 - - - D4 - - -
45 52 57 62 64 / . . . . . . E4 -
43 50 54 59 62 / G4 - - - F#4 - D4 -
45 52 57 61 64 / E4 - - . A3 - C#4 -
35 50 54 57 62 / D4 - F#4 - - A4 - -
42 49 54 57 64 / . E4 - - C#4 - - .
43 50 54 59 62 / B3 - - D4 F#4 - G4 -
38 50 54 57 64 / A4 - - - - F#4 E4 -
40 50 55 59 62 / G4 - E4 - B3 - - .
45 52 55 59 61 / . . C#4 - E4 - - -
38 50 57 61 64 / F#4 - - - A4 - E4 -
45 52 57 61 64 / C#4 - - . . E4 - -
35 50 54 57 61 / D4 - - F#4 A4 - - F#4
33 52 57 61 64 / E4 - - - . . . .
31 50 54 59 62 / . G3 - B3 D4 - - -
42 49 54 57 61 / A3 - C#4 - - . F#3 -
40 50 55 59 64 / G3 - - - B3 - - -
45 52 57 62 64 / . . . . . . . .
36 48 55 59 64 / E4 - - D4 B3 - - .
43 50 54 59 62 / . . G3 - A3 - B3 -
38 50 54 57 64 / D4 - - - - . . .
35 50 54 57 61 / . . . . . . F#3 -
40 50 55 59 66 / B3 - - - G3 - E3 -
43 50 54 59 62 / . A3 B3 - D4 - - .
45 52 57 59 62 / E4 - - - - D4 - -
33 52 55 57 61 / C#4 - A3 - - . . .`,
  ],
  garage: [
    68,
    `
41 57 60 64 / . . A4 - - G4 E4 -
40 55 60 64 / G4 - - - . . C4 -
38 53 57 60 / F4 - A4 - C5 - - A4
36 52 55 60 / G4 - - - - . . .
34 53 57 62 / . . D4 - F4 - A4 -
33 52 55 60 / C5 - - B4 A4 - - .
31 50 53 58 / G4 - - F4 D4 - . .
36 52 58 62 / E4 - - - . G4 E4 -
41 57 60 64 / A4 - - - . C5 E5 -
40 55 60 64 / D5 - - G4 - - . .
38 53 57 60 / C5 - A4 - - F4 E4 -
33 52 55 60 / G4 - - - . . E4 -
34 53 57 62 / F4 - . A4 D5 - - C5
31 50 53 58 / B♭4 - - A4 G4 - D4 -
36 53 55 60 / C4 - F4 - G4 - - .
36 52 55 58 / E4 - - - . . . .`,
  ],
};
const rate = 22050,
  tau = 2 * Math.PI;
function midi(n) {
  return (
    12 * (1 + Number(n.at(-1))) +
    [9, 11, 0, 2, 4, 5, 7][n.charCodeAt(0) - 65] +
    (n.includes("#") ? 1 : n.includes("♭") ? -1 : 0)
  );
}
mkdirSync("public/music", { recursive: true });
for (const [name, [tempo, score]] of Object.entries(scores)) {
  if (process.argv[2] && process.argv[2] !== name) continue;
  const rows = score.trim().split("\n"),
    slow = name === "garage",
    field = name === "yard";
  const length = Math.round(((rows.length * 240) / tempo) * rate),
    mix = new Float64Array(length);
  const tick = length / rows.length / 8;
  let seed = 1729;
  function note(start, duration, pitch, gain, voice = "tri") {
    const f = (440 * 2 ** ((pitch - 69) / 12)) / rate,
      offset = Math.round(start * tick);
    const size = Math.round(duration * tick),
      drum = voice === "snare" || voice === "hat";
    let prev = 0;
    for (let i = 0; i < size; i++) {
      const t = i / rate,
        p = (i * f) % 1;
      const tri = 1 - 4 * Math.abs(p - 0.5);
      let sample = tri;
      if (voice === "lead") {
        const pulse = p < 0.24 ? 0.7 : -0.45;
        sample = slow
          ? tri * 0.66 + 0.31 * Math.sin(2 * tau * p)
          : tri * 0.55 + pulse * 0.64;
      }
      if (voice === "bell")
        sample =
          Math.sin(tau * p) + 0.32 * Math.sin(3 * tau * p) * Math.exp(-9 * t);
      if (voice === "kick")
        sample = Math.sin(tau * (56 * t + 1.6 * (1 - Math.exp(-55 * t))));
      if (drum) {
        seed = (Math.imul(1664525, seed) + 1013904223) >>> 0;
        const a = seed / 2147483648 - 1;
        sample =
          voice === "hat"
            ? a - prev
            : 0.65 * a + 0.35 * Math.sin(tau * 183 * t);
        prev = a;
      }
      const env =
        Math.min(1, i / (slow ? 250 : 70), (size - i) / (slow ? 1800 : 370)) *
        Math.exp(
          -t *
            (drum
              ? 27
              : voice === "kick"
                ? 19
                : voice === "bell"
                  ? 5
                  : voice === "lead"
                    ? 1.7
                    : 0.86),
        );
      const value = gain * sample * env;
      mix[(offset + i) % length] += value;
      if (voice === "lead")
        mix[(offset + i + Math.round(tick * 1.5)) % length] += value * 0.15;
    }
  }
  // Soft triangle reed, detuned string bed and a struck electric piano.
  // Each release and its echoes wrap onto the start of the loop.
  function fieldNote(start, ticks, pitch, gain, voice) {
    const freq = 440 * 2 ** ((pitch - 69) / 12);
    const startSample = Math.round(start * tick);
    const duration = (ticks * tick) / rate;
    const [attack, release] = {
      reed: [0.064, 0.31],
      strings: [0.46, 0.58],
      keys: [0.009, 0.35],
      bass: [0.035, 0.18],
    }[voice];
    const count = Math.ceil(rate * (duration + release));
    const delay = Math.round(tick * 1.5);
    for (let i = 0; i < count; i++) {
      const t = i / rate;
      const vibrato =
        voice === "reed"
          ? Math.min(1, t * 1.8) * 0.018 * Math.sin(tau * 4.5 * t)
          : 0;
      const p = tau * (freq * t + vibrato);
      const tri = 1 - 4 * Math.abs(((p / tau + 0.25) % 1) - 0.5);
      let sample;
      if (voice === "reed") {
        sample =
          (0.54 * tri + 0.52 * Math.sin(p) + 0.12 * Math.sin(2 * p)) *
          Math.exp(-0.46 * t);
      } else if (voice === "strings") {
        sample =
          0.43 * Math.sin(p * 0.9985) +
          0.43 * Math.sin(p * 1.0015) +
          0.21 * tri +
          0.13 * Math.sin(p * 2.001);
      } else if (voice === "keys") {
        sample =
          Math.sin(p + 0.55 * Math.sin(2 * p) * Math.exp(-6 * t)) *
          Math.exp(-2.6 * t);
      } else {
        sample =
          (0.78 * Math.sin(p) + 0.22 * tri + 0.14 * Math.sin(2 * p)) *
          Math.exp(-0.64 * t);
      }
      const env =
        Math.min(1, t / attack) *
        Math.min(1, (duration + release - t) / release);
      const value = sample * gain * env;
      mix[(startSample + i) % length] += value;
      if (voice === "reed" || voice === "keys") {
        mix[(startSample + i + delay) % length] += value * 0.17;
        mix[(startSample + i + 2 * delay) % length] += value * 0.07;
      }
    }
  }
  function fieldBar(b, root, chord, melody) {
    const scene = Math.floor(b / 8);
    const start = b * 8;
    const lift = [0.76, 0.93, 0.66, 1.04, 1, 0.69][scene];
    chord.forEach((pitch, i) =>
      fieldNote(start + i * 0.05, 7.85, pitch, 0.107 * lift, "strings"),
    );
    fieldNote(start, 6.8, root, 0.32 * lift, "bass");
    if ((scene === 1 || scene === 3 || scene === 4) && b % 4 !== 3) {
      fieldNote(start + 5, 2.1, root + 12, 0.17, "bass");
      note(start, 0.82, 40, 0.22, "kick");
      note(start + 4, 0.72, 40, 0.125, "kick");
    }
    // Thin out the melody during the bridge and hand the motif to the keys.
    const patterns = [
      [
        [0, 1],
        [3, 2],
        [6, 3],
      ],
      [
        [0, 0],
        [2, 1],
        [3, 3],
        [6, 2],
      ],
      [
        [0, 0],
        [1, 1],
        [3, 2],
        [4, 3],
        [7, 1],
      ],
      [
        [0, 1],
        [2, 3],
        [5, 2],
        [7, 1],
      ],
      [
        [0, 0],
        [3, 3],
        [5, 1],
      ],
      [
        [0, 1],
        [4, 2],
      ],
    ];
    for (const [at, idx] of patterns[scene]) {
      if (b % 4 === 3 && at > 3) continue;
      const key = b % 2 ? 3 - idx : idx;
      fieldNote(
        start + at + 0.04,
        2.9,
        chord[key],
        scene === 2 ? 0.24 : 0.145,
        "keys",
      );
    }
    melody.forEach((n, i) => {
      if (n === "-" || n === ".") return;
      let end = i + 1;
      while (melody[end] === "-") end++;
      fieldNote(start + i, end - i - 0.15, midi(n), 0.3 + lift * 0.065, "reed");
    });
  }
  rows.forEach((line, b) => {
    const [chord, melody] = line.split(" / "),
      [root, ...c] = chord.split(" ").map(Number),
      m = melody.split(" ");
    if (m.length !== 8) throw Error(line);
    if (name === "title") {
      const start = b * 8;
      fieldNote(start, 7.8, root, 0.37, "bass");
      c.forEach((p, i) =>
        fieldNote(start + i * 0.07, 7.5, p, 0.072, "strings"),
      );
      [0, 1, 2, 3, 1].forEach((v, i) =>
        note(start + [0, 1, 3, 5, 6][i], 1.9, c[v], 0.105, "bell"),
      );
      if (b >= 8 && b < 20) note(start, 1, 38, 0.19, "kick");
      m.forEach((n, i) => {
        if (n === "." || n === "-") return;
        let end = i + 1;
        while (m[end] === "-") end++;
        fieldNote(
          start + i,
          end - i,
          midi(n),
          0.42,
          b < 8 || b >= 20 ? "keys" : "reed",
        );
        if (b >= 8 && i === 0)
          fieldNote(start + i, 2, midi(n) - 12, 0.15, "keys");
      });
      return;
    }
    if (field) return fieldBar(b, root, c, m);
    const beat = (i) => b * 8 + i + (!slow && i % 2 ? 0.18 : 0);
    m.forEach((n, i) => {
      if (n === "-" || n === ".") return;
      let j = i + 1;
      while (m[j] === "-") j++;
      note(
        beat(i),
        beat(j) - beat(i) - (slow ? -0.25 : 0.12),
        midi(n),
        0.46,
        "lead",
      );
    });
    if (slow) {
      note(beat(0), 7.7, root, 0.32);
      c.forEach((p, i) => note(beat(i * 0.09), 8, p, 0.084));
      [0, 1, 2, 1].forEach((v, i) =>
        note(beat(i * 2 + 1), 2.55, c[v], 0.14, "bell"),
      );
    } else {
      for (let i = 0; i < 8; i++) {
        if (i % 2) c.forEach((p) => note(beat(i), 0.61, p, 0.14, "bell"));
        else note(beat(i), 1.35, root + (i % 4 ? 7 : 0), 0.39);
        if (i % 4 === 0) note(beat(i), 0.85, 40, 0.5, "kick");
        if (i % 4 === 2) note(beat(i), 0.7, 40, 0.16, "snare");
        if (i % 2) note(beat(i), 0.32, 40, 0.066, "hat");
      }
    }
  });
  const wav = Buffer.alloc(44 + 2 * length);
  wav.write("RIFF");
  wav.writeUInt32LE(wav.length - 8, 4);
  wav.write("WAVEfmt ", 8);
  wav.writeUInt32LE(16, 16);
  wav.writeUInt16LE(1, 20);
  wav.writeUInt16LE(1, 22);
  wav.writeUInt32LE(rate, 24);
  wav.writeUInt32LE(rate * 2, 28);
  wav.writeUInt16LE(2, 32);
  wav.writeUInt16LE(16, 34);
  wav.write("data", 36);
  wav.writeUInt32LE(length * 2, 40);
  let peak = 0;
  for (const v of mix) peak = Math.max(peak, Math.abs(v));
  // The sustained strings have a higher average level than the short plucks.
  const ceiling = field ? 21500 : 25000;
  for (let i = 0; i < length; i++)
    wav.writeInt16LE(Math.round((ceiling * mix[i]) / peak), 44 + 2 * i);
  writeFileSync("public/music/" + name + ".wav", wav);
  console.log(name, length / rate);
}

// Run from the repository root with Node 24. Render the game components without
// touching the player's saved game. Embed the results and fonts for offline use.
import { registerHooks, createRequire } from "node:module";
import fs from "node:fs";
import ts from "typescript";
import React from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { fileURLToPath, pathToFileURL } from "node:url";
import { resolve } from "node:path";
const require = createRequire(import.meta.url);
registerHooks({
  resolve(name, ctx, next) {
    if (
      name.startsWith("@/") ||
      (name.startsWith("./") && ctx.parentURL?.match(/\.(ts|tsx|mjs)$/))
    ) {
      const base = name.startsWith("@/")
        ? pathToFileURL(resolve(name.slice(2)))
        : new URL(name, ctx.parentURL);
      for (const ext of [".ts", ".tsx"])
        if (fs.existsSync(fileURLToPath(base) + ext))
          return { shortCircuit: true, url: base.href + ext };
    }
    return next(name, ctx);
  },
  load(url, ctx, next) {
    if (!url.match(/\.tsx?$/)) return next(url, ctx);
    return {
      format: "commonjs",
      shortCircuit: true,
      source: ts.transpile(fs.readFileSync(new URL(url), "utf8"), {
        jsx: ts.JsxEmit.ReactJSX,
        target: ts.ScriptTarget.ES2022,
        module: ts.ModuleKind.CommonJS,
      }),
    };
  },
});
const { BlowoutArt } = require("@/components/Winterize");
const { Workbench } = require("@/components/Workbench"),
  { Controller } = require("@/components/Controller");
const {
  initial,
  winterization,
  requirements,
  jobs,
  testZone,
  defaultProgram,
} = require("@/game/calls");
const { repairs } = require("@/game/repairs");
const { site, systems } = require("@/game/layout");
const { splashFrames, splashEnds, splashDuration } = require("@/game/splash");
const { summaries } = require("@/game/repairCatalog");
const read = (f) => fs.readFileSync(f, "utf8");
function font(name, file, weight) {
  const data = fs
    .readFileSync("node_modules/@fontsource/" + file + ".woff2")
    .toString("base64");
  return (
    "@font-face{font-family:'" +
    name +
    "';font-weight:" +
    weight +
    ";src:url(data:font/woff2;base64," +
    data +
    ") format('woff2')}"
  );
}
const css =
  font("VT323", "vt323/files/vt323-latin-400-normal", 400) +
  font(
    "Pixelify Sans",
    "pixelify-sans/files/pixelify-sans-latin-700-normal",
    700,
  ) +
  read("app/globals.css").replace(/url\(\/assets\/[^)]+\)/g, "none");
function snapshot(k, step, op, variant = 0) {
  const work = { step, values: {} },
    v = work.values;
  for (const prev of repairs[k].slice(0, step)) {
    if (prev.type === "dig") for (let i = 0; i < 36; i++) v["d" + i] = 1;
    if (prev.type === "cuts") {
      v.cutL = 210;
      v.cutR = 390;
    }
    if (prev.type === "tune" || prev.type === "program")
      v[prev.key] = prev.goal;
  }
  if (op.type === "probe" && k !== 31)
    op.nodes.forEach((node, i) => {
      v["p" + step + "." + i] = 1;
      v["p" + step] = i;
    });
  if (op.type === "stem" && (step === 1 || step === 3)) v.raised = 1;
  if (op.type === "stem" && step === 2) v.seated = 1;
  const save = {
    ...initial,
    mode: "work",
    coverageRound: k === 1 ? (variant === 1 ? 3 : 4) : Number(variant === 1),
    enabled: false,
    main: op.gate !== "main",
    route: [k],
    stage: step ? 2 : 0,
    greeted: true,
    inventory: requirements(k),
    learnedRepairs: [k],
    work,
    programs: { [site(k)]: { ...defaultProgram, start: v.start ?? -1 } },
  };
  if (k === 13) {
    save.programs[site(k)] = {
      ...defaultProgram,
      start: 15,
      repeats: step ? [40, 65] : [-1, -1],
      durations: [5, ...defaultProgram.durations.slice(1)],
    };
  }
  if (variant === 2) {
    const lawn = site(k);
    const [vx, vy] = systems[lawn].valve;
    const left = Math.max(0, Math.min(800, vx - 452));
    const frames = splashFrames
      .map(([x, y, w, h, ax, ay], i) => {
        const delay = splashEnds[i - 1] ?? 0;
        const duration = splashEnds[i] - delay;
        const fill = i === splashFrames.length - 1 ? "forwards" : "none";
        return `<svg x="${vx - (ax - x) * 0.51}" y="${vy + 7 - (ay - y) * 0.51}" width="${w * 0.51}" height="${h * 0.51}" viewBox="${x} ${y} ${w} ${h}" overflow="hidden" style="opacity:0;animation:pose ${duration}ms steps(1) ${delay}ms ${fill}"><image href="assets/tiles/valve-splash.png" width="1448" height="1086"/></svg>`;
      })
      .join("");
    return `<figure class="wood"><svg class="benchBoard" viewBox="${left} ${vy - 351} 800 523"><image href="assets/tiles/yard${lawn}.png" width="1600" height="900" preserveAspectRatio="none"/>${frames}</svg><figcaption>Yard · Main still open · ${splashDuration / 1000} s</figcaption></figure>`;
  }
  if (variant === 6 && op.type === "tune") v[op.key] = op.goal;
  if (variant === 3) v.dirty = 1;
  if (k === 14 && variant !== 8) v.drainSeen = 1;
  save.zone = op.gate === "live" ? testZone(save) : 0;
  const program = op.type === "program";
  const html = renderToStaticMarkup(
    React.createElement(program ? Controller : Workbench, {
      save,
      previewTension:
        variant === 4
          ? 0.5
          : variant === 5
            ? 1
            : variant === 7
              ? -1
              : undefined,
      previewMode: program
        ? op.key === "start" || op.key === "starts"
          ? 2
          : 3
        : undefined,
    }),
  );
  if (/NaN|undefined|Walkthrough/.test(html))
    throw Error("Bad view " + k + "." + step);
  // Each card has its own gradient and pattern ids.
  const art = program ? html : html.match(/<figure[^]*?<\/figure>/)[0];
  const prefix = "view-" + k + "-" + step + "-" + variant + "-";
  return art
    .replaceAll('href="/assets/', 'href="assets/')
    .replace(/id="([^"]+)"/g, 'id="' + prefix + '$1"')
    .replaceAll("url(#", "url(#" + prefix);
}
if (repairs.length !== summaries.length) throw Error("Missing overview");
const gallery = [...repairs];
gallery[winterization] = ["idle", "idle", "spray", "mist"];
const cards = gallery
  .map((ops, k) => {
    const id = String(k + 1).padStart(2, "0");
    if (!ops.length) return "";
    const frames = ops.map((_, step) => [step, 0]);
    if (ops.at(-1)?.type === "pulse") {
      const n = ops.length - 1;
      frames.push([n, 4], [n, 5], [n, 7]);
    }
    if (k >= 10 && ops.at(-1).type === "tune") frames.push([ops.length - 1, 6]);
    if (k === 14) frames.unshift([0, 8]);
    if (k === 1) frames.push([0, 1]);
    if (k === 2) frames.push([0, 1], [1, 1], [2, 1], [3, 1], [2, 3]);
    if (k === 3) frames.push([2, 2]);
    if (k === 4) frames.push([1, 2]);
    const shots = frames
      .map(
        ([step, variant], i) =>
          '<div class="photo" ' +
          (i ? "hidden" : "") +
          " inert>" +
          (k === winterization
            ? '<figure class="wood">' +
              renderToStaticMarkup(
                React.createElement(BlowoutArt, {
                  connected: step > 0,
                  air: ops[step],
                }),
              ).replaceAll('href="/assets/', 'href="assets/') +
              "<figcaption>" +
              ["Connect hose", "Connected", "Hold for air", "Mist · Release"][
                step
              ] +
              "</figcaption></figure>"
            : snapshot(k, step, ops[step], variant)) +
          "</div>",
      )
      .join("");
    return (
      '<section class="entry" id="repair-' +
      id +
      '"><div class="title"><a href="#repair-' +
      id +
      '">' +
      id +
      "</a><h2>" +
      jobs[k].title +
      '</h2></div><div class="playLinks">' +
      '<a href="/?practice=' + id + '" target="_blank" rel="noopener">▶ Play' +
      ([1, 2].includes(k) ? ' spray' : '') + '</a>' +
      ([1, 2].includes(k) ? '<a href="/?practice=' + id + '-rotor" target="_blank" rel="noopener">▶ Play rotor</a>' : '') +
      '</div><div class="still">' +
      shots +
      '</div><div class="pager"><button data-dir="-1" aria-label="Previous step" disabled>◀</button><span>Step 1 of ' +
      frames.length +
      '</span><button data-dir="1" aria-label="Next step" ' +
      (frames.length === 1 ? "disabled" : "") +
      ">▶</button><button data-large>Enlarge</button></div><p>" +
      (k === winterization
        ? "Isolate the water and switch off the timer. Connect the rental compressor, open one station at a time and release at mist. Disconnect with both water and timer off."
        : summaries[k]) +
      '</p><textarea placeholder="Your feedback on #' +
      id +
      '…" aria-label="Notes for ' +
      id +
      '"></textarea></section>'
    );
  })
  .join("");
const page = read("scripts/catalog.template.html")
  .replace("/*GAME*/", () => css)
  .replace(
    "34 repairs · 149 views",
    gallery.filter((r) => r.length).length +
      " repairs · " +
      cards.match(/class="photo"/g).length +
      " views",
  )
  .replace("<!--CARDS-->", () => cards);
fs.writeFileSync("public/repair-guide.html", page);
console.log(
  gallery.filter((r) => r.length).length,
  "games",
  cards.match(/class="photo"/g).length,
  "views",
  page.length,
  "characters",
);

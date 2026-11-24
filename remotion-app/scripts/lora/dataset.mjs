// Builds the kohya dataset: node scripts/lora/dataset.mjs
import fs from "node:fs";
import path from "node:path";

export const TRIGGER = "stkstyle";
const ROOT = path.resolve("../workspace/lora");
const REF_DIR = path.resolve("../workspace/reference");
const OUT = path.join(ROOT, "dataset");
const REF_REPEATS = 4;

const keep = JSON.parse(fs.readFileSync(path.join(ROOT, "keep.json"), "utf8"));
const refs = JSON.parse(fs.readFileSync(new URL("./references.json", import.meta.url), "utf8"));
const SUFFIX = {
  bg: "cartoon scene background, no people",
  prop: "cartoon sticker icon on a plain white background",
};

fs.rmSync(OUT, { recursive: true, force: true });
const gen = path.join(OUT, "1_gen");
const ref = path.join(OUT, `${REF_REPEATS}_ref`);
fs.mkdirSync(gen, { recursive: true });
fs.mkdirSync(ref, { recursive: true });

let count = 0;
for (const kind of ["bg", "prop"]) {
  for (const name of keep[kind]) {
    const src = path.join(ROOT, "candidates", kind, `${name}.png`);
    const subject = fs.readFileSync(src.replace(/\.png$/, ".txt"), "utf8").trim();
    fs.copyFileSync(src, path.join(gen, `${kind}_${name}.png`));
    fs.writeFileSync(path.join(gen, `${kind}_${name}.txt`), `${TRIGGER}, ${subject}, ${SUFFIX[kind]}`);
    count++;
  }
}
for (const [file, caption] of Object.entries(refs)) {
  const base = file.replace(/\W+/g, "_").replace(/_jpg$/, "");
  fs.copyFileSync(path.join(REF_DIR, file), path.join(ref, `${base}.jpg`));
  fs.writeFileSync(path.join(ref, `${base}.txt`), `${TRIGGER}, ${caption}`);
}
console.log(`[dataset] ${count} generated + ${Object.keys(refs).length} references x${REF_REPEATS} -> ${OUT}`);

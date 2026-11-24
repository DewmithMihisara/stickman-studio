// Generates style candidates for the LoRA dataset: node scripts/lora/bootstrap.mjs [outDir]
import fs from "node:fs";
import path from "node:path";
import { ensureComfy, generate, unload } from "../ai/comfy.mjs";

const OUT = path.resolve(process.argv[2] || "../workspace/lora/candidates");
const subjects = JSON.parse(fs.readFileSync(new URL("./subjects.json", import.meta.url), "utf8"));

const STYLE =
  "hand-drawn cartoon illustration, thick bold black ink outlines, flat vibrant colors, soft cel shading, clean comic explainer style";
const KINDS = {
  bg: {
    prompt: (s) => `${s}, ${STYLE}, simple background scene, no people, no text`,
    negative: "people, person, character, face, text, letters, watermark, logo, photo, realistic, 3d render, blurry",
    width: 768,
    height: 1344,
  },
  prop: {
    prompt: (s) => `a single small ${s}, ${STYLE}, sticker icon, centered, plain white background`,
    negative: "background scenery, multiple objects, people, face, text, letters, watermark, photo, realistic, 3d render",
    width: 1024,
    height: 1024,
  },
};

if (!(await ensureComfy())) throw new Error("ComfyUI is not available");
let n = 0;
const total = subjects.bg.length + subjects.prop.length;
for (const kind of ["bg", "prop"]) {
  fs.mkdirSync(path.join(OUT, kind), { recursive: true });
  for (const s of subjects[kind]) {
    n++;
    const name = s.replace(/[^a-z0-9]+/gi, "_").toLowerCase();
    const file = path.join(OUT, kind, `${name}.png`);
    if (fs.existsSync(file)) continue;
    const k = KINDS[kind];
    const png = await generate({ prompt: k.prompt(s), negative: k.negative, width: k.width, height: k.height, seed: 1000 + n });
    fs.writeFileSync(file, png);
    fs.writeFileSync(file.replace(/\.png$/, ".txt"), s);
    console.log(`[bootstrap] ${n}/${total} ${kind} ${s}`);
  }
}
await unload();
console.log(`[bootstrap] done: ${OUT}`);

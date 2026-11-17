// Compares LoRA epochs and strengths on fixed prompts: node scripts/lora/compare.mjs [strength]
import fs from "node:fs";
import path from "node:path";
import { COMFY_DIR, ensureComfy, generate, TRIGGER, unload } from "../ai/comfy.mjs";

const ROOT = path.resolve("../workspace/lora");
const OUT = path.join(ROOT, "compare");
const LORAS = path.join(COMFY_DIR, "ComfyUI", "models", "loras");
const strength = Number(process.argv[2] || 0.8);

const STYLE = "flat 2D cartoon illustration, bold black outlines, bright saturated colors, simple shapes";
const TESTS = [
  { name: "office", prompt: `background of a startup office, ${STYLE}, no people, no text`, width: 768, height: 1344 },
  { name: "space", prompt: `background of a launch site at night, ${STYLE}, no people, no text`, width: 768, height: 1344 },
  { name: "bucket", prompt: `a single small leaking bucket, cartoon sticker icon, ${STYLE}, plain white background`, width: 1024, height: 1024 },
  { name: "plane", prompt: `a single small paper airplane, cartoon sticker icon, ${STYLE}, plain white background`, width: 1024, height: 1024 },
];
const NEGATIVE = "people, person, character, face, text, letters, watermark, logo, photo, realistic, 3d render, blurry";

// copy each saved epoch into ComfyUI under an eval name
const variants = [{ id: "base", lora: "" }];
for (const f of fs.readdirSync(path.join(ROOT, "output")).filter((f) => f.endsWith(".safetensors")).sort()) {
  const name = `eval-${f}`;
  fs.copyFileSync(path.join(ROOT, "output", f), path.join(LORAS, name));
  variants.push({ id: f.replace(/\.safetensors$/, ""), lora: name });
}

if (!(await ensureComfy())) throw new Error("ComfyUI is not available");
fs.mkdirSync(OUT, { recursive: true });
for (const v of variants) {
  for (const [i, t] of TESTS.entries()) {
    const file = path.join(OUT, `${t.name}__${v.id}__${strength}.png`);
    if (fs.existsSync(file)) continue;
    const prompt = v.lora ? `${TRIGGER}, ${t.prompt}` : t.prompt;
    fs.writeFileSync(file, await generate({ ...t, prompt, negative: NEGATIVE, seed: 777 + i, lora: v.lora, strength }));
    console.log(`[compare] ${v.id} ${t.name}`);
  }
}
await unload();
for (const v of variants) if (v.lora) fs.rmSync(path.join(LORAS, v.lora), { force: true });
console.log(`[compare] variants: ${variants.map((v) => v.id).join(", ")}`);

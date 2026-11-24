// Generates and caches scene backgrounds and metaphor props.
import { execFileSync } from "node:child_process";
import crypto from "node:crypto";
import fs from "node:fs";
import path from "node:path";
import { CHECKPOINT, ensureComfy, generate, hasLora, LORA, LORA_STRENGTH, TRIGGER, unload } from "./comfy.mjs";

const STYLE = {
  bg: {
    prompt: (s) =>
      `flat 2D cartoon background illustration of ${s}, bold black outlines, bright saturated colors, simple shapes, clean vector style, wide empty space in the middle, no people, no characters, no text`,
    negative:
      "people, person, character, face, hands, text, letters, words, watermark, logo, signature, photo, realistic, 3d render, blurry, noisy, dark, gloomy",
    width: 768,
    height: 1344,
  },
  prop: {
    prompt: (s) =>
      `a single small ${s}, cartoon sticker icon, thick black outline, flat bright colors, centered with lots of empty space around it, isolated on plain white background, simple vector clipart`,
    negative:
      "background scenery, shadow, multiple objects, people, person, face, text, letters, watermark, photo, realistic, 3d render, blurry",
    width: 1024,
    height: 1024,
  },
};

const hash = (s) => crypto.createHash("sha1").update(s).digest("hex").slice(0, 16);

export const makeAssets = async (ai, { cacheDir, publicDir, python, log = console.log }) => {
  fs.rmSync(publicDir, { recursive: true, force: true });
  fs.mkdirSync(publicDir, { recursive: true });
  const indexPath = path.join(cacheDir, "index.json");
  const index = fs.existsSync(indexPath) ? JSON.parse(fs.readFileSync(indexPath, "utf8")) : {};

  const jobs = [
    ...(process.env.AI_SCENES === "1" ? ai.scenes.map((s) => ({ kind: "bg", text: s.setting, target: s })) : []),
    ...ai.lines.filter((l) => l.metaphor).map((l) => ({ kind: "prop", text: l.metaphor, target: l })),
  ];
  let comfy = null;
  let made = 0;
  const lora = hasLora() ? LORA : "";
  if (jobs.length) log(lora ? `Using style LoRA ${lora} at ${LORA_STRENGTH}.` : "No style LoRA found, using the base model.");
  for (const [n, job] of jobs.entries()) {
    const style = STYLE[job.kind];
    const base = style.prompt(job.text.toLowerCase());
    const prompt = lora ? `${TRIGGER}, ${base}` : base;
    const id = `${job.kind}\n${prompt}\n${CHECKPOINT}`;
    const key = hash(lora ? `${id}\n${lora}:${LORA_STRENGTH}` : id);
    const file = path.join(cacheDir, job.kind, `${key}.png`);
    if (!fs.existsSync(file)) {
      comfy ??= await ensureComfy(log);
      if (!comfy) {
        log("ComfyUI or checkpoint not available, skipping AI images.");
        break;
      }
      log(`Image ${n + 1}/${jobs.length}: ${job.kind} "${job.text}"`);
      const seed = parseInt(key.slice(0, 8), 16);
      const png = await generate({ prompt, negative: style.negative, width: style.width, height: style.height, seed, lora });
      fs.mkdirSync(path.dirname(file), { recursive: true });
      if (job.kind === "prop") {
        const raw = path.join(cacheDir, "raw", `${key}.png`);
        fs.mkdirSync(path.dirname(raw), { recursive: true });
        fs.writeFileSync(raw, png);
        const kept = parseFloat(
          execFileSync(python, [path.join(import.meta.dirname, "cutout.py"), raw, file], { encoding: "utf8" }),
        );
        // nearly empty or full-frame cutouts mean the background was not plain
        if (!(kept > 0.04 && kept < 0.9)) {
          fs.rmSync(file, { force: true });
          log(`Cutout failed for "${job.text}" (${kept}), skipping.`);
          continue;
        }
      } else {
        fs.writeFileSync(file, png);
      }
      index[key] = { kind: job.kind, text: job.text, created: new Date().toISOString() };
      made++;
    }
    fs.copyFileSync(file, path.join(publicDir, `${key}.png`));
    job.target.image = `ai/${key}.png`;
  }
  if (made) {
    fs.writeFileSync(indexPath, JSON.stringify(index, null, 1));
    await unload();
  }
  log(`AI images: ${made} new, ${jobs.filter((j) => j.target.image).length - made} cached.`);
  return ai;
};

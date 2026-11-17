// Minimal ComfyUI API client.
import { spawn } from "node:child_process";
import fs from "node:fs";
import path from "node:path";

export const COMFY_URL = process.env.COMFY_URL || "http://127.0.0.1:8188";
export const COMFY_DIR = process.env.COMFY_DIR || "D:/ai/ComfyUI_windows_portable";
export const CHECKPOINT = process.env.COMFY_CHECKPOINT || "DreamShaperXL_Lightning-SFW.safetensors";
export const LORA = process.env.COMFY_LORA ?? "stkstyle.safetensors";
export const LORA_STRENGTH = Number(process.env.COMFY_LORA_STRENGTH || 0.8);
export const TRIGGER = "stkstyle";

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

const up = async () => {
  try {
    const r = await fetch(`${COMFY_URL}/system_stats`, { signal: AbortSignal.timeout(2000) });
    return r.ok;
  } catch {
    return false;
  }
};

const hasCheckpoint = async () => {
  const r = await fetch(`${COMFY_URL}/object_info/CheckpointLoaderSimple`);
  const info = await r.json();
  return info.CheckpointLoaderSimple.input.required.ckpt_name[0].includes(CHECKPOINT);
};

export const hasLora = () => !!LORA && fs.existsSync(path.join(COMFY_DIR, "ComfyUI", "models", "loras", LORA));

// Starts the portable ComfyUI if it is installed but not running.
export const ensureComfy = async (log = console.log) => {
  if (!(await up())) {
    const py = path.join(COMFY_DIR, "python_embeded", "python.exe");
    if (!fs.existsSync(py)) return false;
    log("Starting ComfyUI...");
    const child = spawn(
      py,
      ["-s", path.join(COMFY_DIR, "ComfyUI", "main.py"), "--windows-standalone-build", "--disable-auto-launch"],
      { cwd: COMFY_DIR, detached: true, stdio: "ignore", windowsHide: true },
    );
    child.unref();
    for (let i = 0; i < 90 && !(await up()); i++) await sleep(1000);
    if (!(await up())) return false;
  }
  return hasCheckpoint();
};

const workflow = ({ prompt, negative, width, height, seed, lora, strength = LORA_STRENGTH }) => ({
  ckpt: { class_type: "CheckpointLoaderSimple", inputs: { ckpt_name: CHECKPOINT } },
  ...(lora
    ? {
        lora: {
          class_type: "LoraLoader",
          inputs: { model: ["ckpt", 0], clip: ["ckpt", 1], lora_name: lora, strength_model: strength, strength_clip: strength },
        },
      }
    : {}),
  pos: { class_type: "CLIPTextEncode", inputs: { text: prompt, clip: [lora ? "lora" : "ckpt", 1] } },
  neg: { class_type: "CLIPTextEncode", inputs: { text: negative, clip: [lora ? "lora" : "ckpt", 1] } },
  latent: { class_type: "EmptyLatentImage", inputs: { width, height, batch_size: 1 } },
  sample: {
    class_type: "KSampler",
    inputs: {
      model: [lora ? "lora" : "ckpt", 0],
      positive: ["pos", 0],
      negative: ["neg", 0],
      latent_image: ["latent", 0],
      seed,
      steps: 6,
      cfg: 2,
      sampler_name: "dpmpp_sde",
      scheduler: "karras",
      denoise: 1,
    },
  },
  decode: { class_type: "VAEDecode", inputs: { samples: ["sample", 0], vae: ["ckpt", 2] } },
  save: { class_type: "SaveImage", inputs: { images: ["decode", 0], filename_prefix: "stickman/img" } },
});

export const generate = async (job) => {
  const r = await fetch(`${COMFY_URL}/prompt`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ prompt: workflow(job) }),
  });
  if (!r.ok) throw new Error(`comfy ${r.status}: ${await r.text()}`);
  const { prompt_id } = await r.json();
  for (let i = 0; i < 600; i++) {
    await sleep(500);
    const h = await (await fetch(`${COMFY_URL}/history/${prompt_id}`)).json();
    const entry = h[prompt_id];
    if (!entry) continue;
    if (entry.status?.status_str === "error") throw new Error("comfy job failed");
    const img = entry.outputs?.save?.images?.[0];
    if (!img) continue;
    const q = new URLSearchParams({ filename: img.filename, subfolder: img.subfolder, type: img.type });
    return Buffer.from(await (await fetch(`${COMFY_URL}/view?${q}`)).arrayBuffer());
  }
  throw new Error("comfy timed out");
};

// Frees VRAM so Ollama can load next time.
export const unload = () =>
  fetch(`${COMFY_URL}/free`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ unload_models: true, free_memory: true }),
  }).catch(() => {});

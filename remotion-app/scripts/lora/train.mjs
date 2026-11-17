// Trains the style LoRA with kohya sd-scripts: node scripts/lora/train.mjs
import { spawn } from "node:child_process";
import path from "node:path";
import { CHECKPOINT, COMFY_DIR } from "../ai/comfy.mjs";

const AI_DIR = process.env.AI_DIR || "D:/ai";
const PY = process.env.LORA_PYTHON || path.join(AI_DIR, "lora-env", "Scripts", "python.exe");
const SCRIPTS = process.env.SD_SCRIPTS || path.join(AI_DIR, "sd-scripts");
const ROOT = path.resolve("../workspace/lora");
const EPOCHS = process.env.LORA_EPOCHS || "16";

const args = [
  path.join(SCRIPTS, "sdxl_train_network.py"),
  `--pretrained_model_name_or_path=${path.join(COMFY_DIR, "ComfyUI", "models", "checkpoints", CHECKPOINT)}`,
  `--train_data_dir=${path.join(ROOT, "dataset")}`,
  `--output_dir=${path.join(ROOT, "output")}`,
  "--output_name=stkstyle",
  "--caption_extension=.txt",
  "--resolution=1024,1024",
  "--enable_bucket",
  "--min_bucket_reso=512",
  "--max_bucket_reso=1536",
  "--network_module=networks.lora",
  "--network_dim=16",
  "--network_alpha=8",
  "--network_train_unet_only",
  "--learning_rate=1e-4",
  "--optimizer_type=AdamW8bit",
  "--lr_scheduler=cosine",
  "--lr_warmup_steps=50",
  `--max_train_epochs=${EPOCHS}`,
  "--save_every_n_epochs=4",
  "--train_batch_size=1",
  "--mixed_precision=bf16",
  "--save_precision=fp16",
  "--fp8_base",
  "--gradient_checkpointing",
  "--sdpa",
  "--cache_latents",
  "--cache_latents_to_disk",
  "--cache_text_encoder_outputs",
  "--no_half_vae",
  "--seed=42",
  "--max_data_loader_n_workers=1",
  "--save_model_as=safetensors",
];

const child = spawn(PY, args, {
  cwd: SCRIPTS,
  stdio: "inherit",
  env: { ...process.env, PYTHONUTF8: "1", PYTHONIOENCODING: "utf-8", HF_HUB_DISABLE_SYMLINKS_WARNING: "1" },
});
child.on("close", (code) => process.exit(code ?? 1));

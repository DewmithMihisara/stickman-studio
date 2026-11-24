// Builds src/data/timeline.json from the script and voiceover.
import { execFileSync } from "node:child_process";
import crypto from "node:crypto";
import fs from "node:fs";
import path from "node:path";
import { makeAssets } from "./ai/assets.mjs";
import { direct } from "./ai/director.mjs";
import { ensureSfx, SFX } from "./sfx.mjs";

const APP = process.cwd();
const SCRIPT_PATH = path.resolve(APP, "..", "workspace", "script.txt");
const AUDIO_PATH = path.join(APP, "public", "voiceover.mp3");
const MUSIC_PATH = path.join(APP, "public", "music.mp3");
const OUT_PATH = path.join(APP, "src", "data", "timeline.json");
const CACHE_DIR = path.join(APP, ".cache");
const SFX_DIR = path.join(APP, "public", "sfx");
const AI_PUBLIC = path.join(APP, "public", "ai");
const ASSET_DIR = path.resolve(APP, "..", "workspace", "assets");
const PYTHON = process.env.PYTHON || (process.platform === "win32" ? "python" : "python3");
const WORDS_PER_SEC = 2.6;
const FPS = 30;
const RATE = 12000;

const SAMPLE_SCRIPT = `Ever wonder why you're always broke?
[thinking] It's not your salary. It's your habits.
You buy coffee every single day. That's over a thousand dollars a year!
[angry] And subscriptions? You forgot half of them exist.
But here's the secret.
Pay yourself first, before you spend a single cent.
[running] Automate it, so you never have to think about it.
Do this for one year, and watch your savings explode!`;

const log = (...a) => console.log("[prepare]", ...a);

const readScript = () => {
  if (fs.existsSync(SCRIPT_PATH)) {
    const txt = fs.readFileSync(SCRIPT_PATH, "utf8").replace(/^\uFEFF/, "").trim();
    if (txt) {
      log(`Using script ${SCRIPT_PATH}`);
      return txt;
    }
  }
  log("No workspace/script.txt found - using sample script.");
  return SAMPLE_SCRIPT;
};

// Split into sentences, each carrying its own [tags].
const parseScript = (text) => {
  const sentences = [];
  let pendingTags = [];
  for (const line of text.split(/\r?\n/)) {
    // Split each line into sentences, keeping terminal punctuation.
    const parts = line.match(/[^.!?]+[.!?]+["')\]]*|[^.!?]+$/g) ?? [];
    for (let raw of parts) {
      const tags = [...pendingTags];
      pendingTags = [];
      raw = raw.replace(/\[([^\]]+)\]/g, (_, t) => {
        tags.push(...t.split(/[\s,]+/).filter(Boolean).map((s) => s.toLowerCase()));
        return " ";
      });
      const clean = raw.replace(/\s+/g, " ").trim();
      if (!clean) {
        pendingTags = tags; // a line with only tags applies to the next sentence
        continue;
      }
      sentences.push({ text: clean, tags, words: clean.split(" ") });
    }
  }
  return sentences;
};

const estimateTiming = (sentences) => {
  let t = 0.3;
  for (const s of sentences) {
    for (const w of s.words) {
      const len = Math.max(0.22, (1 / WORDS_PER_SEC) * (0.6 + w.text.length / 8));
      w.start = t;
      w.end = t + len;
      t += len;
      if (/[,;:]$/.test(w.text)) t += 0.15;
    }
    t += 0.35;
  }
  return t;
};

const align = (sentences, scriptText) => {
  const stat = fs.statSync(AUDIO_PATH);
  const key = crypto
    .createHash("sha1")
    .update(`${stat.size}:${stat.mtimeMs}:${scriptText}`)
    .digest("hex")
    .slice(0, 16);
  fs.mkdirSync(CACHE_DIR, { recursive: true });
  const cachePath = path.join(CACHE_DIR, `align-${key}.json`);
  if (fs.existsSync(cachePath)) {
    log("Using cached faster-whisper alignment.");
    return JSON.parse(fs.readFileSync(cachePath, "utf8"));
  }
  const wordsPath = path.join(CACHE_DIR, `words-${key}.json`);
  fs.writeFileSync(
    wordsPath,
    JSON.stringify(sentences.flatMap((s) => s.words.map((w) => w.text))),
  );
  log("Aligning voiceover with faster-whisper (word_timestamps=True)...");
  const out = execFileSync(
    PYTHON,
    [path.join(APP, "scripts", "align.py"), AUDIO_PATH, wordsPath],
    { encoding: "utf8", stdio: ["ignore", "pipe", "inherit"], maxBuffer: 64 * 1024 * 1024 },
  );
  const result = JSON.parse(out.trim().split(/\r?\n/).pop());
  fs.writeFileSync(cachePath, JSON.stringify(result));
  return result;
};

// Per-frame mouth openness as digits 0-9.
const mouthEnvelope = () => {
  const raw = execFileSync(
    "ffmpeg",
    ["-v", "error", "-i", AUDIO_PATH, "-ac", "1", "-ar", String(RATE), "-f", "s16le", "-"],
    { maxBuffer: 512 * 1024 * 1024 },
  );
  const pcm = new Int16Array(raw.buffer, raw.byteOffset, Math.floor(raw.length / 2));
  const hop = RATE / FPS;
  const rms = [];
  for (let i = 0; i < pcm.length; i += hop) {
    let sum = 0;
    const end = Math.min(pcm.length, i + hop);
    for (let j = i; j < end; j++) sum += pcm[j] * pcm[j];
    rms.push(Math.sqrt(sum / Math.max(1, end - i)));
  }
  const peak = [...rms].sort((x, y) => x - y)[Math.floor(rms.length * 0.95)] || 1;
  const gate = peak * 0.12;
  const n = rms.map((v) => Math.max(0, Math.min(1, (v - gate) / (peak - gate))));
  // local contrast so syllables flap
  const avg = n.map((_, i) => {
    let sum = 0;
    let c = 0;
    for (let j = i - 5; j <= i + 5; j++) if (n[j] !== undefined) (sum += n[j]), c++;
    return sum / c;
  });
  return n
    .map((v, i) => (v < 0.02 ? 0 : Math.max(0.15, Math.min(1, 0.3 + (v - avg[i]) * 0.9 + v * 0.35))))
    .map((v) => Math.round(v * 9))
    .join("");
};

const main = async () => {
  const scriptText = readScript();
  const parsed = parseScript(scriptText);
  const sentences = parsed.map((s) => ({
    text: s.text,
    tags: s.tags,
    words: s.words.map((text) => ({ text, start: 0, end: 0 })),
  }));

  const hasVoiceover = fs.existsSync(AUDIO_PATH);
  let duration = 0;
  let timing = "estimated";
  if (hasVoiceover) {
    try {
      const res = align(sentences, scriptText);
      let i = 0;
      for (const s of sentences) for (const w of s.words) Object.assign(w, res.words[i++]);
      duration = res.duration;
      timing = `faster-whisper (${res.matched}/${res.words.length} words matched)`;
    } catch (e) {
      console.warn("[prepare] WARNING: alignment failed, estimating timing instead:", e.message);
    }
  }
  if (timing === "estimated") {
    const est = estimateTiming(sentences);
    duration = Math.max(duration, est);
    if (hasVoiceover) {
      // Stretch the estimate to the real audio length.
      try {
        const audioSec = parseFloat(
          execFileSync(
            "ffprobe",
            ["-v", "error", "-show_entries", "format=duration", "-of", "csv=p=0", AUDIO_PATH],
            { encoding: "utf8" },
          ),
        );
        if (audioSec > 0) {
          const k = audioSec / est;
          for (const s of sentences) for (const w of s.words) { w.start *= k; w.end *= k; }
          duration = audioSec;
        }
      } catch {
        // ffprobe unavailable: keep the estimate.
      }
    }
  }
  for (const s of sentences) {
    s.start = s.words[0].start;
    s.end = s.words[s.words.length - 1].end;
  }

  let mouth;
  if (hasVoiceover) {
    try {
      mouth = mouthEnvelope();
    } catch (e) {
      console.warn("[prepare] WARNING: mouth envelope failed:", e.message);
    }
  }

  let hasSfx = false;
  try {
    const made = ensureSfx(SFX_DIR);
    if (made) log(`Generated ${made} sound effects.`);
    hasSfx = Object.keys(SFX).every((n) => fs.existsSync(path.join(SFX_DIR, `${n}.wav`)));
  } catch (e) {
    console.warn("[prepare] WARNING: sfx generation failed:", e.message);
  }

  let ai = null;
  if (process.env.AI !== "0") {
    try {
      ai = await direct(sentences.map((s) => s.text), CACHE_DIR, log);
      if (ai && process.env.AI_IMAGES !== "0") {
        ai = await makeAssets(ai, { cacheDir: ASSET_DIR, publicDir: AI_PUBLIC, python: PYTHON, log });
      }
    } catch (e) {
      console.warn("[prepare] WARNING: AI direction failed:", e.message);
    }
  }

  const timeline = {
    hasVoiceover,
    hasMusic: fs.existsSync(MUSIC_PATH),
    hasSfx,
    timing,
    durationInSeconds: Math.max(duration, sentences.at(-1)?.end ?? 1),
    sentences,
    mouth,
    ai,
  };
  fs.mkdirSync(path.dirname(OUT_PATH), { recursive: true });
  fs.writeFileSync(OUT_PATH, JSON.stringify(timeline, null, 1));
  log(
    `Wrote timeline: ${sentences.length} sentences, ${timeline.durationInSeconds.toFixed(2)}s, ` +
      `voiceover=${hasVoiceover}, timing=${timing}`,
  );
};

await main();

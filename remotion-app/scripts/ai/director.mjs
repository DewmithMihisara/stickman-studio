// Local LLM director via Ollama. Returns null when Ollama is unavailable.
import crypto from "node:crypto";
import fs from "node:fs";
import path from "node:path";
import { ACTIONS, EXPRESSIONS } from "../../src/puppet/types.ts";
import { HELD_PROPS, POP_KINDS } from "../../src/lib/vocab.ts";
import { GUEST_IDS } from "../../src/puppet/cast.ts";

const URL = process.env.OLLAMA_URL || "http://127.0.0.1:11434";
export const MODEL = process.env.OLLAMA_MODEL || "qwen2.5:7b";

const SYSTEM = `You direct short explainer videos starring a cartoon stickman in a suit.
You get numbered script lines. For EACH line, in order, decide how the character acts while saying it.
For each line:
- text: copy the line exactly.
- mood: one word for the feeling of this line.
- action and expression: fit THIS line's meaning and mood. Consecutive lines must use different actions.
- held: an object the character holds that fits this line, or "none". Most lines use "none".
- pops: 0-2 small icons for this line.
- metaphor: a concrete object (2-5 words) that pictures THIS line's idea, or "" if nothing fits. Never reuse a metaphor. About every second line gets one; it is drawn big next to the character.
- guest: a second character who stands next to the stickman when THIS line is about that kind of person: beginner (a newbie or everyday person), founder (a tech startup founder), skeptic (a critic or doubter), investor (a rich investor or client), worker (a shop or service worker), employee (a tired office worker). When a line mentions another person or group (a partner, rival, critic, customer, investor, worker), pick the closest one. Otherwise "none". About one line in five has a guest.
Then split the video into 3-5 scenes. start is the line number where the scene begins (the first is 0).
setting is a real place (3-8 words) where this part of the story happens. No people, no text, no abstract ideas.
Example for an unrelated video about sleep: mood "tired", action "facepalm", expression "sad", metaphor "phone glowing at midnight", setting "dark bedroom with a window".`;

const schema = (n) => ({
  type: "object",
  properties: {
    lines: {
      type: "array",
      minItems: n,
      maxItems: n,
      items: {
        type: "object",
        properties: {
          text: { type: "string" },
          mood: { type: "string" },
          action: { type: "string", enum: [...ACTIONS] },
          expression: { type: "string", enum: [...EXPRESSIONS] },
          held: { type: "string", enum: ["none", ...HELD_PROPS] },
          pops: { type: "array", items: { type: "string", enum: [...POP_KINDS] } },
          metaphor: { type: "string" },
          guest: { type: "string", enum: ["none", ...GUEST_IDS] },
        },
        required: ["text", "mood", "action", "expression", "held", "pops", "metaphor", "guest"],
      },
    },
    scenes: {
      type: "array",
      items: {
        type: "object",
        properties: { start: { type: "integer" }, setting: { type: "string" } },
        required: ["start", "setting"],
      },
    },
  },
  required: ["lines", "scenes"],
});

const pick = (v, list, fallback) => (list.includes(v) ? v : fallback);

// actions that suit each expression, used to break repeats
const FITS = {
  neutral: ["talk", "present", "point"],
  happy: ["thumbsUp", "present", "wave", "celebrate"],
  smug: ["present", "crossArms", "handsOnHips", "point"],
  shocked: ["stop", "panic", "facepalm"],
  panic: ["panic", "run", "stop"],
  thinking: ["think", "shrug", "talk"],
  angry: ["fistShake", "crossArms", "stop"],
  sad: ["facepalm", "shrug", "talk"],
  laughing: ["celebrate", "thumbsUp", "present"],
  confused: ["shrug", "think", "talk"],
  determined: ["point", "fistShake", "present"],
  deadpan: ["crossArms", "handsOnHips", "talk"],
  tired: ["facepalm", "shrug", "talk"],
};

const vary = (lines) => {
  for (let i = 1; i < lines.length; i++) {
    const prev = lines[i - 1].action;
    if (!prev || lines[i].action !== prev) continue;
    const options = FITS[lines[i].expression] ?? FITS.neutral;
    lines[i].action = options.find((a) => a !== prev) ?? "talk";
  }
  return lines;
};

export const clean = (raw, n) => {
  const lines = Array.from({ length: n }, (_, i) => {
    const l = raw?.lines?.[i] ?? {};
    return {
      action: pick(l.action, ACTIONS, null),
      expression: pick(l.expression, EXPRESSIONS, null),
      held: pick(l.held, HELD_PROPS, null),
      pops: (Array.isArray(l.pops) ? l.pops : []).filter((p) => POP_KINDS.includes(p)).slice(0, 2),
      metaphor: typeof l.metaphor === "string" ? l.metaphor.trim().slice(0, 60) : "",
      guest: pick(l.guest, GUEST_IDS, null),
    };
  });
  const scenes = (Array.isArray(raw?.scenes) ? raw.scenes : [])
    .filter((s) => Number.isInteger(s.start) && s.start >= 0 && s.start < n && typeof s.setting === "string")
    .map((s) => ({ start: s.start, setting: s.setting.trim().slice(0, 80) }))
    .sort((a, b) => a.start - b.start)
    .filter((s, i, a) => i === 0 || s.start !== a[i - 1].start);
  if (scenes.length && scenes[0].start !== 0) scenes[0].start = 0;
  return { model: MODEL, scenes, lines: vary(lines) };
};

export const ollamaReady = async () => {
  try {
    const r = await fetch(`${URL}/api/tags`, { signal: AbortSignal.timeout(2000) });
    const { models = [] } = await r.json();
    return models.some((m) => m.name === MODEL || m.name === `${MODEL}:latest`);
  } catch {
    return false;
  }
};

export const direct = async (texts, cacheDir, log = console.log) => {
  const key = crypto
    .createHash("sha1")
    .update(`${MODEL}\n${SYSTEM}\n${JSON.stringify(schema(texts.length))}\n${texts.join("\n")}`)
    .digest("hex")
    .slice(0, 16);
  const cachePath = path.join(cacheDir, `direct-${key}.json`);
  if (fs.existsSync(cachePath)) {
    log("Using cached AI direction.");
    return clean(JSON.parse(fs.readFileSync(cachePath, "utf8")), texts.length);
  }
  if (!(await ollamaReady())) {
    log(`Ollama or model ${MODEL} not available, using rule-based direction.`);
    return null;
  }
  log(`Directing ${texts.length} lines with ${MODEL}...`);
  const user = texts.map((t, i) => `${i}: ${t}`).join("\n");
  const r = await fetch(`${URL}/api/chat`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      model: MODEL,
      stream: false,
      keep_alive: 0,
      format: schema(texts.length),
      options: { temperature: 0.7, num_ctx: 8192 },
      messages: [
        { role: "system", content: SYSTEM },
        { role: "user", content: user },
      ],
    }),
    signal: AbortSignal.timeout(300000),
  });
  if (!r.ok) throw new Error(`ollama ${r.status}: ${await r.text()}`);
  const { message } = await r.json();
  const plan = clean(JSON.parse(message.content), texts.length);
  fs.mkdirSync(cacheDir, { recursive: true });
  fs.writeFileSync(cachePath, JSON.stringify(plan, null, 1));
  return plan;
};

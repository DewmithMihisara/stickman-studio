// Local LLM director via Ollama. Returns null when Ollama is unavailable.
import crypto from "node:crypto";
import fs from "node:fs";
import path from "node:path";
import { ACTIONS, EXPRESSIONS } from "../../src/puppet/types.ts";
import { HELD_PROPS, POP_KINDS } from "../../src/lib/vocab.ts";

const URL = process.env.OLLAMA_URL || "http://127.0.0.1:11434";
export const MODEL = process.env.OLLAMA_MODEL || "qwen2.5:7b";

const SYSTEM = `You direct short explainer videos starring cartoon stickmen.
For every numbered script line choose how the main character acts, plus simple visual metaphors.
Rules:
- action and expression must match the meaning and emotion of the line. Vary them; avoid repeating the same action twice in a row.
- held is an object the character holds, or "none".
- pops: 0-2 small icons that pop up next to the character.
- metaphor: a short concrete object (2-5 words) that visualizes the idea, e.g. "leaking piggy bank", "melting ice cube". Empty string if none fits. Use metaphors on about half the lines.
- scenes: split the video into 3-5 scenes. start is the line number where the scene begins (first is 0). setting is a short description of a place or backdrop without people or text, e.g. "cozy coffee shop interior", "night city skyline".`;

const schema = (n) => ({
  type: "object",
  properties: {
    scenes: {
      type: "array",
      items: {
        type: "object",
        properties: { start: { type: "integer" }, setting: { type: "string" } },
        required: ["start", "setting"],
      },
    },
    lines: {
      type: "array",
      minItems: n,
      maxItems: n,
      items: {
        type: "object",
        properties: {
          action: { type: "string", enum: [...ACTIONS] },
          expression: { type: "string", enum: [...EXPRESSIONS] },
          held: { type: "string", enum: ["none", ...HELD_PROPS] },
          pops: { type: "array", items: { type: "string", enum: [...POP_KINDS] } },
          metaphor: { type: "string" },
        },
        required: ["action", "expression", "held", "pops", "metaphor"],
      },
    },
  },
  required: ["scenes", "lines"],
});

const pick = (v, list, fallback) => (list.includes(v) ? v : fallback);

export const clean = (raw, n) => {
  const lines = Array.from({ length: n }, (_, i) => {
    const l = raw?.lines?.[i] ?? {};
    return {
      action: pick(l.action, ACTIONS, null),
      expression: pick(l.expression, EXPRESSIONS, null),
      held: pick(l.held, HELD_PROPS, null),
      pops: (Array.isArray(l.pops) ? l.pops : []).filter((p) => POP_KINDS.includes(p)).slice(0, 2),
      metaphor: typeof l.metaphor === "string" ? l.metaphor.trim().slice(0, 60) : "",
    };
  });
  const scenes = (Array.isArray(raw?.scenes) ? raw.scenes : [])
    .filter((s) => Number.isInteger(s.start) && s.start >= 0 && s.start < n && typeof s.setting === "string")
    .map((s) => ({ start: s.start, setting: s.setting.trim().slice(0, 80) }))
    .sort((a, b) => a.start - b.start)
    .filter((s, i, a) => i === 0 || s.start !== a[i - 1].start);
  if (scenes.length && scenes[0].start !== 0) scenes[0].start = 0;
  return { model: MODEL, scenes, lines };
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
  const key = crypto.createHash("sha1").update(`${MODEL}\n${texts.join("\n")}`).digest("hex").slice(0, 16);
  const cachePath = path.join(cacheDir, `direct-${key}.json`);
  if (fs.existsSync(cachePath)) {
    log("Using cached AI direction.");
    return JSON.parse(fs.readFileSync(cachePath, "utf8"));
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
      options: { temperature: 0.5, num_ctx: 8192 },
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

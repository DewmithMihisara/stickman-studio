// Local LLM director via Ollama. Returns null when Ollama is unavailable.
import crypto from "node:crypto";
import fs from "node:fs";
import path from "node:path";
import { ACTIONS, EXPRESSIONS } from "../../src/puppet/types.ts";
import { HELD_PROPS, POP_KINDS } from "../../src/lib/vocab.ts";
import { GUEST_IDS } from "../../src/puppet/cast.ts";

const URL = process.env.OLLAMA_URL || "http://127.0.0.1:11434";
export const MODEL = process.env.OLLAMA_MODEL || "qwen2.5:7b";
const BATCH = 5;

const SYSTEM = `You direct short explainer videos starring a cartoon stickman in a suit who narrates the story.
You get the whole script for context, then the numbered lines you must direct. Direct ONLY those lines, in order.
For each line:
- text: copy the line exactly.
- mood: one or two words for how the narrator feels saying THIS line (proud, worried, surprised, excited, curious, frustrated, confident, amused).
- expression: the face for that mood. proud/confident = smug, worried = panic or sad, surprised = shocked, excited = happy, curious = thinking, frustrated = angry, amused = laughing, serious = determined. A problem in the story is usually shocked or worried. Travelling, building or launching something is determined or happy. Use angry only when the narrator is mad at someone.
- action: a gesture that acts out THIS line. Introducing someone = present or wave, a problem = stop or facepalm, a plan or step = point or present, a big claim = celebrate or handsOnHips, a question or doubt = shrug or think, travelling = walk, speed = run.
- held: an object the character holds only if the line is about it, else "none".
- picture: the main real thing this line talks about, drawn literally (2-5 words), e.g. "computer chips", "server racks", "power lines", "nuclear reactor", "smartphone", "stack of cash", "world map". Use a noun from the line. Never use symbols like cages, chains or sponges, and never logos or brand names. "" only if the line names nothing concrete.
- pops: 0-2 small icons, only when the line says that word: coin/moneyStack = money, clock = time, lightning = power or speed, chartUp/chartDown = growth or drop, trophy = winning, fire = boom, bomb = danger, check = solved, cross = failure, question = a question. Most lines have [] or 1 pop.
- guest: a second character who stands next to the stickman when THIS line is about that kind of person: beginner (a newbie or everyday person), founder (a tech startup founder), skeptic (a critic or doubter), investor (a rich investor or client), worker (a shop or service worker), employee (a tired office worker). Pick the closest one when a line mentions another person or group, else "none".
Neighbouring lines must not share the same action, expression or picture.`;

const SCENES = `Split this video script into 3-5 scenes. start is the line number where a scene begins (the first is 0).
setting is a real place (3-8 words) where that part of the story happens, e.g. "office with desks", "bank with stock charts", "city street", "living room", "factory floor". No people, no text, no abstract ideas.`;

const lineSchema = (n) => ({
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
          expression: { type: "string", enum: [...EXPRESSIONS] },
          action: { type: "string", enum: [...ACTIONS] },
          held: { type: "string", enum: ["none", ...HELD_PROPS] },
          picture: { type: "string" },
          pops: { type: "array", items: { type: "string", enum: [...POP_KINDS] } },
          guest: { type: "string", enum: ["none", ...GUEST_IDS] },
        },
        required: ["text", "mood", "expression", "action", "held", "picture", "pops", "guest"],
      },
    },
  },
  required: ["lines"],
});

const sceneSchema = {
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
  },
  required: ["scenes"],
};

// a pop is kept only when the line says something it pictures
const POP_WORDS = {
  coin: /\$|\b(money|cash|coins?|dollars?|pay\w*|paid|price\w*|cost\w*|fortune|cheap|expensive|spend\w*)\b/,
  moneyStack: /\$|\b(money|cash|millions?|billions?|trillions?|fortune|rich|wealth\w*|funds?|invest\w*|dollars?)\b/,
  clock: /\b(time|clock|days?|daily|hours?|minutes?|years?|months?|weeks?|late|soon|until|slow\w*|wait\w*|forever)\b/,
  chartUp: /\b(grow\w*|growth|boom\w*|rise|rising|smarter|bigger|increase\w*|profit\w*|record|soar\w*|up)\b/,
  chartDown: /\b(drop\w*|fall\w*|fell|crash\w*|los[et]\w*|down|declin\w*|shrink\w*)\b/,
  lightning: /\b(power\w*|electric\w*|energy|grid|fast\w*|speed|quick\w*|spark\w*|charge\w*|volt\w*)\b/,
  heart: /\b(love\w*|hearts?|like|fans?)\b/,
  check: /\b(right|correct|done|works?|pass\w*|solv\w*|fix\w*|yes)\b/,
  cross: /\b(wrong|no|not|never|can't|cannot|don't|won't|useless|fail\w*|stop\w*|wall|bottleneck|without)\b/,
  exclaim: /!|\b(wow|huge|massive|biggest|insane)\b/,
  question: /\?|\b(why|how|what|who)\b/,
  trophy: /\b(win\w*|won|best|champion\w*|biggest|first|own)\b/,
  fire: /\b(fire|hot|burn\w*|boom\w*|spark\w*|explod\w*)\b/,
  bomb: /\b(danger\w*|risk\w*|crash\w*|bomb|disaster|threat\w*|brick wall)\b/,
};

const GUEST_WORDS = [
  ["skeptic", /\b(critics?|doubt\w*|skeptic\w*|haters?|everyone thinks|people think|nobody believe\w*)\b/],
  ["investor", /\b(investors?|funds?|bankers?|backers?|shareholders?|vcs?)\b/],
  ["founder", /\b(competitors?|rivals?|founders?|startups?|ceos?)\b/],
  ["employee", /\b(employees?|staff|coworkers?|colleagues?|engineers?)\b/],
  ["worker", /\b(workers?|cashiers?|waiters?|drivers?)\b/],
  ["beginner", /\b(people|users?|customers?|everyone|beginners?|newbies?|kids?|students?)\b/],
];

const NO_PICTURE = /^(none|n\/a|nothing|null)$|\blogo\b/i;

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

const picture = (l) => {
  const s = typeof l.picture === "string" ? l.picture : typeof l.metaphor === "string" ? l.metaphor : "";
  return s.split(/[,;]| and /)[0].trim().slice(0, 60);
};

export const clean = (raw, n, texts = []) => {
  const seen = new Set();
  const lines = Array.from({ length: n }, (_, i) => {
    const l = raw?.lines?.[i] ?? {};
    const text = (texts[i] ?? "").toLowerCase();
    let metaphor = picture(l);
    if (seen.has(metaphor.toLowerCase()) || NO_PICTURE.test(metaphor)) metaphor = "";
    if (metaphor) seen.add(metaphor.toLowerCase());
    return {
      action: pick(l.action, ACTIONS, null),
      expression: pick(l.expression, EXPRESSIONS, null),
      held: pick(l.held, HELD_PROPS, null),
      pops: (Array.isArray(l.pops) ? l.pops : [])
        .filter((p, k, a) => POP_KINDS.includes(p) && a.indexOf(p) === k)
        .filter((p) => !texts.length || POP_WORDS[p]?.test(text))
        .slice(0, 2),
      metaphor,
      guest: pick(l.guest, GUEST_IDS, null),
    };
  });
  // bring in a guest when a line names a group, but not on back-to-back lines
  lines.forEach((l, i) => {
    if (l.guest || !texts[i] || lines[i - 1]?.guest || l.action === "walk" || l.action === "run") return;
    const hit = GUEST_WORDS.find(([, re]) => re.test(texts[i].toLowerCase()));
    if (hit) l.guest = hit[0];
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

const chat = async (system, user, format, keep = true) => {
  const r = await fetch(`${URL}/api/chat`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      model: MODEL,
      stream: false,
      keep_alive: keep ? "5m" : 0,
      format,
      options: { temperature: 0.5, num_ctx: 8192 },
      messages: [
        { role: "system", content: system },
        { role: "user", content: user },
      ],
    }),
    signal: AbortSignal.timeout(300000),
  });
  if (!r.ok) throw new Error(`ollama ${r.status}: ${await r.text()}`);
  const { message } = await r.json();
  return JSON.parse(message.content);
};

export const direct = async (texts, cacheDir, log = console.log) => {
  const key = crypto
    .createHash("sha1")
    .update(`${MODEL}\n${SYSTEM}\n${SCENES}\n${BATCH}\n${JSON.stringify(lineSchema(1))}\n${texts.join("\n")}`)
    .digest("hex")
    .slice(0, 16);
  const cachePath = path.join(cacheDir, `direct-${key}.json`);
  if (fs.existsSync(cachePath)) {
    log("Using cached AI direction.");
    return clean(JSON.parse(fs.readFileSync(cachePath, "utf8")), texts.length, texts);
  }
  if (!(await ollamaReady())) {
    log(`Ollama or model ${MODEL} not available, using rule-based direction.`);
    return null;
  }
  const script = texts.map((t, i) => `${i}: ${t}`).join("\n");
  const raw = { lines: [], scenes: [] };
  for (let from = 0; from < texts.length; from += BATCH) {
    const to = Math.min(texts.length, from + BATCH);
    log(`Directing lines ${from + 1}-${to} of ${texts.length} with ${MODEL}...`);
    const prev = raw.lines.slice(-1)[0];
    const user = [
      `Whole script:\n${script}`,
      prev ? `The line before was directed as: action ${prev.action}, expression ${prev.expression}.` : "",
      `Direct lines ${from} to ${to - 1}:\n${texts.slice(from, to).map((t, i) => `${from + i}: ${t}`).join("\n")}`,
    ]
      .filter(Boolean)
      .join("\n\n");
    const out = await chat(SYSTEM, user, lineSchema(to - from));
    const got = Array.isArray(out?.lines) ? out.lines : [];
    for (let k = 0; k < to - from; k++) raw.lines.push(got[k] ?? {});
  }
  log("Splitting scenes...");
  raw.scenes = (await chat(SCENES, script, sceneSchema, false))?.scenes ?? [];
  fs.mkdirSync(cacheDir, { recursive: true });
  fs.writeFileSync(cachePath, JSON.stringify(raw, null, 1));
  return clean(raw, texts.length, texts);
};

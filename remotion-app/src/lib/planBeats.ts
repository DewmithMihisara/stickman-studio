import {
  ACCESSORIES,
  Accessory,
  Effect,
  EFFECTS,
  HELD_PROPS,
  HeldProp,
  Pose,
  POSES,
} from "../components/Stickman";
import { POP_KINDS, PopKind } from "../components/CartoonProps";
import { GUEST_IDS } from "../puppet/cast";
import { ActionName, ACTIONS, Expression, EXPRESSIONS } from "../puppet/types";

export type Word = { text: string; start: number; end: number };
export type Sentence = {
  text: string;
  tags: string[];
  start: number;
  end: number;
  words: Word[];
};
export type Timeline = {
  hasVoiceover: boolean;
  hasMusic?: boolean;
  hasSfx?: boolean;
  timing: string;
  durationInSeconds: number;
  sentences: Sentence[];
  mouth?: string;
  ai?: AiPlan | null;
};

export type AiLine = {
  action: ActionName | null;
  expression: Expression | null;
  held: HeldProp | null;
  pops: PopKind[];
  metaphor: string;
  guest?: string | null;
  image?: string;
};
export type AiScene = { start: number; setting: string; image?: string };
export type AiPlan = { model: string; scenes: AiScene[]; lines: AiLine[] };

export type Beat = {
  index: number;
  sentence: number;
  tags: string[];
  text: string;
  startFrame: number;
  endFrame: number;
  pose: Pose;
  action?: ActionName;
  expression: Expression;
  metaphor?: string;
  metaphorImage?: string;
  /** Side character standing next to the boss. */
  guest?: string;
  /** Comic burst behind the character. */
  burst: boolean;
  facing: "left" | "right";
  heldProp?: HeldProp;
  signText?: string;
  accessories: Accessory[];
  effects: Effect[];
  pops: PopKind[];
  zoom: number;
  shake: boolean;
  x: number;
  accent: string;
};

type Rule = {
  re: RegExp;
  pose?: Pose;
  expression?: Expression;
  held?: HeldProp;
  pops?: PopKind[];
  effects?: Effect[];
  accessories?: Accessory[];
  shake?: boolean;
};

// Earlier rules win for each field.
const RULES: Rule[] = [
  { re: /\b(fast|run|running|quick|quickly|hurry|rush|race|automate|escape)\b/, pose: "running", pops: ["lightning"] },
  { re: /\b(win|won|yes|success|amazing|winner|champion|finally|explode)\b/, pose: "armsUp", expression: "smug", pops: ["trophy"] },
  { re: /\b(angry|hate|worst|stupid|mad|annoying|forgot|furious)\b/, expression: "angry", effects: ["steam"], shake: true },
  { re: /\b(broke|debt|lose|lost|poor|scam|fail|failed)\b/, expression: "shocked", pops: ["chartDown"], effects: ["sweat"] },
  { re: /\b(idea|secret|trick|hack|tip|smart|realize|genius)\b/, expression: "smug", effects: ["lightbulb"] },
  { re: /\b(rich|millionaire|wealthy|luxury)\b/, accessories: ["topHat"], pops: ["moneyStack"] },
  { re: /\b(king|queen|boss)\b/, accessories: ["crown"] },
  { re: /\b(cool|easy|chill)\b/, accessories: ["sunglasses"], expression: "smug" },
  { re: /\b(study|learn|read|science|research|nerd)\b/, accessories: ["glasses"], expression: "thinking" },
  { re: /\b(work|job|office|business|career|salary)\b/, held: "briefcase", accessories: ["tie"] },
  { re: /\b(coffee|latte)\b/, held: "coffee" },
  { re: /\b(phone|app|apps|subscriptions?|online|scroll|scrolling|social)\b/, held: "phone" },
  { re: /\$|\b(money|cash|dollars?|pay|paid|savings?|cents?|price|cost|buy|bought|spend|spent|budget)\b/, held: "money", pops: ["coin", "moneyStack"] },
  { re: /\b(fortune|millions?|billions?|trillions?|wealth)\b/, pops: ["moneyStack"] },
  { re: /\b(power|electricity|energy|grid|electric)\b/, pops: ["lightning"] },
  { re: /\b(grow|growth|increase|profit|invest|investing|double)\b/, pops: ["chartUp"] },
  { re: /\b(time|year|years|day|daily|minutes?|hours?|late|forever|week|month)\b/, pops: ["clock"] },
  { re: /\b(danger|risk|crash|disaster|bomb|trap)\b/, pops: ["bomb"], shake: true },
  { re: /\b(fire|hot|burn|burning)\b/, pops: ["fire"] },
  { re: /\b(love|heart|like)\b/, pops: ["heart"] },
  { re: /\b(wrong|never|stop|don't|mistake|not)\b/, pops: ["cross"] },
  { re: /\b(right|correct|done|works?)\b/, pops: ["check"] },
  { re: /\b(but|however|actually|maybe|why|what|who|confused)\b/, pose: "shrugging" },
  { re: /\b(you|your|look|this|here|that's)\b/, pose: "pointing" },
  { re: /\b(think|wonder|thinking|hmm|consider)\b/, expression: "thinking" },
];

const ACCENTS = ["#ffd23f", "#8ecae6", "#ffadad", "#b9fbc0", "#cdb4db", "#ffc6a5"];
const ZOOMS = [1.0, 1.14, 1.05, 1.22, 1.08];
const IDLE_POSES: Pose[] = ["idle", "pointing", "idle", "shrugging"];

const MAX_BEAT_SEC = 3.0;
// actions where the right hand is near the face or body
const HANDS_BUSY: ActionName[] = ["think", "facepalm", "crossArms", "handsOnHips", "panic", "shrug", "celebrate", "fistShake"];

// Split long sentences so the visuals change every ~1.5-3s.
const chunkSentence = (s: Sentence): { words: Word[]; tags: string[] }[] => {
  const dur = s.end - s.start;
  if (dur <= MAX_BEAT_SEC || s.words.length < 6) return [{ words: s.words, tags: s.tags }];
  const pieces = Math.ceil(dur / MAX_BEAT_SEC);
  const out: { words: Word[]; tags: string[] }[] = [];
  let rest = s.words;
  for (let p = pieces; p > 1 && rest.length >= 6; p--) {
    const target = Math.round(rest.length / p);
    // Prefer breaking right after a comma near the target.
    let cut = target;
    for (let d = 0; d <= 2; d++) {
      if (/[,;:]$/.test(rest[target - 1 + d]?.text ?? "")) {
        cut = target + d;
        break;
      }
      if (/[,;:]$/.test(rest[target - 1 - d]?.text ?? "")) {
        cut = target - d;
        break;
      }
    }
    cut = Math.max(3, Math.min(rest.length - 3, cut));
    out.push({ words: rest.slice(0, cut), tags: out.length === 0 ? s.tags : [] });
    rest = rest.slice(cut);
  }
  out.push({ words: rest, tags: out.length === 0 ? s.tags : [] });
  return out;
};

const BURST_GAP_SEC = 8;

export const planBeats = (timeline: Timeline, fps: number, totalFrames: number): Beat[] => {
  const chunks = timeline.sentences
    .flatMap((s, si) => chunkSentence(s).map((c) => ({ ...c, sentence: si })))
    .filter((c) => c.words.length);
  const beats: Beat[] = [];
  // a with:<id> tag keeps the guest on screen until solo or another with:
  let taggedGuest: string | undefined;
  let lastBurst = -Infinity;
  chunks.forEach((chunk, i) => {
    const text = chunk.words.map((w) => w.text).join(" ");
    const lower = text.toLowerCase();
    const tags = chunk.tags;

    let pose: Pose | undefined = POSES.find((p) => tags.includes(p.toLowerCase()));
    let expression: Expression | undefined = EXPRESSIONS.find((e) => tags.includes(e));
    let action: ActionName | undefined = ACTIONS.find((a) => tags.includes(a.toLowerCase()));
    let held: HeldProp | undefined;
    let signText: string | undefined;
    let shake = tags.includes("shake");
    const pops = new Set<PopKind>();
    const effects = new Set<Effect>();
    const accessories = new Set<Accessory>();

    for (const t of tags) {
      const [k, v] = t.includes(":") ? t.split(":") : [t, t];
      if (t === "solo") taggedGuest = undefined;
      if (k === "with" && GUEST_IDS.includes(v)) taggedGuest = v;
      if (k === "sign") {
        held = "sign";
        signText = t.includes(":") ? v.replace(/_/g, " ") : undefined;
      }
      if ((k === "prop" || k === "hold") && HELD_PROPS.includes(v as HeldProp)) held = v as HeldProp;
      else if (HELD_PROPS.includes(v as HeldProp)) held = v as HeldProp;
      const pk = POP_KINDS.find((p) => p.toLowerCase() === v);
      if (pk) pops.add(pk);
      const ef = EFFECTS.find((e) => e.toLowerCase() === v);
      if (ef) effects.add(ef);
      const ac = ACCESSORIES.find((a) => a.toLowerCase() === v);
      if (ac) accessories.add(ac);
    }

    const line = timeline.ai?.lines[chunk.sentence];
    const firstChunk = i === 0 || chunks[i - 1].sentence !== chunk.sentence;
    if (line) {
      if (firstChunk) {
        action ??= line.action ?? undefined;
        held ??= line.held ?? undefined;
        line.pops.forEach((p) => pops.add(p));
      }
      expression ??= line.expression ?? undefined;
    }

    for (const r of RULES) {
      if (!r.re.test(lower)) continue;
      pose ??= r.pose;
      expression ??= r.expression;
      held ??= r.held;
      r.pops?.forEach((p) => pops.add(p));
      r.effects?.forEach((e) => effects.add(e));
      r.accessories?.forEach((a) => accessories.add(a));
      if (r.shake) shake = true;
    }

    const exclaim = /!/.test(text);
    const question = /\?/.test(text);
    if (exclaim) {
      shake = true;
      expression ??= "shocked";
      if (pops.size === 0) pops.add("exclaim");
    }
    if (question) {
      expression ??= "thinking";
      if (!effects.has("lightbulb")) effects.add("question");
      if (pose === undefined) pose = "shrugging";
    }
    if (expression === "angry") shake = true;

    const acting = action ?? (pose === "armsUp" ? "celebrate" : pose === "shrugging" ? "shrug" : undefined);
    if (held && acting && HANDS_BUSY.includes(acting) && !tags.some((t) => t.startsWith("sign") || t.startsWith("prop"))) {
      held = undefined;
    }

    const running = pose === "running" || action === "run" || action === "walk";
    const guest = running ? undefined : (taggedGuest ?? line?.guest ?? undefined);

    const startSec = i === 0 ? 0 : chunk.words[0].start;
    const big = shake && (expression === "shocked" || expression === "angry" || expression === "panic");
    const burst = tags.includes("burst") || (big && startSec - lastBurst >= BURST_GAP_SEC);
    if (burst) lastBurst = startSec;

    const prev = beats[beats.length - 1];
    if (!pose) {
      pose = IDLE_POSES[i % IDLE_POSES.length];
      if (prev && prev.pose === pose) pose = IDLE_POSES[(i + 1) % IDLE_POSES.length];
    }
    expression ??= i % 2 === 0 ? "neutral" : "smug";

    // Character sits on the left when pointing/props, to leave room for the pops.
    const popsArr = guest ? [] : [...pops].slice(0, 3);
    const pointing = pose === "pointing" || action === "point" || action === "present";
    const metaphor = !guest && firstChunk && line?.metaphor ? line.metaphor : undefined;
    const side = guest ? -1 : pointing || popsArr.length > 0 || metaphor ? (i % 2 === 0 ? -1 : 1) : 0;
    const x = guest ? 300 : 540 + side * 150;
    const facing: "left" | "right" =
      running || guest ? "right" : side > 0 ? "left" : side < 0 ? "right" : i % 2 ? "left" : "right";

    beats.push({
      index: i,
      sentence: chunk.sentence,
      tags,
      text,
      startFrame: Math.max(0, Math.round(startSec * fps)),
      endFrame: totalFrames,
      pose,
      action,
      metaphor,
      metaphorImage: metaphor ? line?.image : undefined,
      guest,
      burst,
      expression,
      facing,
      heldProp: held,
      signText,
      accessories: [...accessories],
      effects: [...effects].slice(0, 2),
      pops: popsArr,
      zoom: guest ? 1 : shake ? 1.18 : ZOOMS[i % ZOOMS.length],
      shake,
      x,
      accent: ACCENTS[i % ACCENTS.length],
    });
  });

  // Ensure strictly increasing starts and chain ends.
  for (let i = 1; i < beats.length; i++) {
    beats[i].startFrame = Math.max(beats[i].startFrame, beats[i - 1].startFrame + 1);
  }
  for (let i = 0; i < beats.length - 1; i++) beats[i].endFrame = beats[i + 1].startFrame;
  return beats;
};

export const beatAt = (beats: Beat[], frame: number): number => {
  let idx = 0;
  for (let i = 0; i < beats.length; i++) if (beats[i].startFrame <= frame) idx = i;
  return idx;
};

import { SetName, SETS } from "../components/Sets";
import { AiPlan, Beat } from "./planBeats";
import { Theme, THEME_CYCLE, THEMES } from "./themes";

export type TransitionKind = "wipe" | "iris";
export type Scene = { startFrame: number; theme: Theme; cut: TransitionKind; x: number; set: SetName; image?: string };

const SET_WORDS: [SetName, RegExp][] = [
  ["finance", /\b(bank|money|invest\w*|stocks?|market|prices?|dollars?|funds?|trading|financ\w*|cash|profit|revenue|billions?|trillions?|millions?|costs?|pay\w*)\b/i],
  ["office", /\b(office|desk|meeting|boardroom|factory|servers?|lab|boss|jobs?|work\w*|company|employees?|startups?|team|email|ceo|business)\b/i],
  ["home", /\b(home|house|room|bed\w*|kitchen|family|couch|sofa|living)\b/i],
  ["city", /\b(city|street|road|town|world|country|travel\w*|outside|downtown|globe|abroad|cities)\b/i],
];
const SET_CYCLE: SetName[] = ["studio", "office", "finance", "home", "city"];

const pickSet = (tags: string[], hint: string, prev: SetName[]): SetName => {
  const tagged = tags.find((t) => t.startsWith("set:"))?.slice(4) as SetName | undefined;
  if (tagged && SETS.includes(tagged)) return tagged;
  const last = prev[prev.length - 1];
  const words = SET_WORDS.find(([, re]) => re.test(hint))?.[0];
  // same set at most twice in a row
  const stale = (s: SetName) => s === last && prev[prev.length - 2] === last;
  if (words && !stale(words)) return words;
  const start = last ? SET_CYCLE.indexOf(last) + 1 : 0;
  return [0, 1, 2, 3, 4].map((k) => SET_CYCLE[(start + k) % SET_CYCLE.length]).find((s) => s !== last)!;
};

const MIN_GAP_SEC = 6;

export const planScenes = (beats: Beat[], fps: number, ai?: AiPlan | null): Scene[] => {
  const scenes: Scene[] = [];
  const aiStarts = new Map((ai?.scenes ?? []).map((s) => [s.start, s]));
  beats.forEach((b, i) => {
    const themeTag = b.tags.find((t) => THEMES[t] || THEMES[t.replace(/^scene:/, "")]);
    const forced = b.tags.includes("scene") || themeTag !== undefined || b.tags.some((t) => t.startsWith("set:"));
    const last = scenes[scenes.length - 1];
    const newSentence = i > 0 && b.sentence !== beats[i - 1].sentence;
    const gapOk = !last || b.startFrame - last.startFrame >= MIN_GAP_SEC * fps;
    const aiScene = i === 0 || newSentence ? aiStarts.get(b.sentence) : undefined;
    const natural = aiStarts.size ? aiScene !== undefined : newSentence && gapOk;
    if (i > 0 && !forced && !natural) return;
    const n = scenes.length;
    const theme = themeTag ? THEMES[themeTag.replace(/^scene:/, "")] : THEMES[THEME_CYCLE[n % THEME_CYCLE.length]];
    if (last && last.theme.id === theme.id && !forced && !aiScene) return;
    const hint = aiScene?.setting ?? beats.filter((x) => x.sentence === b.sentence).map((x) => x.text).join(" ");
    const set = pickSet(b.tags, hint, scenes.map((s) => s.set));
    scenes.push({ startFrame: b.startFrame, theme, cut: n % 2 ? "iris" : "wipe", x: b.x, set, image: aiScene?.image });
  });
  return scenes;
};

export const sceneAt = (scenes: Scene[], frame: number): number => {
  let idx = 0;
  for (let i = 0; i < scenes.length; i++) if (scenes[i].startFrame <= frame) idx = i;
  return idx;
};

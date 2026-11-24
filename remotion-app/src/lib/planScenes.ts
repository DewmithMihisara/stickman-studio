import { AiPlan, Beat } from "./planBeats";
import { Theme, THEME_CYCLE, THEMES } from "./themes";

export type TransitionKind = "wipe" | "iris";
export type Scene = { startFrame: number; theme: Theme; cut: TransitionKind; x: number; image?: string };

const MIN_GAP_SEC = 6;

export const planScenes = (beats: Beat[], fps: number, ai?: AiPlan | null): Scene[] => {
  const scenes: Scene[] = [];
  const aiStarts = new Map((ai?.scenes ?? []).map((s) => [s.start, s]));
  beats.forEach((b, i) => {
    const themeTag = b.tags.find((t) => THEMES[t] || THEMES[t.replace(/^scene:/, "")]);
    const forced = b.tags.includes("scene") || themeTag !== undefined;
    const last = scenes[scenes.length - 1];
    const newSentence = i > 0 && b.sentence !== beats[i - 1].sentence;
    const gapOk = !last || b.startFrame - last.startFrame >= MIN_GAP_SEC * fps;
    const aiScene = i === 0 || newSentence ? aiStarts.get(b.sentence) : undefined;
    const natural = aiStarts.size ? aiScene !== undefined : newSentence && gapOk;
    if (i > 0 && !forced && !natural) return;
    const n = scenes.length;
    const theme = themeTag ? THEMES[themeTag.replace(/^scene:/, "")] : THEMES[THEME_CYCLE[n % THEME_CYCLE.length]];
    if (last && last.theme.id === theme.id && !forced && !aiScene) return;
    scenes.push({ startFrame: b.startFrame, theme, cut: n % 2 ? "iris" : "wipe", x: b.x, image: aiScene?.image });
  });
  return scenes;
};

export const sceneAt = (scenes: Scene[], frame: number): number => {
  let idx = 0;
  for (let i = 0; i < scenes.length; i++) if (scenes[i].startFrame <= frame) idx = i;
  return idx;
};

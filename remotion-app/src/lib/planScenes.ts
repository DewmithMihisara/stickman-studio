import { Beat } from "./planBeats";
import { Theme, THEME_CYCLE, THEMES } from "./themes";

export type TransitionKind = "wipe" | "iris";
export type Scene = { startFrame: number; theme: Theme; transition: TransitionKind; x: number };

const MIN_GAP_SEC = 6;

export const planScenes = (beats: Beat[], fps: number): Scene[] => {
  const scenes: Scene[] = [];
  beats.forEach((b, i) => {
    const themeTag = b.tags.find((t) => THEMES[t] || THEMES[t.replace(/^scene:/, "")]);
    const forced = b.tags.includes("scene") || themeTag !== undefined;
    const last = scenes[scenes.length - 1];
    const newSentence = i > 0 && b.sentence !== beats[i - 1].sentence;
    const gapOk = !last || b.startFrame - last.startFrame >= MIN_GAP_SEC * fps;
    if (i > 0 && !forced && !(newSentence && gapOk)) return;
    const n = scenes.length;
    const theme = themeTag ? THEMES[themeTag.replace(/^scene:/, "")] : THEMES[THEME_CYCLE[n % THEME_CYCLE.length]];
    if (last && last.theme.id === theme.id && !forced) return;
    scenes.push({ startFrame: b.startFrame, theme, transition: n % 2 ? "iris" : "wipe", x: b.x });
  });
  return scenes;
};

export const sceneAt = (scenes: Scene[], frame: number): number => {
  let idx = 0;
  for (let i = 0; i < scenes.length; i++) if (scenes[i].startFrame <= frame) idx = i;
  return idx;
};

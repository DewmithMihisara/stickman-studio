import { PopKind } from "../components/CartoonProps";
import { Beat } from "./planBeats";

export type SfxName = "pop" | "whoosh" | "ding" | "boom" | "buzz" | "tick";
export type Cue = { frame: number; name: SfxName; volume: number };

const GOOD: PopKind[] = ["check", "trophy", "chartUp", "heart"];
const BAD: PopKind[] = ["cross", "chartDown"];

export const planSfx = (beats: Beat[], sceneStarts: number[] = []): Cue[] => {
  const cues: Cue[] = [];
  beats.forEach((b, i) => {
    const prev = beats[i - 1];
    if (sceneStarts.includes(b.startFrame)) cues.push({ frame: b.startFrame - 8, name: "whoosh", volume: 0.55 });
    else if (prev && (prev.x !== b.x || b.pose === "running")) cues.push({ frame: b.startFrame - 4, name: "whoosh", volume: 0.35 });
    else if (prev) cues.push({ frame: b.startFrame, name: "tick", volume: 0.25 });
    if (b.shake) cues.push({ frame: b.startFrame, name: "boom", volume: 0.45 });
    b.pops.forEach((p, k) => {
      const f = b.startFrame + 2 + k * 4;
      cues.push({ frame: f, name: "pop", volume: 0.4 });
      if (GOOD.includes(p)) cues.push({ frame: f + 2, name: "ding", volume: 0.3 });
      if (BAD.includes(p)) cues.push({ frame: f + 2, name: "buzz", volume: 0.28 });
    });
    if (b.effects.includes("lightbulb")) cues.push({ frame: b.startFrame + 6, name: "ding", volume: 0.3 });
  });
  // drop repeats of the same sound that are too close
  const last: Partial<Record<SfxName, number>> = {};
  return cues
    .filter((c) => c.frame >= 0)
    .sort((a, b) => a.frame - b.frame)
    .filter((c) => {
      const ok = last[c.name] === undefined || c.frame - (last[c.name] as number) >= 6;
      if (ok) last[c.name] = c.frame;
      return ok;
    });
};

import { Timeline, Word } from "./planBeats";

// 0..1 mouth openness for a frame.
export const mouthAt = (timeline: Timeline, words: Word[], frame: number, fps: number): number => {
  if (timeline.mouth) {
    const d = timeline.mouth.charCodeAt(Math.max(0, frame)) - 48;
    return d >= 0 && d <= 9 ? d / 9 : 0;
  }
  // fallback: flap while a word is spoken
  const t = frame / fps;
  const w = words.find((x) => t >= x.start && t <= x.end);
  if (!w) return 0;
  const p = (t - w.start) / Math.max(0.08, w.end - w.start);
  return 0.3 + 0.6 * Math.abs(Math.sin(p * Math.PI * Math.max(1, Math.round(w.text.length / 3))));
};

import { Word } from "./planBeats";

const GAP = 0.45;
const DECAY = 0.16;

// Stressed words get a beat: long words, numbers and exclamations.
export const accentTimes = (words: Word[]): number[] => {
  const out: number[] = [];
  for (const w of words) {
    const clean = w.text.replace(/[^\w!?]/g, "");
    const stressed = clean.replace(/[!?]/g, "").length >= 6 || /\d/.test(clean) || /!/.test(clean);
    if (stressed && (!out.length || w.start - out[out.length - 1] >= GAP)) out.push(w.start);
  }
  return out;
};

// 0..1 pulse that peaks at each accent and decays.
export const accentAt = (times: number[], t: number): number => {
  let best = 0;
  for (const s of times) {
    if (s > t) break;
    const d = t - s;
    if (d < 0.6) best = Math.max(best, Math.exp(-d / DECAY));
  }
  return best;
};

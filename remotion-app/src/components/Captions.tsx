import React, { useMemo } from "react";
import { AbsoluteFill, interpolate, random, spring, useCurrentFrame, useVideoConfig } from "remotion";
import { Word } from "../lib/planBeats";
import { INK } from "./Stickman";

type Page = { words: Word[]; start: number; end: number };

const MAX_WORDS = 4;
const MAX_CHARS = 20;
export const HIGHLIGHT = "#fff200";
const BASE = "#fffdf4";

const buildPages = (words: Word[]): Page[] => {
  const pages: Page[] = [];
  let cur: Word[] = [];
  const flush = () => {
    if (cur.length) pages.push({ words: cur, start: cur[0].start, end: cur[cur.length - 1].end });
    cur = [];
  };
  words.forEach((w, i) => {
    const chars = cur.map((c) => c.text).join(" ").length + w.text.length;
    if (cur.length && (cur.length >= MAX_WORDS || chars > MAX_CHARS)) flush();
    cur.push(w);
    const next = words[i + 1];
    if (/[.,!?;:]["')]?$/.test(w.text) || (next && next.start - w.end > 0.35)) flush();
  });
  flush();
  return pages;
};

// Rough brush band in a 100x40 box.
const swashPath = (seed: string) => {
  const r = (k: number, amp: number) => (random(`${seed}-${k}`) - 0.5) * amp;
  const top = [0, 25, 50, 75, 100].map((x, k) => `${x} ${5 + r(k, 6)}`);
  const bot = [100, 75, 50, 25, 0].map((x, k) => `${x} ${36 + r(k + 9, 6)}`);
  return `M${top[0]} L${top.slice(1).join(" L")} Q${104 + r(20, 4)} 20 ${bot[0]} L${bot.slice(1).join(" L")} Q${-4 + r(21, 4)} 20 ${top[0]} Z`;
};

const Swash: React.FC<{ seed: string; color: string; reveal: number; opacity?: number }> = ({
  seed,
  color,
  reveal,
  opacity = 1,
}) => (
  <svg
    viewBox="0 0 100 40"
    preserveAspectRatio="none"
    style={{
      position: "absolute",
      inset: 0,
      width: "100%",
      height: "100%",
      overflow: "visible",
      clipPath: `inset(-20% ${(1 - reveal) * 100}% -20% -5%)`,
      opacity,
    }}
  >
    <path d={swashPath(seed)} fill={color} />
    <path d={`M3 ${14 + random(seed) * 4} L97 ${12 + random(`${seed}s`) * 4}`} stroke="#ffffff" strokeOpacity={0.35} strokeWidth={2} />
  </svg>
);

export const Captions: React.FC<{ words: Word[]; fontFamily: string; highlight?: string }> = ({
  words,
  fontFamily,
  highlight = HIGHLIGHT,
}) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const t = frame / fps;
  const pages = useMemo(() => buildPages(words), [words]);

  let pageIdx = -1;
  for (let i = 0; i < pages.length; i++) {
    const nextStart = pages[i + 1]?.start ?? Infinity;
    const hideAt = Math.min(nextStart, pages[i].end + 0.5);
    if (t >= pages[i].start - 0.05 && t < hideAt) pageIdx = i;
  }
  if (pageIdx < 0) return null;
  const page = pages[pageIdx];
  const pageFrame = frame - Math.round((page.start - 0.05) * fps);
  const longest = Math.max(...page.words.map((w) => w.text.length));
  const fontSize = Math.min(150, Math.floor(900 / (longest * 0.7)));
  const gap = Math.round(fontSize * 0.26);
  const enter = spring({ frame: pageFrame, fps, config: { damping: 12, stiffness: 240 } });
  const tilt = (random(`tilt-${pageIdx}`) - 0.5) * 5;

  return (
    <AbsoluteFill style={{ pointerEvents: "none" }}>
      <div
        style={{
          position: "absolute",
          top: 1150,
          left: 70,
          right: 70,
          display: "flex",
          flexWrap: "wrap",
          justifyContent: "center",
          alignItems: "center",
          rowGap: Math.round(fontSize * 0.08),
          transform: `translateY(${(1 - enter) * 50}px) scale(${0.8 + enter * 0.2}) rotate(${tilt}deg)`,
          opacity: Math.min(1, enter * 1.6),
        }}
      >
        {page.words.map((w, i) => {
          const next = page.words[i + 1];
          const active = t >= w.start && (next ? t < next.start : true);
          const startF = Math.round(w.start * fps);
          const dur = Math.max(4, Math.min(9, Math.round((w.end - w.start) * fps)));
          const reveal = interpolate(frame, [startF - 1, startF + dur], [0, 1], {
            extrapolateLeft: "clamp",
            extrapolateRight: "clamp",
          });
          const pop = active ? spring({ frame: frame - startF, fps, config: { damping: 9, stiffness: 320 } }) : 1;
          const seed = `${pageIdx}-${i}`;
          return (
            <span
              key={seed}
              style={{
                position: "relative",
                display: "inline-block",
                padding: `0 ${gap / 2 + 6}px`,
                transform: `scale(${active ? 1 + pop * 0.08 : 1})`,
              }}
            >
              <span style={{ position: "absolute", left: 0, right: 0, top: "2%", bottom: "-4%" }}>
                <Swash seed={`b${seed}`} color={BASE} reveal={1} opacity={0.92} />
                <Swash seed={seed} color={highlight} reveal={reveal} />
              </span>
              <span
                style={{
                  position: "relative",
                  fontFamily,
                  fontSize,
                  lineHeight: 1.15,
                  textTransform: "uppercase",
                  color: INK,
                }}
              >
                {w.text}
              </span>
            </span>
          );
        })}
      </div>
    </AbsoluteFill>
  );
};

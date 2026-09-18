import React, { useMemo } from "react";
import { AbsoluteFill, spring, useCurrentFrame, useVideoConfig } from "remotion";
import { Word } from "../lib/planBeats";
import { INK } from "./Stickman";

type Page = { words: Word[]; start: number; end: number };

const MAX_WORDS = 3;
const MAX_CHARS = 18;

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

export const Captions: React.FC<{ words: Word[]; fontFamily: string }> = ({
  words,
  fontFamily,
}) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const t = frame / fps;
  const pages = useMemo(() => buildPages(words), [words]);

  // Show page until the next starts (max 0.5s after its end).
  let pageIdx = -1;
  for (let i = 0; i < pages.length; i++) {
    const nextStart = pages[i + 1]?.start ?? Infinity;
    const hideAt = Math.min(nextStart, pages[i].end + 0.5);
    if (t >= pages[i].start - 0.05 && t < hideAt) pageIdx = i;
  }
  if (pageIdx < 0) return null;
  const page = pages[pageIdx];
  const pageFrame = frame - Math.round((page.start - 0.05) * fps);
  // Shrink long words to fit the column.
  const longest = Math.max(...page.words.map((w) => w.text.length));
  const fontSize = Math.min(104, Math.floor(840 / (longest * 0.8)));
  const enter = spring({ frame: pageFrame, fps, config: { damping: 12, stiffness: 260 } });

  return (
    <AbsoluteFill style={{ pointerEvents: "none" }}>
      <div
        style={{
          position: "absolute",
          top: 1250,
          left: 60,
          right: 60,
          display: "flex",
          flexWrap: "wrap",
          justifyContent: "center",
          alignItems: "center",
          gap: `6px ${Math.round(fontSize * 0.32)}px`,
          transform: `translateY(${(1 - enter) * 40}px) scale(${0.85 + enter * 0.15})`,
          opacity: Math.min(1, enter * 1.5),
        }}
      >
        {page.words.map((w, i) => {
          const next = page.words[i + 1];
          const active = t >= w.start && (next ? t < next.start : true);
          const spoken = t >= w.start;
          const wf = frame - Math.round(w.start * fps);
          const pop = active ? spring({ frame: wf, fps, config: { damping: 10, stiffness: 300 } }) : 0;
          return (
            <span
              key={`${pageIdx}-${i}`}
              style={{
                fontFamily,
                fontWeight: 900,
                fontSize,
                lineHeight: 1.1,
                textTransform: "uppercase",
                color: active ? "#ffd23f" : "#ffffff",
                opacity: spoken ? 1 : 0.85,
                WebkitTextStroke: `16px ${INK}`,
                paintOrder: "stroke fill",
                textShadow: `0 8px 0 ${INK}`,
                display: "inline-block",
                transform: `scale(${active ? 1 + pop * 0.12 : 1}) rotate(${active ? -3 : 0}deg)`,
              }}
            >
              {w.text}
            </span>
          );
        })}
      </div>
    </AbsoluteFill>
  );
};

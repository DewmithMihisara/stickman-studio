import React from "react";
import { AbsoluteFill, interpolateColors, spring, useCurrentFrame, useVideoConfig } from "remotion";
import { Beat, beatAt } from "../lib/planBeats";
import { INK } from "./Stickman";

export const GROUND_Y = 1420;

/** Paper backdrop, accent blob and ground line. */
export const Background: React.FC<{ beats: Beat[] }> = ({ beats }) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const i = beatAt(beats, frame);
  const beat = beats[i];
  const prev = beats[i - 1] ?? beat;
  const local = frame - beat.startFrame;
  const s = spring({ frame: local, fps, config: { damping: 14, stiffness: 120 } });
  const color = interpolateColors(s, [0, 1], [prev.accent, beat.accent]);
  const x = prev.x + (beat.x - prev.x) * s;
  const blob = 1 + Math.sin(frame / 20) * 0.03;
  const running = beat.pose === "running";

  return (
    <AbsoluteFill style={{ backgroundColor: "#f7f3e8" }}>
      <AbsoluteFill
        style={{
          backgroundImage: "radial-gradient(rgba(17,17,17,0.07) 3px, transparent 3px)",
          backgroundSize: "36px 36px",
        }}
      />
      <div
        style={{
          position: "absolute",
          left: x - 440,
          top: 420,
          width: 880,
          height: 880,
          borderRadius: "50%",
          backgroundColor: color,
          border: `6px solid ${INK}`,
          transform: `scale(${blob * (0.9 + 0.1 * s)})`,
        }}
      />
      {running
        ? [0, 1, 2, 3, 4].map((k) => {
            const len = 160 + (k % 3) * 70;
            const y = 520 + k * 120;
            const px = 1200 - ((frame * 40 + k * 260) % 1500);
            return (
              <div
                key={k}
                style={{
                  position: "absolute",
                  left: px,
                  top: y,
                  width: len,
                  height: 10,
                  borderRadius: 5,
                  backgroundColor: INK,
                  opacity: 0.35,
                }}
              />
            );
          })
        : null}
      <div
        style={{
          position: "absolute",
          left: -40,
          right: -40,
          top: GROUND_Y,
          height: 8,
          borderRadius: 4,
          backgroundColor: INK,
        }}
      />
    </AbsoluteFill>
  );
};

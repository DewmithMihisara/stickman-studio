import React from "react";
import { AbsoluteFill, Img, interpolateColors, spring, staticFile, useCurrentFrame, useVideoConfig } from "remotion";
import { Beat, beatAt } from "../lib/planBeats";
import { Theme } from "../lib/themes";
import { INK } from "./Stickman";

export const GROUND_Y = 1420;

/** Paper backdrop, accent blob and ground line. */
const Photo: React.FC<{ src: string; age: number; x: number }> = ({ src, age, x }) => (
  <AbsoluteFill>
    <Img
      src={staticFile(src)}
      style={{ width: "100%", height: "100%", objectFit: "cover", transform: `scale(${1.04 + Math.min(age, 600) * 0.00015})` }}
    />
    <div
      style={{
        position: "absolute",
        left: x - 520,
        top: 380,
        width: 1040,
        height: 1180,
        borderRadius: "50%",
        background: "radial-gradient(closest-side, rgba(255,255,255,0.55), rgba(255,255,255,0))",
      }}
    />
    <AbsoluteFill style={{ backgroundColor: "rgba(255,255,255,0.12)" }} />
    <div
      style={{
        position: "absolute",
        left: x - 230,
        top: GROUND_Y - 34,
        width: 460,
        height: 68,
        borderRadius: "50%",
        background: "radial-gradient(closest-side, rgba(17,17,17,0.45), rgba(17,17,17,0))",
      }}
    />
  </AbsoluteFill>
);

export const Background: React.FC<{ beats: Beat[]; theme: Theme; image?: string; sceneStart?: number }> = ({
  beats,
  theme,
  image,
  sceneStart = 0,
}) => {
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
  const running = beat.pose === "running" || beat.action === "run";

  if (image) return <Photo src={image} age={frame - sceneStart} x={x} />;

  return (
    <AbsoluteFill style={{ backgroundColor: theme.bg }}>
      <AbsoluteFill
        style={{
          backgroundImage: theme.pattern,
          backgroundSize: theme.pattern.includes("linear") ? "90px 90px" : "36px 36px",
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
                  backgroundColor: theme.ground,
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
          backgroundColor: theme.ground,
        }}
      />
    </AbsoluteFill>
  );
};

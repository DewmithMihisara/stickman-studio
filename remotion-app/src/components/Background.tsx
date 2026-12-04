import React from "react";
import { AbsoluteFill, Img, spring, staticFile, useCurrentFrame, useVideoConfig } from "remotion";
import { Beat, beatAt } from "../lib/planBeats";
import { CELL, Theme } from "../lib/themes";
import { SetName, SetScene } from "./Sets";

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
    <Shadow x={x} />
  </AbsoluteFill>
);

const Shadow: React.FC<{ x: number }> = ({ x }) => (
  <div
    style={{
      position: "absolute",
      left: x - 230,
      top: GROUND_Y - 34,
      width: 460,
      height: 68,
      borderRadius: "50%",
      background: "radial-gradient(closest-side, rgba(17,17,17,0.32), rgba(17,17,17,0))",
    }}
  />
);

export const Background: React.FC<{ beats: Beat[]; theme: Theme; image?: string; sceneStart?: number; set?: SetName }> = ({
  beats,
  theme,
  image,
  sceneStart = 0,
  set,
}) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const i = beatAt(beats, frame);
  const beat = beats[i];
  const prev = beats[i - 1] ?? beat;
  const s = spring({ frame: frame - beat.startFrame, fps, config: { damping: 14, stiffness: 120 } });
  const x = prev.x + (beat.x - prev.x) * s;
  const running = beat.pose === "running" || beat.action === "run";

  if (image) return <Photo src={image} age={frame - sceneStart} x={x} />;

  return (
    <AbsoluteFill style={{ backgroundColor: theme.bg }}>
      <AbsoluteFill
        style={{
          backgroundImage: `linear-gradient(${theme.line} 3px, transparent 3px), linear-gradient(90deg, ${theme.line} 3px, transparent 3px)`,
          backgroundSize: `${CELL}px ${CELL}px`,
          backgroundPosition: `${(1080 % CELL) / 2}px 60px`,
        }}
      />
      <AbsoluteFill
        style={{
          background: theme.dark
            ? "radial-gradient(ellipse at 50% 45%, rgba(0,0,0,0) 55%, rgba(0,0,0,0.35))"
            : "radial-gradient(ellipse at 50% 45%, rgba(255,255,255,0.35), rgba(255,255,255,0) 60%, rgba(80,60,30,0.10))",
        }}
      />
      {set ? <SetScene set={set} dark={theme.dark} age={frame - sceneStart} /> : null}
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
      <Shadow x={x} />
    </AbsoluteFill>
  );
};

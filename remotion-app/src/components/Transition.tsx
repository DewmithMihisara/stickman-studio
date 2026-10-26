import React from "react";
import { AbsoluteFill, Easing, interpolate, useCurrentFrame, useVideoConfig } from "remotion";
import { Scene, sceneAt } from "../lib/planScenes";
import { INK } from "./Stickman";

const IN = 8;
const OUT = 9;
const ease = Easing.inOut(Easing.cubic);

const Wipe: React.FC<{ p: number; color: string }> = ({ p, color }) => {
  const { width } = useVideoConfig();
  const panel = (shift: number, fill: string) => (
    <div
      style={{
        position: "absolute",
        top: -300,
        bottom: -300,
        left: -width * 0.6,
        width: width * 2.2,
        backgroundColor: fill,
        borderLeft: `14px solid ${INK}`,
        borderRight: `14px solid ${INK}`,
        transform: `translateX(${(p + shift) * width * 2.3}px) skewX(-14deg)`,
      }}
    />
  );
  return (
    <AbsoluteFill style={{ overflow: "hidden" }}>
      {panel(0.06, INK)}
      {panel(0, color)}
    </AbsoluteFill>
  );
};

const Iris: React.FC<{ p: number; x: number }> = ({ p, x }) => {
  const r = Math.abs(p) * 1500;
  return (
    <AbsoluteFill style={{ overflow: "hidden" }}>
      <div
        style={{
          position: "absolute",
          left: x - r,
          top: 820 - r,
          width: r * 2,
          height: r * 2,
          borderRadius: "50%",
          boxShadow: `0 0 0 3200px ${INK}`,
          border: r > 4 ? "12px solid #fff200" : "none",
        }}
      />
    </AbsoluteFill>
  );
};

export const Transition: React.FC<{ scenes: Scene[] }> = ({ scenes }) => {
  const frame = useCurrentFrame();
  const i = sceneAt(scenes, frame + IN);
  const scene = scenes[i];
  if (i === 0) return null;
  const local = frame - scene.startFrame;
  if (local < -IN || local > OUT) return null;
  const p = interpolate(local, [-IN, 0, OUT], [-1, 0, 1], { easing: ease });
  return scene.cut === "wipe" ? <Wipe p={p} color={scene.theme.highlight} /> : <Iris p={p} x={scene.x} />;
};

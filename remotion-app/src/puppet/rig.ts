import { useId } from "react";
import { Foot, Limb, Outfit, Pose } from "./types";

export const DIM = {
  headR: 95,
  headScale: 1.18,
  shoulderY: -350,
  hipY: -195,
  hipW: 26,
  upperArm: 84,
  foreArm: 78,
  thigh: 98,
  shin: 97,
};

export const shoulderWidth = (outfit: Outfit) => (outfit.top === "suit" || outfit.top === "blazer" ? 72 : 66);

export type Pt = { x: number; y: number };

const RAD = Math.PI / 180;

export const step = (p: Pt, angle: number, len: number): Pt => ({
  x: p.x + Math.sin(angle * RAD) * len,
  y: p.y + Math.cos(angle * RAD) * len,
});

export const angleTo = (a: Pt, b: Pt) => Math.atan2(b.x - a.x, b.y - a.y) / RAD;

export type Bend = "out" | "in" | "down" | "up" | "fwd";

/** Two-bone IK: limb angles that put the hand on target. */
export const ik = (root: Pt, target: Pt, a: number, b: number, bend: Bend, side: -1 | 1): Limb => {
  const dx = target.x - root.x;
  const dy = target.y - root.y;
  const d = Math.min(a + b - 0.01, Math.max(Math.abs(a - b) + 0.01, Math.hypot(dx, dy)));
  const base = Math.atan2(dx, dy) / RAD;
  const spread = Math.acos((a * a + d * d - b * b) / (2 * a * d)) / RAD;
  const reach = step(root, base, d);
  const options = [base + spread, base - spread].map((upper) => {
    const elbow = step(root, upper, a);
    return { limb: [upper, angleTo(elbow, reach)] as Limb, elbow };
  });
  const score = ({ elbow }: { elbow: Pt }) => {
    if (bend === "out") return elbow.x * side;
    if (bend === "in") return -elbow.x * side;
    if (bend === "down") return elbow.y;
    if (bend === "fwd") return elbow.x;
    return -elbow.y;
  };
  return score(options[0]) >= score(options[1]) ? options[0].limb : options[1].limb;
};

const lerp = (a: number, b: number, t: number) => a + (b - a) * t;
const lerpAngle = (a: number, b: number, t: number) => {
  const d = ((((b - a) % 360) + 540) % 360) - 180;
  return a + d * t;
};
const lerpLimb = (a: Limb, b: Limb, t: number): Limb => [lerpAngle(a[0], b[0], t), lerpAngle(a[1], b[1], t)];
const lerpFoot = (a: Foot, b: Foot, t: number): Foot => [lerp(a[0], b[0], t), lerp(a[1], b[1], t)];

export const lerpPose = (a: Pose, b: Pose, t: number): Pose => ({
  lean: lerp(a.lean, b.lean, t),
  bodyX: lerp(a.bodyX, b.bodyX, t),
  bodyY: lerp(a.bodyY, b.bodyY, t),
  squash: lerp(a.squash, b.squash, t),
  look: lerp(a.look, b.look, t),
  shoulderY: lerp(a.shoulderY, b.shoulderY, t),
  headTilt: lerp(a.headTilt, b.headTilt, t),
  armL: lerpLimb(a.armL, b.armL, t),
  armR: lerpLimb(a.armR, b.armR, t),
  footL: lerpFoot(a.footL, b.footL, t),
  footR: lerpFoot(a.footR, b.footR, t),
  handL: t < 0.4 ? a.handL : b.handL,
  handR: t < 0.4 ? a.handR : b.handR,
});

export const useSvgId = (prefix: string) => `${prefix}-${useId().replace(/[^a-zA-Z0-9_-]/g, "")}`;

/** Path through a joint with a rounded, rubbery bend. */
export const softLimb = ([a, j, b]: Pt[], round = 0.5) => {
  const k1 = Math.min(round, 46 / (Math.hypot(a.x - j.x, a.y - j.y) || 1));
  const k2 = Math.min(round, 46 / (Math.hypot(b.x - j.x, b.y - j.y) || 1));
  const p1 = { x: j.x + (a.x - j.x) * k1, y: j.y + (a.y - j.y) * k1 };
  const p2 = { x: j.x + (b.x - j.x) * k2, y: j.y + (b.y - j.y) * k2 };
  return `M${a.x} ${a.y} L${p1.x} ${p1.y} Q${j.x} ${j.y} ${p2.x} ${p2.y} L${b.x} ${b.y}`;
};

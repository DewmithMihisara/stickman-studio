import { useId } from "react";
import { Limb, Outfit, Pose } from "./types";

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

export const shoulderWidth = (outfit: Outfit) => (outfit.kind === "suit" ? 72 : 34);

export type Pt = { x: number; y: number };

const RAD = Math.PI / 180;

export const step = (p: Pt, angle: number, len: number): Pt => ({
  x: p.x + Math.sin(angle * RAD) * len,
  y: p.y + Math.cos(angle * RAD) * len,
});

export const angleTo = (a: Pt, b: Pt) => Math.atan2(b.x - a.x, b.y - a.y) / RAD;

export type Bend = "out" | "in" | "down" | "up";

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

export const lerpPose = (a: Pose, b: Pose, t: number): Pose => ({
  lean: lerp(a.lean, b.lean, t),
  bodyX: lerp(a.bodyX, b.bodyX, t),
  bodyY: lerp(a.bodyY, b.bodyY, t),
  shoulderY: lerp(a.shoulderY, b.shoulderY, t),
  headTilt: lerp(a.headTilt, b.headTilt, t),
  armL: lerpLimb(a.armL, b.armL, t),
  armR: lerpLimb(a.armR, b.armR, t),
  legL: lerpLimb(a.legL, b.legL, t),
  legR: lerpLimb(a.legR, b.legR, t),
  handL: t < 0.5 ? a.handL : b.handL,
  handR: t < 0.5 ? a.handR : b.handR,
});

export const useSvgId = (prefix: string) => `${prefix}-${useId().replace(/[^a-zA-Z0-9_-]/g, "")}`;

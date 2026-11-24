import { Bend, DIM, ik, lerpPose } from "./rig";
import { ActionName, Pose } from "./types";

type Reach = { x: number; y: number; bend: Bend };
type Key = { t: number; pose?: Partial<Pose>; R?: Reach; L?: Reach };
type Action = { frames: number; loop: boolean; linear?: boolean; profile?: boolean; keys: Key[] };

export const BASE: Pose = {
  lean: 0,
  bodyX: 0,
  bodyY: 0,
  shoulderY: 0,
  headTilt: 0,
  armL: [-10, -4],
  armR: [10, 4],
  legL: [-5, -2],
  legR: [5, 2],
  handL: "relaxed",
  handR: "relaxed",
};

const fists = { handL: "fist", handR: "fist" } as const;
const opens = { handL: "open", handR: "open" } as const;

const ACTIONS: Record<ActionName, Action> = {
  idle: {
    frames: 90,
    loop: true,
    keys: [
      { t: 0, pose: {} },
      { t: 0.5, pose: { bodyY: 3, armL: [-12, -8], armR: [12, 8], headTilt: 2 } },
    ],
  },
  talk: {
    frames: 72,
    loop: true,
    keys: [
      { t: 0, pose: { handR: "open", headTilt: -2 }, R: { x: 110, y: -300, bend: "down" } },
      { t: 0.35, pose: { headTilt: 3, bodyY: 2 }, R: { x: 128, y: -332, bend: "down" } },
      {
        t: 0.65,
        pose: { headTilt: -1, bodyY: 0, handL: "open" },
        R: { x: 104, y: -306, bend: "down" },
        L: { x: -104, y: -300, bend: "down" },
      },
    ],
  },
  point: {
    frames: 60,
    loop: true,
    keys: [
      {
        t: 0,
        pose: { handR: "point", handL: "fist", headTilt: 5 },
        R: { x: 186, y: -372, bend: "down" },
        L: { x: -48, y: -204, bend: "out" },
      },
      { t: 0.5, R: { x: 180, y: -364, bend: "down" } },
    ],
  },
  present: {
    frames: 60,
    loop: true,
    keys: [
      { t: 0, pose: { handR: "open", lean: -3, headTilt: 4 }, R: { x: 160, y: -330, bend: "down" } },
      { t: 0.5, R: { x: 166, y: -342, bend: "down" } },
    ],
  },
  wave: {
    frames: 24,
    loop: true,
    keys: [
      { t: 0, pose: { handR: "open", headTilt: 4 }, R: { x: 118, y: -520, bend: "out" } },
      { t: 0.5, pose: { headTilt: 2 }, R: { x: 162, y: -498, bend: "out" } },
    ],
  },
  walk: {
    frames: 32,
    loop: true,
    linear: true,
    profile: true,
    keys: [
      { t: 0, pose: { legL: [24, 10], legR: [-22, -36], armL: [-18, -8], armR: [20, 34], bodyY: 4 } },
      { t: 0.25, pose: { legL: [2, -4], legR: [8, -44], armL: [0, 6], armR: [2, 10], bodyY: -5 } },
      { t: 0.5, pose: { legL: [-22, -36], legR: [24, 10], armL: [20, 34], armR: [-18, -8], bodyY: 4 } },
      { t: 0.75, pose: { legL: [8, -44], legR: [2, -4], armL: [2, 10], armR: [0, 6], bodyY: -5 } },
    ],
  },
  run: {
    frames: 18,
    loop: true,
    linear: true,
    profile: true,
    keys: [
      { t: 0, pose: { lean: 10, legL: [40, 25], legR: [-30, -95], armL: [-45, 40], armR: [40, 130], bodyY: 8, ...fists } },
      { t: 0.25, pose: { legL: [5, -30], legR: [10, -60], armL: [-5, 80], armR: [5, 90], bodyY: -14 } },
      { t: 0.5, pose: { legL: [-30, -95], legR: [40, 25], armL: [40, 130], armR: [-45, 40], bodyY: 8 } },
      { t: 0.75, pose: { legL: [10, -60], legR: [5, -30], armL: [5, 90], armR: [-5, 80], bodyY: -14 } },
    ],
  },
  jump: {
    frames: 40,
    loop: true,
    keys: [
      { t: 0, pose: { bodyY: 46, legL: [-40, 40], legR: [40, -40], armL: [-35, -20], armR: [35, 20], ...fists } },
      { t: 0.3, pose: { bodyY: -90, legL: [-25, 15], legR: [25, -15], armL: [-150, -165], armR: [150, 165], ...opens } },
      { t: 0.55, pose: { bodyY: 0, legL: [-5, -2], legR: [5, 2], armL: [-40, -60], armR: [40, 60] } },
      { t: 0.75, pose: { bodyY: 19, legL: [-25, 25], legR: [25, -25], armL: [-20, -10], armR: [20, 10], ...fists } },
    ],
  },
  celebrate: {
    frames: 30,
    loop: true,
    keys: [
      { t: 0, pose: { armL: [-140, -165], armR: [140, 165], headTilt: -3, ...fists } },
      { t: 0.5, pose: { armL: [-128, -150], armR: [128, 150], bodyY: -22, headTilt: 3 } },
    ],
  },
  facepalm: {
    frames: 60,
    loop: true,
    keys: [
      { t: 0, pose: { handR: "open", headTilt: 8, lean: 3 }, R: { x: 16, y: -452, bend: "out" } },
      { t: 0.5, pose: { headTilt: 3 }, R: { x: 8, y: -446, bend: "out" } },
    ],
  },
  think: {
    frames: 90,
    loop: true,
    keys: [
      {
        t: 0,
        pose: { handR: "fist", headTilt: -6 },
        R: { x: 16, y: -370, bend: "down" },
        L: { x: 48, y: -262, bend: "down" },
      },
      { t: 0.5, pose: { headTilt: -9 }, R: { x: 18, y: -374, bend: "down" } },
    ],
  },
  shrug: {
    frames: 40,
    loop: true,
    keys: [
      {
        t: 0,
        pose: { shoulderY: -12, headTilt: -8, ...opens },
        R: { x: 128, y: -392, bend: "down" },
        L: { x: -128, y: -392, bend: "down" },
      },
      {
        t: 0.5,
        pose: { shoulderY: -4, headTilt: -5 },
        R: { x: 122, y: -378, bend: "down" },
        L: { x: -122, y: -378, bend: "down" },
      },
    ],
  },
  crossArms: {
    frames: 90,
    loop: true,
    keys: [
      { t: 0, pose: { ...fists }, R: { x: -44, y: -268, bend: "out" }, L: { x: 44, y: -276, bend: "out" } },
      { t: 0.5, pose: { bodyY: 3, headTilt: 2 } },
    ],
  },
  panic: {
    frames: 20,
    loop: true,
    keys: [
      {
        t: 0,
        pose: { headTilt: -4, bodyY: -4, ...opens },
        R: { x: 92, y: -498, bend: "out" },
        L: { x: -92, y: -498, bend: "out" },
      },
      {
        t: 0.5,
        pose: { headTilt: 4, bodyY: 0 },
        R: { x: 96, y: -488, bend: "out" },
        L: { x: -96, y: -488, bend: "out" },
      },
    ],
  },
  fistShake: {
    frames: 16,
    loop: true,
    keys: [
      { t: 0, pose: { lean: -3, ...fists }, R: { x: 100, y: -470, bend: "out" }, L: { x: -48, y: -204, bend: "out" } },
      { t: 0.5, R: { x: 110, y: -446, bend: "out" } },
    ],
  },
  handsOnHips: {
    frames: 90,
    loop: true,
    keys: [
      { t: 0, pose: { ...fists }, R: { x: 50, y: -204, bend: "out" }, L: { x: -50, y: -204, bend: "out" } },
      { t: 0.5, pose: { bodyY: 2, headTilt: 3 } },
    ],
  },
  thumbsUp: {
    frames: 40,
    loop: true,
    keys: [
      { t: 0, pose: { handR: "thumbUp", headTilt: 4 }, R: { x: 160, y: -410, bend: "down" } },
      { t: 0.5, R: { x: 164, y: -424, bend: "down" } },
    ],
  },
  stop: {
    frames: 60,
    loop: true,
    keys: [
      { t: 0, pose: { handR: "open", lean: -4 }, R: { x: 172, y: -402, bend: "down" } },
      { t: 0.5, R: { x: 168, y: -396, bend: "down" } },
    ],
  },
};

const ease = (t: number) => 0.5 - Math.cos(Math.PI * t) / 2;
const cache = new Map<string, { t: number; pose: Pose }[]>();

const resolveKeys = (name: ActionName, sw: number) => {
  const id = `${name}:${sw}`;
  const hit = cache.get(id);
  if (hit) return hit;
  const action = ACTIONS[name];
  let merged: Key = { t: 0 };
  const out = action.keys.map((key) => {
    merged = { ...merged, ...key, pose: { ...merged.pose, ...key.pose } };
    const pose: Pose = { ...BASE, ...merged.pose };
    const shoulderY = DIM.shoulderY + pose.shoulderY;
    if (merged.R) pose.armR = ik({ x: sw, y: shoulderY }, merged.R, DIM.upperArm, DIM.foreArm, merged.R.bend, 1);
    if (merged.L) pose.armL = ik({ x: -sw, y: shoulderY }, merged.L, DIM.upperArm, DIM.foreArm, merged.L.bend, -1);
    return { t: key.t, pose };
  });
  if (action.loop && out[out.length - 1].t < 1) out.push({ t: 1, pose: out[0].pose });
  cache.set(id, out);
  return out;
};

export const isProfile = (name: ActionName) => Boolean(ACTIONS[name].profile);

export const poseAt = (name: ActionName, frame: number, sw: number): Pose => {
  const action = ACTIONS[name];
  const keys = resolveKeys(name, sw);
  const phase = action.loop
    ? (((frame % action.frames) + action.frames) % action.frames) / action.frames
    : Math.min(1, Math.max(0, frame / action.frames));
  let i = 0;
  while (i < keys.length - 2 && keys[i + 1].t <= phase) i++;
  const a = keys[i];
  const b = keys[Math.min(i + 1, keys.length - 1)];
  const span = b.t - a.t || 1;
  const local = Math.min(1, Math.max(0, (phase - a.t) / span));
  return lerpPose(a.pose, b.pose, action.linear ? local : ease(local));
};

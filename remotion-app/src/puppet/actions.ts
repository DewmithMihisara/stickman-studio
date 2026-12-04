import { Bend, DIM, ik, lerpPose } from "./rig";
import { ActionName, Foot, Pose } from "./types";

type Reach = { x: number; y: number; bend: Bend };
type Ease = "inOut" | "out" | "in" | "linear" | "back";
/** ease applies to the move that arrives at this key */
type Key = { t: number; pose?: Partial<Pose>; R?: Reach; L?: Reach; ease?: Ease };
type Action = {
  frames: number;
  loop: boolean;
  keys: Key[];
  profile?: boolean;
  knees?: Bend;
  /** 0..1 amount of breathing and weight shift on top */
  life?: number;
};

const STANCE: Foot = [34, 0];
const feet = (l: number, r: number, ly = 0, ry = 0) => ({ footL: [-l, ly] as Foot, footR: [r, ry] as Foot });

export const BASE: Pose = {
  lean: 0,
  bodyX: 0,
  bodyY: 1.5,
  squash: 1,
  shoulderY: 0,
  headTilt: 0,
  look: 0,
  armL: [-12, -6],
  armR: [12, 6],
  footL: [-STANCE[0], 0],
  footR: [STANCE[0], 0],
  handL: "relaxed",
  handR: "relaxed",
};

const fists = { handL: "fist", handR: "fist" } as const;
const opens = { handL: "open", handR: "open" } as const;
const HIP_L: Reach = { x: -66, y: -214, bend: "out" };
const HIP_R: Reach = { x: 66, y: -214, bend: "out" };

const ACTIONS: Record<ActionName, Action> = {
  idle: {
    frames: 120,
    loop: true,
    keys: [
      { t: 0, pose: {} },
      { t: 0.5, pose: { armL: [-15, -10], armR: [14, 9], headTilt: 2 } },
    ],
  },
  talk: {
    frames: 168,
    loop: true,
    keys: [
      { t: 0, pose: { ...feet(42, 30), handL: "fist", handR: "open", headTilt: -3, lean: -2 }, L: HIP_L, R: { x: 150, y: -296, bend: "down" } },
      { t: 0.12, pose: { headTilt: 4 }, R: { x: 172, y: -334, bend: "down" }, ease: "back" },
      { t: 0.26, pose: { headTilt: 1 }, R: { x: 160, y: -318, bend: "down" } },
      { t: 0.36, pose: { headTilt: -2, lean: 0, handL: "open" }, L: { x: -150, y: -300, bend: "down" }, R: { x: 146, y: -304, bend: "down" }, ease: "back" },
      { t: 0.5, pose: { headTilt: 3, look: 0.15 }, L: { x: -136, y: -290, bend: "down" }, R: { x: 158, y: -322, bend: "down" } },
      { t: 0.62, pose: { headTilt: -1, look: 0, handL: "relaxed" }, L: { x: -86, y: -196, bend: "out" }, R: { x: 126, y: -352, bend: "down" }, ease: "back" },
      { t: 0.76, pose: { headTilt: 2 }, R: { x: 140, y: -330, bend: "down" } },
      { t: 0.88, pose: { headTilt: -3, lean: -2, handL: "fist" }, L: HIP_L, R: { x: 150, y: -296, bend: "down" } },
    ],
  },
  point: {
    frames: 72,
    loop: true,
    keys: [
      { t: 0, pose: { ...feet(46, 34), handR: "point", handL: "fist", headTilt: 4, lean: -3, look: 0.25 }, R: { x: 226, y: -366, bend: "down" }, L: { x: -70, y: -212, bend: "out" } },
      { t: 0.5, pose: { headTilt: 6, lean: -4 }, R: { x: 222, y: -372, bend: "down" } },
    ],
  },
  present: {
    frames: 72,
    loop: true,
    keys: [
      { t: 0, pose: { ...feet(40, 36), handR: "open", handL: "fist", lean: -3, headTilt: 5, look: 0.2 }, R: { x: 196, y: -306, bend: "down" }, L: HIP_L },
      { t: 0.5, pose: { headTilt: 2 }, R: { x: 204, y: -322, bend: "down" } },
    ],
  },
  wave: {
    frames: 22,
    loop: true,
    life: 0.5,
    keys: [
      { t: 0, pose: { handR: "open", headTilt: 5, lean: -2 }, R: { x: 112, y: -548, bend: "out" } },
      { t: 0.5, pose: { headTilt: 2 }, R: { x: 186, y: -506, bend: "out" } },
    ],
  },
  walk: {
    frames: 30,
    loop: true,
    profile: true,
    knees: "fwd",
    life: 0,
    keys: [
      { t: 0, pose: { footL: [58, 0], footR: [-58, 0], armL: [-34, -22], armR: [38, 72], bodyY: 12, lean: 5, look: 0.6 }, ease: "linear" },
      { t: 0.25, pose: { footL: [2, 0], footR: [14, -44], armL: [-4, 0], armR: [6, 20], bodyY: -2 }, ease: "linear" },
      { t: 0.5, pose: { footL: [-58, 0], footR: [58, 0], armL: [38, 72], armR: [-34, -22], bodyY: 12 }, ease: "linear" },
      { t: 0.75, pose: { footL: [14, -44], footR: [2, 0], armL: [6, 20], armR: [-4, 0], bodyY: -2 }, ease: "linear" },
      { t: 1, pose: { footL: [58, 0], footR: [-58, 0], armL: [-34, -22], armR: [38, 72], bodyY: 12 }, ease: "linear" },
    ],
  },
  run: {
    frames: 18,
    loop: true,
    profile: true,
    knees: "fwd",
    life: 0,
    keys: [
      { t: 0, pose: { footL: [60, 0], footR: [-84, -44], armL: [-55, -10], armR: [55, 118], bodyY: 16, lean: 14, look: 0.7, ...fists }, ease: "linear" },
      { t: 0.25, pose: { footL: [-70, -18], footR: [44, -84], armL: [-10, 40], armR: [10, 80], bodyY: -20 }, ease: "linear" },
      { t: 0.5, pose: { footL: [-84, -44], footR: [60, 0], armL: [55, 118], armR: [-55, -10], bodyY: 16 }, ease: "linear" },
      { t: 0.75, pose: { footL: [44, -84], footR: [-70, -18], armL: [10, 80], armR: [-10, 40], bodyY: -20 }, ease: "linear" },
      { t: 1, pose: { footL: [60, 0], footR: [-84, -44], armL: [-55, -10], armR: [55, 118], bodyY: 16 }, ease: "linear" },
    ],
  },
  jump: {
    frames: 44,
    loop: true,
    life: 0,
    keys: [
      { t: 0, pose: { ...feet(46, 46), bodyY: 44, squash: 0.9, lean: 4, armL: [-35, -60], armR: [35, 60], ...fists } },
      { t: 0.28, pose: { ...feet(40, 46, -170, -156), bodyY: -120, squash: 1.08, lean: 0, armL: [-150, -168], armR: [150, 168], ...opens }, ease: "out" },
      { t: 0.5, pose: { ...feet(42, 46, -146, -136), bodyY: -100, squash: 1, armL: [-140, -160], armR: [140, 160] }, ease: "inOut" },
      { t: 0.72, pose: { ...feet(46, 46), bodyY: 40, squash: 0.88, armL: [-50, -80], armR: [50, 80], ...fists }, ease: "in" },
      { t: 0.86, pose: { ...feet(40, 40), bodyY: 5, squash: 1 }, ease: "back" },
    ],
  },
  celebrate: {
    frames: 26,
    loop: true,
    life: 0,
    keys: [
      { t: 0, pose: { ...feet(40, 40), bodyY: 16, squash: 0.92, armL: [-140, -168], armR: [140, 168], headTilt: -3, ...fists } },
      { t: 0.4, pose: { ...feet(36, 44, -128, -112), bodyY: -78, squash: 1.06, armL: [-152, -178], armR: [152, 178], headTilt: 4 }, ease: "out" },
      { t: 0.75, pose: { ...feet(40, 40), bodyY: 16, squash: 0.92, armL: [-140, -168], armR: [140, 168], headTilt: -3 }, ease: "in" },
    ],
  },
  facepalm: {
    frames: 64,
    loop: true,
    keys: [
      { t: 0, pose: { handR: "open", headTilt: 10, lean: 5, bodyY: 12, shoulderY: 6 }, R: { x: 22, y: -470, bend: "out" } },
      { t: 0.5, pose: { headTilt: 5 }, R: { x: 14, y: -462, bend: "out" } },
    ],
  },
  think: {
    frames: 96,
    loop: true,
    keys: [
      {
        t: 0,
        pose: { ...feet(24, 36), handR: "fist", handL: "fist", headTilt: -9, look: 0.2, lean: -2 },
        R: { x: 26, y: -392, bend: "down" },
        L: { x: 36, y: -268, bend: "down" },
      },
      { t: 0.5, pose: { headTilt: -12, look: 0.3 }, R: { x: 30, y: -398, bend: "down" } },
    ],
  },
  shrug: {
    frames: 44,
    loop: true,
    keys: [
      {
        t: 0,
        pose: { ...feet(44, 44), shoulderY: -20, headTilt: -10, ...opens },
        R: { x: 196, y: -282, bend: "down" },
        L: { x: -196, y: -282, bend: "down" },
      },
      {
        t: 0.5,
        pose: { shoulderY: -10, headTilt: -6 },
        R: { x: 186, y: -268, bend: "down" },
        L: { x: -186, y: -268, bend: "down" },
      },
    ],
  },
  crossArms: {
    frames: 96,
    loop: true,
    keys: [
      { t: 0, pose: { ...feet(44, 40), lean: -3, headTilt: 4, ...fists }, R: { x: -48, y: -272, bend: "out" }, L: { x: 48, y: -282, bend: "out" } },
      { t: 0.5, pose: { headTilt: 6 } },
    ],
  },
  panic: {
    frames: 34,
    loop: true,
    life: 0,
    keys: [
      {
        t: 0,
        pose: { ...feet(30, 30), bodyY: 10, squash: 0.94, lean: -4, headTilt: -4, ...opens },
        R: { x: 104, y: -370, bend: "out" },
        L: { x: -104, y: -370, bend: "out" },
      },
      { t: 0.3, pose: { footL: [-62, -64], footR: [24, -26], bodyY: -52, squash: 1.05, lean: -8, headTilt: 3 }, ease: "out" },
      { t: 0.6, pose: { ...feet(30, 30), bodyY: 10, squash: 0.94, lean: -4, headTilt: -4 }, ease: "in" },
      { t: 0.8, pose: { bodyY: 6, squash: 1, headTilt: 2 }, R: { x: 108, y: -376, bend: "out" }, L: { x: -100, y: -366, bend: "out" } },
    ],
  },
  fistShake: {
    frames: 12,
    loop: true,
    life: 0.4,
    keys: [
      { t: 0, pose: { ...feet(70, 60), bodyY: 24, lean: 7, headTilt: 4, look: 0.15, ...fists }, R: { x: 112, y: -432, bend: "out" }, L: { x: -110, y: -262, bend: "out" } },
      { t: 0.5, R: { x: 122, y: -448, bend: "out" } },
    ],
  },
  handsOnHips: {
    frames: 96,
    loop: true,
    keys: [
      { t: 0, pose: { ...feet(46, 46), lean: -2, headTilt: 3, ...fists }, R: HIP_R, L: HIP_L },
      { t: 0.5, pose: { headTilt: 5 } },
    ],
  },
  thumbsUp: {
    frames: 48,
    loop: true,
    keys: [
      { t: 0, pose: { handR: "thumbUp", handL: "fist", headTilt: 5, look: 0.2 }, R: { x: 156, y: -404, bend: "down" }, L: HIP_L },
      { t: 0.5, R: { x: 160, y: -418, bend: "down" } },
    ],
  },
  stop: {
    frames: 64,
    loop: true,
    keys: [
      { t: 0, pose: { ...feet(46, 30), handR: "open", lean: -5, headTilt: -3 }, R: { x: 196, y: -368, bend: "down" } },
      { t: 0.5, R: { x: 192, y: -362, bend: "down" } },
    ],
  },
};

const c1 = 1.5;
const EASE: Record<Ease, (t: number) => number> = {
  inOut: (t) => 0.5 - Math.cos(Math.PI * t) / 2,
  out: (t) => 1 - (1 - t) * (1 - t),
  in: (t) => t * t,
  linear: (t) => t,
  back: (t) => 1 + (c1 + 1) * (t - 1) ** 3 + c1 * (t - 1) ** 2,
};

type Resolved = { t: number; pose: Pose; ease: Ease };
const cache = new Map<string, Resolved[]>();

const resolveKeys = (name: ActionName, sw: number) => {
  const id = `${name}:${sw}`;
  const hit = cache.get(id);
  if (hit) return hit;
  const action = ACTIONS[name];
  let merged: Key = { t: 0 };
  const out: Resolved[] = action.keys.map((key) => {
    merged = { ...merged, ...key, pose: { ...merged.pose, ...key.pose } };
    const pose: Pose = { ...BASE, ...merged.pose };
    const shoulderY = DIM.shoulderY + pose.shoulderY;
    if (merged.R) pose.armR = ik({ x: sw, y: shoulderY }, merged.R, DIM.upperArm, DIM.foreArm, merged.R.bend, 1);
    if (merged.L) pose.armL = ik({ x: -sw, y: shoulderY }, merged.L, DIM.upperArm, DIM.foreArm, merged.L.bend, -1);
    return { t: key.t, pose, ease: key.ease ?? "inOut" };
  });
  if (action.loop && out[out.length - 1].t < 1) out.push({ t: 1, pose: out[0].pose, ease: action.keys[0].ease ?? "inOut" });
  cache.set(id, out);
  return out;
};

export const isProfile = (name: ActionName) => Boolean(ACTIONS[name].profile);
export const kneeBend = (name: ActionName): Bend => ACTIONS[name].knees ?? "out";
export const lifeOf = (name: ActionName) => ACTIONS[name].life ?? 1;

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
  return lerpPose(a.pose, b.pose, EASE[b.ease](local));
};

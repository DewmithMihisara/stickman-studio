export const INK = "#111111";

export const EXPRESSIONS = [
  "neutral",
  "happy",
  "smug",
  "shocked",
  "panic",
  "thinking",
  "angry",
  "sad",
  "laughing",
  "confused",
  "determined",
  "deadpan",
  "tired",
] as const;
export type Expression = (typeof EXPRESSIONS)[number];

export const ACTIONS = [
  "idle",
  "talk",
  "point",
  "present",
  "wave",
  "walk",
  "run",
  "jump",
  "celebrate",
  "facepalm",
  "think",
  "shrug",
  "crossArms",
  "panic",
  "fistShake",
  "handsOnHips",
  "thumbsUp",
  "stop",
] as const;
export type ActionName = (typeof ACTIONS)[number];

export type HandShape = "relaxed" | "fist" | "open" | "point" | "thumbUp";

/** [upper, lower] angles in degrees: 0 = down, 90 = right, 180 = up. */
export type Limb = [number, number];

/** Foot target [x, y] in body space; y = 0 is the ground, negative is up. */
export type Foot = [number, number];

export type Pose = {
  lean: number;
  bodyX: number;
  bodyY: number;
  /** Torso height scale around the hips. */
  squash: number;
  shoulderY: number;
  headTilt: number;
  /** Face turn, -1..1 (0 = front). */
  look: number;
  armL: Limb;
  armR: Limb;
  footL: Foot;
  footR: Foot;
  handL: HandShape;
  handR: HandShape;
};

export type Outfit =
  | { kind: "suit"; jacket: string; trousers: string; tie: string }
  | { kind: "tank"; shirt: string; stripe: string };

export type CastMember = {
  id: string;
  name: string;
  outfit: Outfit;
};

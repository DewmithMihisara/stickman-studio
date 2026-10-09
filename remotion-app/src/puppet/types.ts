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

export type Pose = {
  lean: number;
  bodyX: number;
  bodyY: number;
  shoulderY: number;
  headTilt: number;
  armL: Limb;
  armR: Limb;
  legL: Limb;
  legR: Limb;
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

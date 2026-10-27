export const POP_KINDS = [
  "coin",
  "moneyStack",
  "clock",
  "chartUp",
  "chartDown",
  "lightning",
  "heart",
  "check",
  "cross",
  "exclaim",
  "question",
  "trophy",
  "fire",
  "bomb",
] as const;
export type PopKind = (typeof POP_KINDS)[number];

export const HELD_PROPS = ["phone", "coffee", "money", "briefcase", "sign"] as const;
export type HeldProp = (typeof HELD_PROPS)[number];

export const ACCESSORIES = ["topHat", "cap", "glasses", "sunglasses", "tie", "crown"] as const;
export type Accessory = (typeof ACCESSORIES)[number];

export const EFFECTS = ["sweat", "steam", "lightbulb", "question"] as const;
export type Effect = (typeof EFFECTS)[number];

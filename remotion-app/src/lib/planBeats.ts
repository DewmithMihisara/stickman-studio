export type Word = { text: string; start: number; end: number };
export type Sentence = {
  text: string;
  tags: string[];
  start: number;
  end: number;
  words: Word[];
};
export type Timeline = {
  hasVoiceover: boolean;
  timing: string;
  durationInSeconds: number;
  sentences: Sentence[];
};

export type Beat = {
  index: number;
  text: string;
  startFrame: number;
  endFrame: number;
  pose: string;
  expression: string;
  facing: "left" | "right";
  heldProp?: string;
  signText?: string;
  accessories: string[];
  effects: string[];
  pops: string[];
  zoom: number;
  shake: boolean;
  x: number;
  accent: string;
};

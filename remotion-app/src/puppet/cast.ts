import { CastMember } from "./types";

export const CAST: Record<string, CastMember> = {
  boss: {
    id: "boss",
    name: "Boss",
    outfit: { kind: "suit", jacket: "#2e333b", trousers: "#262a31", tie: "#111111" },
  },
  blue: {
    id: "blue",
    name: "Blue",
    outfit: { kind: "tank", shirt: "#3a86ff", stripe: "#9cc4ff" },
  },
  green: {
    id: "green",
    name: "Green",
    outfit: { kind: "tank", shirt: "#2ec46d", stripe: "#a6efc4" },
  },
  yellow: {
    id: "yellow",
    name: "Yellow",
    outfit: { kind: "tank", shirt: "#ffc21a", stripe: "#3a86ff" },
  },
};

export const CAST_IDS = Object.keys(CAST);

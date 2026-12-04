import type { CastMember } from "./types";

export const CAST: Record<string, CastMember> = {
  boss: {
    id: "boss",
    name: "Boss",
    outfit: { top: "suit", color: "#2e333b", trousers: "#262a31", tie: "#111111", shoes: "dress", gloves: true },
  },
  beginner: {
    id: "beginner",
    name: "Beginner",
    outfit: { top: "hoodie", color: "#3f6fb5", trousers: "#34466a", shoes: "sneaker" },
  },
  founder: {
    id: "founder",
    name: "Tech founder",
    outfit: { top: "turtleneck", color: "#1f2024", trousers: "#4b4a3e", shoes: "dress", extras: ["glasses"] },
  },
  skeptic: {
    id: "skeptic",
    name: "Skeptic",
    outfit: { top: "sweater", color: "#7a2533", trousers: "#3a3d42", shoes: "dress" },
  },
  investor: {
    id: "investor",
    name: "Investor",
    outfit: { top: "blazer", color: "#c39b6c", trousers: "#7d7f84", tie: "#151515", shoes: "dress", extras: ["watch"] },
  },
  worker: {
    id: "worker",
    name: "Service worker",
    outfit: { top: "apron", color: "#f4f4f1", accent: "#2f7a4a", trousers: "#2a2d33", shoes: "dress", cap: "#2c3e66" },
  },
  employee: {
    id: "employee",
    name: "Overworked employee",
    outfit: { top: "shirt", color: "#f1efe8", trousers: "#3d4438", tie: "#2c3550", shoes: "brown" },
  },
};

export const CAST_IDS = Object.keys(CAST);
export const GUEST_IDS = CAST_IDS.filter((id) => id !== "boss");

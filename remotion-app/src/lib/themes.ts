export type Theme = {
  id: string;
  bg: string;
  pattern: string;
  ground: string;
  highlight: string;
  dark: boolean;
};

const dots = (c: string) => `radial-gradient(${c} 3px, transparent 3px)`;
const grid = (c: string) => `linear-gradient(${c} 2px, transparent 2px), linear-gradient(90deg, ${c} 2px, transparent 2px)`;

export const THEMES: Record<string, Theme> = {
  paper: { id: "paper", bg: "#f7f3e8", pattern: dots("rgba(17,17,17,0.07)"), ground: "#111111", highlight: "#fff200", dark: false },
  sky: { id: "sky", bg: "#e3f1fb", pattern: grid("rgba(40,90,140,0.10)"), ground: "#111111", highlight: "#fff200", dark: false },
  mint: { id: "mint", bg: "#e6f6ec", pattern: grid("rgba(30,110,60,0.10)"), ground: "#111111", highlight: "#fff200", dark: false },
  peach: { id: "peach", bg: "#fdeee3", pattern: dots("rgba(140,60,20,0.09)"), ground: "#111111", highlight: "#fff200", dark: false },
  dark: { id: "dark", bg: "#161c2c", pattern: dots("rgba(255,255,255,0.18)"), ground: "#e8ecf5", highlight: "#3ff3ff", dark: true },
};

export const THEME_CYCLE = ["paper", "sky", "paper", "mint", "dark", "peach"];

export type Theme = {
  id: string;
  bg: string;
  line: string;
  ground: string;
  highlight: string;
  dark: boolean;
};

// Graph paper like the references: big cells, light lines.
export const CELL = 240;

export const THEMES: Record<string, Theme> = {
  paper: { id: "paper", bg: "#f4efe3", line: "rgba(60,50,30,0.13)", ground: "#111111", highlight: "#fff200", dark: false },
  sky: { id: "sky", bg: "#eaf2f6", line: "rgba(40,80,120,0.13)", ground: "#111111", highlight: "#fff200", dark: false },
  mint: { id: "mint", bg: "#ecf4ea", line: "rgba(40,90,50,0.13)", ground: "#111111", highlight: "#fff200", dark: false },
  peach: { id: "peach", bg: "#f7ece2", line: "rgba(120,60,30,0.13)", ground: "#111111", highlight: "#fff200", dark: false },
  dark: { id: "dark", bg: "#141a29", line: "rgba(255,255,255,0.09)", ground: "#e8ecf5", highlight: "#3ff3ff", dark: true },
};

export const THEME_CYCLE = ["paper", "sky", "paper", "dark", "paper", "mint", "paper", "peach"];

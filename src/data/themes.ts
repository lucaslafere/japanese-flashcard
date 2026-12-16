export type PaletteId = "default" | "sakura" | "matcha" | "kyoto" | "neon";

export interface Palette {
  id: PaletteId;
  name: string;
  /** Best streak (days) needed to unlock. */
  unlockAt: number;
  swatch: string;
}

export const palettes: Palette[] = [
  { id: "default", name: "Clássico", unlockAt: 0, swatch: "#4a9b8e" },
  { id: "sakura", name: "Sakura Pink", unlockAt: 3, swatch: "#e889a8" },
  { id: "matcha", name: "Matcha Latte", unlockAt: 7, swatch: "#8aa35a" },
  { id: "kyoto", name: "Kyoto Sunset", unlockAt: 14, swatch: "#e07a3f" },
  { id: "neon", name: "Tokyo Neon", unlockAt: 30, swatch: "#b44cff" },
];

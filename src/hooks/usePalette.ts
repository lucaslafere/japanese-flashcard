import { useEffect, useState } from "react";
import { palettes, type PaletteId } from "../data/themes";

const storageKey = "japanese-flashcard-palette";

function isPaletteId(value: string | null): value is PaletteId {
  return palettes.some((palette) => palette.id === value);
}

export function usePalette() {
  const [palette, setPalette] = useState<PaletteId>(() => {
    try {
      const stored = localStorage.getItem(storageKey);
      return isPaletteId(stored) ? stored : "default";
    } catch {
      return "default";
    }
  });

  useEffect(() => {
    if (palette === "default") {
      delete document.documentElement.dataset.palette;
    } else {
      document.documentElement.dataset.palette = palette;
    }
    try {
      localStorage.setItem(storageKey, palette);
    } catch {}
  }, [palette]);

  return { palette, setPalette };
}

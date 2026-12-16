export interface Charm {
  id: string;
  name: string;
  /** Emoji shown for the charm; `daruma` is drawn as SVG instead. */
  emoji: string;
  rarity: "comum" | "raro";
}

export const charms: Charm[] = [
  { id: "onigiri", name: "Onigiri", emoji: "🍙", rarity: "comum" },
  { id: "matcha", name: "Matcha", emoji: "🍵", rarity: "comum" },
  { id: "dango", name: "Dango", emoji: "🍡", rarity: "comum" },
  { id: "taiyaki", name: "Taiyaki", emoji: "🐟", rarity: "comum" },
  { id: "sushi", name: "Sushi", emoji: "🍣", rarity: "comum" },
  { id: "shiba", name: "Shiba Inu", emoji: "🐕", rarity: "comum" },
  { id: "sakura", name: "Sakura", emoji: "🌸", rarity: "comum" },
  { id: "lanterna", name: "Lanterna", emoji: "🏮", rarity: "comum" },
  { id: "maneki", name: "Maneki-neko", emoji: "🐈", rarity: "raro" },
  { id: "daruma", name: "Daruma", emoji: "daruma", rarity: "raro" },
  { id: "kitsune", name: "Kitsune", emoji: "🦊", rarity: "raro" },
  { id: "fuji", name: "Monte Fuji", emoji: "🗻", rarity: "raro" },
];

export const shinyChance = 0.1;

export interface CharmCollection {
  coins: number;
  owned: Record<string, { count: number; shiny: number }>;
}

export const initialCollection: CharmCollection = { coins: 0, owned: {} };

/** Common charms are 3x as likely as rare ones. */
export function drawCharm(random = Math.random): { charm: Charm; shiny: boolean } {
  const weights = charms.map((charm) => (charm.rarity === "raro" ? 1 : 3));
  const total = weights.reduce((sum, weight) => sum + weight, 0);
  let roll = random() * total;
  let charm = charms[0];
  for (let index = 0; index < charms.length; index += 1) {
    roll -= weights[index];
    if (roll < 0) {
      charm = charms[index];
      break;
    }
  }
  return { charm, shiny: random() < shinyChance };
}

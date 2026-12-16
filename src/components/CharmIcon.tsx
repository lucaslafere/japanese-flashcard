import type { Charm } from "../data/gacha";
import { Daruma } from "./Daruma";

export function CharmIcon({ charm, size = 32 }: { charm: Charm; size?: number }) {
  if (charm.emoji === "daruma") {
    return <Daruma size={size} />;
  }
  return (
    <span
      style={{ fontSize: size * 0.9, lineHeight: 1 }}
      aria-hidden='true'>
      {charm.emoji}
    </span>
  );
}

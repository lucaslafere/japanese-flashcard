import type { FlameTier } from "../data/streak";

const colors: Record<FlameTier, [string, string]> = {
  off: ["#c9c9c9", "#e6e6e6"],
  orange: ["#ff7a1a", "#ffc93c"],
  sakura: ["#e8578a", "#ffc2d6"],
  gold: ["#d49a00", "#fff0a8"],
};

export function Flame({ tier, size = 40 }: { tier: FlameTier; size?: number }) {
  const [outer, inner] = colors[tier];
  return (
    <svg
      width={size}
      height={size}
      viewBox='0 0 32 32'
      aria-hidden='true'>
      <path
        d='M16 2c1 5 7 8 7 15a7 7 0 0 1-14 0c0-4 2-6 3-8 0 3 1 4 2 4 0-4 0-8 2-11Z'
        fill={outer}
      />
      <path
        d='M16 14c1 3 4 4 4 8a4 4 0 0 1-8 0c0-2 1-3 2-4 0 1 1 2 1 2 0-2 0-4 1-6Z'
        fill={inner}
      />
    </svg>
  );
}

import styles from "./SakuraTree.module.css";

// Blossom spots, filled in order as she studies.
const spots: [number, number][] = [
  [100, 46], [72, 56], [128, 54], [86, 38], [116, 36], [58, 70], [142, 68],
  [100, 28], [70, 40], [132, 40], [48, 58], [152, 56], [90, 62], [112, 64],
  [80, 24], [122, 22], [62, 30], [140, 28], [100, 14], [44, 44], [156, 42],
];
export const maxBlossoms = spots.length;

interface SakuraTreeProps {
  blossoms: number;
  fullBloom: boolean;
}

export function SakuraTree({ blossoms, fullBloom }: SakuraTreeProps) {
  const count = fullBloom ? maxBlossoms : Math.min(blossoms, maxBlossoms);
  return (
    <svg
      className={styles.tree}
      viewBox='0 0 200 150'
      role='img'
      aria-label={
        fullBloom
          ? "Sakura em plena floração"
          : `Sakura com ${count} de ${maxBlossoms} flores`
      }>
      <ellipse cx='100' cy='140' rx='60' ry='6' fill='rgba(0,0,0,0.08)' />
      <path d='M60 118h80l-8 22H68Z' fill='#4a6f8a' />
      <rect x='56' y='112' width='88' height='8' rx='3' fill='#5b84a2' />
      <path
        d='M100 114c-2-14 4-24-2-36-4-8-16-14-26-20M98 80c8-8 22-12 32-24M101 96c10-4 24-6 38-24M96 90c-12-2-26-6-40-18M100 70c0-12 2-24 0-40M100 52c-8-6-18-10-28-12M101 48c8-4 18-10 26-12'
        stroke='#6b4a36'
        strokeWidth='5'
        strokeLinecap='round'
        fill='none'
      />
      {spots.slice(0, count).map(([x, y], index) => (
        <g
          key={index}
          className={styles.blossom}
          style={{ animationDelay: `${index * 40}ms` }}
          transform={`translate(${x} ${y})`}>
          {[0, 72, 144, 216, 288].map((angle) => (
            <ellipse
              key={angle}
              cx='0'
              cy='-5'
              rx='3.6'
              ry='5'
              fill={index % 3 === 0 ? "#f7a8c4" : "#fbc6d8"}
              transform={`rotate(${angle})`}
            />
          ))}
          <circle r='2' fill='#e8578a' />
        </g>
      ))}
      {fullBloom &&
        [30, 70, 110, 150, 175].map((x, index) => (
          <ellipse
            key={x}
            className={styles.petal}
            style={{ animationDelay: `${index * 0.9}s` }}
            cx={x}
            cy='0'
            rx='2.5'
            ry='3.5'
            fill='#f7a8c4'
          />
        ))}
    </svg>
  );
}

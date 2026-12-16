import styles from "./Hanko.module.css";

interface HankoProps {
  /** Small text under the seal characters, e.g. the set label. */
  caption?: string;
  size?: "small" | "large";
  animate?: boolean;
}

/** A red Japanese-style seal reading 合格 ("aprovado"). */
export function Hanko({ caption, size = "small", animate = false }: HankoProps) {
  return (
    <span
      className={`${styles.hanko} ${styles[size]} ${animate ? styles.animate : ""}`}
      role='img'
      aria-label={caption ? `Carimbo: ${caption}` : "Carimbo"}>
      <span className={styles.characters}>合格</span>
      {caption && <span className={styles.caption}>{caption}</span>}
    </span>
  );
}

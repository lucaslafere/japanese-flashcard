import { useState } from "react";
import { drawOmikuji } from "../data/omikuji";
import styles from "./Omikuji.module.css";

export function Omikuji() {
  const [phase, setPhase] = useState<"closed" | "shaking" | "open">("closed");
  const [result] = useState(() => drawOmikuji());

  const pull = () => {
    if (phase !== "closed") {
      return;
    }
    setPhase("shaking");
    window.setTimeout(() => setPhase("open"), 900);
  };

  if (phase === "open") {
    return (
      <div
        className={styles.slip}
        role='status'>
        <span className={styles.fortuneKanji}>{result.fortune.kanji}</span>
        <span className={styles.fortuneName}>
          {result.fortune.romaji} · {result.fortune.meaning}
        </span>
        <p className={styles.message}>{result.message}</p>
      </div>
    );
  }

  return (
    <button
      type='button'
      className={`${styles.box} ${phase === "shaking" ? styles.shaking : ""}`}
      onClick={pull}
      aria-label='Tirar uma omikuji'>
      <span className={styles.boxBody}>
        <span className={styles.boxLabel}>おみくじ</span>
      </span>
      <span className={styles.hint}>Toque para tirar sua sorte</span>
    </button>
  );
}

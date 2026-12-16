import { useState } from "react";
import styles from "./Mascot.module.css";

const cheers = [
  "Vamos estudar um pouquinho? 🐾",
  "がんばって! Você consegue!",
  "Só 10 cartões e a meta de hoje já era!",
  "Au au! Adoro kanji! 🐕",
  "Bora manter a ofensiva! 🔥",
];

export const accessoryMilestones = [
  { days: 3, name: "Flor de sakura" },
  { days: 7, name: "Boina" },
  { days: 14, name: "Óculos escuros" },
  { days: 30, name: "Coroa" },
];

interface MascotProps {
  bestStreak: number;
  celebrating: boolean;
}

export function Mascot({ bestStreak, celebrating }: MascotProps) {
  const [bubble, setBubble] = useState<string | null>(null);
  const hour = new Date().getHours();
  const isSleepy = !celebrating && (hour >= 23 || hour < 6);

  const handleTap = () => {
    setBubble(
      isSleepy
        ? "Zzz... tá tarde, hein? Uma sessãozinha e cama! 😴"
        : cheers[Math.floor(Math.random() * cheers.length)],
    );
    window.setTimeout(() => setBubble(null), 2600);
  };

  return (
    <button
      type='button'
      className={`${styles.mascot} ${celebrating ? styles.celebrating : ""} ${isSleepy ? styles.sleepy : ""}`}
      onClick={handleTap}
      aria-label='Mascote Shiba'>
      {bubble && <span className={styles.bubble}>{bubble}</span>}
      {celebrating && (
        <span
          className={styles.confetti}
          aria-hidden='true'>
          {Array.from({ length: 14 }, (_, index) => (
            <i
              key={index}
              style={{
                left: `${(index * 37) % 100}%`,
                animationDelay: `${(index % 5) * 0.12}s`,
                background: ["#f7a8c4", "#ffc93c", "#7cc3f0", "#8ad18a"][index % 4],
              }}
            />
          ))}
        </span>
      )}
      <span
        className={styles.body}
        aria-hidden='true'>
        <span className={styles.dog}>🐕</span>
        {bestStreak >= 3 && <span className={styles.flower}>🌸</span>}
        {bestStreak >= 30 ? (
          <span className={styles.crown}>👑</span>
        ) : (
          bestStreak >= 7 && <span className={styles.beret} />
        )}
        {bestStreak >= 14 && <span className={styles.glasses}>🕶️</span>}
        {isSleepy && <span className={styles.zzz}>💤</span>}
      </span>
    </button>
  );
}

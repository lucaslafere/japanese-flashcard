import { useState } from "react";
import { Link } from "react-router-dom";
import { getSetById } from "../data/kanjiSets";
import { getReward } from "../data/rewards";
import { Hanko } from "./Hanko";
import styles from "./HankoModal.module.css";

interface HankoModalProps {
  setId: string;
  onClose: () => void;
}

export function HankoModal({ setId, onClose }: HankoModalProps) {
  const [isRevealed, setIsRevealed] = useState(false);
  const set = getSetById(setId);
  const label = set?.label ?? setId;

  return (
    <div
      className={styles.backdrop}
      role='dialog'
      aria-modal='true'
      aria-labelledby='hanko-title'>
      <div className={styles.dialog}>
        <Hanko
          caption={label}
          size='large'
          animate
        />
        <h2
          id='hanko-title'
          className={styles.title}>
          Carimbo conquistado!
        </h2>
        <p className={styles.text}>Você dominou todos os kanjis de {label}.</p>

        {isRevealed ? (
          <p className={styles.reward}>{getReward(setId)}</p>
        ) : (
          <button
            type='button'
            className={styles.primary}
            onClick={() => setIsRevealed(true)}>
            Abrir surpresa 🎁
          </button>
        )}

        <div className={styles.actions}>
          <Link
            to='/carimbos'
            className={styles.secondary}
            onClick={onClose}>
            Ver passaporte
          </Link>
          <button
            type='button'
            className={styles.secondary}
            onClick={onClose}>
            Fechar
          </button>
        </div>
      </div>
    </div>
  );
}

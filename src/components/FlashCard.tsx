import { useState, type CSSProperties, type MouseEvent } from "react";
import type { KanjiCard } from "../data/kanjiSets";
import styles from "./FlashCard.module.css";

interface FlashCardProps {
  card: KanjiCard;
  isSaved?: boolean;
  onToggleSave?: (card: KanjiCard) => void;
}

export function FlashCard({ card, isSaved = false, onToggleSave }: FlashCardProps) {
  const [isFlipped, setIsFlipped] = useState(false);
  const [audioMessage, setAudioMessage] = useState<string | null>(null);

  const handleFlip = () => {
    setIsFlipped((current) => !current);
  };

  const handleAudioClick = (event: MouseEvent) => {
    event.stopPropagation();
    setAudioMessage("Áudio em breve");
    window.setTimeout(() => setAudioMessage(null), 2000);
  };

  return (
    <div className={styles.wrapper}>
      <div className={styles.cardArea}>
        <button
          type='button'
          className={styles.audioButton}
          onClick={handleAudioClick}
          aria-label='Ouvir pronúncia'>
          ▶
        </button>

        {onToggleSave && (
          <button
            type='button'
            className={`${styles.saveButton} ${isSaved ? styles.saved : ""}`}
            onClick={(event) => {
              event.stopPropagation();
              onToggleSave(card);
            }}
            aria-label={
              isSaved
                ? `Remover ${card.kanji} da lista de estudo`
                : `Salvar ${card.kanji} na lista de estudo`
            }
            aria-pressed={isSaved}
            title={
              isSaved ? "Remover da lista de estudo" : "Salvar na lista de estudo"
            }>
            <span
              className={`${styles.bookmarkIcon} ${isSaved ? styles.filled : ""}`}
              aria-hidden='true'
            />
          </button>
        )}

        <button
          type='button'
          className={`${styles.card} ${isFlipped ? styles.flipped : ""}`}
          onClick={handleFlip}
          aria-label={isFlipped ? "Mostrar kanji" : "Mostrar tradução"}>
          <div className={styles.inner}>
            <div className={`${styles.face} ${styles.front}`}>
              <span
                className={styles.kanji}
                style={
                  { "--kanji-length": [...card.kanji].length } as CSSProperties
                }>
                {card.kanji}
              </span>
            </div>

            <div className={`${styles.face} ${styles.back}`}>
              <span className={styles.romaji}>{card.romaji.toUpperCase()}</span>
              <span className={styles.translation}>{card.translation}</span>
            </div>
          </div>
        </button>
      </div>

      <p className={styles.hint}>Toque para girar</p>

      {audioMessage && <p className={styles.toast}>{audioMessage}</p>}
    </div>
  );
}

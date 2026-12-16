import { useState, type CSSProperties, type MouseEvent } from "react";
import type { KanjiCard } from "../data/kanjiSets";
import { speakJapanese } from "../lib/speech";
import styles from "./FlashCard.module.css";

interface FlashCardProps {
  card: KanjiCard;
  isSaved?: boolean;
  onToggleSave?: (card: KanjiCard) => void;
  /** PT → Kanji: show the Portuguese translation on the front. */
  reverse?: boolean;
  hint?: string;
}

export function FlashCard({
  card,
  isSaved = false,
  onToggleSave,
  reverse = false,
  hint = "Toque para girar",
}: FlashCardProps) {
  const [isFlipped, setIsFlipped] = useState(false);
  const [audioMessage, setAudioMessage] = useState<string | null>(null);

  const handleFlip = () => {
    setIsFlipped((current) => !current);
  };

  const handleAudioClick = (event: MouseEvent) => {
    event.stopPropagation();
    if (!speakJapanese(card.kanji)) {
      setAudioMessage("Áudio indisponível neste aparelho");
      window.setTimeout(() => setAudioMessage(null), 2000);
    }
  };

  const kanjiStyle = {
    "--kanji-length": [...card.kanji].length,
  } as CSSProperties;

  return (
    <div className={styles.wrapper}>
      <div className={styles.cardArea}>
        {isFlipped && (
          <button
            type='button'
            className={styles.audioButton}
            onClick={handleAudioClick}
            aria-label='Ouvir pronúncia'
            title='Ouvir pronúncia'>
            <span aria-hidden='true'>🔊</span>
          </button>
        )}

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
          aria-label={isFlipped ? "Mostrar frente" : "Mostrar resposta"}>
          <div className={styles.inner}>
            <div className={`${styles.face} ${styles.front}`}>
              {reverse ? (
                <span className={styles.prompt}>{card.translation}</span>
              ) : (
                <span
                  className={styles.kanji}
                  style={kanjiStyle}>
                  {card.kanji}
                </span>
              )}
            </div>

            <div className={`${styles.face} ${styles.back}`}>
              {reverse ? (
                <>
                  <span
                    className={`${styles.kanji} ${styles.kanjiSmall}`}
                    style={kanjiStyle}>
                    {card.kanji}
                  </span>
                  <span className={styles.translation}>
                    {card.romaji.toUpperCase()}
                  </span>
                </>
              ) : (
                <>
                  <span className={styles.romaji}>
                    {card.romaji.toUpperCase()}
                  </span>
                  <span className={styles.translation}>{card.translation}</span>
                </>
              )}
            </div>
          </div>
        </button>
      </div>

      <p className={styles.hint}>{hint}</p>

      {audioMessage && <p className={styles.toast}>{audioMessage}</p>}
    </div>
  );
}

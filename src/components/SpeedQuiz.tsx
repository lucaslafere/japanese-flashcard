import { useEffect, useMemo, useRef, useState, type CSSProperties } from "react";
import type { KanjiCard } from "../data/kanjiSets";
import { readStorage, writeStorage } from "../data/progress";
import { shuffleCards } from "../hooks/useSessionQueue";
import { speakJapanese } from "../lib/speech";
import styles from "./SpeedQuiz.module.css";

const bestComboStorageKey = "kanji-best-combo";
const comboMilestones = new Set([3, 5, 10, 15, 20, 30, 50, 75, 100]);

interface SpeedQuizProps {
  card: KanjiCard;
  /** Cards from the same Conjunto, used for the wrong options. */
  pool: KanjiCard[];
  /** Extra cards used only when the Conjunto is too small for 4 options. */
  fallbackPool: KanjiCard[];
  reverse: boolean;
  /** Changes for every question, even when the same card comes back. */
  questionKey: number;
  onAnswer: (isCorrect: boolean) => void;
}

function buildOptions(
  card: KanjiCard,
  pool: KanjiCard[],
  fallbackPool: KanjiCard[],
  getText: (card: KanjiCard) => string,
): string[] {
  const answer = getText(card);
  const wrong: string[] = [];
  for (const source of [pool, fallbackPool]) {
    for (const candidate of shuffleCards(source)) {
      const text = getText(candidate);
      if (wrong.length >= 3) {
        break;
      }
      if (text !== answer && !wrong.includes(text)) {
        wrong.push(text);
      }
    }
  }
  return shuffleCards([answer, ...wrong]);
}

export function SpeedQuiz({
  card,
  pool,
  fallbackPool,
  reverse,
  questionKey,
  onAnswer,
}: SpeedQuizProps) {
  const getText = reverse
    ? (option: KanjiCard) => option.kanji
    : (option: KanjiCard) => option.translation;
  const answer = getText(card);
  const options = useMemo(
    () => buildOptions(card, pool, fallbackPool, getText),
    // Only rebuild when the question changes.
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [questionKey, reverse],
  );
  const [selection, setSelection] = useState<{
    key: string;
    option: string;
  } | null>(null);
  const selectionKey = `${questionKey}-${reverse}`;
  const selected = selection?.key === selectionKey ? selection.option : null;
  const [combo, setCombo] = useState(0);
  const [bestCombo, setBestCombo] = useState(() =>
    readStorage<number>(bestComboStorageKey, 0, (value) => typeof value === "number"),
  );
  const timeoutRef = useRef<number | undefined>(undefined);

  useEffect(() => () => window.clearTimeout(timeoutRef.current), []);

  const isAnswered = selected !== null;
  const isCorrect = selected === answer;

  const choose = (option: string) => {
    if (isAnswered) {
      return;
    }
    setSelection({ key: selectionKey, option });
    if (option === answer) {
      const nextCombo = combo + 1;
      setCombo(nextCombo);
      if (nextCombo > bestCombo) {
        setBestCombo(nextCombo);
        writeStorage(bestComboStorageKey, nextCombo);
      }
      timeoutRef.current = window.setTimeout(() => onAnswer(true), 650);
    } else {
      setCombo(0);
    }
  };

  const isMilestone = comboMilestones.has(combo);

  return (
    <div className={styles.quiz}>
      <div className={styles.comboRow}>
        <span
          key={combo}
          className={`${styles.combo} ${combo > 1 ? styles.active : ""} ${isMilestone ? styles.milestone : ""}`}
          aria-live='polite'>
          {combo}x
        </span>
        <span className={styles.best}>Recorde: {bestCombo}x</span>
      </div>

      <div className={styles.question}>
        {reverse ? (
          <span className={styles.promptText}>{card.translation}</span>
        ) : (
          <span
            className={styles.promptKanji}
            style={{ "--kanji-length": [...card.kanji].length } as CSSProperties}>
            {card.kanji}
          </span>
        )}
        {isAnswered && (
          <button
            type='button'
            className={styles.reading}
            onClick={() => speakJapanese(card.kanji)}
            aria-label={`Ouvir ${card.romaji}`}>
            🔊 {card.romaji}
            {reverse && ` · ${card.kanji}`}
          </button>
        )}
      </div>

      <div className={styles.options}>
        {options.map((option) => {
          const state = !isAnswered
            ? ""
            : option === answer
              ? styles.correct
              : option === selected
                ? styles.wrong
                : styles.dimmed;
          return (
            <button
              key={option}
              type='button'
              className={`${styles.option} ${reverse ? styles.kanjiOption : ""} ${state}`}
              onClick={() => choose(option)}
              disabled={isAnswered && option !== answer && option !== selected}>
              {option}
            </button>
          );
        })}
      </div>

      {isAnswered && !isCorrect && (
        <button
          type='button'
          className={styles.continue}
          onClick={() => onAnswer(false)}>
          Continuar
        </button>
      )}
    </div>
  );
}

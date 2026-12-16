import { useEffect, useRef, useState, type FormEvent } from "react";
import type { KanjiCard } from "../data/kanjiSets";
import styles from "./QuickAddModal.module.css";

type NewWord = Pick<KanjiCard, "kanji" | "romaji" | "translation">;

interface QuickAddModalProps {
  onClose: () => void;
  /** Returns false when the word could not be saved. */
  onSave: (word: NewWord) => boolean;
}

export function QuickAddModal({ onClose, onSave }: QuickAddModalProps) {
  const [kanji, setKanji] = useState("");
  const [romaji, setRomaji] = useState("");
  const [translation, setTranslation] = useState("");
  const kanjiInputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    kanjiInputRef.current?.focus();
  }, []);

  const word: NewWord = {
    kanji: kanji.trim(),
    romaji: romaji.trim().toLowerCase(),
    translation: translation.trim(),
  };
  const canSave = Boolean(word.kanji && word.romaji && word.translation);

  const handleSubmit = (event: FormEvent) => {
    event.preventDefault();
    if (!canSave) {
      return;
    }
    const capitalized = {
      ...word,
      translation:
        word.translation.charAt(0).toUpperCase() + word.translation.slice(1),
    };
    if (onSave(capitalized)) {
      onClose();
    }
  };

  return (
    <div
      className={styles.backdrop}
      onClick={onClose}>
      <form
        className={styles.dialog}
        role='dialog'
        aria-modal='true'
        aria-labelledby='quick-add-title'
        onClick={(event) => event.stopPropagation()}
        onSubmit={handleSubmit}
        onKeyDown={(event) => {
          if (event.key === "Escape") {
            onClose();
          }
        }}>
        <h2
          id='quick-add-title'
          className={styles.title}>
          Nova palavra
        </h2>
        <p className={styles.subtitle}>Vai para “Minhas Palavras”.</p>

        <label className={styles.field}>
          Kanji
          <input
            ref={kanjiInputRef}
            value={kanji}
            onChange={(event) => setKanji(event.target.value)}
            lang='ja'
            autoComplete='off'
            placeholder='猫'
          />
        </label>
        <label className={styles.field}>
          Romaji
          <input
            value={romaji}
            onChange={(event) => setRomaji(event.target.value)}
            autoCapitalize='none'
            autoCorrect='off'
            autoComplete='off'
            spellCheck={false}
            placeholder='neko'
          />
        </label>
        <label className={styles.field}>
          Tradução
          <input
            value={translation}
            onChange={(event) => setTranslation(event.target.value)}
            autoComplete='off'
            placeholder='Gato'
          />
        </label>

        <div className={styles.actions}>
          <button
            type='button'
            className={styles.secondary}
            onClick={onClose}>
            Cancelar
          </button>
          <button
            type='submit'
            className={styles.primary}
            disabled={!canSave}>
            Salvar
          </button>
        </div>
      </form>
    </div>
  );
}

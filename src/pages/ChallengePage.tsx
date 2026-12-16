import { useEffect, useMemo, useRef, useState } from "react";
import { Navigate, useParams } from "react-router-dom";
import { FlashCard } from "../components/FlashCard";
import { Layout } from "../components/Layout";
import {
  resolveSet,
  type KanjiCard,
  type StudyListResult,
} from "../data/kanjiSets";
import type { Theme } from "../hooks/useTheme";
import styles from "./ChallengePage.module.css";

interface ChallengePageProps {
  theme: Theme;
  onToggleTheme: () => void;
  studyCards: KanjiCard[];
  onToggleStudyList: (card: KanjiCard) => StudyListResult;
}

const noticeMessages = {
  added: { message: "Kanji salvo na lista de estudo.", kind: "success" },
  removed: { message: "Kanji removido da lista de estudo.", kind: "success" },
  duplicate: { message: "Este kanji já está na lista de estudo.", kind: "success" },
  error: { message: "Não foi possível salvar a lista de estudo.", kind: "error" },
} as const;

function shuffleCards<T>(cards: T[]): T[] {
  const shuffledCards = [...cards];

  for (let index = shuffledCards.length - 1; index > 0; index -= 1) {
    const randomIndex = Math.floor(Math.random() * (index + 1));
    [shuffledCards[index], shuffledCards[randomIndex]] = [
      shuffledCards[randomIndex],
      shuffledCards[index],
    ];
  }

  return shuffledCards;
}

export function ChallengePage({
  theme,
  onToggleTheme,
  studyCards,
  onToggleStudyList,
}: ChallengePageProps) {
  const { setId } = useParams<{ setId: string }>();
  const set = resolveSet(setId, studyCards);
  const [currentIndex, setCurrentIndex] = useState(0);
  const [shuffleCount, setShuffleCount] = useState(0);
  const [notice, setNotice] = useState<{
    message: string;
    kind: "success" | "error";
  } | null>(null);
  const noticeTimeoutRef = useRef<number | undefined>(undefined);
  const carouselRef = useRef<HTMLDivElement>(null);
  const setCardsRef = useRef<KanjiCard[]>([]);
  setCardsRef.current = set?.cards ?? [];

  // Shuffle once per visit (and when "Embaralhar" is pressed), so saving or
  // removing a kanji from the study list does not reorder the deck mid-game.
  const cards = useMemo(
    () => shuffleCards(setCardsRef.current),
    [setId, shuffleCount],
  );
  const studyCardIds = useMemo(
    () => new Set(studyCards.map((card) => card.id)),
    [studyCards],
  );

  useEffect(() => () => window.clearTimeout(noticeTimeoutRef.current), []);

  useEffect(() => {
    const carousel = carouselRef.current;
    if (!carousel) {
      return;
    }

    const slides = Array.from(carousel.children);
    const observer = new IntersectionObserver(
      (entries) => {
        const visibleSlide = entries
          .filter((entry) => entry.isIntersecting)
          .sort(
            (first, second) =>
              second.intersectionRatio - first.intersectionRatio,
          )[0];
        const index =
          visibleSlide?.target instanceof HTMLElement
            ? Number(visibleSlide.target.dataset.slideIndex)
            : Number.NaN;

        if (Number.isInteger(index)) {
          setCurrentIndex(index);
        }
      },
      { root: carousel, threshold: 0.6 },
    );

    slides.forEach((slide) => observer.observe(slide));
    return () => observer.disconnect();
  }, [cards]);

  if (!set) {
    return (
      <Navigate
        to='/modo/desafio/conjunto'
        replace
      />
    );
  }

  const goToCard = (index: number) => {
    carouselRef.current?.children[index]?.scrollIntoView({
      behavior: "smooth",
      block: "nearest",
      inline: "start",
    });
  };

  const goPrevious = () => {
    goToCard(currentIndex === 0 ? cards.length - 1 : currentIndex - 1);
  };

  const goNext = () => {
    goToCard(currentIndex === cards.length - 1 ? 0 : currentIndex + 1);
  };

  const reshuffle = () => {
    setShuffleCount((count) => count + 1);
    setCurrentIndex(0);
    carouselRef.current?.scrollTo({ left: 0, behavior: "auto" });
  };

  const handleToggleSave = (card: KanjiCard) => {
    const result = onToggleStudyList(card);
    setNotice(noticeMessages[result]);
    window.clearTimeout(noticeTimeoutRef.current);
    noticeTimeoutRef.current = window.setTimeout(() => setNotice(null), 2400);
  };

  return (
    <Layout
      title='Modo Desafio'
      subtitle={`${set.label} · ${currentIndex + 1}/${cards.length}`}
      showBack
      backTo='/modo/desafio/conjunto'
      theme={theme}
      onToggleTheme={onToggleTheme}>
      <div className={styles.content}>
        <div
          ref={carouselRef}
          className={styles.carousel}
          aria-label='Cartões do desafio'>
          {cards.map((card, index) => (
            <div
              key={`${shuffleCount}-${card.id}`}
              className={styles.slide}
              data-slide-index={index}>
              <FlashCard
                card={card}
                isSaved={studyCardIds.has(card.id)}
                onToggleSave={handleToggleSave}
              />
            </div>
          ))}
        </div>

        <div className={styles.navigation}>
          <button
            type='button'
            className={styles.navButton}
            onClick={goPrevious}
            aria-label='Cartão anterior'>
            <span aria-hidden='true'>←</span>
            Anterior
          </button>
          <button
            type='button'
            className={styles.navButton}
            onClick={reshuffle}
            aria-label='Embaralhar cartões'>
            Embaralhar
          </button>
          <button
            type='button'
            className={styles.navButton}
            onClick={goNext}
            aria-label='Próximo cartão'>
            Próximo
            <span aria-hidden='true'>→</span>
          </button>
        </div>
      </div>
      {notice && (
        <p
          className={`${styles.notice} ${styles[notice.kind]}`}
          role='status'
          aria-live='polite'>
          {notice.message}
        </p>
      )}
    </Layout>
  );
}

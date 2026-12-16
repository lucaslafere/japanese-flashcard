import { useCallback, useState } from "react";
import type { KanjiCard } from "../data/kanjiSets";

export function shuffleCards<T>(cards: T[]): T[] {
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

interface SessionState {
  queue: KanjiCard[];
  position: number;
  /** Cards answered "Já sei"/correctly. */
  correct: number;
  /** Cards answered "Ainda não sei"/wrong. */
  misses: number;
}

function createSession(cards: KanjiCard[]): SessionState {
  return {
    queue: shuffleCards(cards),
    position: 0,
    correct: 0,
    misses: 0,
  };
}

/** One shuffled pass through the cards; each card is shown once. */
export function useSessionQueue(cards: KanjiCard[]) {
  const [session, setSession] = useState(() => createSession(cards));

  const answer = useCallback((isCorrect: boolean) => {
    setSession((current) => {
      if (!current.queue[current.position]) {
        return current;
      }
      return {
        ...current,
        position: current.position + 1,
        correct: current.correct + (isCorrect ? 1 : 0),
        misses: current.misses + (isCorrect ? 0 : 1),
      };
    });
  }, []);

  const restart = useCallback((nextCards: KanjiCard[]) => {
    setSession(createSession(nextCards));
  }, []);

  return {
    ...session,
    current: session.queue[session.position] as KanjiCard | undefined,
    isFinished: session.position >= session.queue.length,
    answer,
    restart,
  };
}

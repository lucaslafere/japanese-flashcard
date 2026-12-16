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
  /** Cards answered correctly the first time they were shown. */
  firstTry: number;
  /** Total "Ainda não sei"/wrong answers this session. */
  misses: number;
  missedIds: Set<string>;
}

function createSession(cards: KanjiCard[]): SessionState {
  return {
    queue: shuffleCards(cards),
    position: 0,
    firstTry: 0,
    misses: 0,
    missedIds: new Set(),
  };
}

/**
 * A shuffled pass through the cards. A missed card is quietly re-inserted
 * 3–4 cards later, and keeps coming back until it is answered correctly.
 */
export function useSessionQueue(cards: KanjiCard[]) {
  const [session, setSession] = useState(() => createSession(cards));

  const answer = useCallback((isCorrect: boolean) => {
    setSession((current) => {
      const card = current.queue[current.position];
      if (!card) {
        return current;
      }

      const queue = [...current.queue];
      const missedIds = new Set(current.missedIds);
      if (!isCorrect) {
        const gap = 3 + Math.floor(Math.random() * 2);
        const insertAt = Math.min(current.position + 1 + gap, queue.length);
        queue.splice(insertAt, 0, card);
        missedIds.add(card.id);
      }

      return {
        queue,
        position: current.position + 1,
        firstTry:
          current.firstTry + (isCorrect && !current.missedIds.has(card.id) ? 1 : 0),
        misses: current.misses + (isCorrect ? 0 : 1),
        missedIds,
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

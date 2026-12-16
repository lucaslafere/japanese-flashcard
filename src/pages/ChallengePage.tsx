import { useEffect, useMemo, useRef, useState } from "react";
import { Navigate, useParams } from "react-router-dom";
import type { AppData } from "../App";
import { FlashCard } from "../components/FlashCard";
import { Layout } from "../components/Layout";
import { SpeedQuiz } from "../components/SpeedQuiz";
import { SwipeCard, type SwipeDirection } from "../components/SwipeCard";
import {
  getAllKanjiSet,
  resolveSet,
  type KanjiCard,
  type StudyListResult,
} from "../data/kanjiSets";
import { readStorage, writeStorage, isPlainObject } from "../data/progress";
import { useSessionQueue } from "../hooks/useSessionQueue";
import type { Theme } from "../hooks/useTheme";
import styles from "./ChallengePage.module.css";

interface ChallengePageProps {
  theme: Theme;
  onToggleTheme: () => void;
  data: AppData;
  onToggleStudyList: (card: KanjiCard) => StudyListResult;
  onAnswer: (card: KanjiCard, isCorrect: boolean) => void;
}

type ChallengeMode = "cards" | "quiz";

interface ChallengePrefs {
  mode: ChallengeMode;
  reverse: boolean;
}

const prefsStorageKey = "kanji-challenge-prefs";
const defaultPrefs: ChallengePrefs = { mode: "cards", reverse: false };

const noticeMessages = {
  added: { message: "Kanji salvo na lista de estudo.", kind: "success" },
  removed: { message: "Kanji removido da lista de estudo.", kind: "success" },
  duplicate: { message: "Este kanji já está na lista de estudo.", kind: "success" },
  error: { message: "Não foi possível salvar a lista de estudo.", kind: "error" },
} as const;

export function ChallengePage({
  theme,
  onToggleTheme,
  data,
  onToggleStudyList,
  onAnswer,
}: ChallengePageProps) {
  const { setId } = useParams<{ setId: string }>();
  const set = resolveSet(setId, data.sources);
  const [prefs, setPrefs] = useState<ChallengePrefs>(() => ({
    ...defaultPrefs,
    ...readStorage<Partial<ChallengePrefs>>(prefsStorageKey, {}, isPlainObject),
  }));
  const [pendingSwipe, setPendingSwipe] = useState<SwipeDirection | null>(null);
  const [notice, setNotice] = useState<{
    message: string;
    kind: "success" | "error";
  } | null>(null);
  const noticeTimeoutRef = useRef<number | undefined>(undefined);

  // Freeze the deck for this visit, so saving to the study list or answering
  // (which can change the Revisão Mista contents) does not reshuffle mid-game.
  const setCards = useMemo(() => set?.cards ?? [], [setId]); // eslint-disable-line react-hooks/exhaustive-deps
  const session = useSessionQueue(setCards);
  const studyCardIds = useMemo(
    () => new Set(data.studyCards.map((card) => card.id)),
    [data.studyCards],
  );

  useEffect(() => () => window.clearTimeout(noticeTimeoutRef.current), []);

  useEffect(() => {
    writeStorage(prefsStorageKey, prefs);
  }, [prefs]);

  if (!set) {
    return (
      <Navigate
        to='/modo/desafio/conjunto'
        replace
      />
    );
  }

  const current = session.current;

  const handleToggleSave = (card: KanjiCard) => {
    const result = onToggleStudyList(card);
    setNotice(noticeMessages[result]);
    window.clearTimeout(noticeTimeoutRef.current);
    noticeTimeoutRef.current = window.setTimeout(() => setNotice(null), 2400);
  };

  const handleAnswer = (isCorrect: boolean) => {
    if (!current) {
      return;
    }
    onAnswer(current, isCorrect);
    setPendingSwipe(null);
    session.answer(isCorrect);
  };

  const restart = () => {
    setPendingSwipe(null);
    session.restart(setCards);
  };

  const subtitle = session.isFinished
    ? `${set.label} · concluído`
    : `${set.label} · ${session.position + 1}/${session.queue.length}`;

  return (
    <Layout
      title='Modo Desafio'
      subtitle={subtitle}
      showBack
      backTo='/modo/desafio/conjunto'
      theme={theme}
      onToggleTheme={onToggleTheme}>
      <div className={styles.content}>
        <div className={styles.controls}>
          <div
            className={styles.segmented}
            role='group'
            aria-label='Tipo de desafio'>
            <button
              type='button'
              className={prefs.mode === "cards" ? styles.selected : ""}
              aria-pressed={prefs.mode === "cards"}
              onClick={() => setPrefs((p) => ({ ...p, mode: "cards" }))}>
              Cartões
            </button>
            <button
              type='button'
              className={prefs.mode === "quiz" ? styles.selected : ""}
              aria-pressed={prefs.mode === "quiz"}
              onClick={() => setPrefs((p) => ({ ...p, mode: "quiz" }))}>
              Quiz rápido
            </button>
          </div>
          <label className={styles.toggle}>
            <input
              type='checkbox'
              checked={prefs.reverse}
              onChange={(event) =>
                setPrefs((p) => ({ ...p, reverse: event.target.checked }))
              }
            />
            <span
              className={styles.switch}
              aria-hidden='true'
            />
            PT → Kanji
          </label>
        </div>

        {setCards.length === 0 ? (
          <p className={styles.empty}>Nenhum kanji neste conjunto ainda.</p>
        ) : session.isFinished || !current ? (
          <div className={styles.summary}>
            <span
              className={styles.summaryIcon}
              aria-hidden='true'>
              🎉
            </span>
            <h2>Sessão concluída!</h2>
            <p>
              {session.firstTry} de {setCards.length} de primeira
              {session.misses > 0 &&
                ` · ${session.misses} ${session.misses === 1 ? "repetição" : "repetições"}`}
            </p>
            <button
              type='button'
              className={styles.primaryButton}
              onClick={restart}>
              Jogar de novo
            </button>
          </div>
        ) : prefs.mode === "quiz" ? (
          <SpeedQuiz
            card={current}
            pool={setCards}
            fallbackPool={getAllKanjiSet().cards}
            reverse={prefs.reverse}
            questionKey={session.position}
            onAnswer={handleAnswer}
          />
        ) : (
          <>
            <SwipeCard
              key={session.position}
              pendingSwipe={pendingSwipe}
              onSwipe={(direction) => handleAnswer(direction === "right")}>
              <FlashCard
                card={current}
                reverse={prefs.reverse}
                isSaved={studyCardIds.has(current.id)}
                onToggleSave={handleToggleSave}
                hint='Toque para girar · deslize para responder'
              />
            </SwipeCard>

            <div className={styles.answerButtons}>
              <button
                type='button'
                className={`${styles.answerButton} ${styles.dontKnow}`}
                onClick={() => setPendingSwipe("left")}>
                ← Ainda não sei
              </button>
              <button
                type='button'
                className={`${styles.answerButton} ${styles.know}`}
                onClick={() => setPendingSwipe("right")}>
                Já sei →
              </button>
            </div>
          </>
        )}

        {!session.isFinished && setCards.length > 0 && (
          <button
            type='button'
            className={styles.navButton}
            onClick={restart}
            aria-label='Embaralhar e recomeçar'>
            Embaralhar
          </button>
        )}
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

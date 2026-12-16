import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { BrowserRouter, Route, Routes } from "react-router-dom";
import { HankoModal } from "./components/HankoModal";
import {
  kanjiSets,
  type KanjiCard,
  type SetSources,
  type StudyListResult,
} from "./data/kanjiSets";
import {
  applyAnswer,
  countMastered,
  hasStarted,
  isPlainObject,
  readStorage,
  writeStorage,
  type ProgressMap,
} from "./data/progress";
import { useTheme } from "./hooks/useTheme";
import { ChallengePage } from "./pages/ChallengePage";
import { DictionaryPage } from "./pages/DictionaryPage";
import { HomePage } from "./pages/HomePage";
import { SetSelectPage } from "./pages/SetSelectPage";
import { StampsPage } from "./pages/StampsPage";

const basename = import.meta.env.BASE_URL.replace(/\/$/, "") || "/";
const studyListStorageKey = "kanji-study-list";
const progressStorageKey = "kanji-progress";
const customWordsStorageKey = "kanji-custom-words";
const stampsStorageKey = "kanji-stamps";

/** setId -> ISO date the set reached 100% dominado. */
export type StampMap = Record<string, string>;

export interface AppData {
  studyCards: KanjiCard[];
  progress: ProgressMap;
  customCards: KanjiCard[];
  stamps: StampMap;
  sources: SetSources;
}

function App() {
  const { theme, toggleTheme } = useTheme();
  const [studyCards, setStudyCards] = useState<KanjiCard[]>(() =>
    readStorage<KanjiCard[]>(studyListStorageKey, [], Array.isArray),
  );
  const [progress, setProgress] = useState<ProgressMap>(() =>
    readStorage<ProgressMap>(progressStorageKey, {}, isPlainObject),
  );
  const [customCards, setCustomCards] = useState<KanjiCard[]>(() =>
    readStorage<KanjiCard[]>(customWordsStorageKey, [], Array.isArray),
  );
  const [stamps, setStamps] = useState<StampMap>(() =>
    readStorage<StampMap>(stampsStorageKey, {}, isPlainObject),
  );
  const [newStampSetId, setNewStampSetId] = useState<string | null>(null);
  const progressRef = useRef(progress);
  const stampsRef = useRef(stamps);

  useEffect(() => {
    writeStorage(studyListStorageKey, studyCards);
  }, [studyCards]);

  const addToStudyList = (card: KanjiCard): StudyListResult => {
    if (studyCards.some((studyCard) => studyCard.id === card.id)) {
      return "duplicate";
    }

    const nextCards = [...studyCards, card];
    if (!writeStorage(studyListStorageKey, nextCards)) {
      return "error";
    }
    setStudyCards(nextCards);
    return "added";
  };

  const toggleStudyList = (card: KanjiCard): StudyListResult => {
    const isSaved = studyCards.some((studyCard) => studyCard.id === card.id);
    const nextCards = isSaved
      ? studyCards.filter((studyCard) => studyCard.id !== card.id)
      : [...studyCards, card];

    if (!writeStorage(studyListStorageKey, nextCards)) {
      return "error";
    }
    setStudyCards(nextCards);
    return isSaved ? "removed" : "added";
  };

  const recordAnswer = useCallback((card: KanjiCard, isCorrect: boolean) => {
    const nextProgress = {
      ...progressRef.current,
      [card.id]: applyAnswer(progressRef.current[card.id], isCorrect),
    };
    progressRef.current = nextProgress;
    setProgress(nextProgress);
    writeStorage(progressStorageKey, nextProgress);

    if (!isCorrect) {
      return;
    }

    const completedSet = kanjiSets.find(
      (set) =>
        !stampsRef.current[set.id] &&
        set.cards.some((setCard) => setCard.id === card.id) &&
        countMastered(set.cards, nextProgress) === set.cards.length,
    );
    if (completedSet) {
      const nextStamps = {
        ...stampsRef.current,
        [completedSet.id]: new Date().toISOString(),
      };
      stampsRef.current = nextStamps;
      setStamps(nextStamps);
      writeStorage(stampsStorageKey, nextStamps);
      setNewStampSetId(completedSet.id);
    }
  }, []);

  const addCustomCard = (
    word: Pick<KanjiCard, "kanji" | "romaji" | "translation">,
  ): boolean => {
    const nextCards = [
      ...customCards,
      { id: `custom-${Date.now().toString(36)}`, ...word },
    ];
    if (!writeStorage(customWordsStorageKey, nextCards)) {
      return false;
    }
    setCustomCards(nextCards);
    return true;
  };

  const removeCustomCard = (card: KanjiCard) => {
    const nextCards = customCards.filter((custom) => custom.id !== card.id);
    if (writeStorage(customWordsStorageKey, nextCards)) {
      setCustomCards(nextCards);
    }
  };

  const data = useMemo<AppData>(
    () => ({
      studyCards,
      progress,
      customCards,
      stamps,
      sources: {
        studyCards,
        customCards,
        isStarted: (cards) => hasStarted(cards, progress),
      },
    }),
    [studyCards, progress, customCards, stamps],
  );

  const themeProps = { theme, onToggleTheme: toggleTheme };

  return (
    <BrowserRouter basename={basename}>
      <Routes>
        <Route
          path='/'
          element={<HomePage {...themeProps} />}
        />
        <Route
          path='/modo/:mode/conjunto'
          element={
            <SetSelectPage
              {...themeProps}
              data={data}
            />
          }
        />
        <Route
          path='/desafio/:setId'
          element={
            <ChallengePage
              {...themeProps}
              data={data}
              onToggleStudyList={toggleStudyList}
              onAnswer={recordAnswer}
            />
          }
        />
        <Route
          path='/dicionario/:setId'
          element={
            <DictionaryPage
              {...themeProps}
              data={data}
              onAddToStudyList={addToStudyList}
              onToggleStudyList={toggleStudyList}
              onAddCustomCard={addCustomCard}
              onRemoveCustomCard={removeCustomCard}
            />
          }
        />
        <Route
          path='/carimbos'
          element={
            <StampsPage
              {...themeProps}
              data={data}
            />
          }
        />
      </Routes>
      {newStampSetId && (
        <HankoModal
          setId={newStampSetId}
          onClose={() => setNewStampSetId(null)}
        />
      )}
    </BrowserRouter>
  );
}

export default App;

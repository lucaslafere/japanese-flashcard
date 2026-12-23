import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { BrowserRouter, Route, Routes } from "react-router-dom";
import {
  CelebrationModal,
  type Celebration,
} from "./components/CelebrationModal";
import { HankoModal } from "./components/HankoModal";
import { accessoryMilestones } from "./components/Mascot";
import {
  initialCollection,
  type Charm,
  type CharmCollection,
} from "./data/gacha";
import {
  kanjiSets,
  type KanjiCard,
  type SetSources,
  type StudyListResult,
} from "./data/kanjiSets";
import {
  answerWord,
  countMastered,
  hasStarted,
  isPlainObject,
  readStorage,
  shareScores,
  writeStorage,
  type ProgressMap,
} from "./data/progress";
import { perfectWeekReward } from "./data/rewards";
import {
  initialStreakState,
  reconcile,
  recordActivity,
  type StreakEvent,
  type StreakState,
} from "./data/streak";
import { palettes } from "./data/themes";
import { usePalette } from "./hooks/usePalette";
import { useTheme } from "./hooks/useTheme";
import { ChallengePage } from "./pages/ChallengePage";
import { DictionaryPage } from "./pages/DictionaryPage";
import { HomePage } from "./pages/HomePage";
import { SetSelectPage } from "./pages/SetSelectPage";
import { ShelfPage } from "./pages/ShelfPage";
import { StampsPage } from "./pages/StampsPage";

const basename = import.meta.env.BASE_URL.replace(/\/$/, "") || "/";
const studyListStorageKey = "kanji-study-list";
const progressStorageKey = "kanji-progress";
const customWordsStorageKey = "kanji-custom-words";
const stampsStorageKey = "kanji-stamps";
const streakStorageKey = "kanji-streak";
const collectionStorageKey = "kanji-gacha";
const builtInCards = kanjiSets.flatMap((set) => set.cards);

function milestoneCelebrations(before: number, after: number): Celebration[] {
  const unlocked: Celebration[] = [];
  for (const palette of palettes) {
    if (palette.unlockAt > before && palette.unlockAt <= after) {
      unlocked.push({
        icon: "🎨",
        title: `Novo tema: ${palette.name}`,
        text: `${palette.unlockAt} dias de ofensiva! Escolha o tema na Prateleira.`,
      });
    }
  }
  for (const accessory of accessoryMilestones) {
    if (accessory.days > before && accessory.days <= after) {
      unlocked.push({
        icon: "🐕",
        title: "Acessório novo!",
        text: `O Shiba ganhou: ${accessory.name}.`,
      });
    }
  }
  return unlocked;
}

const eventCelebrations: Partial<Record<StreakEvent, Celebration>> = {
  repaired: {
    icon: "🔥",
    title: "Ofensiva salva!",
    text: "Duas sessões hoje e a ofensiva continua viva.",
  },
  freezeEarned: {
    icon: "❄️",
    title: "Congelamento ganho!",
    text: "Se você perder um dia, ele protege sua ofensiva automaticamente.",
  },
  perfectWeek: {
    icon: "🌸",
    title: "Semana perfeita!",
    text: perfectWeekReward,
  },
};

/** setId -> ISO date the set reached 100% dominado. */
export type StampMap = Record<string, string>;

export interface AppData {
  studyCards: KanjiCard[];
  progress: ProgressMap;
  customCards: KanjiCard[];
  stamps: StampMap;
  streak: StreakState;
  collection: CharmCollection;
  /** Time the last Desafio session finished (for the mascot party). */
  lastSessionAt: number | null;
  sources: SetSources;
}

function App() {
  const { theme, toggleTheme } = useTheme();
  const [studyCards, setStudyCards] = useState<KanjiCard[]>(() =>
    readStorage<KanjiCard[]>(studyListStorageKey, [], Array.isArray),
  );
  const [customCards, setCustomCards] = useState<KanjiCard[]>(() =>
    readStorage<KanjiCard[]>(customWordsStorageKey, [], Array.isArray),
  );
  const [progress, setProgress] = useState<ProgressMap>(() => {
    const saved = readStorage<ProgressMap>(progressStorageKey, {}, isPlainObject);
    // Progress saved before copies of a word shared their score.
    const shared = shareScores(saved, [...builtInCards, ...customCards]);
    if (shared !== saved) {
      writeStorage(progressStorageKey, shared);
    }
    return shared;
  });
  const [stamps, setStamps] = useState<StampMap>(() =>
    readStorage<StampMap>(stampsStorageKey, {}, isPlainObject),
  );
  const [newStampSetId, setNewStampSetId] = useState<string | null>(null);
  const { palette, setPalette } = usePalette();
  const [streak, setStreak] = useState<StreakState>(() =>
    reconcile({
      ...initialStreakState,
      ...readStorage<Partial<StreakState>>(streakStorageKey, {}, isPlainObject),
    }),
  );
  const [collection, setCollection] = useState<CharmCollection>(() => ({
    ...initialCollection,
    ...readStorage<Partial<CharmCollection>>(collectionStorageKey, {}, isPlainObject),
  }));
  const [lastSessionAt, setLastSessionAt] = useState<number | null>(null);
  const [celebrations, setCelebrations] = useState<Celebration[]>([]);
  // Hold celebration pop-ups while a Desafio session is in progress.
  const [isInSession, setIsInSession] = useState(false);
  const streakRef = useRef(streak);
  const collectionRef = useRef(collection);

  useEffect(() => {
    writeStorage(streakStorageKey, streak);
  }, [streak]);

  // Apply automatic freezes when the app is reopened on a new day.
  useEffect(() => {
    const handleVisibility = () => {
      if (document.visibilityState === "visible") {
        streakRef.current = reconcile(streakRef.current);
        setStreak(streakRef.current);
      }
    };
    document.addEventListener("visibilitychange", handleVisibility);
    return () => document.removeEventListener("visibilitychange", handleVisibility);
  }, []);

  const logActivity = useCallback(
    (change: { cards?: number; sessions?: number }) => {
      const before = streakRef.current.bestStreak;
      const { state, events } = recordActivity(streakRef.current, change);
      streakRef.current = state;
      setStreak(state);
      const unlocked = [
        ...events.flatMap((event) => eventCelebrations[event] ?? []),
        ...milestoneCelebrations(before, state.bestStreak),
      ];
      if (unlocked.length > 0) {
        setCelebrations((current) => [...current, ...unlocked]);
      }
    },
    [],
  );

  const updateCollection = (next: CharmCollection) => {
    collectionRef.current = next;
    setCollection(next);
    return writeStorage(collectionStorageKey, next);
  };

  const completeSession = useCallback(() => {
    updateCollection({
      ...collectionRef.current,
      coins: collectionRef.current.coins + 1,
    });
    setLastSessionAt(Date.now());
    logActivity({ sessions: 1 });
  }, [logActivity]);

  const spendCoin = (charm: Charm, shiny: boolean): boolean => {
    const current = collectionRef.current;
    if (current.coins < 1) {
      return false;
    }
    const entry = current.owned[charm.id] ?? { count: 0, shiny: 0 };
    return updateCollection({
      coins: current.coins - 1,
      owned: {
        ...current.owned,
        [charm.id]: { count: entry.count + 1, shiny: entry.shiny + (shiny ? 1 : 0) },
      },
    });
  };
  const progressRef = useRef(progress);

  // Stamps follow from the saved progress rather than from the answer that
  // completed a set, so a set already at 100% without its stamp still gets it.
  // One at a time: the next one is awarded after the pop-up is closed.
  useEffect(() => {
    if (newStampSetId) {
      return;
    }
    const completedSet = kanjiSets.find(
      (set) =>
        !stamps[set.id] &&
        set.cards.length > 0 &&
        countMastered(set.cards, progress) === set.cards.length,
    );
    if (completedSet) {
      const nextStamps = { ...stamps, [completedSet.id]: new Date().toISOString() };
      writeStorage(stampsStorageKey, nextStamps);
      setStamps(nextStamps);
      setNewStampSetId(completedSet.id);
    }
  }, [progress, stamps, newStampSetId]);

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

  const saveProgress = useCallback((next: ProgressMap) => {
    progressRef.current = next;
    setProgress(next);
    writeStorage(progressStorageKey, next);
  }, []);

  const recordAnswer = useCallback(
    (card: KanjiCard, isCorrect: boolean) => {
      const cards = [...builtInCards, ...customCards];
      saveProgress(answerWord(progressRef.current, card, cards, isCorrect));
      logActivity({ cards: 1 });
    },
    [customCards, saveProgress, logActivity],
  );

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
    // A new word that copies an existing one starts with its score.
    saveProgress(shareScores(progressRef.current, [...builtInCards, ...nextCards]));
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
      streak,
      collection,
      lastSessionAt,
      sources: {
        studyCards,
        customCards,
        isStarted: (cards) => hasStarted(cards, progress),
      },
    }),
    [studyCards, progress, customCards, stamps, streak, collection, lastSessionAt],
  );

  const themeProps = { theme, onToggleTheme: toggleTheme };

  return (
    <BrowserRouter basename={basename}>
      <Routes>
        <Route
          path='/'
          element={
            <HomePage
              {...themeProps}
              data={data}
            />
          }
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
              onSessionComplete={completeSession}
              onSessionActiveChange={setIsInSession}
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
          path='/prateleira'
          element={
            <ShelfPage
              {...themeProps}
              data={data}
              palette={palette}
              onSelectPalette={setPalette}
              onSpend={spendCoin}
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
      {!newStampSetId && !isInSession && celebrations.length > 0 && (
        <CelebrationModal
          celebration={celebrations[0]}
          onClose={() => setCelebrations((current) => current.slice(1))}
        />
      )}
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

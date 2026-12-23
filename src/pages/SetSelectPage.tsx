import type { CSSProperties } from "react";
import { Link, Navigate, useParams } from "react-router-dom";
import type { AppData } from "../App";
import { Layout } from "../components/Layout";
import {
  getAllKanjiSet,
  getCustomSet,
  getMixedSet,
  getStudySet,
  kanjiSets,
  type KanjiSet,
} from "../data/kanjiSets";
import { countMastered, masteryPercent } from "../data/progress";
import type { Theme } from "../hooks/useTheme";
import styles from "./SetSelectPage.module.css";

interface SetSelectPageProps {
  theme: Theme;
  onToggleTheme: () => void;
  data: AppData;
}

const modeLabels = {
  desafio: "Modo Desafio",
  dicionario: "Modo Dicionário",
} as const;

type AppMode = keyof typeof modeLabels;

function isValidMode(mode: string | undefined): mode is AppMode {
  return mode === "desafio" || mode === "dicionario";
}

export function SetSelectPage({
  theme,
  onToggleTheme,
  data,
}: SetSelectPageProps) {
  const { mode } = useParams<{ mode: string }>();

  if (!isValidMode(mode)) {
    return (
      <Navigate
        to='/'
        replace
      />
    );
  }

  const modeLabel = modeLabels[mode];
  const basePath = mode === "desafio" ? "/desafio" : "/dicionario";
  const mixedSet = getMixedSet(data.sources.isStarted, data.customCards);
  const sets: KanjiSet[] = [
    ...(mixedSet.cards.length > 0 ? [mixedSet] : []),
    getAllKanjiSet(),
    ...kanjiSets,
    getStudySet(data.studyCards),
    getCustomSet(data.customCards),
  ];

  return (
    <Layout
      title='Escolher Conjunto'
      subtitle={modeLabel}
      showBack
      backTo='/'
      theme={theme}
      onToggleTheme={onToggleTheme}>
      <div className={styles.list}>
        {sets.map((set) => {
          const total = set.cards.length;
          const mastered = countMastered(set.cards, data.progress);
          const percent = masteryPercent(set.cards, data.progress);
          const isStamped = Boolean(data.stamps[set.id]);
          return (
            <Link
              key={set.id}
              to={`${basePath}/${set.id}`}
              className={`${styles.setButton} ${set.id === "mixed" ? styles.highlight : ""}`}>
              <span className={styles.setLabel}>
                {set.label}
                {isStamped && (
                  <span
                    className={styles.stamp}
                    title='Carimbo conquistado'>
                    合格
                  </span>
                )}
              </span>
              <span className={styles.setMeta}>
                {set.difficulty} · {total} kanjis
              </span>
              {total > 0 && (
                <span className={styles.progressRow}>
                  <span
                    className={styles.progressBar}
                    style={{ "--progress": `${percent}%` } as CSSProperties}
                    role='progressbar'
                    aria-valuenow={percent}
                    aria-valuemin={0}
                    aria-valuemax={100}
                    aria-label={`${set.label}: ${mastered} de ${total} dominados`}
                  />
                  <span className={styles.progressText}>
                    {mastered}/{total} dominados
                  </span>
                </span>
              )}
            </Link>
          );
        })}
      </div>
    </Layout>
  );
}

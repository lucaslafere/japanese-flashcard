import type { AppData } from "../App";
import { Hanko } from "../components/Hanko";
import { Layout } from "../components/Layout";
import { kanjiSets } from "../data/kanjiSets";
import { countMastered, masteryPercent, masteryThreshold } from "../data/progress";
import type { Theme } from "../hooks/useTheme";
import styles from "./StampsPage.module.css";

interface StampsPageProps {
  theme: Theme;
  onToggleTheme: () => void;
  data: AppData;
}

const dateFormat = new Intl.DateTimeFormat("pt-BR", {
  day: "2-digit",
  month: "short",
  year: "numeric",
});

export function StampsPage({ theme, onToggleTheme, data }: StampsPageProps) {
  return (
    <Layout
      title='Passaporte'
      subtitle={`Domine 100% de um conjunto para ganhar o carimbo · cada kanji é dominado com ${masteryThreshold} acertos`}
      showBack
      backTo='/'
      theme={theme}
      onToggleTheme={onToggleTheme}>
      <div className={styles.passport}>
        {kanjiSets.map((set) => {
          const stampedAt = data.stamps[set.id];
          const mastered = countMastered(set.cards, data.progress);
          return (
            <div
              key={set.id}
              className={styles.page}>
              {stampedAt ? (
                <Hanko caption={set.label} />
              ) : (
                <span
                  className={styles.empty}
                  aria-hidden='true'>
                  {masteryPercent(set.cards, data.progress)}%
                </span>
              )}
              <span className={styles.label}>{set.label}</span>
              <span className={styles.meta}>
                {stampedAt
                  ? dateFormat.format(new Date(stampedAt))
                  : `${mastered}/${set.cards.length} dominados`}
              </span>
            </div>
          );
        })}
      </div>
    </Layout>
  );
}

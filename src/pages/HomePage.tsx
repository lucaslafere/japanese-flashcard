import { Link } from "react-router-dom";
import type { AppData } from "../App";
import { Cow } from "../components/Cow";
import { Layout } from "../components/Layout";
import { Mascot } from "../components/Mascot";
import { maxBlossoms, SakuraTree } from "../components/SakuraTree";
import { StreakCard } from "../components/StreakCard";
import { currentStreak, dateKey } from "../data/streak";
import type { Theme } from "../hooks/useTheme";
import styles from "./HomePage.module.css";

interface HomePageProps {
  theme: Theme;
  onToggleTheme: () => void;
  data: AppData;
}

const celebrateWindowMs = 2 * 60 * 1000;

export function HomePage({ theme, onToggleTheme, data }: HomePageProps) {
  const today = dateKey();
  const streakDays = currentStreak(data.streak, today);
  const sessionsToday = data.streak.days[today]?.sessions ?? 0;
  // 3 blossoms per streak day plus one per session today; full bloom at 7 days.
  const blossoms = Math.min(maxBlossoms - 1, streakDays * 3 + sessionsToday);
  const celebrating =
    data.lastSessionAt !== null && Date.now() - data.lastSessionAt < celebrateWindowMs;

  return (
    <Layout
      title='KanjiCards 漢字'
      theme={theme}
      onToggleTheme={onToggleTheme}>
      <div className={styles.home}>
        <StreakCard
          streak={data.streak}
          coins={data.collection.coins}
        />

        <div className={styles.scene}>
          <SakuraTree
            blossoms={blossoms}
            fullBloom={streakDays >= 7}
          />
          <div className={styles.cow}>
            <Cow />
          </div>
          <div className={styles.mascot}>
            <Mascot
              bestStreak={data.streak.bestStreak}
              celebrating={celebrating}
            />
          </div>
        </div>

        <div className={styles.actions}>
          <Link
            to='/modo/desafio/conjunto'
            className={styles.primaryButton}>
            <span
              className={styles.buttonIcon}
              aria-hidden='true'>
              ★
            </span>
            <span>Modo Desafio</span>
          </Link>

          <Link
            to='/modo/dicionario/conjunto'
            className={styles.secondaryButton}>
            <span
              className={styles.buttonIcon}
              aria-hidden='true'>
              📖
            </span>
            <span>Modo Dicionário</span>
          </Link>

          <div className={styles.row}>
            <Link
              to='/prateleira'
              className={styles.secondaryButton}>
              <span
                className={styles.buttonIcon}
                aria-hidden='true'>
                🎁
              </span>
              <span>Prateleira</span>
            </Link>
            <Link
              to='/carimbos'
              className={styles.secondaryButton}>
              <span
                className={styles.buttonIcon}
                aria-hidden='true'>
                印
              </span>
              <span>Passaporte</span>
            </Link>
          </div>
        </div>
      </div>
    </Layout>
  );
}

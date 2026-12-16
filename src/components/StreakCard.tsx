import {
  addDays,
  currentStreak,
  dailyCardGoal,
  dateKey,
  flameTier,
  isDayComplete,
  repairSessionGoal,
  weekStrip,
  type StreakState,
} from "../data/streak";
import { Flame } from "./Flame";
import styles from "./StreakCard.module.css";

interface StreakCardProps {
  streak: StreakState;
  coins: number;
}

export function StreakCard({ streak, coins }: StreakCardProps) {
  const today = dateKey();
  const days = currentStreak(streak, today);
  const tier = flameTier(streak, today);
  const todayActivity = streak.days[today] ?? { cards: 0, sessions: 0 };
  const isTodayDone = isDayComplete(streak, today);
  const savedYesterday = streak.frozen.includes(addDays(today, -1));
  const repair = streak.repair?.expires === today ? streak.repair : null;

  return (
    <section
      className={`${styles.card} ${styles[tier]}`}
      aria-label='Ofensiva'>
      <div className={styles.top}>
        <div className={styles.flameBlock}>
          <Flame tier={tier} size={44} />
          <div>
            <strong className={styles.count}>{days}</strong>
            <span className={styles.unit}>{days === 1 ? "dia" : "dias"}</span>
          </div>
        </div>
        <div className={styles.badges}>
          <span title='Congelamentos de ofensiva'>❄️ {streak.freezes}</span>
          <span title='Moedas do gachapon'>🪙 {coins}</span>
        </div>
      </div>

      <ol className={styles.week}>
        {weekStrip(streak, today).map((day) => (
          <li
            key={day.key}
            className={`${styles.day} ${styles[day.status]}`}
            title={day.key}>
            <span className={styles.dot}>
              {day.status === "done" ? "✓" : day.status === "frozen" ? "❄" : ""}
            </span>
            <span className={styles.label}>{day.label}</span>
          </li>
        ))}
      </ol>

      {repair ? (
        <p className={styles.repair}>
          🆘 Faça {repairSessionGoal} sessões hoje para salvar sua ofensiva (
          {Math.min(todayActivity.sessions, repairSessionGoal)}/{repairSessionGoal})
        </p>
      ) : (
        <p className={styles.goal}>
          {isTodayDone
            ? "✓ Meta de hoje feita!"
            : `Meta de hoje: ${todayActivity.cards}/${dailyCardGoal} cartões ou 1 sessão`}
        </p>
      )}
      {savedYesterday && !repair && (
        <p className={styles.note}>❄️ Um congelamento salvou sua ofensiva ontem.</p>
      )}
    </section>
  );
}

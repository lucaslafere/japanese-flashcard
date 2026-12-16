import styles from "./HankoModal.module.css";

export interface Celebration {
  icon: string;
  title: string;
  text: string;
}

export function CelebrationModal({
  celebration,
  onClose,
}: {
  celebration: Celebration;
  onClose: () => void;
}) {
  return (
    <div
      className={styles.backdrop}
      role='dialog'
      aria-modal='true'
      aria-labelledby='celebration-title'
      onClick={onClose}>
      <div className={styles.dialog}>
        <span
          style={{ fontSize: "3.5rem", lineHeight: 1 }}
          aria-hidden='true'>
          {celebration.icon}
        </span>
        <h2
          id='celebration-title'
          className={styles.title}>
          {celebration.title}
        </h2>
        <p className={styles.text}>{celebration.text}</p>
        <button
          type='button'
          className={styles.secondary}
          onClick={onClose}>
          Oba!
        </button>
      </div>
    </div>
  );
}

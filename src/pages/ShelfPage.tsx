import { useState } from "react";
import type { AppData } from "../App";
import { CharmIcon } from "../components/CharmIcon";
import { Layout } from "../components/Layout";
import { charms, drawCharm, type Charm, type CharmCollection } from "../data/gacha";
import { palettes, type PaletteId } from "../data/themes";
import type { Theme } from "../hooks/useTheme";
import styles from "./ShelfPage.module.css";

interface ShelfPageProps {
  theme: Theme;
  onToggleTheme: () => void;
  data: AppData;
  palette: PaletteId;
  onSelectPalette: (palette: PaletteId) => void;
  onSpend: (charm: Charm, shiny: boolean) => boolean;
}

type MachinePhase = "idle" | "spinning" | "capsule" | "open";

const capsuleColors = ["#f7a8c4", "#7cc3f0", "#ffc93c", "#8ad18a", "#c9a7f5", "#ff9f80"];

export function ShelfPage({
  theme,
  onToggleTheme,
  data,
  palette,
  onSelectPalette,
  onSpend,
}: ShelfPageProps) {
  const [phase, setPhase] = useState<MachinePhase>("idle");
  const [prize, setPrize] = useState<{
    charm: Charm;
    shiny: boolean;
    ownedBefore: CharmCollection["owned"];
  } | null>(null);
  const { coins, owned } = data.collection;
  // The prize is saved as soon as the machine spins, so the shelf keeps showing
  // the previous collection until the capsule is opened.
  const isSealed = phase === "spinning" || phase === "capsule";
  const shelfOwned = isSealed && prize ? prize.ownedBefore : owned;

  const spin = () => {
    if (coins < 1 || isSealed) {
      return;
    }
    const result = drawCharm();
    if (!onSpend(result.charm, result.shiny)) {
      return;
    }
    setPrize({ ...result, ownedBefore: owned });
    setPhase("spinning");
    window.setTimeout(() => setPhase("capsule"), 1100);
  };

  return (
    <Layout
      title='Prateleira'
      subtitle='ガチャポン · 1 moeda por sessão concluída'
      showBack
      backTo='/'
      theme={theme}
      onToggleTheme={onToggleTheme}>
      <div className={styles.page}>
        <section className={styles.machineArea}>
          <svg
            className={`${styles.machine} ${phase === "spinning" ? styles.shake : ""}`}
            viewBox='0 0 120 170'
            aria-hidden='true'>
            <circle cx='60' cy='52' r='44' fill='rgba(255,255,255,0.55)' stroke='#c8102e' strokeWidth='4' />
            {[
              [42, 62], [62, 70], [80, 58], [50, 42], [72, 40], [36, 78], [86, 78], [60, 26],
            ].map(([x, y], index) => (
              <g key={index}>
                <circle cx={x} cy={y} r='10' fill={capsuleColors[index % capsuleColors.length]} />
                <path d={`M${x - 10} ${y}h20`} stroke='rgba(0,0,0,0.15)' strokeWidth='2' />
              </g>
            ))}
            <rect x='18' y='92' width='84' height='70' rx='10' fill='#c8102e' />
            <circle
              className={phase === "spinning" ? styles.knobSpin : ""}
              cx='60'
              cy='118'
              r='13'
              fill='#f4f4f4'
              stroke='#8c0b20'
              strokeWidth='3'
            />
            <rect x='56' y='107' width='8' height='22' rx='3' fill='#8c0b20' className={phase === "spinning" ? styles.knobSpin : ""} />
            <rect x='44' y='140' width='32' height='14' rx='4' fill='#8c0b20' />
          </svg>

          {phase === "capsule" && prize && (
            <button
              type='button'
              className={styles.capsule}
              onClick={() => setPhase("open")}
              aria-label='Abrir cápsula'>
              <span style={{ background: capsuleColors[charms.indexOf(prize.charm) % capsuleColors.length] }} />
              Toque para abrir!
            </button>
          )}

          {phase === "open" && prize && (
            <div
              className={`${styles.prize} ${prize.shiny ? styles.shiny : ""}`}
              role='status'>
              <CharmIcon charm={prize.charm} size={64} />
              <strong>
                {prize.charm.name}
                {prize.shiny && " ✨"}
              </strong>
              <span>
                {prize.shiny ? "Brilhante! " : ""}
                {prize.ownedBefore[prize.charm.id] ? "Repetido" : "Novo na coleção!"}
                {prize.charm.rarity === "raro" ? " · Raro" : ""}
              </span>
            </div>
          )}

          <button
            type='button'
            className={styles.spinButton}
            onClick={spin}
            disabled={coins < 1 || isSealed}>
            Girar · 🪙 {coins}
          </button>
          {coins < 1 && phase === "idle" && (
            <p className={styles.help}>Termine uma sessão no Modo Desafio para ganhar uma moeda.</p>
          )}
        </section>

        <section>
          <h2 className={styles.heading}>
            Coleção · {Object.keys(shelfOwned).length}/{charms.length}
          </h2>
          <ul className={styles.shelf}>
            {charms.map((charm) => {
              const entry = shelfOwned[charm.id];
              return (
                <li
                  key={charm.id}
                  className={`${styles.slot} ${entry?.shiny ? styles.shiny : ""} ${entry ? "" : styles.locked}`}>
                  {entry ? (
                    <>
                      <CharmIcon charm={charm} size={36} />
                      <span className={styles.slotName}>{charm.name}</span>
                      {entry.count > 1 && <span className={styles.slotCount}>×{entry.count}</span>}
                    </>
                  ) : (
                    <>
                      <span className={styles.mystery}>?</span>
                      <span className={styles.slotName}>{charm.rarity === "raro" ? "Raro" : "???"}</span>
                    </>
                  )}
                </li>
              );
            })}
          </ul>
        </section>

        <section>
          <h2 className={styles.heading}>Temas</h2>
          <ul className={styles.themes}>
            {palettes.map((option) => {
              const unlocked = data.streak.bestStreak >= option.unlockAt;
              return (
                <li key={option.id}>
                  <button
                    type='button'
                    className={`${styles.themeButton} ${palette === option.id ? styles.themeSelected : ""}`}
                    disabled={!unlocked}
                    aria-pressed={palette === option.id}
                    onClick={() => onSelectPalette(option.id)}>
                    <span
                      className={styles.swatch}
                      style={{ background: option.swatch }}
                    />
                    <span className={styles.themeName}>{option.name}</span>
                    <span className={styles.themeMeta}>
                      {unlocked ? (palette === option.id ? "Em uso" : "Usar") : `🔒 ${option.unlockAt} dias`}
                    </span>
                  </button>
                </li>
              );
            })}
          </ul>
        </section>
      </div>
    </Layout>
  );
}

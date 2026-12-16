/**
 * Hidden messages shown with the hanko stamp when a set reaches 100% dominado.
 * Edit these to set the real-life reward for each set. Sets that are not
 * listed get `defaultReward`.
 *
 * Note: the app is a public website, so anyone who reads its source code
 * could find these texts.
 */
export const rewards: Record<string, string> = {
  A: "Conjunto A já era! 🌸 Primeiro bloquinho fechado.",
  B: "Conjunto B completo! ✨ Já tá pegando o jeito rapidinho.",
  C: "Conjunto C fechado! 🍡 Olha só você mandando bem nos kanjis.",
  "10": "Nível 10 zerado! 🍵 Esse era o mais puxado — merece um docinho hoje.",
  "11": "Nível 11 zerado! 🍵 Esse era o mais puxado — merece um docinho hoje.",
  "12": "Nível 12 zerado! 🍵 Esse era o mais puxado — merece um docinho hoje.",
};

export const defaultReward = "Parabéns! Você dominou este nível inteiro.";

export function getReward(setId: string): string {
  return rewards[setId] ?? defaultReward;
}

/** Shown when she finishes 7 days in a row without using a freeze. */
export const perfectWeekReward =
  "7 dias seguidos — 完璧 (Kanpeki). Semana fechada sem congelamento.";

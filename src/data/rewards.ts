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
};

export const defaultReward = "Parabéns! Você dominou este nível inteiro.";

export function getReward(setId: string): string {
  return rewards[setId] ?? defaultReward;
}

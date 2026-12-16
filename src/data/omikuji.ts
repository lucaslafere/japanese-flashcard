/** おみくじ: fortunes pulled at the end of a session. Only good luck here. */
export const fortunes = [
  { kanji: "大吉", romaji: "Daikichi", meaning: "Grande bênção", weight: 2 },
  { kanji: "中吉", romaji: "Chūkichi", meaning: "Bênção média", weight: 3 },
  { kanji: "小吉", romaji: "Shōkichi", meaning: "Pequena bênção", weight: 3 },
  { kanji: "吉", romaji: "Kichi", meaning: "Bênção", weight: 3 },
  { kanji: "末吉", romaji: "Suekichi", meaning: "Bênção que vem aí", weight: 2 },
];

/**
 * Your own secret notes for her. Add as many as you like; they are mixed
 * with the phrases and trivia below. (Anyone reading the site's source code
 * could find them.)
 */
export const customNotes: string[] = [
  "休 (descansar) junta os radicais de pessoa (亻) e árvore (木) — literalmente alguém encostado numa árvore.",
  "木 é árvore, 林 é bosque e 森 é floresta. Quanto mais árvores no kanji, maior o lugar.",
  "明 (brilhante/claro) é a junção de sol (日) com lua (月).",
  "花火 (hanabi) significa fogos de artifício, mas ao pé da letra é 'flor de fogo'.",
  "No Japão, o número 4 (四, lido 'shi') tem o mesmo som de morte (死). Por isso muitos prédios e hospitais pulam o 4º andar.",
  "Se você tira um omikuji de má sorte num templo, a tradição é amarrar o papel num pinheiro (松, 'matsu' — que também significa 'esperar') para deixar o azar lá.",
  "O hiragana era chamado de 'onnade' (escrita das mulheres) no período Heian, enquanto os homens usavam kanji. Foi assim que nasceu 'O Conto de Genji', considerado o primeiro romance da história.",
  "鬱 (depressão/melancolia) tem 29 traços e é um dos kanjis oficiais mais complexos do japonês.",
  "積ん読 (tsundoku) é a palavra japonesa específica para o hábito de comprar livros e empilhá-los sem nunca ler.",
  "木漏れ日 (komorebi) descreve especificamente a luz do sol filtrada por entre as folhas das árvores.",
  "火山 (kazan) é vulcão — literalmente 'montanha de fogo'.",
  "Até os japoneses nativos esquecem como escrever vários kanjis à mão por causa dos celulares; o fenômeno até tem nome: 漢字忘れ (kanji wasure).",
];

const phrases = [
  "頑張って! (ganbatte) — Força, você consegue!",
  "一歩ずつ (ippo zutsu) — Um passo de cada vez.",
  "継続は力なり (keizoku wa chikara nari) — Persistência é poder.",
  "よくできました! (yoku dekimashita) — Muito bem feito!",
  "七転び八起き (nana korobi ya oki) — Caia sete vezes, levante oito.",
  "猿も木から落ちる (saru mo ki kara ochiru) — Até macaco cai da árvore.",
];

const trivia = [
  "Curiosidade: 'arigatou' vem de 有り難い, 'difícil de existir' — algo raro.",
  "Curiosidade: o Japão tem mais de 2.000 kanjis de uso comum (jōyō).",
  "Curiosidade: 'kawaii' vem de 'kawayui', que antes significava 'dar pena'.",
];

export function drawOmikuji(random = Math.random) {
  const total = fortunes.reduce((sum, fortune) => sum + fortune.weight, 0);
  let roll = random() * total;
  let fortune = fortunes[0];
  for (const candidate of fortunes) {
    roll -= candidate.weight;
    if (roll < 0) {
      fortune = candidate;
      break;
    }
  }
  // Custom notes, when there are any, show up about half the time.
  const pool =
    customNotes.length > 0 && random() < 0.5
      ? customNotes
      : [...phrases, ...trivia];
  const message = pool[Math.floor(random() * pool.length)];
  return { fortune, message };
}

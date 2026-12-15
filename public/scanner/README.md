# Scanner de flashcards

Página única que fotografa os cards (frente: kanji; verso: kana + português),
lê o texto no próprio celular com Tesseract.js e monta a lista no formato de
`src/data/kanjiSets.ts` (`id`, `kanji`, `romaji`, `translation`). O kana vira
romaji automaticamente (`romaji.js`, mesmo estilo dos níveis existentes).

- Tudo roda offline depois do 1º carregamento: o leitor e os dados de japonês e
  português estão em `vendor/` (Tesseract.js 7.0.0, Apache-2.0; dados `4.0.0_best_int`).
- A lista fica salva no navegador (localStorage `flashcard-scanner-v1`).
- Abrir: sirva esta pasta por HTTP (ex.: `npx serve .`) e abra `index.html`.
  A câmera usa o seletor de foto do celular, então não precisa de HTTPS.

# Scanner de flashcards

Página única para passar flashcards para uma lista usando o **Escanear Texto**
(Live Text) do iPhone: escaneie o kanji no campo Frente e o verso no campo
Verso. A 1ª linha do verso vira o romaji (kana é convertido por `romaji.js`) e
o resto vira a tradução. Exporta no formato de `src/data/kanjiSets.ts`
(`id`, `kanji`, `romaji`, `translation`).

A lista fica salva no navegador (localStorage `flashcard-scanner-v1`).
Sem dependências: só `index.html`, `app.js` e `romaji.js`.

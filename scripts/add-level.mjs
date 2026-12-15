// Adds a level sent by the scanner ("Publicar nível") to src/data/kanjiSets.ts.
// Reads the GitHub issue body from ISSUE_BODY: a ```json block with
// { id, label, difficulty, cards: [{ kanji, romaji, translation }] }.
// A new id becomes a new level; an existing id gets the cards appended.
import { appendFileSync, readFileSync, writeFileSync } from "node:fs";

const FILE = "src/data/kanjiSets.ts";
const fail = (msg) => {
  console.error(msg);
  if (process.env.GITHUB_OUTPUT) appendFileSync(process.env.GITHUB_OUTPUT, `error=${msg.replace(/\n/g, " ")}\n`);
  process.exit(1);
};

const body = process.env.ISSUE_BODY || "";
const block = body.match(/```(?:json)?\s*([\s\S]*?)```/);
let level;
try {
  level = JSON.parse((block ? block[1] : body).trim());
} catch {
  fail("Não encontrei um JSON válido no texto.");
}

const text = (v, max) => typeof v === "string" && v.trim() && v.length <= max && !/[\u0000-\u001f]/.test(v);
if (!level || typeof level !== "object") fail("JSON sem nível.");
const id = String(level.id ?? "").trim();
if (!/^[A-Za-z0-9_-]{1,12}$/.test(id) || id === "study") fail(`Número de nível inválido: "${id}".`);
if (!text(level.label, 60) || !text(level.difficulty, 40)) fail("Nome ou dificuldade inválidos.");
if (!Array.isArray(level.cards) || !level.cards.length || level.cards.length > 1000) fail("Lista de cards vazia ou grande demais.");
const cards = level.cards.map((c, i) => {
  if (!c || !text(c.kanji, 100) || !text(c.romaji, 200) || !text(c.translation, 300)) fail(`Card ${i + 1} incompleto.`);
  return { kanji: c.kanji.trim(), romaji: c.romaji.trim(), translation: c.translation.trim() };
});

const q = (s) => JSON.stringify(s);
const cardTs = (c, n) =>
  `      {\n        id: ${q(`${id}-${n}`)},\n        kanji: ${q(c.kanji)},\n        romaji: ${q(c.romaji)},\n        translation: ${q(c.translation)},\n      },\n`;

let src = readFileSync(FILE, "utf8").replace(/\r\n/g, "\n");
const crlf = readFileSync(FILE, "utf8").includes("\r\n");
const setStart = src.search(new RegExp(`\\n  \\{\\n    id: ${q(id).replace(/[.*+?^${}()|[\]\\]/g, "\\$&")},\\n`));
let summary;

if (setStart >= 0) {
  // Existing level: append, continuing its numbering.
  const end = src.indexOf("\n    ],\n  },", setStart);
  if (end < 0) fail("Não achei o fim do nível existente em kanjiSets.ts.");
  const nums = [...src.slice(setStart, end).matchAll(new RegExp(`id: "${id}-(\\d+)"`, "g"))].map((m) => +m[1]);
  let n = nums.length ? Math.max(...nums) : 0;
  const added = cards.map((c) => cardTs(c, ++n)).join("");
  src = src.slice(0, end + 1) + added.replace(/\n$/, "") + src.slice(end);
  summary = `${cards.length} cards adicionados ao nível ${id} (agora até ${id}-${n}).`;
} else {
  // New level: add it to the id union and at the end of kanjiSets.
  const union = src.match(/(export interface KanjiSet \{[\s\S]*?\n\s*id:\s*)([^;]+);/);
  if (!union) fail("Não achei o tipo id do KanjiSet.");
  const members = union[2].split("|").map((s) => s.trim());
  if (!members.includes(q(id))) {
    const without = members.filter((m) => m !== '"study"');
    const next = [...without, q(id), ...(members.includes('"study"') ? ['"study"'] : [])].join(" | ");
    src = src.replace(union[0], `${union[1]}${next};`);
  }
  const arrStart = src.indexOf("export const kanjiSets");
  const arrEnd = src.indexOf("\n];", arrStart);
  if (arrStart < 0 || arrEnd < 0) fail("Não achei a lista kanjiSets.");
  const setTs =
    `  {\n    id: ${q(id)},\n    label: ${q(level.label.trim())},\n    difficulty: ${q(level.difficulty.trim())},\n    cards: [\n` +
    cards.map((c, i) => cardTs(c, i + 1)).join("") +
    `    ],\n  },`;
  src = src.slice(0, arrEnd) + "\n" + setTs + src.slice(arrEnd);
  summary = `Nível ${id} (${level.label.trim()}) criado com ${cards.length} cards.`;
}

writeFileSync(FILE, crlf ? src.replace(/\n/g, "\r\n") : src);
console.log(summary);
if (process.env.GITHUB_OUTPUT) appendFileSync(process.env.GITHUB_OUTPUT, `summary=${summary}\n`);

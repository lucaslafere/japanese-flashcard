{
  const $ = (id) => document.getElementById(id);
  const STORE = "flashcard-scanner-v1";
  const JP = /[぀-ヿ㐀-䶿一-鿿豈-﫿々〆ｦ-ﾟ]/;
  const KANA = /[぀-ヿ]/;

  // ---------- state ----------
  let state = { cards: [], set: { id: "12", label: "Nível 12", difficulty: "Avançado" }, draft: {}, editing: null };
  try {
    const saved = JSON.parse(localStorage.getItem(STORE) || "null");
    if (saved && Array.isArray(saved.cards)) state = { ...state, ...saved };
  } catch {}
  if (state.editing !== null && !state.cards[state.editing]) state.editing = null;
  const save = () => {
    try { localStorage.setItem(STORE, JSON.stringify(state)); } catch {}
  };
  const fields = ["kanji", "back", "romaji", "translation"];

  let toastTimer;
  function toast(msg) {
    const t = $("toast");
    t.textContent = msg;
    t.classList.add("on");
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => t.classList.remove("on"), 2200);
  }

  // ---------- parsing ----------
  // Does this text look like romaji (kao, koutougakkou, shimizu san) rather
  // than Portuguese? Every word must split into Japanese syllables.
  const ROMAJI_WORD = /^(?:(?:[kgsztdnhbpmrwfjv]y?|[sc]h|ts|y)?[aeiouāīūēōâîûêô]|n'?(?![aeiouy])|n'|([kstpgdbcfjz])(?=\1|ch))+$/;
  function looksRomaji(text) {
    const words = text.toLowerCase().replace(/[-.,;:()/]/g, " ").split(/\s+/).filter(Boolean);
    return words.length > 0 && words.every((w) => ROMAJI_WORD.test(w));
  }
  const cleanRomaji = (s) => s.toLowerCase().replace(/[^a-z' āīūēōâîûêô-]/g, "").replace(/\s+/g, " ").trim();
  const capFirst = (s) => (s ? s[0].toUpperCase() + s.slice(1) : s);
  const cleanPt = (s) => capFirst(s.replace(/\s+/g, " ").replace(/^[^A-Za-zÀ-ÿ0-9(]+/, "").trim());

  // Front: keep the Japanese characters (Scan Text may add spaces or stray marks).
  function cleanKanji(text) {
    const jp = [...text].filter((ch) => JP.test(ch) || ch === "ー" || ch === "〜").join("");
    return jp || text.trim();
  }

  // Back: first line = reading (romaji, or kana converted), rest = Portuguese.
  // On one line ("kao rosto"), the reading is the longest run of words from the
  // start that reads as romaji, leaving at least one word. Returns guess=true
  // when the split had to be guessed.
  function splitBack(text) {
    const lines = text.split(/\r?\n/).map((l) => l.trim()).filter(Boolean);
    if (!lines.length) return { romaji: "", translation: "", guess: false };
    const kanaLines = lines.filter((l) => KANA.test(l));
    if (kanaLines.length) {
      const rest = lines.filter((l) => !KANA.test(l));
      const kana = kanaLines.map((l) => [...l].filter((ch) => JP.test(ch) || ch === "ー" || /\s/.test(ch)).join("")).join(" ");
      return { romaji: kanaToRomaji(kana), translation: cleanPt(rest.join(" ")), guess: false };
    }
    if (lines.length >= 2) {
      return { romaji: cleanRomaji(lines[0]), translation: cleanPt(lines.slice(1).join(" ")), guess: !looksRomaji(lines[0]) };
    }
    const words = lines[0].split(/\s+/);
    for (let n = words.length - 1; n >= 1; n--) {
      const head = words.slice(0, n).join(" ");
      if (looksRomaji(head)) return { romaji: cleanRomaji(head), translation: cleanPt(words.slice(n).join(" ")), guess: true };
    }
    return { romaji: cleanRomaji(words[0]), translation: cleanPt(words.slice(1).join(" ")), guess: true };
  }

  // ---------- form ----------
  function flag(name, on) {
    const el = $(name);
    el.classList.toggle("check", !!on);
    const label = document.querySelector(`label[for=${name}]`);
    const em = label.querySelector("em");
    if (on && !em) {
      const e = document.createElement("em");
      e.textContent = "confira";
      label.appendChild(e);
    } else if (!on && em) em.remove();
  }
  function setField(name, value, guess) {
    $(name).value = value || "";
    flag(name, value && guess);
  }
  function draftSave() {
    state.draft = Object.fromEntries(fields.map((f) => [f, $(f).value]));
    save();
  }

  // Romaji/Portuguese follow the back field until the user edits them by hand.
  let touched = { romaji: false, translation: false };
  function applyBack() {
    const r = splitBack($("back").value);
    if (!touched.romaji) setField("romaji", r.romaji, r.guess);
    if (!touched.translation) setField("translation", r.translation, r.guess);
  }

  // A scan inserts the text in one go. Typing on a Japanese keyboard goes
  // through composition, so a non-composed insert of Japanese text is a scan:
  // move on to the back field by itself.
  function isScan(e, before, after) {
    if (e.isComposing || /Composition/.test(e.inputType || "")) return false;
    if (after.length <= before.length) return false;
    return JP.test(after) && (after.length - before.length >= 2 || e.inputType !== "insertText" || JP.test(after.slice(-1)));
  }

  let prevKanji = "";
  $("kanji").addEventListener("input", (e) => {
    const v = $("kanji").value;
    flag("kanji", false);
    if (isScan(e, prevKanji, v)) {
      $("kanji").value = cleanKanji(v);
      if (!$("back").value) $("back").focus();
    }
    prevKanji = $("kanji").value;
    draftSave();
  });
  $("back").addEventListener("input", () => { applyBack(); draftSave(); });
  for (const f of ["romaji", "translation"])
    $(f).addEventListener("input", () => { touched[f] = true; flag(f, false); draftSave(); });

  function resetCurrent() {
    for (const f of fields) setField(f, "");
    touched = { romaji: false, translation: false };
    prevKanji = "";
    state.editing = null;
    state.draft = {};
    $("addBtn").textContent = "Adicionar à lista";
    save();
    render();
  }
  $("clearBtn").addEventListener("click", resetCurrent);

  $("form").addEventListener("submit", (e) => {
    e.preventDefault();
    const card = {
      kanji: cleanKanji($("kanji").value),
      romaji: $("romaji").value.trim().replace(/\s+/g, " "),
      translation: $("translation").value.trim(),
      back: $("back").value.trim(),
    };
    if (!card.kanji || !card.romaji || !card.translation) {
      toast("Preencha kanji, romaji e português.");
      return;
    }
    if (state.editing !== null && state.cards[state.editing]) {
      state.cards[state.editing] = card;
      toast("Card atualizado.");
    } else {
      toast(state.cards.some((c) => c.kanji === card.kanji) ? `${card.kanji} já estava na lista. Adicionei de novo.` : `${card.kanji} adicionado.`);
      state.cards.push(card);
    }
    resetCurrent();
    $("kanji").focus();
  });

  // ---------- list ----------
  function render() {
    const list = $("list");
    list.textContent = "";
    state.cards.forEach((c, i) => {
      const li = document.createElement("li");
      const n = document.createElement("span");
      n.className = "n";
      n.textContent = `${state.set.id}-${i + 1}`;
      const body = document.createElement("div");
      const k = document.createElement("div");
      k.className = "k";
      k.textContent = c.kanji;
      const r = document.createElement("div");
      r.className = "r";
      r.textContent = `${c.romaji} · ${c.translation}`;
      body.append(k, r);
      const acts = document.createElement("div");
      acts.className = "acts";
      const ed = document.createElement("button");
      ed.type = "button";
      ed.textContent = "Editar";
      ed.addEventListener("click", () => editCard(i));
      const del = document.createElement("button");
      del.type = "button";
      del.textContent = "Excluir";
      del.addEventListener("click", () => {
        if (del.dataset.armed) {
          state.cards.splice(i, 1);
          if (state.editing === i) resetCurrent();
          save();
          render();
        } else {
          del.dataset.armed = "1";
          del.textContent = "Certeza?";
          setTimeout(() => { delete del.dataset.armed; del.textContent = "Excluir"; }, 2500);
        }
      });
      acts.append(ed, del);
      li.append(n, body, acts);
      list.appendChild(li);
    });
    $("empty").classList.toggle("hidden", state.cards.length > 0);
    $("badge").textContent = `${state.set.label} · ${state.cards.length} card${state.cards.length === 1 ? "" : "s"}`;
    $("curId").textContent = state.editing !== null ? `editando ${state.set.id}-${state.editing + 1}` : `${state.set.id}-${state.cards.length + 1}`;
    $("out").value = exportTs();
  }

  function editCard(i) {
    const c = state.cards[i];
    state.editing = i;
    setField("kanji", c.kanji);
    $("back").value = c.back || "";
    setField("romaji", c.romaji);
    setField("translation", c.translation);
    $("addBtn").textContent = "Salvar alterações";
    render();
    $("curTitle").scrollIntoView({ behavior: "smooth" });
  }

  // ---------- export ----------
  const q = (s) => JSON.stringify(s);
  function exportCards() {
    return state.cards.map((c, i) => ({ id: `${state.set.id}-${i + 1}`, kanji: c.kanji, romaji: c.romaji, translation: c.translation }));
  }
  function exportTs() {
    const s = state.set;
    const cards = exportCards()
      .map((c) => `      {\n        id: ${q(c.id)},\n        kanji: ${q(c.kanji)},\n        romaji: ${q(c.romaji)},\n        translation: ${q(c.translation)},\n      },`)
      .join("\n");
    return `  {\n    id: ${q(s.id)},\n    label: ${q(s.label)},\n    difficulty: ${q(s.difficulty)},\n    cards: [\n${cards}\n    ],\n  },\n`;
  }
  function exportJson() {
    return JSON.stringify({ ...state.set, cards: exportCards() }, null, 2);
  }

  async function copy(text, what) {
    try {
      await navigator.clipboard.writeText(text);
      toast(`${what} copiado.`);
    } catch {
      const out = $("out");
      out.value = text;
      out.focus();
      out.select();
      let ok = false;
      try { ok = document.execCommand("copy"); } catch {}
      toast(ok ? `${what} copiado.` : "Selecionei o texto abaixo. Copie manualmente.");
      if (what !== "Nível") setTimeout(() => { out.value = exportTs(); }, 4000);
    }
  }
  // Publish: open a prefilled GitHub issue; the repo's "Add level from
  // scanner" workflow adds it to kanjiSets.ts and redeploys.
  function repoUrl() {
    const owner = location.hostname.endsWith(".github.io") ? location.hostname.split(".")[0] : "lucaslafere";
    const repo = location.hostname.endsWith(".github.io") ? location.pathname.split("/")[1] || "japanese-flashcard" : "japanese-flashcard";
    return `https://github.com/${owner}/${repo}`;
  }
  async function publish() {
    if (!state.cards.length) return toast("A lista está vazia.");
    const cards = state.cards.map((c) => ({ kanji: c.kanji, romaji: c.romaji, translation: c.translation }));
    const head = JSON.stringify({ ...state.set, cards: [] }).slice(0, -2); // drop "]}"
    const json = `${head}\n${cards.map((c) => JSON.stringify(c)).join(",\n")}\n]}`;
    const title = `[scanner] ${state.set.label} (${cards.length} card${cards.length === 1 ? "" : "s"})`;
    const intro = "Nível enviado pelo scanner. Toque em Create para publicar.";
    let body = `${intro}\n\n\`\`\`json\n${json}\n\`\`\`\n`;
    let url = `${repoUrl()}/issues/new?title=${encodeURIComponent(title)}&body=${encodeURIComponent(body)}`;
    if (url.length > 7000) {
      // Too long for a link: copy it and let the user paste it.
      try { await navigator.clipboard.writeText(body); } catch { return copy(body, "Nível"); }
      body = "Cole aqui (o nível foi copiado). Depois toque em Create.";
      url = `${repoUrl()}/issues/new?title=${encodeURIComponent(title)}&body=${encodeURIComponent(body)}`;
      toast("Lista longa: copiei o nível. Cole no GitHub.");
    }
    window.open(url, "_blank", "noopener");
  }
  $("publish").addEventListener("click", publish);
  $("copyTs").addEventListener("click", () => copy(exportTs(), "Nível"));
  $("copyJson").addEventListener("click", () => copy(exportJson(), "JSON"));

  for (const [el, key] of [["setId", "id"], ["setLabel", "label"], ["setDiff", "difficulty"]]) {
    $(el).value = state.set[key];
    $(el).addEventListener("input", () => {
      const prevId = state.set.id;
      state.set[key] = $(el).value.trim();
      if (key === "id" && $("setLabel").value === `Nível ${prevId}`) {
        state.set.label = `Nível ${state.set.id}`;
        $("setLabel").value = state.set.label;
      }
      save();
      render();
    });
  }

  $("wipe").addEventListener("click", (e) => {
    const b = e.currentTarget;
    if (!b.dataset.armed) {
      b.dataset.armed = "1";
      b.textContent = `Toque de novo para apagar ${state.cards.length} cards`;
      setTimeout(() => { delete b.dataset.armed; b.textContent = "Apagar lista"; }, 3000);
      return;
    }
    state.cards = [];
    resetCurrent();
    b.textContent = "Apagar lista";
    delete b.dataset.armed;
  });

  // restore unsent draft
  for (const f of fields) if (state.draft && state.draft[f]) $(f).value = state.draft[f];
  prevKanji = $("kanji").value;
  if ($("back").value) {
    const r = splitBack($("back").value);
    touched.romaji = $("romaji").value !== r.romaji;
    touched.translation = $("translation").value !== r.translation;
  }
  if (state.editing !== null) $("addBtn").textContent = "Salvar alterações";
  try { if (!localStorage.getItem(STORE + "-seen")) { $("how").open = true; localStorage.setItem(STORE + "-seen", "1"); } } catch {}
  render();
}

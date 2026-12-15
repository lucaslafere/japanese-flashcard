{
  const $ = (id) => document.getElementById(id);
  const STORE = "flashcard-scanner-v1";
  const LOW_CONF = 75; // below this, the field is flagged "confira"
  const JP = /[぀-ヿ㐀-䶿一-鿿豈-﫿々〆ーｦ-ﾟ]/g;
  const LATIN = /[A-Za-zÀ-ÿ]/g;

  // ---------- state ----------
  let state = { cards: [], set: { id: "12", label: "Nível 12", difficulty: "Avançado" }, draft: {}, editing: null };
  try {
    const saved = JSON.parse(localStorage.getItem(STORE) || "null");
    if (saved && Array.isArray(saved.cards)) state = { ...state, ...saved };
  } catch {}
  const save = () => {
    try { localStorage.setItem(STORE, JSON.stringify(state)); } catch {}
  };

  const fields = ["kanji", "kana", "romaji", "translation"];
  let romajiTouched = false;
  const images = { front: null, back: null }; // { canvas, angle }

  // ---------- toast ----------
  let toastTimer;
  function toast(msg) {
    const t = $("toast");
    t.textContent = msg;
    t.classList.add("on");
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => t.classList.remove("on"), 2200);
  }

  // ---------- OCR engine ----------
  const abs = (p) => new URL(p, location.href).href;
  // Two workers: a Japanese one (front and the kana on the back) and a
  // Portuguese one (the translation on the back, with accents).
  const workers = {};
  function makeWorker(langs, onProgress) {
    return Tesseract.createWorker(langs, 1, {
      workerPath: abs("vendor/worker.min.js"),
      corePath: abs("vendor/core/"),
      langPath: abs("vendor/lang"),
      workerBlobURL: false,
      logger: (m) => m.status && onProgress(m),
    });
  }
  function engine(side) {
    const bar = $("engineBar"), txt = $("engineText");
    const progress = (base) => (m) => {
      if (m.status.startsWith("load")) {
        txt.textContent = m.status.includes("core") ? "Carregando o leitor…" : "Baixando japonês e português (só na 1ª vez)…";
        bar.style.width = Math.round((base + (m.progress || 0)) * 50) + "%";
      } else if (m.status === "recognizing text") {
        bar.style.width = Math.round((m.progress || 0) * 100) + "%";
      }
    };
    if (!workers.front) workers.front = makeWorker("jpn", progress(0));
    if (!workers.back)
      workers.back = workers.front.catch(() => {}).then(() => makeWorker("por", progress(1)));
    const all = Promise.all([workers.front, workers.back]);
    if (!engine.ready) {
      engine.ready = all.then(() => {
        txt.textContent = "Leitor pronto. Fotografe a frente do card.";
        bar.style.width = "100%";
      }, (err) => {
        console.error(err);
        txt.textContent = "Não consegui carregar o leitor de texto. Recarregue a página.";
        delete workers.front; delete workers.back; delete engine.ready;
        throw err;
      });
    }
    return side ? workers[side] : engine.ready;
  }

  // ---------- image prep ----------
  function loadImage(file) {
    return new Promise((res, rej) => {
      const url = URL.createObjectURL(file);
      const img = new Image();
      img.onload = () => res({ img, url });
      img.onerror = rej;
      img.src = url;
    });
  }

  // Downscale, rotate, find the card (the large bright area), crop to it,
  // then grayscale and stretch contrast: faster and cleaner OCR.
  function prepare(img, angle) {
    const max = 1600;
    const scale = Math.min(1, max / Math.max(img.naturalWidth, img.naturalHeight));
    const w = Math.round(img.naturalWidth * scale), h = Math.round(img.naturalHeight * scale);
    const swap = angle % 180 !== 0;
    const c = document.createElement("canvas");
    c.width = swap ? h : w;
    c.height = swap ? w : h;
    let ctx = c.getContext("2d", { willReadFrequently: true });
    ctx.translate(c.width / 2, c.height / 2);
    ctx.rotate((angle * Math.PI) / 180);
    ctx.drawImage(img, -w / 2, -h / 2, w, h);
    const W = c.width, H = c.height;
    const px = ctx.getImageData(0, 0, W, H).data;
    const gray = new Uint8Array(W * H);
    const hist = new Array(256).fill(0);
    for (let i = 0, j = 0; j < gray.length; i += 4, j++) {
      const g = (0.299 * px[i] + 0.587 * px[i + 1] + 0.114 * px[i + 2]) | 0;
      gray[j] = g;
      hist[g]++;
    }
    const t = otsu(hist, gray.length);

    // Crop: rows/columns where most pixels are bright belong to the card.
    const rowB = new Uint32Array(H), colB = new Uint32Array(W);
    for (let y = 0; y < H; y++)
      for (let x = 0; x < W; x++)
        if (gray[y * W + x] > t) { rowB[y]++; colB[x]++; }
    const span = (arr, len, other) => {
      let a = 0, b = len - 1;
      while (a < len && arr[a] < other * 0.35) a++;
      while (b > a && arr[b] < other * 0.35) b--;
      return [a, b];
    };
    let [y0, y1] = span(rowB, H, W), [x0, x1] = span(colB, W, H);
    const cw = x1 - x0, ch = y1 - y0;
    if (cw < W * 0.3 || ch < H * 0.2) { x0 = 0; y0 = 0; x1 = W - 1; y1 = H - 1; }
    const padX = Math.round((x1 - x0) * 0.02), padY = Math.round((y1 - y0) * 0.02);
    x0 = Math.min(W - 1, x0 + padX); x1 = Math.max(x0 + 1, x1 - padX);
    y0 = Math.min(H - 1, y0 + padY); y1 = Math.max(y0 + 1, y1 - padY);

    const out = document.createElement("canvas");
    out.width = x1 - x0 + 1;
    out.height = y1 - y0 + 1;
    const octx = out.getContext("2d", { willReadFrequently: true });
    const od = octx.createImageData(out.width, out.height);
    // Percentile stretch inside the crop.
    const h2 = new Array(256).fill(0);
    for (let y = y0; y <= y1; y++) for (let x = x0; x <= x1; x++) h2[gray[y * W + x]]++;
    const n = out.width * out.height;
    let lo = 0, hi = 255, acc = 0;
    while (lo < 255 && (acc += h2[lo]) < n * 0.01) lo++;
    acc = 0;
    while (hi > 0 && (acc += h2[hi]) < n * 0.05) hi--;
    const k = 255 / Math.max(1, hi - lo);
    for (let y = y0, o = 0; y <= y1; y++)
      for (let x = x0; x <= x1; x++, o += 4) {
        const v = (gray[y * W + x] - lo) * k;
        od.data[o] = od.data[o + 1] = od.data[o + 2] = v;
        od.data[o + 3] = 255;
      }
    octx.putImageData(od, 0, 0);
    return out;
  }

  function otsu(hist, total) {
    let sum = 0;
    for (let i = 0; i < 256; i++) sum += i * hist[i];
    let sumB = 0, wB = 0, best = 0, t = 127;
    for (let i = 0; i < 256; i++) {
      wB += hist[i];
      if (!wB) continue;
      const wF = total - wB;
      if (!wF) break;
      sumB += i * hist[i];
      const mB = sumB / wB, mF = (sum - sumB) / wF;
      const between = wB * wF * (mB - mF) ** 2;
      if (between > best) { best = between; t = i; }
    }
    return t;
  }

  // ---------- parsing ----------
  function linesOf(result) {
    const out = [];
    for (const b of result.data.blocks || [])
      for (const p of b.paragraphs || [])
        for (const l of p.lines || []) out.push({ text: l.text || "", conf: l.confidence ?? 0, box: l.bbox });
    if (!out.length)
      for (const t of (result.data.text || "").split("\n")) out.push({ text: t, conf: result.data.confidence ?? 0 });
    return out;
  }

  const jpOnly = (s) => (s.match(JP) || []).join("");
  const countLatin = (s) => (s.match(LATIN) || []).length;

  function parseFront(result) {
    const lines = linesOf(result).map((l) => ({ ...l, jp: jpOnly(l.text) })).filter((l) => l.jp);
    const text = lines.map((l) => l.jp).join("");
    const conf = lines.length ? Math.min(...lines.map((l) => l.conf)) : 0;
    return { kanji: text, conf };
  }

  function cleanTranslation(s) {
    s = s.replace(/[|_~^`*#<>«»“”"]/g, " ").replace(/\s+/g, " ").trim();
    s = s.replace(/^[^A-Za-zÀ-ÿ(]+/, "").replace(/[^A-Za-zÀ-ÿ0-9)!?.]+$/, "");
    return s ? s[0].toUpperCase() + s.slice(1) : s;
  }

  function wordsOf(result) {
    const out = [];
    for (const b of result.data.blocks || [])
      for (const p of b.paragraphs || [])
        for (const l of p.lines || [])
          for (const w of l.words || []) out.push({ text: w.text || "", conf: w.confidence ?? 0, box: w.bbox, line: l });
    return out;
  }
  const overlaps = (a, b) => {
    if (!a || !b) return false;
    const top = Math.max(a.y0, b.y0), bottom = Math.min(a.y1, b.y1);
    return bottom - top > 0.4 * Math.min(a.y1 - a.y0, b.y1 - b.y0);
  };
  const KANA = /[\u3040-\u30ff]/g;

  // The back is read twice: the Portuguese model finds the translation lines
  // (keeps accents), the Japanese model reads the kana. Japanese "words" on the
  // same height as a translation line are the Portuguese misread, so skip them.
  function parseBack(jpResult, ptResult) {
    const pt = linesOf(ptResult).filter((l) => {
      const chars = l.text.replace(/\s/g, "").length;
      const lat = countLatin(l.text);
      return lat >= 3 && lat / Math.max(1, chars) >= 0.7 && l.conf >= 45;
    });
    const jpWords = wordsOf(jpResult)
      .map((w) => ({ ...w, jp: jpOnly(w.text) }))
      .filter((w) => w.jp && !pt.some((l) => overlaps(l.box, w.box)));
    // conf < 40 is almost always noise (card edge, shadows, misread Latin).
    // If any was dropped, the reading may be missing a piece: flag it.
    const words = jpWords.filter((w) => w.conf >= 40);
    const dropped = jpWords.length - words.length;
    // Group the remaining words back into their lines, keep kana-heavy lines.
    const byLine = new Map();
    for (const w of words) {
      if (!byLine.has(w.line)) byLine.set(w.line, []);
      byLine.get(w.line).push(w);
    }
    const kana = [];
    for (const ws of byLine.values()) {
      const text = ws.map((w) => w.jp).join("");
      const kanaCount = (text.match(KANA) || []).length;
      if (kanaCount / text.length >= 0.5) kana.push({ text, conf: Math.min(...ws.map((w) => w.conf)) });
    }
    return {
      kana: kana.map((k) => k.text).join(" "),
      kanaConf: kana.length ? Math.min(dropped ? 50 : 100, ...kana.map((k) => k.conf)) : 0,
      translation: cleanTranslation(pt.map((p) => p.text).join(" ")),
      ptConf: pt.length ? Math.min(...pt.map((p) => p.conf)) : 0,
    };
  }

  // ---------- form ----------
  function setField(name, value, conf) {
    const el = $(name);
    el.value = value || "";
    flag(name, value && conf !== undefined && conf < LOW_CONF);
  }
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
  function updateRomaji() {
    if (!romajiTouched) {
      $("romaji").value = kanaToRomaji($("kana").value);
      flag("romaji", false);
    }
    draftSave();
  }
  function draftSave() {
    state.draft = Object.fromEntries(fields.map((f) => [f, $(f).value]));
    save();
  }

  async function runOcr(side) {
    const img = images[side];
    if (!img) return;
    const tile = side === "front" ? $("shotFront") : $("shotBack");
    tile.classList.add("busy");
    $("engineText").textContent = side === "front" ? "Lendo a frente…" : "Lendo o verso…";
    try {
      const canvas = prepare(img.img, img.angle);
      const out = { text: true, blocks: true };
      const jpWorker = await engine("front");
      const [result, ptResult] = await Promise.all([
        jpWorker.recognize(canvas, {}, out),
        side === "back" ? engine("back").then((w) => w.recognize(canvas, {}, out)) : null,
      ]);
      if (side === "front") {
        const r = parseFront(result);
        setField("kanji", r.kanji, r.conf);
        if (!r.kanji) toast("Não achei kanji. Tente girar a foto ou chegar mais perto.");
        $("engineText").textContent = "Agora fotografe o verso.";
      } else {
        const r = parseBack(result, ptResult);
        setField("kana", r.kana, r.kanaConf);
        romajiTouched = false;
        updateRomaji();
        if (r.kana) flag("romaji", r.kanaConf < LOW_CONF);
        setField("translation", r.translation, r.ptConf);
        if (!r.kana && !r.translation) toast("Não consegui ler o verso. Tente girar a foto.");
        $("engineText").textContent = "Confira os campos e toque em Adicionar.";
      }
      draftSave();
    } catch (err) {
      console.error(err);
      toast("Erro ao ler a foto. Tente de novo.");
    } finally {
      tile.classList.remove("busy");
    }
  }

  function showThumb(side) {
    const tile = side === "front" ? $("shotFront") : $("shotBack");
    let im = tile.querySelector("img");
    if (!images[side]) {
      tile.classList.remove("has");
      if (im) im.remove();
      return;
    }
    if (!im) {
      im = document.createElement("img");
      im.alt = "";
      tile.prepend(im);
    }
    im.src = images[side].url;
    im.style.transform = `rotate(${images[side].angle}deg)`;
    tile.classList.add("has");
  }

  for (const side of ["front", "back"]) {
    const tile = side === "front" ? $("shotFront") : $("shotBack");
    const input = side === "front" ? $("fileFront") : $("fileBack");
    const open = (e) => {
      if (e.target.closest(".rot")) return;
      input.click();
    };
    tile.addEventListener("click", open);
    tile.addEventListener("keydown", (e) => {
      if (e.key === "Enter" || e.key === " ") { e.preventDefault(); input.click(); }
    });
    input.addEventListener("change", async () => {
      const file = input.files && input.files[0];
      input.value = "";
      if (!file) return;
      try {
        if (images[side]) URL.revokeObjectURL(images[side].url);
        const { img, url } = await loadImage(file);
        images[side] = { img, url, angle: 0 };
        showThumb(side);
        runOcr(side);
      } catch {
        toast("Não consegui abrir a foto.");
      }
    });
  }
  document.querySelectorAll(".rot").forEach((b) =>
    b.addEventListener("click", (e) => {
      e.stopPropagation();
      const side = b.dataset.side;
      if (!images[side]) return;
      images[side].angle = (images[side].angle + 90) % 360;
      showThumb(side);
      runOcr(side);
    }),
  );

  $("kana").addEventListener("input", updateRomaji);
  $("romaji").addEventListener("input", () => { romajiTouched = true; flag("romaji", false); draftSave(); });
  for (const f of ["kanji", "translation"]) $(f).addEventListener("input", () => { flag(f, false); draftSave(); });

  function resetCurrent() {
    for (const f of fields) setField(f, "");
    romajiTouched = false;
    state.editing = null;
    state.draft = {};
    for (const s of ["front", "back"]) {
      if (images[s]) URL.revokeObjectURL(images[s].url);
      images[s] = null;
      showThumb(s);
    }
    $("addBtn").textContent = "Adicionar à lista";
    save();
    render();
  }
  $("clearBtn").addEventListener("click", resetCurrent);

  $("form").addEventListener("submit", (e) => {
    e.preventDefault();
    const card = {
      kanji: $("kanji").value.trim(),
      romaji: $("romaji").value.trim().replace(/\s+/g, " "),
      translation: $("translation").value.trim(),
      kana: $("kana").value.trim(),
    };
    if (!card.kanji || !card.romaji || !card.translation) {
      toast("Preencha kanji, romaji e tradução.");
      return;
    }
    if (state.editing !== null && state.cards[state.editing]) {
      state.cards[state.editing] = card;
      toast("Card atualizado.");
    } else {
      if (state.cards.some((c) => c.kanji === card.kanji)) toast(`${card.kanji} já estava na lista. Adicionei de novo.`);
      else toast(`${card.kanji} adicionado.`);
      state.cards.push(card);
    }
    resetCurrent();
    $("engineText").textContent = "Pronto. Fotografe a frente do próximo card.";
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
    setField("kana", c.kana || "");
    setField("romaji", c.romaji);
    setField("translation", c.translation);
    romajiTouched = true;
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
  if (state.editing !== null) $("addBtn").textContent = "Salvar alterações";
  romajiTouched = !!(state.draft && state.draft.romaji && state.draft.romaji !== kanaToRomaji(state.draft.kana || ""));
  render();
  engine().catch(() => {});
}

// Kana -> romaji, written to match the style already used in kanjiSets.ts:
// long vowels spelled out (koutougakkou, koohii, keeki), small tsu doubles the
// consonant (gakkou, hocchikisu), n' before a vowel or y (gin'iro, hon'ya),
// zu for ず and dzu for づ (tedzukuri), all lowercase.
(function (root) {
  const BASE = {
    あ: "a", い: "i", う: "u", え: "e", お: "o",
    か: "ka", き: "ki", く: "ku", け: "ke", こ: "ko",
    が: "ga", ぎ: "gi", ぐ: "gu", げ: "ge", ご: "go",
    さ: "sa", し: "shi", す: "su", せ: "se", そ: "so",
    ざ: "za", じ: "ji", ず: "zu", ぜ: "ze", ぞ: "zo",
    た: "ta", ち: "chi", つ: "tsu", て: "te", と: "to",
    だ: "da", ぢ: "ji", づ: "dzu", で: "de", ど: "do",
    な: "na", に: "ni", ぬ: "nu", ね: "ne", の: "no",
    は: "ha", ひ: "hi", ふ: "fu", へ: "he", ほ: "ho",
    ば: "ba", び: "bi", ぶ: "bu", べ: "be", ぼ: "bo",
    ぱ: "pa", ぴ: "pi", ぷ: "pu", ぺ: "pe", ぽ: "po",
    ま: "ma", み: "mi", む: "mu", め: "me", も: "mo",
    や: "ya", ゆ: "yu", よ: "yo",
    ら: "ra", り: "ri", る: "ru", れ: "re", ろ: "ro",
    わ: "wa", ゐ: "i", ゑ: "e", を: "o", ん: "n",
    ぁ: "a", ぃ: "i", ぅ: "u", ぇ: "e", ぉ: "o",
    ゃ: "ya", ゅ: "yu", ょ: "yo", ゎ: "wa", ゔ: "vu",
  };

  // Two-kana combinations (yoon and katakana extensions).
  const PAIRS = {
    きゃ: "kya", きゅ: "kyu", きょ: "kyo", ぎゃ: "gya", ぎゅ: "gyu", ぎょ: "gyo",
    しゃ: "sha", しゅ: "shu", しょ: "sho", しぇ: "she",
    じゃ: "ja", じゅ: "ju", じょ: "jo", じぇ: "je",
    ちゃ: "cha", ちゅ: "chu", ちょ: "cho", ちぇ: "che",
    ぢゃ: "ja", ぢゅ: "ju", ぢょ: "jo",
    にゃ: "nya", にゅ: "nyu", にょ: "nyo",
    ひゃ: "hya", ひゅ: "hyu", ひょ: "hyo",
    びゃ: "bya", びゅ: "byu", びょ: "byo",
    ぴゃ: "pya", ぴゅ: "pyu", ぴょ: "pyo",
    みゃ: "mya", みゅ: "myu", みょ: "myo",
    りゃ: "rya", りゅ: "ryu", りょ: "ryo",
    ふぁ: "fa", ふぃ: "fi", ふぇ: "fe", ふぉ: "fo",
    てぃ: "ti", でぃ: "di", とぅ: "tu", どぅ: "du",
    うぃ: "wi", うぇ: "we", うぉ: "wo",
    つぁ: "tsa", つぃ: "tsi", つぇ: "tse", つぉ: "tso",
    ゔぁ: "va", ゔぃ: "vi", ゔぇ: "ve", ゔぉ: "vo",
    いぇ: "ye",
  };

  // Katakana -> hiragana so one table serves both.
  function toHiragana(text) {
    return text.replace(/[ァ-ヶ]/g, (ch) =>
      String.fromCharCode(ch.charCodeAt(0) - 0x60),
    );
  }

  function kanaToRomaji(input) {
    const text = toHiragana((input || "").normalize("NFKC"));
    let out = "";
    let doubleNext = false;

    for (let i = 0; i < text.length; i++) {
      const ch = text[i];
      const pair = text.slice(i, i + 2);
      let syl = null;

      if (PAIRS[pair]) {
        syl = PAIRS[pair];
        i++;
      } else if (ch === "っ") {
        doubleNext = true;
        continue;
      } else if (ch === "ー") {
        const lastVowel = out.match(/[aeiou](?=[^aeiou]*$)/);
        out += lastVowel && /[aeiou]$/.test(out) ? lastVowel[0] : "";
        continue;
      } else if (ch === "ん") {
        const next = text[i + 1] || "";
        const nextRomaji = PAIRS[text.slice(i + 1, i + 3)] || BASE[next] || "";
        out += /^[aeiouy]/.test(nextRomaji) ? "n'" : "n";
        continue;
      } else if (BASE[ch]) {
        syl = BASE[ch];
      } else if (/\s/.test(ch)) {
        out += out.endsWith(" ") || out === "" ? "" : " ";
        continue;
      } else if (/[・、。，．,.]/.test(ch)) {
        out += /[・]/.test(ch) ? " " : "";
        continue;
      } else {
        // Kanji or anything we do not know: keep it so the user can see it.
        syl = ch;
      }

      if (doubleNext) {
        // っち -> cch (hocchikisu), otherwise double the first consonant.
        if (/^[bcdfghjklmnpqrstvwxyz]/.test(syl)) out += syl[0];
        doubleNext = false;
      }
      out += syl;
    }
    if (doubleNext) out += "tsu"; // a stray small tsu at the end
    return out.trim().replace(/\s+/g, " ").toLowerCase();
  }

  root.kanaToRomaji = kanaToRomaji;
  if (typeof module !== "undefined") module.exports = { kanaToRomaji };
})(typeof window !== "undefined" ? window : globalThis);

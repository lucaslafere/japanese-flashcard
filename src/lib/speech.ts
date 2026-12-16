let cachedVoice: SpeechSynthesisVoice | null | undefined;

function findJapaneseVoice(): SpeechSynthesisVoice | null {
  if (cachedVoice) {
    return cachedVoice;
  }
  const voices = window.speechSynthesis.getVoices();
  cachedVoice =
    voices.find((voice) => voice.lang === "ja-JP" && voice.localService) ??
    voices.find((voice) => voice.lang.replace("_", "-").startsWith("ja")) ??
    null;
  return cachedVoice;
}

export function canSpeak(): boolean {
  return typeof window !== "undefined" && "speechSynthesis" in window;
}

/**
 * Reads Japanese text aloud with the device's built-in voice (offline on iOS).
 * Returns false when speech is not available.
 */
export function speakJapanese(text: string): boolean {
  if (!canSpeak()) {
    return false;
  }
  const synth = window.speechSynthesis;
  synth.cancel();
  const utterance = new SpeechSynthesisUtterance(text);
  utterance.lang = "ja-JP";
  utterance.rate = 0.85;
  const voice = findJapaneseVoice();
  if (voice) {
    utterance.voice = voice;
  }
  synth.speak(utterance);
  return true;
}

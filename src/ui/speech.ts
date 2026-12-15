/**
 * E3/U1: reads texts aloud with the phone's German voice (Web Speech API).
 * Prefers de-AT, falls back to de-DE, then any German voice.
 */
export function pickVoice(voices: readonly { lang: string }[]): number {
  const norm = (l: string) => l.replace('_', '-').toLowerCase();
  for (const want of ['de-at', 'de-de']) {
    const i = voices.findIndex((v) => norm(v.lang) === want);
    if (i >= 0) return i;
  }
  return voices.findIndex((v) => norm(v.lang).startsWith('de'));
}

export class Speaker {
  private last = { text: '', at: 0 };

  constructor(private enabled: () => boolean) {
    // Chrome loads voices asynchronously.
    try {
      speechSynthesis.getVoices();
    } catch {
      /* not supported */
    }
  }

  say(text: string): void {
    if (!this.enabled() || !text) return;
    const now = Date.now();
    if (this.last.text === text && now - this.last.at < 1500) return; // no stutter on repeated taps
    this.last = { text, at: now };
    document.documentElement.dataset.lastSpoken = text;
    try {
      if (!('speechSynthesis' in window)) return;
      speechSynthesis.cancel();
      const u = new SpeechSynthesisUtterance(text);
      const voices = speechSynthesis.getVoices();
      const i = pickVoice(voices);
      if (i >= 0) {
        u.voice = voices[i];
        u.lang = voices[i].lang;
      } else {
        u.lang = 'de-AT';
      }
      u.rate = 0.95;
      speechSynthesis.speak(u);
    } catch {
      /* speech not available – texts are still shown */
    }
  }
}

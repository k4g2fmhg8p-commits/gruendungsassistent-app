// Sprachausgabe über die Web Speech API des Browsers.
export function alsSprechtext(md: string): string {
  return md
    .replace(/```[\s\S]*?```/g, ' ')
    .replace(/\|/g, ' ')
    .replace(/[*_#>`]/g, '')
    .replace(/\[(.*?)\]\(.*?\)/g, '$1')
    .replace(/\s+/g, ' ')
    .trim();
}

export function vorlesen(text: string) {
  try {
    const synth = window.speechSynthesis;
    if (!synth) return;
    synth.cancel();
    const u = new SpeechSynthesisUtterance(alsSprechtext(text));
    u.lang = 'de-DE';
    const stimme = synth.getVoices().find((v) => v.lang.startsWith('de'));
    if (stimme) u.voice = stimme;
    synth.speak(u);
  } catch {
    /* Vorlesen nicht verfügbar */
  }
}

export function vorlesenStopp() {
  try {
    window.speechSynthesis?.cancel();
  } catch {
    /* nichts */
  }
}

type Erkennung = {
  lang: string;
  continuous: boolean;
  interimResults: boolean;
  onresult: (e: { results: ArrayLike<ArrayLike<{ transcript: string }> & { isFinal: boolean }> }) => void;
  onend: () => void;
  onerror: (e: { error: string }) => void;
  start: () => void;
  stop: () => void;
};

export function neueErkennung(): Erkennung | null {
  const w = window as unknown as Record<string, unknown>;
  const SR = (w.SpeechRecognition ?? w.webkitSpeechRecognition) as (new () => Erkennung) | undefined;
  return SR ? new SR() : null;
}

export const spracheingabeVerfuegbar = () => {
  const w = window as unknown as Record<string, unknown>;
  return Boolean(w.SpeechRecognition ?? w.webkitSpeechRecognition);
};

// Prüfungen, die die App unabhängig vom Sprachmodell an dessen Ausgaben vornimmt.
// A-38: Normangaben der KI, die nicht in der Regelbasis stehen, werden markiert.
// A-32, A-06: Formulierungen, die nach einer Bewertung des Einzelfalls klingen, werden markiert.
import { AUSLOESER } from './vorbereitung';
import { SCHRITTE, WAHLFELDER } from './regelbasis';
import { URTEIL_MUSTER } from './werkzeuge';

const GESETZ = String.raw`(SGB\s?[IVX]+|[A-ZÄÖÜ][A-Za-zÄÖÜäöü]{0,6}[A-Z])`;

// "§ 14 Abs. 1 und 8 GewO" -> "14|GEWO"
export function normSchluessel(label: string): string | null {
  const m = label.match(new RegExp(String.raw`§+\s*(\d+[a-z]?)\b.*?\b${GESETZ}\s*$`));
  return m ? `${m[1]}|${m[2].replace(/\s/g, '').toUpperCase()}` : null;
}

const alleNormen = () => [
  ...SCHRITTE.flatMap((s) => s.normen),
  ...WAHLFELDER.flatMap((w) => w.normen),
  ...AUSLOESER.flatMap((a) => a.normen),
];

let bekannt: Set<string> | null = null;
export function regelbasisNormen(): Set<string> {
  if (!bekannt) bekannt = new Set(alleNormen().map((n) => normSchluessel(n.label)).filter((x): x is string => Boolean(x)));
  return bekannt;
}

// Findet Normangaben wie „§ 138 Abs. 1b AO“ oder „§§ 18 SGB III“ im Text.
export function normenImText(text: string): { text: string; schluessel: string }[] {
  const re = new RegExp(String.raw`§§?\s*(\d+[a-z]?)\b(?:[^§\n]{0,40}?)\b${GESETZ}(?![A-Za-zäöü])`, 'g');
  const out: { text: string; schluessel: string }[] = [];
  for (const m of text.matchAll(re)) out.push({ text: m[0], schluessel: `${m[1]}|${m[2].replace(/\s/g, '').toUpperCase()}` });
  return out;
}

export function unbekannteNormen(text: string): string[] {
  const rb = regelbasisNormen();
  return [...new Set(normenImText(text).filter((n) => !rb.has(n.schluessel)).map((n) => n.text.replace(/\s+/g, ' ')))];
}

export function moeglicheFallbewertung(text: string): string | null {
  const m = text.match(URTEIL_MUSTER);
  return m ? m[0] : null;
}

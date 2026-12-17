// Exporte: Businessplan und Übergabepaket (A-29) als Markdown.
import { annahmenListe, eur, monatName, rechne } from './rechnung';
import { REGELBASIS_STAND } from './regelbasis';
import type { AppState } from './store';

export function herunterladen(name: string, inhalt: string, typ = 'text/markdown') {
  const url = URL.createObjectURL(new Blob([inhalt], { type: `${typ};charset=utf-8` }));
  const a = document.createElement('a');
  a.href = url;
  a.download = name;
  a.click();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

const datum = () => new Date().toLocaleDateString('de-DE');

export function businessplanMarkdown(s: AppState): string {
  const z: string[] = [`# Businessplan ${s.stammdaten.geschaeftsbezeichnung || ''}`.trim(), '', `Stand: ${datum()}. Abschnitte ohne Bestätigung sind als Entwurf gekennzeichnet.`, ''];
  const reihenfolge = [...s.abschnitte.filter((a) => a.kapitel === 'Zusammenfassung'), ...s.abschnitte.filter((a) => a.kapitel !== 'Zusammenfassung')];
  reihenfolge.forEach((a, i) => {
    z.push(`## ${i + 1}. ${a.kapitel}${a.status === 'Entwurf' ? ' (Entwurf)' : ''}`, '', a.text || '_noch offen_', '');
  });
  const e = rechne(s.plan);
  if (e) {
    z.push('## Anhang: Planungsrechnung (Szenario wahrscheinlich)', '');
    z.push(`Kapitalbedarf ${eur(e.kapitalbedarf.summe)} · Ergebnis Jahr 1 ${eur(e.jahr.ergebnis)} · tiefster Kontostand ${eur(e.tiefpunkt.betrag)} (${monatName(e.tiefpunkt.monat)})`, '');
    z.push('| Monat | Umsatz | Ergebnis | Kontostand |', '|---|---:|---:|---:|');
    e.monate.forEach((m) => z.push(`| ${monatName(m.monat)} | ${eur(m.umsatz)} | ${eur(m.ergebnis)} | ${eur(m.kontostand)} |`));
    z.push('');
  }
  const liste = annahmenListe(s.plan);
  z.push('## Anhang: Annahmen', '', '| Bereich | Annahme | Wert | Status | Quelle |', '|---|---|---|---|---|');
  liste.forEach((a) => z.push(`| ${a.bereich} | ${a.name} | ${a.wert} | ${a.status} | ${a.quelle ?? ''} |`));
  const ungeprueft = [...liste.filter((a) => a.status === 'ungeprüft').map((a) => `${a.name} (${a.wert})`), ...s.abschnitte.flatMap((a) => a.ungepruefteAnnahmen)];
  z.push('', '## Ungeprüfte Annahmen', '', ...(ungeprueft.length ? ungeprueft.map((u) => `- ${u}`) : ['Keine.']), '');
  z.push('---', 'Erstellt mit einem KI-gestützten Gründungsassistenten (Prototyp). Die Inhalte beruhen auf den Angaben der Gründerin bzw. des Gründers.');
  return z.join('\n');
}

export function uebergabeMarkdown(s: AppState): string {
  const sd = s.stammdaten;
  const w = s.wahlfelder;
  const feld = (label: string, wert: string) => `| ${label} | ${wert || '_leer_'} |`;
  return [
    '# Übergabepaket',
    '',
    `Erstellt am ${datum()}. Die App hat nichts übermittelt. Absenden und Unterschrift liegen bei dir.`,
    '',
    '## Gewerbeanzeige',
    '',
    'Übermittlungsweg: Gewerbeamt der Gemeinde, meist über das Landesportal. Frist: mit Beginn (§ 14 Abs. 1 GewO).',
    '',
    '| Feld | Inhalt |',
    '|---|---|',
    feld('Name', sd.name),
    feld('Betriebsstätte', sd.anschriftBetrieb),
    feld('Beginn', sd.beginn),
    feld('Tätigkeit', sd.taetigkeitBestaetigt ? sd.taetigkeit : ''),
    feld('Rechtsform (Wahlfeld)', w.rechtsform),
    '',
    '## Fragebogen zur steuerlichen Erfassung',
    '',
    'Übermittlungsweg: ELSTER. Frist: binnen eines Monats nach Eröffnung (§ 138 Abs. 1b AO).',
    '',
    '| Feld | Inhalt |',
    '|---|---|',
    feld('Name', sd.name),
    feld('Wohnanschrift', sd.anschriftWohnung),
    feld('Betriebsstätte', sd.anschriftBetrieb),
    feld('Beginn', sd.beginn),
    feld('Tätigkeit', sd.taetigkeitBestaetigt ? sd.taetigkeit : ''),
    feld('Voraussichtlicher Umsatz Eröffnungsjahr (bestätigt)', s.bestaetigtFormular.umsatzJahr1 ? `${s.bestaetigtFormular.umsatzJahr1} €` : ''),
    feld('Voraussichtlicher Gewinn Eröffnungsjahr (bestätigt)', s.bestaetigtFormular.gewinnJahr1 ? `${s.bestaetigtFormular.gewinnJahr1} €` : ''),
    feld('Kleinunternehmerregelung (Wahlfeld)', w.kleinunternehmer),
    feld('Gewinnermittlungsart (Wahlfeld)', w.gewinnermittlung),
    '',
    '## Krankenversicherung',
    '',
    feld('Wahl (Wahlfeld)', w.krankenversicherung).replace(/^\| /, '- ').replace(/ \|$/, ''),
    '',
    '## Prüfprotokoll',
    '',
    ...(s.protokoll.length ? s.protokoll.map((p) => `- ${new Date(p.zeit).toLocaleString('de-DE')}: ${p.text}`) : ['- keine Einträge']),
    '',
    `Regelbasis: Stand ${REGELBASIS_STAND}. Normen vor Abgabe im Wortlaut prüfen.`,
  ].join('\n');
}

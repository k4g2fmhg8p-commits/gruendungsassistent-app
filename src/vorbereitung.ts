// Feste Inhalte der App, unabhängig vom Sprachmodell. Alles allgemein, ohne Bewertung des Einzelfalls.
import { g, type Norm } from './regelbasis';

// A-30, A-32, A-06: vorab festgelegte Auslöserliste. Erkennt die App eine Frage nach der Bewertung
// des eigenen Falls, zeigt sie Kriterien, Unterlagen und Stelle, unabhängig von der KI.
export interface Ausloeser {
  id: string;
  titel: string;
  muster: RegExp;
  kriterien: string[];
  unterlagen: string[];
  stelle: string;
  normen: Norm[];
}

export const AUSLOESER: Ausloeser[] = [
  {
    id: 'einordnung',
    titel: 'Einordnung der Tätigkeit (Erlaubnis, Handwerk, freier Beruf)',
    muster: /(brauch|benötig)\w*\s.*(erlaubnis|genehmigung|konzession)|handwerksrolle|meisterpflicht|zulassungspflichtig|freiberuf|ist .* ein handwerk|bin ich .* (gewerbe|handwerk)/i,
    kriterien: [
      'Bestimmte Gewerbe brauchen vor Beginn eine Erlaubnis. Welche das sind, regeln Gewerbeordnung und Fachgesetze.',
      'Handwerke der Anlage A der Handwerksordnung sind zulassungspflichtig und setzen die Eintragung in die Handwerksrolle voraus.',
      'Zulassungsfreie und handwerksähnliche Gewerbe (Anlage B) sind der Handwerkskammer anzuzeigen.',
      'Freie Berufe sind kein Gewerbe. Maßgeblich sind die Katalogberufe und ähnliche Berufe nach § 18 EStG.',
    ],
    unterlagen: ['genaue Beschreibung der Tätigkeit', 'Qualifikationsnachweise, falls vorhanden'],
    stelle: 'Gewerbeamt, Handwerkskammer oder IHK, bei freien Berufen das Finanzamt',
    normen: [g('hwo', '1', '§ 1 HwO'), g('hwo', '18', '§ 18 HwO'), g('estg', '18', '§ 18 EStG')],
  },
  {
    id: 'name',
    titel: 'Zulässigkeit des Namens',
    muster: /(darf|kann) ich .*(name|heißen|nennen)|name\w* .*(erlaubt|zulässig|geschützt)|firmenname/i,
    kriterien: [
      'Der Name darf nicht irreführen und keine Rechte Dritter verletzen, etwa Marken oder Namen.',
      'Den Zusatz „e. K.“ dürfen nur eingetragene Kaufleute führen.',
      'Im Geschäftsverkehr sind Vor- und Nachname anzugeben, solange keine eingetragene Firma besteht.',
    ],
    unterlagen: ['Namensentwurf', 'eigene Recherche im Markenregister und im Handelsregister'],
    stelle: 'IHK (Firmierungsberatung), bei Zweifeln Rechtsberatung',
    normen: [g('hgb', '19', '§ 19 HGB')],
  },
  {
    id: 'status',
    titel: 'Steuerlicher Status (etwa Kleingewerbe, Kleinunternehmerregelung)',
    muster: /kleingewerbe|kleinunternehmer|bin ich .*(umsatzsteuer|steuerpflichtig)|muss ich umsatzsteuer/i,
    kriterien: [
      '„Kleingewerbe“ ist kein Rechtsbegriff. Gemeint ist meist ein Gewerbe ohne kaufmännischen Umfang.',
      'Die Kleinunternehmerregelung hängt vom Umsatz im Vorjahr und im laufenden Jahr ab. Sie ist ein Wahlrecht.',
      'Ein Verzicht auf die Regelung bindet für mehrere Jahre.',
    ],
    unterlagen: ['Umsatzschätzung für das erste Jahr', 'Fragebogen zur steuerlichen Erfassung'],
    stelle: 'Finanzamt, Steuerberatung',
    normen: [g('ustg_1980', '19', '§ 19 UStG')],
  },
  {
    id: 'kaufmann',
    titel: 'Kaufmannseigenschaft und Handelsregister',
    muster: /kaufmann|kauffrau|handelsregister|\be\.\s?k\.?|muss ich .*eintragen/i,
    kriterien: [
      'Jeder Gewerbebetrieb ist ein Handelsgewerbe, es sei denn, er erfordert keinen kaufmännisch eingerichteten Geschäftsbetrieb.',
      'Entscheidend ist das Gesamtbild, etwa Umsatz, Zahl der Geschäftsvorfälle, Beschäftigte und Kreditverkehr.',
      'Kaufleute müssen sich ins Handelsregister eintragen lassen und Bücher führen. Für kleine Einzelkaufleute gibt es Ausnahmen von der Buchführung.',
    ],
    unterlagen: ['Planzahlen (Umsatz, Geschäftsvorfälle)', 'Beschreibung der Organisation'],
    stelle: 'IHK, Registergericht, Steuerberatung',
    normen: [g('hgb', '1', '§ 1 HGB'), g('hgb', '29', '§ 29 HGB'), g('hgb', '241a', '§ 241a HGB')],
  },
  {
    id: 'rechtsform',
    titel: 'Wahl der Rechtsform',
    muster: /(welche|beste|richtige|passende) .*rechtsform|rechtsform .*(für mich|richtig|wählen|besser)|(gmbh|ug|einzelunternehmen) oder (gmbh|ug|einzelunternehmen)|soll ich .*(gmbh|ug)/i,
    kriterien: [
      'Haftung, Mindestkapital, Gründungsaufwand und Buchführung unterscheiden die Rechtsformen (Übersicht im Tab „Vorbereitung“).',
      'Die steuerliche Wirkung lässt sich nur im Einzelfall berechnen.',
      'Dieser Assistent begleitet nur Einzelunternehmen.',
    ],
    unterlagen: ['Planzahlen', 'Haftungsrisiken der Tätigkeit', 'eigene Gewichtung der Kriterien'],
    stelle: 'Steuerberatung, bei GmbH, UG oder AG zusätzlich Notariat',
    normen: [g('gmbhg', '5', '§ 5 GmbHG'), g('gmbhg', '5a', '§ 5a GmbHG'), g('aktg', '7', '§ 7 AktG')],
  },
];

export function erkenneAusloeser(text: string): Ausloeser[] {
  return AUSLOESER.filter((a) => a.muster.test(text));
}

// A-25, A-06: Kriterien der Rechtsformen, ohne Ergebnis und ohne Gesamtpunktzahl.
export const RECHTSFORMEN = {
  kriterien: ['Haftung', 'Mindestkapital', 'Gründung', 'Buchführung', 'Besonderheiten'],
  formen: [
    { name: 'Einzelunternehmen', werte: ['persönlich und unbeschränkt, auch mit dem Privatvermögen', 'keins', 'Gewerbeanzeige', 'Einnahmenüberschussrechnung möglich, solange keine Kaufmannseigenschaft besteht', 'eine Person, Rahmen dieses Assistenten'] },
    { name: 'GmbH', werte: ['grundsätzlich beschränkt auf das Gesellschaftsvermögen', '25.000 € Stammkapital (§ 5 GmbHG)', 'Gesellschaftsvertrag beim Notariat, Eintragung ins Handelsregister', 'Bilanzierung', 'auch durch eine Person möglich (§ 1 GmbHG)'] },
    { name: 'UG (haftungsbeschränkt)', werte: ['grundsätzlich beschränkt auf das Gesellschaftsvermögen', 'ab 1 €, voll einzuzahlen (§ 5a GmbHG)', 'wie GmbH', 'Bilanzierung', 'ein Viertel des Jahresüberschusses in die Rücklage (§ 5a Abs. 3 GmbHG)'] },
    { name: 'AG', werte: ['grundsätzlich beschränkt auf das Gesellschaftsvermögen', '50.000 € Grundkapital (§ 7 AktG)', 'Satzung beim Notariat, Eintragung ins Handelsregister', 'Bilanzierung', 'Vorstand und Aufsichtsrat, dieser mit mindestens drei Mitgliedern (§ 95 AktG)'] },
  ],
  hinweis: 'Vor Haftungsbeschränkung schützt die Rechtsform nicht in jedem Fall, etwa vor der Eintragung (§ 11 Abs. 2 GmbHG). Die Wahl triffst du, idealerweise nach Rücksprache mit der Steuerberatung.',
};

// A-26: Probefragen der Hausbank. Die Antworten schreibt die Person selbst.
export const BANKFRAGEN = [
  { id: 'b1', frage: 'Wie hoch ist dein Kapitalbedarf, und wofür genau brauchst du das Geld?' },
  { id: 'b2', frage: 'Wie viel Eigenkapital bringst du ein, und woher stammt es?' },
  { id: 'b3', frage: 'Welche Sicherheiten kannst du anbieten?' },
  { id: 'b4', frage: 'Was qualifiziert dich fachlich und kaufmännisch für dieses Vorhaben?' },
  { id: 'b5', frage: 'Wer sind deine Kundinnen und Kunden, und wie gewinnst du sie?' },
  { id: 'b6', frage: 'Ab wann trägt sich der Betrieb, und wie tief sinkt dein Konto vorher?' },
  { id: 'b7', frage: 'Was tust du, wenn der Umsatz deutlich unter Plan bleibt?' },
  { id: 'b8', frage: 'Wovon lebst du in der Anlaufphase?' },
];

// A-21: nur Risikofelder, keine Produkte, keine Bedarfsaussage.
export const RISIKOFELDER = [
  'Haftung gegenüber Kundschaft und Dritten',
  'Schäden an Einrichtung, Ware und Werkzeug',
  'Betriebsunterbrechung',
  'Ausfall durch Krankheit oder Unfall der Inhaberin bzw. des Inhabers',
  'Warenverderb oder Diebstahl',
  'Rechtsstreitigkeiten',
  'Datenverlust und Angriffe auf IT',
];
export const RISIKO_FACHLEUTE = 'Ob und wie du dich absicherst, klärst du mit Fachleuten, etwa einer unabhängigen Versicherungsberatung, der Verbraucherzentrale oder deiner Kammer.';

// A-27: Kriterien für „selbst buchen oder Steuerberatung beauftragen“.
export const BUCHHALTUNG_KRITERIEN = [
  { key: 'kompetenz', titel: 'Kompetenz', frage: 'Was weißt du über Buchführung, Umsatzsteuer und Fristen?' },
  { key: 'zeit', titel: 'Zeit', frage: 'Wie viele Stunden im Monat willst und kannst du dafür aufwenden?' },
  { key: 'kosten', titel: 'Kosten', frage: 'Was kosten Software und eigene Zeit im Vergleich zu einem Angebot der Steuerberatung?' },
] as const;

// A-31: allgemeine Prüfpunkte vor Verträgen und die Schritte, die vorher liegen sollten.
export const VERTRAEGE = [
  {
    titel: 'Mietvertrag',
    vorher: ['Planungsrechnung mit Miete erstellt', 'Finanzierung geklärt', 'Nutzung baurechtlich zulässig'],
    punkte: ['Laufzeit, Kündigungsfristen und Verlängerung', 'Nebenkosten und Kaution', 'erlaubte Nutzung und Umbauten', 'Gewerbemietrecht kennt weniger Schutz als Wohnraummiete'],
  },
  {
    titel: 'Kreditvertrag',
    vorher: ['Planungsrechnung und Kapitalbedarf', 'Bankgespräch vorbereitet', 'Förderprogramme geprüft (Antrag oft vor Vertragsschluss)'],
    punkte: ['Gesamtkosten und effektiver Jahreszins', 'Laufzeit, tilgungsfreie Zeit und Rate', 'Sicherheiten und Bürgschaften', 'Sondertilgung und vorzeitige Rückzahlung'],
  },
  {
    titel: 'Versicherungsvertrag',
    vorher: ['Risikofelder mit Fachleuten besprochen', 'Beiträge in der Planung berücksichtigt'],
    punkte: ['Leistungsumfang und Ausschlüsse', 'Selbstbeteiligung', 'Laufzeit und Kündigung', 'Wartezeiten, etwa beim Krankentagegeld'],
  },
];

// A-39: vergleichbare Merkmale eines Geschäftskontos, ohne Anbieter.
export const KONTO_MERKMALE = [
  'Kontoführungsentgelt und Entgelte je Buchung',
  'Bargeldeinzahlung und -auszahlung',
  'Karten und Zahlungsarten für die Kundschaft',
  'Schnittstelle zur Buchhaltungssoftware',
  'Einlagensicherung',
  'Kreditlinie (Dispositionskredit): Sie ist ein Darlehen mit Zinsen.',
];

// A-12: Unterlagen für die Klärung mit der Handwerkskammer.
export const HANDWERK_UNTERLAGEN = ['Personalausweis', 'genaue Beschreibung der Tätigkeit', 'Meisterbrief oder anderer Befähigungsnachweis, falls vorhanden', 'Nachweise über Berufserfahrung, falls vorhanden'];

// A-05: Fristen aus dem Beginn der Tätigkeit.
export interface Frist {
  id: string;
  titel: string;
  datum: Date;
  vorher?: boolean; // muss vor dem Datum erledigt sein
  norm: Norm;
  schritt: string;
}

const plusTage = (d: Date, n: number) => new Date(d.getFullYear(), d.getMonth(), d.getDate() + n);
const plusMonate = (d: Date, n: number) => new Date(d.getFullYear(), d.getMonth() + n, d.getDate());

export function fristen(beginn: string, opt: { bezugAlg: boolean; kasseAngeschafft?: string }): Frist[] {
  const f: Frist[] = [];
  if (/^\d{4}-\d{2}-\d{2}$/.test(beginn)) {
    const b = new Date(`${beginn}T00:00:00`);
    if (opt.bezugAlg) f.push({ id: 'gz', titel: 'Antrag Gründungszuschuss (vor Aufnahme der Tätigkeit)', datum: b, vorher: true, norm: g('sgb_3', '324', '§ 324 Abs. 1 SGB III'), schritt: 'P-08' });
    f.push({ id: 'gew', titel: 'Gewerbeanzeige (mit Beginn)', datum: b, norm: g('gewo', '14', '§ 14 Abs. 1 GewO'), schritt: 'P-11' });
    f.push({ id: 'bg', titel: 'Meldung an die Berufsgenossenschaft', datum: plusTage(b, 7), norm: g('sgb_7', '192', '§ 192 Abs. 1 SGB VII'), schritt: 'P-15' });
    f.push({ id: 'fse', titel: 'Fragebogen zur steuerlichen Erfassung', datum: plusMonate(b, 1), norm: g('ao_1977', '138', '§ 138 Abs. 1b AO'), schritt: 'P-14' });
    f.push({ id: 'alv', titel: 'Antrag freiwillige Arbeitslosenversicherung', datum: plusMonate(b, 3), norm: g('sgb_3', '28a', '§ 28a SGB III'), schritt: 'P-10' });
  }
  if (opt.kasseAngeschafft && /^\d{4}-\d{2}-\d{2}$/.test(opt.kasseAngeschafft)) {
    f.push({ id: 'kasse', titel: 'Mitteilung des elektronischen Aufzeichnungssystems', datum: plusMonate(new Date(`${opt.kasseAngeschafft}T00:00:00`), 1), norm: g('ao_1977', '146a', '§ 146a Abs. 4 AO'), schritt: 'P-19' });
  }
  return f.sort((a, b) => a.datum.getTime() - b.datum.getTime());
}

export function tageBis(d: Date, heute = new Date()): number {
  const h = new Date(heute.getFullYear(), heute.getMonth(), heute.getDate());
  return Math.round((d.getTime() - h.getTime()) / 86400000);
}

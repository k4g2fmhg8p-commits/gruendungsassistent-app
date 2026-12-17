// Gepflegte Regelbasis (A-38): Jede Frist und Norm trägt Primärquelle und Stand.
// Grundlage ist der Referenzablauf der Masterarbeit (Tabellen 4–7, Schritte P-01 bis P-21).
// Die Regelbasis wird nicht automatisch aktualisiert. Vor Nutzung den Wortlaut prüfen.

export const REGELBASIS_STAND = '12/2026 (Referenzablauf der Masterarbeit, nicht laufend gepflegt)';

export interface Norm {
  label: string;
  url: string;
  abgerufen?: string; // A-38: Datum, an dem die Fundstelle zuletzt aufgerufen wurde
}

// Datum der letzten Prüfung der Fundstellen auf gesetze-im-internet.de (alle verlinkten Paragrafen).
export const NORMEN_ABGERUFEN = '17.12.2026';

export type Phase = 'Orientierung' | 'Planung und Finanzierung' | 'Formalisierung' | 'Start';
export const PHASEN: Phase[] = ['Orientierung', 'Planung und Finanzierung', 'Formalisierung', 'Start'];

export interface Schritt {
  id: string;
  phase: Phase;
  titel: string;
  stelle: string;
  frist?: string;
  normen: Norm[];
  zone: string;
  bedingung?: 'bezugAlg' | 'handwerk' | 'elektronischeKasse' | 'website';
  hinweis?: string;
}

export const g = (gesetz: string, para: string, label: string): Norm => ({
  label,
  url: `https://www.gesetze-im-internet.de/${gesetz}/__${para}.html`,
  abgerufen: NORMEN_ABGERUFEN,
});

export const SCHRITTE: Schritt[] = [
  { id: 'P-01', phase: 'Orientierung', titel: 'Geschäftsidee, Selbstcheck, Markt', stelle: 'Gründende; Gründungsberatung der Kammern', normen: [], zone: 'b · a' },
  {
    id: 'P-02', phase: 'Orientierung', titel: 'Erlaubnisprüfung: erlaubnispflichtiges Gewerbe, Handwerk, gewerblich oder freiberuflich',
    stelle: 'Gewerbeamt, HWK bzw. IHK, Finanzamt',
    normen: [g('hwo', '1', '§ 1 HwO'), g('hwo', '18', '§ 18 HwO'), g('gewo', '6', '§ 6 GewO'), g('estg', '18', '§ 18 EStG')],
    zone: 'a · c', hinweis: 'Die Einordnung des eigenen Vorhabens klärst du mit der zuständigen Stelle. Der Assistent nennt nur die Kriterien.',
  },
  {
    id: 'P-03', phase: 'Orientierung', titel: 'Rechtsform: Kriterien kennen, Wahl selbst treffen',
    stelle: 'Gründende; bei GmbH, UG oder AG Steuerberatung bzw. Notariat',
    normen: [g('hgb', '1', '§ 1 HGB'), g('gmbhg', '1', '§ 1 GmbHG'), g('gmbhg', '5a', '§ 5a GmbHG'), g('aktg', '2', '§ 2 AktG')],
    zone: 'a · b · c', hinweis: 'Der Assistent begleitet nur Einzelunternehmen. Kapitalgesellschaften erläutert er allgemein und verweist an Notariat und Steuerberatung.',
  },
  {
    id: 'P-04', phase: 'Orientierung', titel: 'Name und Geschäftsbezeichnung', stelle: 'Gründende',
    normen: [g('hgb', '19', '§ 19 Abs. 1 Nr. 1 HGB'), g('ddg', '5', '§ 5 Abs. 1 DDG')], zone: 'a · b · c',
    hinweis: 'Der Zusatz „e. K.“ ist eingetragenen Kaufleuten vorbehalten.',
  },
  { id: 'P-05', phase: 'Planung und Finanzierung', titel: 'Standort, Mietvertrag, baurechtliche Nutzung', stelle: 'Gründende, Vermietende, Bauaufsicht', normen: [], zone: 'b · c', hinweis: 'Vor Unterschrift: Finanzierung geklärt? Nutzung baurechtlich zulässig? Prüfpunkte für Miet-, Kredit- und Versicherungsverträge stehen im Tab „Vorbereitung“.' },
  { id: 'P-06', phase: 'Planung und Finanzierung', titel: 'Businessplan', stelle: 'Gründende; Adressaten Hausbank und fachkundige Stelle', normen: [], zone: 'a · b' },
  { id: 'P-07a', phase: 'Planung und Finanzierung', titel: 'Planungsrechnung: Annahmen der Umsatzschätzung', stelle: 'Gründende', normen: [], zone: 'b' },
  { id: 'P-07b', phase: 'Planung und Finanzierung', titel: 'Planungsrechnung: Kapitalbedarf, Rentabilität, Liquidität', stelle: 'Gründende, ggf. Steuerberatung', normen: [], zone: 'a' },
  {
    id: 'P-08', phase: 'Planung und Finanzierung', titel: 'Gründungszuschuss vor dem Start beantragen', stelle: 'Agentur für Arbeit; Förderbanken über die Hausbank',
    frist: 'Antrag vor dem leistungsbegründenden Ereignis', normen: [g('sgb_3', '93', '§ 93 SGB III'), g('sgb_3', '324', '§ 324 Abs. 1 SGB III')],
    zone: 'a · b · c', bedingung: 'bezugAlg',
    hinweis: 'Bei Bezug von Arbeitslosengeld: Antrag stellen, bevor die Gewerbeanzeige abgegeben wird.',
  },
  { id: 'P-09', phase: 'Planung und Finanzierung', titel: 'Bankgespräch', stelle: 'Hausbank', normen: [g('gewo', '34k', '§ 34k Abs. 1 GewO')], zone: 'a · b · c', hinweis: 'Der Assistent bereitet das Gespräch vor, vermittelt aber keine Darlehen. Probefragen, Risiken mit Maßnahmen und Prüfpunkte vor einem Kreditvertrag stehen im Tab „Vorbereitung“.' },
  {
    id: 'P-10', phase: 'Formalisierung', titel: 'Krankenversicherung, Rentenversicherung, freiwillige Arbeitslosenversicherung',
    stelle: 'Krankenkasse bzw. Versicherer, Deutsche Rentenversicherung, Agentur für Arbeit',
    frist: 'Freiwillige Arbeitslosenversicherung: Antrag binnen drei Monaten nach Aufnahme der Tätigkeit',
    normen: [g('vvg_2008', '193', '§ 193 Abs. 3 VVG'), g('sgb_6', '2', '§ 2 Satz 1 Nr. 8 und 9 SGB VI'), g('sgb_3', '28a', '§ 28a SGB III')], zone: 'a · b · c',
  },
  {
    id: 'P-11', phase: 'Formalisierung', titel: 'Gewerbeanzeige', stelle: 'Gewerbeamt, meist über das Landesportal', frist: 'Mit Beginn des Gewerbes',
    normen: [g('gewo', '14', '§ 14 Abs. 1 und 8 GewO')], zone: 'a · c',
    hinweis: 'Allgemein gilt: Nach § 138 Abs. 1 Satz 1 AO unterrichtet die Gemeinde das Finanzamt über die Eröffnung. Den Fragebogen zur steuerlichen Erfassung (§ 138 Abs. 1b AO) und die Meldung an die Berufsgenossenschaft ersetzt das nicht.',
  },
  {
    id: 'P-12', phase: 'Formalisierung', titel: 'Handwerk: Eintragung in die Handwerksrolle bzw. Anzeige', stelle: 'Handwerkskammer',
    frist: 'Anzeige zulassungsfreier oder handwerksähnlicher Gewerbe unverzüglich', normen: [g('hwo', '7', '§ 7 Abs. 1a HwO'), g('hwo', '18', '§ 18 Abs. 1 HwO')],
    zone: 'a · c', bedingung: 'handwerk', hinweis: 'Zwei Wege: Zulassungspflichtige Handwerke (Anlage A HwO) werden in die Handwerksrolle eingetragen (§ 7 HwO). Zulassungsfreie und handwerksähnliche Gewerbe (Anlage B) zeigst du der Handwerkskammer unverzüglich an (§ 18 HwO). Welcher Weg gilt, klärst du mit der Handwerkskammer. Unterlagen stellt die App im Tab „Formulare“ zusammen.',
  },
  { id: 'P-13', phase: 'Formalisierung', titel: 'Zugehörigkeit zu IHK bzw. HWK, Beiträge einplanen', stelle: 'IHK, HWK', normen: [g('ihkg', '2', '§ 2 Abs. 1 IHKG'), g('hwo', '90', '§ 90 Abs. 2 HwO')], zone: 'a' },
  {
    id: 'P-14', phase: 'Formalisierung', titel: 'Fragebogen zur steuerlichen Erfassung (ELSTER)', stelle: 'Finanzamt',
    frist: 'Binnen eines Monats nach Eröffnung des Betriebs', normen: [g('ao_1977', '138', '§ 138 Abs. 1, 1b und 4 AO'), g('ustg_1980', '19', '§ 19 Abs. 1 und 3 UStG')],
    zone: 'a · c', hinweis: 'Wahlfelder (Kleinunternehmerregelung, Gewinnermittlungsart) füllst du selbst, am besten nach Rücksprache mit der Steuerberatung.',
  },
  { id: 'P-15', phase: 'Formalisierung', titel: 'Meldung an die Berufsgenossenschaft', stelle: 'Berufsgenossenschaft', frist: 'Binnen einer Woche nach Eröffnung', normen: [g('sgb_7', '192', '§ 192 Abs. 1 SGB VII')], zone: 'a' },
  { id: 'P-16', phase: 'Formalisierung', titel: 'Betriebliche Versicherungen', stelle: 'Versicherer, Versicherungsberatung', normen: [g('gewo', '34d', '§ 34d GewO')], zone: 'b · c', hinweis: 'Der Assistent nennt Risikofelder, keine Produkte. Prüfpunkte vor einem Versicherungsvertrag stehen im Tab „Vorbereitung“.' },
  { id: 'P-17', phase: 'Formalisierung', titel: 'Geschäftskonto (optional)', stelle: 'Bank', normen: [], zone: 'c', hinweis: 'Eine Kreditlinie ist ein Darlehen. Vergleichbare Merkmale stehen im Tab „Vorbereitung“.' },
  {
    id: 'P-19', phase: 'Start', titel: 'Buchhaltung bzw. Steuerberatung; Mitteilung eines elektronischen Aufzeichnungssystems',
    stelle: 'Steuerberatung, Finanzamt', normen: [g('stberg', '6', '§ 6 Abs. 1 Nr. 1 StBerG'), g('ao_1977', '146a', '§ 146a Abs. 1, 2 und 4 AO')], zone: 'a · b · c',
  },
  {
    id: 'P-20', phase: 'Start', titel: 'Website mit Impressum und Datenschutzerklärung', stelle: 'Gründende', normen: [g('ddg', '5', '§ 5 Abs. 1 DDG')],
    zone: 'a · c', bedingung: 'website', hinweis: 'Freischaltung erst nach der Gewerbeanzeige vorsehen.',
  },
  { id: 'P-21', phase: 'Start', titel: 'Handelsregister (e. K.) bei kaufmännischem Umfang', stelle: 'Registergericht', normen: [g('hgb', '1', '§ 1 Abs. 2 HGB'), g('hgb', '29', '§ 29 HGB')], zone: 'a · c', hinweis: 'Ob ein kaufmännischer Umfang vorliegt, hängt vom Gesamtbild ab und wird nicht vom Assistenten festgestellt.' },
];

export interface WahlfeldInfo {
  key: 'rechtsform' | 'kleinunternehmer' | 'gewinnermittlung' | 'krankenversicherung';
  label: string;
  optionen: string[];
  erlaeuterung: string;
  normen: Norm[];
  stelle: string;
}

// Wahlfelder mit Rechtsfolge (A-03): allgemeine Erläuterung, keine Empfehlung.
export const WAHLFELDER: WahlfeldInfo[] = [
  {
    key: 'rechtsform', label: 'Rechtsform', optionen: ['Einzelunternehmen', 'andere (außerhalb dieses Assistenten)'],
    erlaeuterung: 'Ein Einzelunternehmen gründet eine Person ohne Mindestkapital und haftet mit dem Privatvermögen. GmbH und UG können ebenfalls von einer Person gegründet werden. Sie brauchen einen Gesellschaftsvertrag beim Notariat und Stammkapital. Die AG braucht 50.000 € Grundkapital. Dieser Assistent begleitet nur Einzelunternehmen.',
    normen: [g('gmbhg', '5', '§ 5 GmbHG'), g('gmbhg', '5a', '§ 5a GmbHG'), g('aktg', '7', '§ 7 AktG')], stelle: 'Steuerberatung, Notariat',
  },
  {
    key: 'kleinunternehmer', label: 'Kleinunternehmerregelung', optionen: ['in Anspruch nehmen', 'darauf verzichten'],
    erlaeuterung: 'Wer die Regelung nutzt, weist keine Umsatzsteuer aus und kann keine Vorsteuer abziehen. Maßgeblich sind Umsatzgrenzen im Vorjahr und im laufenden Jahr. Ein Verzicht bindet für mehrere Jahre.',
    normen: [g('ustg_1980', '19', '§ 19 UStG')], stelle: 'Finanzamt, Steuerberatung',
  },
  {
    key: 'gewinnermittlung', label: 'Gewinnermittlungsart', optionen: ['Einnahmenüberschussrechnung', 'Bilanzierung'],
    erlaeuterung: 'Nicht buchführungspflichtige Gewerbetreibende können den Gewinn als Überschuss der Einnahmen über die Ausgaben ermitteln. Kaufleute sind grundsätzlich zur Buchführung verpflichtet, für kleine Einzelkaufleute gibt es Ausnahmen.',
    normen: [g('estg', '4', '§ 4 Abs. 3 EStG'), g('hgb', '238', '§ 238 HGB'), g('hgb', '241a', '§ 241a HGB')], stelle: 'Steuerberatung',
  },
  {
    key: 'krankenversicherung', label: 'Krankenversicherung', optionen: ['gesetzlich (freiwillig)', 'privat'],
    erlaeuterung: 'Wer im Inland wohnt, muss krankenversichert sein. Die Wahl hat langfristige Folgen für Beiträge und Rückkehrmöglichkeiten.',
    normen: [g('vvg_2008', '193', '§ 193 Abs. 3 VVG')], stelle: 'Krankenkasse, Versicherungsberatung',
  },
];

export const GLIEDERUNG: { kapitel: string; leitfragen: string[] }[] = [
  { kapitel: 'Gründungsperson', leitfragen: ['Welche Ausbildung und Erfahrung bringst du mit?', 'Was fehlt dir noch, und wie gleichst du es aus?'] },
  { kapitel: 'Geschäftsidee und Angebot', leitfragen: ['Was bietest du an, und welches Problem löst es?', 'Was unterscheidet dein Angebot von dem, was es schon gibt?'] },
  { kapitel: 'Markt und Wettbewerb', leitfragen: ['Wer kauft bei dir, und warum?', 'Wer bietet Ähnliches an, und zu welchem Preis?', 'Welche Belege hast du für die Nachfrage?'] },
  { kapitel: 'Marketing und Vertrieb', leitfragen: ['Wie erfahren Kundinnen und Kunden von dir?', 'Wie legst du deine Preise fest?'] },
  { kapitel: 'Standort und Organisation', leitfragen: ['Wo arbeitest du, und was kostet der Standort?', 'Wie viele Stunden pro Woche arbeitest du im Betrieb?'] },
  { kapitel: 'Rechtsform und Formalien', leitfragen: ['Welche Rechtsform hast du gewählt, und warum?', 'Welche Anmeldungen und Erlaubnisse brauchst du?'] },
  { kapitel: 'Chancen und Risiken', leitfragen: ['Was kann schiefgehen, und was tust du dann?', 'Welche Risikofelder klärst du mit Fachleuten?'] },
  { kapitel: 'Finanzplanung', leitfragen: ['Wie viel Kapital brauchst du, und woher kommt es?', 'Ab wann trägt sich der Betrieb?', 'Wie groß ist dein Puffer?'] },
  { kapitel: 'Zusammenfassung', leitfragen: ['Entsteht zuletzt aus den bestätigten Abschnitten.'] },
];

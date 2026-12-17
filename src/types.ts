// Datenmodell des Gründungsassistenten.
// Jede Planannahme trägt Herkunft und Prüfstatus (A-18), damit sichtbar bleibt,
// was die Gründenden selbst festgelegt haben und was noch ungeprüft ist.

export type Status = 'geprüft' | 'ungeprüft';
export type Herkunft = 'Eingabe' | 'KI-Vorschlag, bestätigt' | 'KI-Vorschlag, geändert';

export interface Meta {
  id: string;
  status: Status;
  herkunft: Herkunft;
  begruendung?: string;
  quelle?: string;
  gegenargument?: string;
  unguenstigerWert?: string;
  geaendertAm: string;
}

export interface Umsatzposition extends Meta {
  name: string;
  menge: number; // je Monat (Durchschnitt)
  preis: number; // netto je Einheit
  wareneinsatzProzent: number; // Anteil am Preis
}

export interface Kostenposition extends Meta {
  name: string;
  betragMonat: number;
}

export interface Investition extends Meta {
  name: string;
  betrag: number;
  nutzungsdauerJahre: number;
}

export interface Einmalkosten extends Meta {
  name: string;
  betrag: number;
}

export type FinanzierungsArt = 'Eigenmittel' | 'Darlehen' | 'Zuschuss';

export interface Finanzierung extends Meta {
  art: FinanzierungsArt;
  name: string;
  betrag: number; // Eigenmittel/Darlehen: Summe; Zuschuss: Betrag je Monat
  monate?: number; // Zuschuss: Anzahl Monate
  zinsProzent?: number; // Darlehen: Jahreszins
  laufzeitMonate?: number; // Darlehen
  tilgungsfreiMonate?: number; // Darlehen
}

export interface Einzelwert extends Meta {
  betrag: number;
}

export interface Saison extends Meta {
  faktoren: number[]; // 12 Werte, Januar bis Dezember, 1 = Durchschnitt
}

// Szenario: Die Gründenden legen die Abweichungen selbst fest (A-24).
export interface Szenario extends Meta {
  mengeProzent: number; // 100 = wie Plan
  preisProzent: number;
  kostenProzent: number;
  ohneZuschuss: boolean;
}

export type SzenarioName = 'wahrscheinlich' | 'ungünstig' | 'günstig';

export interface Plan {
  startMonat: string; // YYYY-MM
  umsatz: Umsatzposition[];
  kosten: Kostenposition[];
  investitionen: Investition[];
  einmalkosten: Einmalkosten[];
  finanzierung: Finanzierung[];
  entnahme?: Einzelwert;
  puffer?: Einzelwert;
  tragbarerVerlust?: Einzelwert & { nichtAngegeben?: boolean }; // A-19
  saison?: Saison;
  szenarien: { ungünstig?: Szenario; günstig?: Szenario };
}

export interface Stammdaten {
  name: string;
  geschaeftsbezeichnung: string;
  anschriftBetrieb: string;
  anschriftWohnung: string;
  email: string;
  beginn: string; // YYYY-MM-DD
  taetigkeit: string; // vom Gründenden bestätigter Unternehmenszweck (A-07)
  taetigkeitBestaetigt: boolean;
  bezugAlg: boolean; // A-11
  handwerk: boolean; // A-12
  elektronischeKasse: boolean; // A-13
  website: boolean; // A-14
  ustIdNr: string; // A-14, Impressum § 5 Abs. 1 Nr. 6 DDG (falls vorhanden)
}

// Wahlfelder mit Rechtsfolge bleiben leer, bis die Gründenden sie füllen (A-03).
export interface Wahlfelder {
  rechtsform: string;
  kleinunternehmer: string;
  gewinnermittlung: string;
  krankenversicherung: string;
}

export type AbschnittStatus = 'leer' | 'Entwurf' | 'bestätigt';

// A-41: Herkunft jedes Satzes eines Abschnittsentwurfs.
export type SatzHerkunft = 'Antwort' | 'Regelbasis' | 'Rechnung' | 'ungeprüft';
export interface Satz {
  text: string;
  herkunft: SatzHerkunft;
  beleg: string; // worauf der Satz zurückgeht
}

export interface Abschnitt {
  kapitel: string;
  text: string;
  status: AbschnittStatus;
  ungepruefteAnnahmen: string[];
  bestaetigtAm?: string;
  saetze?: Satz[]; // fehlt, wenn die Person den Text selbst geschrieben oder geändert hat
}

// A-01, A-15, A-16: Rückfragen der KI mit fester Kennzeichnung je Perspektive.
export type Perspektive = 'hausbank' | 'fachkundige_stelle' | 'kundschaft';
export interface Rueckfrage {
  id: string;
  toolUseId: string;
  perspektive: Perspektive;
  frage: string;
  bezug?: string;
  schritt: string; // Leitfaden-Schritt, in dem sie gestellt wurde
  zeit: string;
}

// A-23: Rückmeldung zu einer Begründung, mit Grundlage und Kennzeichnung.
export interface Rueckmeldung {
  id: string;
  toolUseId: string;
  art: 'Erklärung' | 'Anregung';
  zu: string;
  grundlage: string;
  mitBeleg: string[];
  ohneBeleg: string[];
  zeit: string;
}

// A-25: Gewichtungsraster ohne Gesamtpunktzahl.
export interface Raster {
  kriterien: { name: string; gewicht: number }[]; // Gewicht 1–5, von der Person
  optionen: string[];
  notizen: Record<string, string>; // "kriterium|option" -> Notiz der Person
}

// A-27: selbst buchen oder Steuerberatung.
export interface Buchhaltung {
  kompetenz: string;
  zeit: string;
  kosten: string;
  entscheidung: '' | 'selbst buchen' | 'Steuerberatung beauftragen' | 'gemischt';
  begruendung: string;
  entschiedenAm?: string;
}

// A-13: Angaben für die Mitteilung nach § 146a Abs. 4 AO.
export interface Kasse {
  tseArt: string;
  systemArt: string;
  anzahl: string;
  seriennummer: string;
  anschaffung: string; // JJJJ-MM-TT
  ausserbetrieb: string;
}

export interface Vorbereitung {
  bankAntworten: Record<string, string>; // A-26
  stelleAntworten: Record<string, string>; // A-15
  kundenAntworten: Record<string, string>; // A-16
  risiken: Record<string, string>; // A-21, A-26: Risikofeld -> Maßnahme der Person
  standort: Raster;
  name: Raster;
  buchhaltung: Buchhaltung;
  kasse: Kasse;
}

// A-37: Protokoll jeder Übermittlung an den Modellanbieter.
export interface Weitergabe {
  zeit: string;
  empfaenger: string;
  modell: string;
  anfragen: number;
  eingabeToken: number;
  rechtsgrundlage: string;
}

// Vorschläge der KI warten auf eine Entscheidung der Gründenden (A-17, A-22, A-36).
export type VorschlagArt =
  | 'umsatzposition'
  | 'kosten'
  | 'investition'
  | 'einmalkosten'
  | 'finanzierung'
  | 'entnahme'
  | 'puffer'
  | 'tragbarer_verlust'
  | 'saison'
  | 'szenario'
  | 'stammdaten'
  | 'abschnitt';


export type VorschlagEntscheidung = 'offen' | 'übernommen' | 'geändert' | 'verworfen';

export interface Vorschlag {
  id: string; // V-1, V-2 …
  toolUseId: string;
  art: VorschlagArt;
  daten: Record<string, unknown>;
  begruendung?: string;
  gegenargument?: string;
  unguenstigerWert?: string;
  quelle?: string;
  entscheidung: VorschlagEntscheidung;
  entschiedenAm?: string;
  gemeldet: boolean; // Entscheidung schon an die KI zurückgemeldet?
}

export type Intensitaet = 'knapp' | 'normal' | 'gründlich';

export interface Einstellungen {
  apiKey: string;
  modell: string;
  effort: 'low' | 'medium' | 'high' | 'xhigh' | 'max';
  intensitaet: Intensitaet; // A-20
  denkwegZeigen: boolean;
  vorlesen: boolean; // Antworten automatisch vorlesen
}

export interface Protokolleintrag {
  zeit: string;
  text: string;
}

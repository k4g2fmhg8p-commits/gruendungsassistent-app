// Zustand der App, gespeichert nur im Browser (localStorage).
import type { BetaMessageParam } from '@anthropic-ai/sdk/resources/beta/messages/messages';
import { GLIEDERUNG } from './regelbasis';
import type {
  Abschnitt,
  Einstellungen,
  Plan,
  Protokolleintrag,
  Raster,
  Rueckfrage,
  Rueckmeldung,
  Satz,
  Stammdaten,
  Status,
  Vorbereitung,
  Vorschlag,
  Wahlfelder,
  Weitergabe,
} from './types';

export interface AppState {
  version: 1;
  verlauf: BetaMessageParam[]; // API-Verlauf, Inhalte unverändert (auch Denkblöcke)
  vorschlaege: Vorschlag[];
  plan: Plan;
  stammdaten: Stammdaten;
  wahlfelder: Wahlfelder;
  abschnitte: Abschnitt[];
  erledigt: Record<string, boolean>; // Wegweiser-Schritte
  bestaetigtFormular: Record<string, string>; // A-36: bestätigte rechtserhebliche Werte (Feld -> Wert)
  protokoll: Protokolleintrag[]; // Prüfprotokoll für das Übergabepaket (A-29)
  nutzung: { input: number; output: number; cacheRead: number; anfragen: number };
  offeneMeldungen: string[]; // Änderungen der Gründenden, die die KI noch nicht kennt
  leitfaden: { aktuell: string; erledigt: string[] }; // geführter Ablauf (Zeitstrahl)
  rueckfragen: Rueckfrage[]; // A-01, A-15, A-16
  rueckmeldungen: Rueckmeldung[]; // A-23
  vorbereitung: Vorbereitung;
  planGeaendertAm?: string; // A-10: letzte Änderung an der Planungsrechnung
  einwilligung?: string; // A-37: Zeitpunkt der Einwilligung in die Übermittlung
  weitergaben: Weitergabe[]; // A-37
}

const leeresRaster = (kriterien: string[]): Raster => ({ kriterien: kriterien.map((name) => ({ name, gewicht: 0 })), optionen: [], notizen: {} });

export const leereVorbereitung = (): Vorbereitung => ({
  bankAntworten: {},
  stelleAntworten: {},
  kundenAntworten: {},
  risiken: {},
  standort: leeresRaster(['Erreichbarkeit für Kundschaft', 'Miete und Nebenkosten', 'Laufkundschaft', 'Fläche und Ausstattung', 'Wettbewerb in der Nähe']),
  name: leeresRaster(['Verständlichkeit', 'Unterscheidbarkeit', 'Freie Domain', 'Keine fremden Marken- oder Namensrechte (selbst recherchiert)']),
  buchhaltung: { kompetenz: '', zeit: '', kosten: '', entscheidung: '', begruendung: '' },
  kasse: { tseArt: '', systemArt: '', anzahl: '', seriennummer: '', anschaffung: '', ausserbetrieb: '' },
});

const STATE_KEY = 'gruendungsassistent.state.v1';
const SETTINGS_KEY = 'gruendungsassistent.settings.v1';

export const leererPlan = (): Plan => {
  const d = new Date();
  return {
    startMonat: `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`,
    umsatz: [],
    kosten: [],
    investitionen: [],
    einmalkosten: [],
    finanzierung: [],
    szenarien: {},
  };
};

export const leererZustand = (): AppState => ({
  version: 1,
  verlauf: [],
  vorschlaege: [],
  plan: leererPlan(),
  stammdaten: {
    name: '',
    geschaeftsbezeichnung: '',
    anschriftBetrieb: '',
    anschriftWohnung: '',
    email: '',
    beginn: '',
    taetigkeit: '',
    taetigkeitBestaetigt: false,
    bezugAlg: false,
    handwerk: false,
    elektronischeKasse: false,
    website: false,
    ustIdNr: '',
  },
  wahlfelder: { rechtsform: '', kleinunternehmer: '', gewinnermittlung: '', krankenversicherung: '' },
  abschnitte: GLIEDERUNG.map((k) => ({ kapitel: k.kapitel, text: '', status: 'leer', ungepruefteAnnahmen: [] })),
  erledigt: {},
  bestaetigtFormular: {},
  protokoll: [],
  nutzung: { input: 0, output: 0, cacheRead: 0, anfragen: 0 },
  offeneMeldungen: [],
  leitfaden: { aktuell: 'idee', erledigt: [] },
  rueckfragen: [],
  rueckmeldungen: [],
  vorbereitung: leereVorbereitung(),
  weitergaben: [],
});

export const standardEinstellungen = (): Einstellungen => ({
  apiKey: '',
  modell: 'claude-opus-5-5',
  effort: 'medium',
  intensitaet: 'normal',
  denkwegZeigen: true,
  vorlesen: false,
});

function lesen<T>(key: string): T | null {
  try {
    const raw = localStorage.getItem(key);
    return raw ? (JSON.parse(raw) as T) : null;
  } catch {
    return null;
  }
}

function schreiben(key: string, wert: unknown) {
  try {
    localStorage.setItem(key, JSON.stringify(wert));
  } catch {
    /* Speicher voll oder gesperrt: App läuft ohne Speicherung weiter */
  }
}

export function ladeZustand(): AppState {
  const s = lesen<AppState>(STATE_KEY);
  if (!s || s.version !== 1) return leererZustand();
  return ergaenze(s);
}

// Ältere Stände um neue Felder ergänzen.
export function ergaenze(s: AppState): AppState {
  const l = leererZustand();
  return { ...l, ...s, stammdaten: { ...l.stammdaten, ...s.stammdaten }, vorbereitung: { ...l.vorbereitung, ...(s.vorbereitung ?? {}) } };
}

export const speichereZustand = (s: AppState) => schreiben(STATE_KEY, s);
export const ladeEinstellungen = (): Einstellungen => ({ ...standardEinstellungen(), ...(lesen<Einstellungen>(SETTINGS_KEY) ?? {}) });
export const speichereEinstellungen = (e: Einstellungen) => schreiben(SETTINGS_KEY, e);

export const jetzt = () => new Date().toISOString();
let zaehler = 0;
export const neueId = (praefix: string) => `${praefix}-${Date.now().toString(36)}${(zaehler++).toString(36)}`;

export function protokolliere(s: AppState, text: string): AppState {
  return { ...s, protokoll: [...s.protokoll, { zeit: jetzt(), text }] };
}

// Übernimmt einen Vorschlag (ggf. mit den von den Gründenden geänderten Daten) in den Plan.
export function wendeVorschlagAn(s: AppState, v: Vorschlag, daten: Record<string, unknown>, geaendert: boolean, status: Status): AppState {
  const meta = {
    status,
    herkunft: geaendert ? ('KI-Vorschlag, geändert' as const) : ('KI-Vorschlag, bestätigt' as const),
    begruendung: (daten.begruendung as string) ?? v.begruendung,
    quelle: (daten.quelle as string) ?? v.quelle,
    gegenargument: v.gegenargument,
    unguenstigerWert: v.unguenstigerWert,
    geaendertAm: jetzt(),
  };
  const n = (k: string) => Number(daten[k] ?? 0);
  const t = (k: string) => String(daten[k] ?? '');
  const ersetzt = daten.ersetzt_id as string | undefined;
  const plan = { ...s.plan };
  const upsert = <T extends { id: string }>(liste: T[], obj: T): T[] =>
    ersetzt && liste.some((x) => x.id === ersetzt) ? liste.map((x) => (x.id === ersetzt ? { ...obj, id: ersetzt } : x)) : [...liste, obj];

  switch (v.art) {
    case 'umsatzposition':
      plan.umsatz = upsert(plan.umsatz, { id: neueId('U'), ...meta, name: t('name'), menge: n('menge'), preis: n('preis'), wareneinsatzProzent: n('wareneinsatz_prozent') });
      break;
    case 'kosten':
      plan.kosten = upsert(plan.kosten, { id: neueId('K'), ...meta, name: t('name'), betragMonat: n('betrag') });
      break;
    case 'investition':
      plan.investitionen = upsert(plan.investitionen, { id: neueId('I'), ...meta, name: t('name'), betrag: n('betrag'), nutzungsdauerJahre: n('nutzungsdauer_jahre') });
      break;
    case 'einmalkosten':
      plan.einmalkosten = upsert(plan.einmalkosten, { id: neueId('E'), ...meta, name: t('name'), betrag: n('betrag') });
      break;
    case 'finanzierung':
      plan.finanzierung = upsert(plan.finanzierung, {
        id: neueId('F'),
        ...meta,
        art: t('finanzierungsart') as 'Eigenmittel' | 'Darlehen' | 'Zuschuss',
        name: t('name'),
        betrag: n('betrag'),
        monate: daten.monate != null ? n('monate') : undefined,
        zinsProzent: daten.zins_prozent != null ? n('zins_prozent') : undefined,
        laufzeitMonate: daten.laufzeit_monate != null ? n('laufzeit_monate') : undefined,
        tilgungsfreiMonate: daten.tilgungsfrei_monate != null ? n('tilgungsfrei_monate') : undefined,
      });
      break;
    case 'entnahme':
      plan.entnahme = { id: 'entnahme', ...meta, betrag: n('betrag') };
      break;
    case 'puffer':
      plan.puffer = { id: 'puffer', ...meta, betrag: n('betrag') };
      break;
    case 'tragbarer_verlust':
      plan.tragbarerVerlust = { id: 'verlust', ...meta, betrag: n('betrag'), nichtAngegeben: daten.nicht_angegeben === true };
      break;
    case 'saison':
      plan.saison = { id: 'saison', ...meta, faktoren: (daten.faktoren as number[]).map(Number) };
      break;
    case 'szenario': {
      const name = t('szenario') as 'ungünstig' | 'günstig';
      plan.szenarien = {
        ...plan.szenarien,
        [name]: {
          id: `szenario-${name}`,
          ...meta,
          mengeProzent: n('menge_prozent') || 100,
          preisProzent: n('preis_prozent') || 100,
          kostenProzent: n('kosten_prozent') || 100,
          ohneZuschuss: daten.ohne_zuschuss === true,
        },
      };
      break;
    }
    case 'stammdaten': {
      const feld = t('feld') as keyof Stammdaten;
      const wert = t('wert');
      const sd = { ...s.stammdaten } as Record<string, unknown>;
      sd[feld] = ['bezugAlg', 'handwerk', 'elektronischeKasse', 'website'].includes(feld) ? /^(ja|true)$/i.test(wert) : wert;
      if (feld === 'taetigkeit') sd.taetigkeitBestaetigt = true; // Übernahme durch die Person = Bestätigung
      return { ...s, stammdaten: sd as unknown as Stammdaten };
    }
    case 'abschnitt': {
      const kapitel = t('kapitel');
      const saetze = geaendert ? undefined : (daten.saetze as Satz[] | undefined);
      const text = saetze ? saetzeText(saetze) : t('text') || saetzeText((daten.saetze as Satz[]) ?? []);
      const ungeprueft = [
        ...((daten.ungepruefte_annahmen as string[]) ?? []),
        ...(saetze ?? []).filter((x) => x.herkunft === 'ungeprüft').map((x) => `${x.text} (Herkunft: ${x.beleg})`),
      ];
      const abschnitte = s.abschnitte.map((a) =>
        a.kapitel === kapitel ? { ...a, text, saetze, status: 'bestätigt' as const, bestaetigtAm: jetzt(), ungepruefteAnnahmen: [...new Set(ungeprueft)] } : a,
      );
      return { ...s, abschnitte };
    }
  }
  return { ...s, plan, planGeaendertAm: jetzt() };
}

// Direkte Änderungen der Gründenden an einer Annahme (Status umschalten oder löschen).
export function aendereAnnahme(s: AppState, id: string, aktion: 'status' | 'loeschen'): AppState {
  const p = { ...s.plan };
  const umschalten = <T extends { id: string; status: Status }>(x: T): T =>
    x.id === id ? { ...x, status: x.status === 'geprüft' ? 'ungeprüft' : 'geprüft', geaendertAm: jetzt() } : x;
  const listen = ['umsatz', 'kosten', 'investitionen', 'einmalkosten', 'finanzierung'] as const;
  let name = id;
  for (const l of listen) {
    const liste = p[l] as { id: string; status: Status; name: string }[];
    const treffer = liste.find((x) => x.id === id);
    if (treffer) name = treffer.name;
    (p as Record<string, unknown>)[l] = aktion === 'loeschen' ? liste.filter((x) => x.id !== id) : liste.map(umschalten);
  }
  const einzeln = ['entnahme', 'puffer', 'tragbarerVerlust', 'saison'] as const;
  for (const k of einzeln) {
    const w = p[k];
    if (w && w.id === id) (p as Record<string, unknown>)[k] = aktion === 'loeschen' ? undefined : umschalten(w);
  }
  for (const n of ['ungünstig', 'günstig'] as const) {
    const w = p.szenarien[n];
    if (w && w.id === id) p.szenarien = { ...p.szenarien, [n]: aktion === 'loeschen' ? undefined : umschalten(w) };
  }
  const text = aktion === 'loeschen' ? `Annahme ${name} (${id}) von der Person gelöscht.` : `Status der Annahme ${name} (${id}) von der Person umgeschaltet.`;
  return protokolliere({ ...s, plan: p, planGeaendertAm: jetzt(), offeneMeldungen: [...s.offeneMeldungen, text] }, text);
}

export const saetzeText = (saetze: Satz[]) => saetze.map((x) => (x.herkunft === 'ungeprüft' ? `${x.text} [ungeprüft]` : x.text)).join(' ');

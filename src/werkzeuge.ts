// Werkzeuge, mit denen die KI Vorschläge macht und den Stand liest.
// Vorschläge ändern nichts direkt: Sie erscheinen als Karte und warten auf
// die Entscheidung der Gründenden (A-17, A-22, A-36).

import type { BetaTool } from '@anthropic-ai/sdk/resources/beta/messages/messages';
import { LEITFADEN } from './leitfaden';
import { GLIEDERUNG } from './regelbasis';
import type { VorschlagArt } from './types';

export const STAMMDATEN_FELDER = [
  'name',
  'geschaeftsbezeichnung',
  'anschriftBetrieb',
  'anschriftWohnung',
  'email',
  'beginn',
  'taetigkeit',
  'bezugAlg',
  'handwerk',
  'elektronischeKasse',
  'website',
] as const;

const PLAN_ARTEN = [
  'umsatzposition',
  'kosten',
  'investition',
  'einmalkosten',
  'finanzierung',
  'entnahme',
  'puffer',
  'tragbarer_verlust',
  'saison',
  'szenario',
] as const;

export const WERKZEUGE: BetaTool[] = [
  {
    name: 'stand_abrufen',
    description:
      'Liest den aktuellen Stand aus der App: Stammdaten, Planannahmen mit Status, Ergebnisse der Rechenwerke je Szenario, Hinweise auf fehlende Posten, Stand der Businessplan-Abschnitte, offene Vorschläge und die Regelbasis mit Normen und Fristen. Nutze es, bevor du über Zahlen, Fristen oder Normen sprichst.',
    input_schema: {
      type: 'object',
      properties: {
        bereiche: {
          type: 'array',
          items: { type: 'string', enum: ['stammdaten', 'annahmen', 'rechnung', 'hinweise', 'businessplan', 'vorschlaege', 'regelbasis'] },
          description: 'Welche Bereiche geladen werden. Leer oder weggelassen: alle außer regelbasis.',
        },
      },
      additionalProperties: false,
    },
  },
  {
    name: 'schritt_wechseln',
    description:
      'Bewegt den Zeitstrahl des geführten Ablaufs. Rufe es auf, wenn die Person einem Wechsel zugestimmt hat oder selbst zu einem anderen Schritt springen will. abgeschlossen: id des Schritts, der fertig ist (weglassen, wenn er offen bleibt). naechster: id des Schritts, mit dem es weitergeht.',
    input_schema: {
      type: 'object',
      properties: {
        abgeschlossen: { type: 'string', enum: LEITFADEN.map((s) => s.id) },
        naechster: { type: 'string', enum: LEITFADEN.map((s) => s.id) },
      },
      required: ['naechster'],
      additionalProperties: false,
    },
  },
  {
    name: 'planwert_vorschlagen',
    description:
      'Schlägt einen Wert für die Planungsrechnung vor. Er erscheint den Gründenden als Karte zum Übernehmen, Ändern oder Verwerfen und gilt erst danach. Nur Werte vorschlagen, die die Person genannt hat. Bei Umsatz- und Kostenannahmen immer gegenargument und unguenstiger_wert angeben. Pflichtfelder je art: umsatzposition: name, menge (je Monat), preis (netto), wareneinsatz_prozent. kosten: name, betrag (je Monat). investition: name, betrag, nutzungsdauer_jahre. einmalkosten: name, betrag. finanzierung: finanzierungsart, name, betrag (bei Zuschuss je Monat) und bei Zuschuss monate, bei Darlehen laufzeit_monate und zins_prozent. entnahme: betrag (je Monat). puffer: betrag. tragbarer_verlust: betrag oder nicht_angegeben. saison: faktoren (12 Werte Jan–Dez, 1 = Durchschnitt). szenario: szenario, menge_prozent, preis_prozent, kosten_prozent, ohne_zuschuss – nur mit Werten, die die Person selbst festgelegt hat. Um einen bestehenden Wert zu ändern, ersetzt_id angeben.',
    input_schema: {
      type: 'object',
      properties: {
        art: { type: 'string', enum: [...PLAN_ARTEN] },
        name: { type: 'string' },
        menge: { type: 'number' },
        preis: { type: 'number' },
        wareneinsatz_prozent: { type: 'number' },
        betrag: { type: 'number' },
        nutzungsdauer_jahre: { type: 'number' },
        finanzierungsart: { type: 'string', enum: ['Eigenmittel', 'Darlehen', 'Zuschuss'] },
        monate: { type: 'integer' },
        zins_prozent: { type: 'number' },
        laufzeit_monate: { type: 'integer' },
        tilgungsfrei_monate: { type: 'integer' },
        faktoren: { type: 'array', items: { type: 'number' } },
        szenario: { type: 'string', enum: ['ungünstig', 'günstig'] },
        menge_prozent: { type: 'number' },
        preis_prozent: { type: 'number' },
        kosten_prozent: { type: 'number' },
        ohne_zuschuss: { type: 'boolean' },
        nicht_angegeben: { type: 'boolean' },
        begruendung: { type: 'string', description: 'Begründung der Person, in ihren Worten.' },
        quelle: { type: 'string', description: 'Woher der Wert stammt, z. B. „Angebot Vermieter“, „eigene Schätzung“.' },
        gegenargument: { type: 'string', description: 'Advocatus Diaboli: Was spricht gegen den Wert?' },
        unguenstiger_wert: { type: 'string', description: 'Ein ungünstigerer Wert zum Vergleich, z. B. „70 statt 87 Stück“.' },
        ersetzt_id: { type: 'string', description: 'ID eines bestehenden Werts, der geändert werden soll.' },
      },
      required: ['art'],
      additionalProperties: false,
    },
    eager_input_streaming: true,
  },
  {
    name: 'angabe_vorschlagen',
    description:
      'Schlägt eine Stammdaten-Angabe für Gewerbeanzeige und Fragebogen zur steuerlichen Erfassung vor. Die Person bestätigt sie in der App. Wahlfelder mit Rechtsfolge (Rechtsform, Kleinunternehmerregelung, Gewinnermittlungsart, Krankenversicherung) sind hier bewusst nicht vorgesehen. beginn im Format JJJJ-MM-TT. bezugAlg, handwerk, elektronischeKasse, website als "ja" oder "nein". taetigkeit wörtlich so, wie die Person den Unternehmenszweck formuliert und bestätigt hat.',
    input_schema: {
      type: 'object',
      properties: {
        feld: { type: 'string', enum: [...STAMMDATEN_FELDER] },
        wert: { type: 'string' },
      },
      required: ['feld', 'wert'],
      additionalProperties: false,
    },
  },
  {
    name: 'abschnitt_entwerfen',
    description:
      'Legt einen Entwurf für ein Kapitel des Businessplans vor. Der Text beruht ausschließlich auf Antworten der Person, der Regelbasis und Rechenwerten der App. Ungeprüfte Annahmen im Text mit [ungeprüft] markieren und zusätzlich in ungepruefte_annahmen aufzählen. Die Person prüft, ändert oder bestätigt den Entwurf in der App. Die Zusammenfassung erst entwerfen, wenn die übrigen Abschnitte bestätigt sind.',
    input_schema: {
      type: 'object',
      properties: {
        kapitel: { type: 'string', enum: GLIEDERUNG.map((k) => k.kapitel) },
        text: { type: 'string' },
        ungepruefte_annahmen: { type: 'array', items: { type: 'string' } },
      },
      required: ['kapitel', 'text', 'ungepruefte_annahmen'],
      additionalProperties: false,
    },
    eager_input_streaming: true,
  },
];

type Roh = Record<string, unknown>;
const num = (x: unknown) => typeof x === 'number' && Number.isFinite(x);
const str = (x: unknown) => typeof x === 'string' && x.trim().length > 0;

// Prüft eine Werkzeugeingabe. Gibt eine Fehlermeldung zurück oder null.
// Wichtig beim Streaming: Abgeschnittene Eingaben dürfen nicht stillschweigend durchgehen.
export function pruefeEingabe(name: string, input: Roh): string | null {
  if (!input || typeof input !== 'object') return 'Eingabe fehlt oder ist kein Objekt.';
  if (name === 'stand_abrufen') return null;
  if (name === 'schritt_wechseln') {
    const ids = LEITFADEN.map((s) => s.id);
    if (!ids.includes(input.naechster as string)) return 'Unbekannter Schritt in naechster.';
    if (input.abgeschlossen != null && !ids.includes(input.abgeschlossen as string)) return 'Unbekannter Schritt in abgeschlossen.';
    return null;
  }
  if (name === 'angabe_vorschlagen') {
    if (!STAMMDATEN_FELDER.includes(input.feld as (typeof STAMMDATEN_FELDER)[number])) return 'Unbekanntes Feld.';
    if (typeof input.wert !== 'string') return 'wert fehlt.';
    if (input.feld === 'beginn' && !/^\d{4}-\d{2}-\d{2}$/.test(input.wert)) return 'beginn muss JJJJ-MM-TT sein.';
    return null;
  }
  if (name === 'abschnitt_entwerfen') {
    if (!GLIEDERUNG.some((k) => k.kapitel === input.kapitel)) return 'Unbekanntes Kapitel.';
    if (!str(input.text)) return 'text fehlt.';
    if (!Array.isArray(input.ungepruefte_annahmen)) return 'ungepruefte_annahmen fehlt (leere Liste, wenn keine).';
    return null;
  }
  if (name === 'planwert_vorschlagen') {
    const a = input.art as VorschlagArt;
    const fehlt = (felder: string[], pruef: (x: unknown) => boolean) => felder.filter((f) => !pruef(input[f]));
    let f: string[] = [];
    switch (a) {
      case 'umsatzposition':
        f = [...fehlt(['name'], str), ...fehlt(['menge', 'preis', 'wareneinsatz_prozent'], num)];
        break;
      case 'kosten':
      case 'investition':
      case 'einmalkosten':
        f = [...fehlt(['name'], str), ...fehlt(['betrag'], num)];
        if (a === 'investition') f.push(...fehlt(['nutzungsdauer_jahre'], num));
        break;
      case 'finanzierung':
        f = [...fehlt(['name', 'finanzierungsart'], str), ...fehlt(['betrag'], num)];
        if (input.finanzierungsart === 'Zuschuss') f.push(...fehlt(['monate'], num));
        break;
      case 'entnahme':
      case 'puffer':
        f = fehlt(['betrag'], num);
        break;
      case 'tragbarer_verlust':
        if (!num(input.betrag) && input.nicht_angegeben !== true) f = ['betrag oder nicht_angegeben'];
        break;
      case 'saison':
        if (!Array.isArray(input.faktoren) || input.faktoren.length !== 12 || !input.faktoren.every(num)) f = ['faktoren (12 Zahlen)'];
        break;
      case 'szenario':
        f = [...fehlt(['szenario'], str), ...fehlt(['menge_prozent', 'preis_prozent', 'kosten_prozent'], num)];
        break;
      default:
        return 'Unbekannte art.';
    }
    return f.length ? `Es fehlen oder sind ungültig: ${f.join(', ')}.` : null;
  }
  return `Unbekanntes Werkzeug ${name}.`;
}

export function vorschlagArt(name: string, input: Roh): VorschlagArt {
  if (name === 'angabe_vorschlagen') return 'stammdaten';
  if (name === 'abschnitt_entwerfen') return 'abschnitt';
  return input.art as VorschlagArt;
}

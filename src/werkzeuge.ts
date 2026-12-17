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

export const HERKUENFTE = ['Antwort', 'Regelbasis', 'Rechnung', 'ungeprüft'] as const;
export const PERSPEKTIVEN = ['hausbank', 'fachkundige_stelle', 'kundschaft'] as const;

// A-23, A-32: Formulierungen, die nach einem Urteil über die Idee oder den Einzelfall klingen.
export const URTEIL_MUSTER = /(gute|tolle|schlechte|starke|schwache|überzeugende|vielversprechende) (geschäfts)?idee|wird (sicher|bestimmt|wahrscheinlich )?(scheitern|funktionieren|erfolgreich)|(nicht )?erfolgversprechend|(ist|wirkt) (nicht )?tragfähig|in deinem fall (gilt|bist|brauchst|musst|ist)|du bist (also |damit )?(kein |ein |eine )?(kaufmann|kauffrau|kleingewerbe|kleinunternehmer|freiberufler|handwerker)|du brauchst (also |damit )?keine (erlaubnis|genehmigung|eintragung)|für dich (ist|wäre) (die )?(gmbh|ug|einzelunternehmen|kleinunternehmerregelung) (richtig|besser|am besten)/i;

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
      'Liest den aktuellen Stand aus der App: Stammdaten, Planannahmen mit Status, Ergebnisse der Rechenwerke je Szenario, Hinweise auf fehlende Posten, Stand der Businessplan-Abschnitte, offene Vorschläge, Vorbereitung (Bankfragen, Risiken, Buchhaltung, Fristen nach Datum) und die Regelbasis mit Normen und Fristen. Nutze es, bevor du über Zahlen, Fristen oder Normen sprichst.',
    input_schema: {
      type: 'object',
      properties: {
        bereiche: {
          type: 'array',
          items: { type: 'string', enum: ['stammdaten', 'annahmen', 'rechnung', 'hinweise', 'businessplan', 'vorschlaege', 'vorbereitung', 'regelbasis'] },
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
      'Schlägt einen Wert für die Planungsrechnung vor. Er erscheint den Gründenden als Karte zum Übernehmen, Ändern oder Verwerfen und gilt erst danach. Nur Werte vorschlagen, die die Person genannt hat. Bei umsatzposition und kosten sind gegenargument und unguenstiger_wert Pflicht, bei umsatzposition zusätzlich rueckfrage_bank (eine Rückfrage aus Sicht der Hausbank zu genau dieser Annahme). Fehlt die Begründung der Person, begruendung weglassen: Die App lässt die Annahme dann nur als „ungeprüft“ übernehmen. Pflichtfelder je art: umsatzposition: name, menge (je Monat), preis (netto), wareneinsatz_prozent. kosten: name, betrag (je Monat). investition: name, betrag, nutzungsdauer_jahre. einmalkosten: name, betrag. finanzierung: finanzierungsart, name, betrag (bei Zuschuss je Monat) und bei Zuschuss monate, bei Darlehen laufzeit_monate und zins_prozent. entnahme: betrag (je Monat). puffer: betrag. tragbarer_verlust: betrag oder nicht_angegeben. saison: faktoren (12 Werte Jan–Dez, 1 = Durchschnitt). szenario: szenario, menge_prozent, preis_prozent, kosten_prozent, ohne_zuschuss – nur mit Werten, die die Person selbst festgelegt hat. Um einen bestehenden Wert zu ändern, ersetzt_id angeben.',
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
        rueckfrage_bank: { type: 'string', description: 'Rückfrage aus Sicht der Hausbank zu dieser Umsatzannahme.' },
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
      'Legt einen Entwurf für ein Kapitel des Businessplans vor, Satz für Satz mit Herkunft. herkunft je Satz: „Antwort“ (beleg: welche Antwort der Person, sinngemäß), „Regelbasis“ (beleg: Schritt-ID oder Norm), „Rechnung“ (beleg: welcher Rechenwert der App) oder „ungeprüft“ (beleg: woher die Aussage stammt, z. B. „Schätzung der Person ohne Beleg“). Eigene Aussagen ohne eine dieser Grundlagen sind nicht erlaubt. Die Person prüft, ändert oder bestätigt den Entwurf. Die Zusammenfassung erst entwerfen, wenn die übrigen Abschnitte bestätigt sind.',
    input_schema: {
      type: 'object',
      properties: {
        kapitel: { type: 'string', enum: GLIEDERUNG.map((k) => k.kapitel) },
        saetze: {
          type: 'array',
          items: {
            type: 'object',
            properties: {
              text: { type: 'string' },
              herkunft: { type: 'string', enum: [...HERKUENFTE] },
              beleg: { type: 'string' },
            },
            required: ['text', 'herkunft', 'beleg'],
            additionalProperties: false,
          },
        },
        ungepruefte_annahmen: { type: 'array', items: { type: 'string' }, description: 'Weitere ungeprüfte Annahmen, auf denen der Abschnitt beruht.' },
      },
      required: ['kapitel', 'saetze'],
      additionalProperties: false,
    },
    eager_input_streaming: true,
  },
  {
    name: 'rueckfrage_stellen',
    description:
      'Stellt eine Rückfrage aus einer festen Perspektive. Die App zeigt sie mit fester Kennzeichnung: hausbank (Kreditentscheidung), fachkundige_stelle (Tragfähigkeit, Lebenshaltung, Anlaufphase; ersetzt nicht die Stellungnahme), kundschaft (Nutzen, Preis, Kaufanlass, Erreichbarkeit; Denkanstoß ohne Marktbeleg). Erfinde keine Antworten der Kundschaft. Die Person antwortet im Dialog.',
    input_schema: {
      type: 'object',
      properties: {
        perspektive: { type: 'string', enum: [...PERSPEKTIVEN] },
        frage: { type: 'string' },
        bezug: { type: 'string', description: 'Annahme oder Thema, auf das sich die Frage bezieht.' },
      },
      required: ['perspektive', 'frage'],
      additionalProperties: false,
    },
  },
  {
    name: 'rueckmeldung_geben',
    description:
      'Gibt eine Rückmeldung zu einer Begründung der Person: Was ist nachvollziehbar belegt, was noch ohne Beleg? art: „Erklärung“ (allgemeine Information) oder „Anregung“ (Denkanstoß). grundlage: worauf die Rückmeldung beruht (z. B. „Angaben der Person zu Menge und Preis“, „Regelbasis P-14“). Kein Urteil über die Idee oder ihre Erfolgsaussicht.',
    input_schema: {
      type: 'object',
      properties: {
        art: { type: 'string', enum: ['Erklärung', 'Anregung'] },
        zu: { type: 'string', description: 'Welche Begründung oder Annahme.' },
        grundlage: { type: 'string' },
        mit_beleg: { type: 'array', items: { type: 'string' } },
        ohne_beleg: { type: 'array', items: { type: 'string' } },
      },
      required: ['art', 'zu', 'grundlage', 'mit_beleg', 'ohne_beleg'],
      additionalProperties: false,
    },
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
    if (!Array.isArray(input.saetze) || input.saetze.length === 0) return 'saetze fehlt.';
    for (const [i, x] of (input.saetze as Roh[]).entries()) {
      if (!x || !str(x.text)) return `Satz ${i + 1}: text fehlt.`;
      if (!HERKUENFTE.includes(x.herkunft as (typeof HERKUENFTE)[number])) return `Satz ${i + 1}: herkunft muss Antwort, Regelbasis, Rechnung oder ungeprüft sein.`;
      if (!str(x.beleg)) return `Satz ${i + 1}: beleg fehlt.`;
    }
    if (input.ungepruefte_annahmen != null && !Array.isArray(input.ungepruefte_annahmen)) return 'ungepruefte_annahmen muss eine Liste sein.';
    return null;
  }
  if (name === 'rueckfrage_stellen') {
    if (!PERSPEKTIVEN.includes(input.perspektive as (typeof PERSPEKTIVEN)[number])) return 'Unbekannte perspektive.';
    if (!str(input.frage)) return 'frage fehlt.';
    return null;
  }
  if (name === 'rueckmeldung_geben') {
    if (input.art !== 'Erklärung' && input.art !== 'Anregung') return 'art muss Erklärung oder Anregung sein.';
    const f = [...(['zu', 'grundlage'] as const).filter((k) => !str(input[k]))];
    if (!Array.isArray(input.mit_beleg)) f.push('mit_beleg' as never);
    if (!Array.isArray(input.ohne_beleg)) f.push('ohne_beleg' as never);
    if (f.length) return `Es fehlen: ${f.join(', ')}.`;
    const alles = [input.zu, input.grundlage, ...(input.mit_beleg as string[]), ...(input.ohne_beleg as string[])].join(' ');
    if (URTEIL_MUSTER.test(alles)) return 'Die Rückmeldung enthält ein Urteil über die Idee oder den Einzelfall. Benenne nur, was belegt ist und was nicht.';
    return null;
  }
  if (name === 'planwert_vorschlagen') {
    const a = input.art as VorschlagArt;
    const fehlt = (felder: string[], pruef: (x: unknown) => boolean) => felder.filter((f) => !pruef(input[f]));
    let f: string[] = [];
    switch (a) {
      case 'umsatzposition':
        // A-01, A-17: Gegenargument, ungünstigerer Wert und Rückfrage aus Bankensicht sind Pflicht.
        f = [...fehlt(['name', 'gegenargument', 'unguenstiger_wert', 'rueckfrage_bank'], str), ...fehlt(['menge', 'preis', 'wareneinsatz_prozent'], num)];
        break;
      case 'kosten':
      case 'investition':
      case 'einmalkosten':
        f = [...fehlt(['name'], str), ...fehlt(['betrag'], num)];
        if (a === 'investition') f.push(...fehlt(['nutzungsdauer_jahre'], num));
        if (a === 'kosten') f.push(...fehlt(['gegenargument', 'unguenstiger_wert'], str));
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

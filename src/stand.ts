// Baut den Stand, den die KI über `stand_abrufen` liest, und die Statusmeldungen.
import { annahmenListe, hinweise, rechne } from './rechnung';
import { GLIEDERUNG, REGELBASIS_STAND, SCHRITTE, WAHLFELDER } from './regelbasis';
import type { AppState } from './store';
import type { Perspektive, SzenarioName, Vorschlag } from './types';
import { leitSchritt } from './leitfaden';
import { BANKFRAGEN, BUCHHALTUNG_KRITERIEN, RISIKOFELDER, erkenneAusloeser, fristen, tageBis } from './vorbereitung';
import { moeglicheFallbewertung, unbekannteNormen } from './pruefung';

const SZENARIEN: SzenarioName[] = ['wahrscheinlich', 'ungünstig', 'günstig'];

export function standFuerKI(s: AppState, bereiche?: string[]): string {
  const alle = !bereiche || bereiche.length === 0;
  const will = (b: string) => (alle ? b !== 'regelbasis' : bereiche!.includes(b));
  const out: Record<string, unknown> = {};

  if (will('stammdaten')) {
    out.stammdaten = s.stammdaten;
    out.wahlfelder = Object.fromEntries(
      Object.entries(s.wahlfelder).map(([k, v]) => [k, v || 'leer – wird nur von der Person gefüllt']),
    );
  }
  if (will('annahmen')) {
    const liste = annahmenListe(s.plan);
    out.annahmen = liste;
    out.anteilUngeprueft = liste.length ? `${Math.round((liste.filter((a) => a.status === 'ungeprüft').length / liste.length) * 100)} %` : 'keine Annahmen';
    out.startMonat = s.plan.startMonat;
  }
  if (will('rechnung')) {
    out.rechnung = Object.fromEntries(
      SZENARIEN.map((n) => {
        const e = rechne(s.plan, n);
        if (!e) return [n, 'nicht festgelegt – die Person legt die Abweichungen selbst fest'];
        return [
          n,
          {
            kapitalbedarf: e.kapitalbedarf,
            finanzierung: e.finanzierung,
            anfangsbestand: e.anfangsbestand,
            jahr1: e.jahr,
            tiefpunkt: e.tiefpunkt,
            monateImMinus: e.monateImMinus,
            endbestand: e.endbestand,
            tragfaehigAbProzentDerGeplantenMenge: e.tragfaehigkeitProzent,
            monate: e.monate.map((m) => ({ monat: m.monat, umsatz: m.umsatz, ergebnis: m.ergebnis, saldo: m.saldo, kontostand: m.kontostand })),
          },
        ];
      }),
    );
    out.rechenregeln =
      'Netto ohne Umsatzsteuer, ohne Ertragsteuern. Saisonfaktoren auf Mittel 1 normiert. Einmalkosten im ersten Monat. Abschreibung linear, für das Konto wieder hinzugerechnet. Darlehen: gleichbleibende Tilgung nach tilgungsfreier Zeit.';
  }
  if (will('hinweise')) out.hinweise = hinweise(s.plan, rechne(s.plan));
  if (will('businessplan')) {
    out.businessplan = s.abschnitte.map((a) => ({
      kapitel: a.kapitel,
      status: a.status,
      leitfragen: GLIEDERUNG.find((g) => g.kapitel === a.kapitel)?.leitfragen,
      text: a.text || undefined,
      ungepruefteAnnahmen: a.ungepruefteAnnahmen,
    }));
  }
  if (will('vorschlaege')) {
    out.offeneVorschlaege = s.vorschlaege.filter((v) => v.entscheidung === 'offen').map((v) => ({ id: v.id, art: v.art, daten: v.daten }));
  }
  if (will('vorbereitung')) {
    const v = s.vorbereitung;
    out.vorbereitung = {
      bankfragen: BANKFRAGEN.map((b) => ({ frage: b.frage, antwortDerPerson: v.bankAntworten[b.id] || 'offen' })),
      risiken: RISIKOFELDER.map((r) => ({ risikofeld: r, massnahmeDerPerson: v.risiken[r] || 'offen' })),
      buchhaltung: { ...Object.fromEntries(BUCHHALTUNG_KRITERIEN.map((k) => [k.titel, v.buchhaltung[k.key] || 'offen'])), entscheidung: v.buchhaltung.entscheidung || 'offen', begruendung: v.buchhaltung.begruendung },
      rueckfragenBisher: s.rueckfragen.map((r) => ({ perspektive: r.perspektive, frage: r.frage, schritt: r.schritt })),
    };
    out.fristen = fristen(s.stammdaten.beginn, { bezugAlg: s.stammdaten.bezugAlg, kasseAngeschafft: s.stammdaten.elektronischeKasse ? v.kasse.anschaffung : '' }).map((f) => ({
      titel: f.titel,
      datum: f.datum.toLocaleDateString('de-DE'),
      norm: f.norm.label,
      erledigt: Boolean(s.erledigt[f.schritt]),
    }));
  }
  if (will('regelbasis')) {
    out.regelbasis = {
      stand: REGELBASIS_STAND,
      schritte: SCHRITTE.map((x) => ({ id: x.id, phase: x.phase, titel: x.titel, stelle: x.stelle, frist: x.frist, normen: x.normen.map((n) => n.label), hinweis: x.hinweis, nurWenn: x.bedingung })),
      wahlfelder: WAHLFELDER.map((w) => ({ feld: w.label, erlaeuterung: w.erlaeuterung, normen: w.normen.map((n) => n.label), stelle: w.stelle })),
      erledigteSchritte: Object.keys(s.erledigt).filter((k) => s.erledigt[k]),
    };
  }
  return JSON.stringify(out);
}

export function vorschlagMeldung(v: Vorschlag, daten?: Record<string, unknown>): string {
  switch (v.entscheidung) {
    case 'übernommen':
      return `${v.id} (${v.art}) übernommen.`;
    case 'geändert':
      return `${v.id} (${v.art}) geändert übernommen: ${JSON.stringify(daten ?? v.daten)}`;
    case 'verworfen':
      return `${v.id} (${v.art}) verworfen.`;
    default:
      return '';
  }
}

const RELEVANT: Record<string, Perspektive[]> = {
  markt: ['hausbank', 'kundschaft'],
  kosten: ['hausbank'],
  finanzen: ['hausbank', 'fachkundige_stelle'],
  plan: ['hausbank', 'fachkundige_stelle'],
  foerderung: ['fachkundige_stelle'],
};
export const PERSPEKTIVE_NAME: Record<Perspektive, string> = { hausbank: 'Hausbank', fachkundige_stelle: 'fachkundige Stelle', kundschaft: 'Kundschaft' };

// A-10: Stände, die auf älteren Zahlen oder Abschnitten beruhen.
export function veralteteStaende(s: AppState): string[] {
  const out: string[] = [];
  const fp = s.abschnitte.find((a) => a.kapitel === 'Finanzplanung');
  if (fp?.status === 'bestätigt' && fp.bestaetigtAm && s.planGeaendertAm && s.planGeaendertAm > fp.bestaetigtAm)
    out.push('Das Kapitel „Finanzplanung“ wurde vor der letzten Änderung der Planungsrechnung bestätigt. Die Zahlen im Text sind womöglich veraltet.');
  const zf = s.abschnitte.find((a) => a.kapitel === 'Zusammenfassung');
  if (zf?.status === 'bestätigt' && zf.bestaetigtAm) {
    const neuer = s.abschnitte.filter((a) => a.kapitel !== 'Zusammenfassung' && a.bestaetigtAm && a.bestaetigtAm > zf.bestaetigtAm!).map((a) => a.kapitel);
    if (neuer.length) out.push(`Die Zusammenfassung ist älter als die Abschnitte ${neuer.join(', ')}.`);
    if (s.planGeaendertAm && s.planGeaendertAm > zf.bestaetigtAm) out.push('Die Zusammenfassung ist älter als die letzte Änderung der Planungsrechnung.');
  }
  const e = rechne(s.plan);
  const pruef = (feld: string, wert: number | undefined, label: string) => {
    const b = s.bestaetigtFormular[feld];
    if (b && wert !== undefined && b !== String(Math.round(wert))) out.push(`${label} im Fragebogen wurde mit ${b} € bestätigt, die Rechnung ergibt jetzt ${Math.round(wert)} €.`);
  };
  pruef('umsatzJahr1', e?.jahr.umsatz, 'Der Umsatz');
  pruef('gewinnJahr1', e?.jahr.ergebnis, 'Der Gewinn');
  return out;
}

// A-05: Fristen, die in den nächsten 14 Tagen ablaufen oder überschritten sind und deren Schritt offen ist.
export function naheFristen(s: AppState, heute = new Date()) {
  return fristen(s.stammdaten.beginn, { bezugAlg: s.stammdaten.bezugAlg, kasseAngeschafft: s.stammdaten.elektronischeKasse ? s.vorbereitung.kasse.anschaffung : '' })
    .filter((f) => !s.erledigt[f.schritt])
    .map((f) => ({ ...f, tage: tageBis(f.datum, heute) }))
    .filter((f) => f.tage <= 14);
}

// Zusätzliche Zeilen der Statusmeldung, die die App selbst ermittelt.
export function statusZusatz(s: AppState, nachricht: string): string[] {
  const z: string[] = [];
  for (const a of erkenneAusloeser(nachricht))
    z.push(`Auslöser „${a.titel}“ erkannt. Die App zeigt der Person Kriterien, Unterlagen und die Stelle (${a.stelle}). Antworte allgemein, ohne Feststellung für ihren Fall.`);
  // Alle Antworten der KI seit der letzten Nachricht der Person (eine Runde kann mehrere enthalten).
  const runde: string[] = [];
  for (let i = s.verlauf.length - 1; i >= 0; i--) {
    const m = s.verlauf[i];
    const bl = typeof m.content === 'string' ? [{ type: 'text', text: m.content }] : (m.content ?? []);
    if (m.role === 'user' && bl.some((x) => x.type === 'text')) break;
    if (m.role === 'assistant') runde.unshift(...bl.filter((x) => x.type === 'text').map((x) => (x as { text: string }).text));
  }
  if (runde.length) {
    const t = runde.join('\n');
    const fall = moeglicheFallbewertung(t);
    if (fall) z.push(`Prüfhinweis der App: Deine letzte Antwort enthielt „${fall}“. Das kann als Bewertung des Einzelfalls verstanden werden. Stelle es bitte allgemein richtig.`);
    const normen = unbekannteNormen(t);
    if (normen.length) z.push(`Prüfhinweis der App: ${normen.join(', ')} steht nicht in der Regelbasis. Die Person sieht einen Hinweis, die Fundstelle selbst zu prüfen.`);
  }
  const rel = RELEVANT[s.leitfaden.aktuell];
  if (rel) {
    const gestellt = new Set(s.rueckfragen.filter((r) => r.schritt === s.leitfaden.aktuell).map((r) => r.perspektive));
    const fehlt = rel.filter((p) => !gestellt.has(p));
    if (fehlt.length) z.push(`In Schritt ${leitSchritt(s.leitfaden.aktuell).nr} gab es noch keine Rückfrage aus Sicht: ${fehlt.map((p) => PERSPEKTIVE_NAME[p]).join(', ')}. Stelle sie mit rueckfrage_stellen, sofern die Person Rückfragen nicht begrenzt hat.`);
  }
  for (const f of naheFristen(s)) z.push(`Frist: ${f.titel} ${f.tage < 0 ? `seit ${-f.tage} Tagen überschritten` : `in ${f.tage} Tagen`} (${f.datum.toLocaleDateString('de-DE')}, ${f.norm.label}). Weise die Person darauf hin.`);
  for (const v of veralteteStaende(s)) z.push(`Veralteter Stand: ${v}`);
  return z;
}

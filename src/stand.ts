// Baut den Stand, den die KI über `stand_abrufen` liest, und die Statusmeldungen.
import { annahmenListe, hinweise, rechne } from './rechnung';
import { GLIEDERUNG, REGELBASIS_STAND, SCHRITTE, WAHLFELDER } from './regelbasis';
import type { AppState } from './store';
import type { SzenarioName, Vorschlag } from './types';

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

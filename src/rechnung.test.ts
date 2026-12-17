import { describe, expect, it } from 'vitest';
import { beispielZustand } from './beispiel';
import { hinweise, normierteSaison, rechne } from './rechnung';
import { leererPlan } from './store';

describe('Rechenwerke', () => {
  it('liefert gleiche Ergebnisse für gleiche Eingaben', () => {
    const p = beispielZustand().plan;
    expect(rechne(p)).toEqual(rechne(p));
  });

  it('Saisonfaktoren ändern den Jahresumsatz nicht', () => {
    const p = beispielZustand().plan;
    const mit = rechne(p)!;
    const ohne = rechne({ ...p, saison: undefined })!;
    expect(mit.jahr.umsatz).toBeCloseTo(ohne.jahr.umsatz, 0);
    expect(normierteSaison([2, 2, 2, 2, 2, 2, 2, 2, 2, 2, 2, 2])).toEqual(Array(12).fill(1));
  });

  it('rechnet ein kleines Beispiel nachvollziehbar', () => {
    const m = { status: 'ungeprüft' as const, herkunft: 'Eingabe' as const, geaendertAm: '' };
    const p = {
      ...leererPlan(),
      startMonat: '2027-01',
      umsatz: [{ ...m, id: 'u', name: 'A', menge: 100, preis: 10, wareneinsatzProzent: 40 }],
      kosten: [{ ...m, id: 'k', name: 'Miete', betragMonat: 200 }],
      investitionen: [{ ...m, id: 'i', name: 'Maschine', betrag: 1200, nutzungsdauerJahre: 1 }],
      einmalkosten: [{ ...m, id: 'e', name: 'Gründung', betrag: 300 }],
      finanzierung: [
        { ...m, id: 'f', art: 'Eigenmittel' as const, name: 'Erspartes', betrag: 2000 },
        { ...m, id: 'z', art: 'Zuschuss' as const, name: 'Zuschuss', betrag: 100, monate: 2 },
      ],
      entnahme: { ...m, id: 'entnahme', betrag: 300 },
    };
    const e = rechne(p)!;
    // Monat 1: Umsatz 1000, Ware 400, Rohertrag 600, Miete 200, AfA 100, Einmal 300 -> Ergebnis 0
    expect(e.monate[0].ergebnis).toBe(0);
    // Konto: 2000 - 1200 = 800; Saldo M1 = 0 + 100 - 300 + 100 = -100 -> 700
    expect(e.anfangsbestand).toBe(800);
    expect(e.monate[0].kontostand).toBe(700);
    // ab Monat 3 ohne Zuschuss: Saldo = 300 + 100 - 300 = 100
    expect(e.monate[2].saldo).toBe(100);
    // Tragfähigkeit: (200 + 300) / 600 = 83 %
    expect(e.tragfaehigkeitProzent).toBe(83);
  });

  it('rechnet kein Szenario, das die Person nicht festgelegt hat', () => {
    expect(rechne(beispielZustand().plan, 'ungünstig')).toBeNull();
  });

  it('meldet fehlende Posten', () => {
    const h = hinweise(leererPlan(), null);
    expect(h.some((x) => x.includes('Privatentnahme'))).toBe(true);
    expect(h.some((x) => x.includes('Puffer'))).toBe(true);
  });
});

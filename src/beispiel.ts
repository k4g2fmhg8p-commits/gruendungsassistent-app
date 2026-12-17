// Fiktives Beispiel zum Ausprobieren der Rechenwerke ohne API-Schlüssel.
// Alle Werte sind erfunden und stammen aus keinem echten Gründungsfall.
import { leererZustand, type AppState } from './store';
import type { Meta } from './types';

const m = (id: string): Meta => ({
  id,
  status: 'ungeprüft',
  herkunft: 'Eingabe',
  quelle: 'Beispiel (fiktiv)',
  geaendertAm: new Date().toISOString(),
});

export function beispielZustand(): AppState {
  const s = leererZustand();
  const jahr = new Date().getFullYear() + 1;
  s.plan = {
    startMonat: `${jahr}-03`,
    umsatz: [
      { ...m('U-bsp1'), name: 'Reparaturen', menge: 70, preis: 45, wareneinsatzProzent: 20, begruendung: 'Ca. 3–4 Reparaturen je Öffnungstag' },
      { ...m('U-bsp2'), name: 'Gebrauchträder', menge: 3, preis: 450, wareneinsatzProzent: 60 },
      { ...m('U-bsp3'), name: 'Zubehör', menge: 40, preis: 12, wareneinsatzProzent: 55 },
    ],
    kosten: [
      { ...m('K-bsp1'), name: 'Miete Werkstatt', betragMonat: 650, status: 'geprüft', quelle: 'Mietangebot (fiktiv)' },
      { ...m('K-bsp2'), name: 'Betriebliche Versicherung', betragMonat: 45 },
      { ...m('K-bsp3'), name: 'Kammerbeitrag IHK', betragMonat: 15 },
      { ...m('K-bsp4'), name: 'Telefon und Internet', betragMonat: 40 },
      { ...m('K-bsp5'), name: 'Werbung', betragMonat: 80 },
      { ...m('K-bsp6'), name: 'Fahrzeug', betragMonat: 120 },
      { ...m('K-bsp7'), name: 'Sonstiges', betragMonat: 100 },
    ],
    investitionen: [
      { ...m('I-bsp1'), name: 'Werkzeug und Montageständer', betrag: 6000, nutzungsdauerJahre: 5 },
      { ...m('I-bsp2'), name: 'Ladeneinrichtung', betrag: 4000, nutzungsdauerJahre: 8 },
    ],
    einmalkosten: [{ ...m('E-bsp1'), name: 'Gründungskosten und Erstausstattung', betrag: 1500 }],
    finanzierung: [
      { ...m('F-bsp1'), art: 'Eigenmittel', name: 'Ersparnisse', betrag: 12000 },
      { ...m('F-bsp2'), art: 'Zuschuss', name: 'Gründungszuschuss (falls bewilligt)', betrag: 1200, monate: 6 },
    ],
    entnahme: { ...m('entnahme'), betrag: 2000 },
    saison: { ...m('saison'), faktoren: [0.6, 0.7, 1.1, 1.4, 1.4, 1.3, 1.2, 1.1, 1.0, 0.9, 0.7, 0.7] },
    szenarien: {},
  };
  s.stammdaten = {
    ...s.stammdaten,
    name: 'Alex Muster',
    geschaeftsbezeichnung: 'Radwerk Muster',
    anschriftBetrieb: 'Musterstraße 1, 12345 Musterstadt',
    beginn: `${jahr}-03-01`,
    taetigkeit: 'Reparatur und Verkauf von Fahrrädern und Zubehör',
    taetigkeitBestaetigt: true,
    bezugAlg: true,
  };
  s.offeneMeldungen = ['Die Person hat das fiktive Beispiel „Radwerk Muster“ geladen. Alle Werte sind Beispielwerte und ungeprüft.'];
  return s;
}

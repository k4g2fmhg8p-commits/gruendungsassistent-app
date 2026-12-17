import { describe, expect, test } from 'vitest';
import { moeglicheFallbewertung, normSchluessel, regelbasisNormen, unbekannteNormen } from './pruefung';
import { erkenneAusloeser, fristen, tageBis } from './vorbereitung';
import { pruefeEingabe } from './werkzeuge';
import { leererZustand, wendeVorschlagAn } from './store';
import { statusZusatz, veralteteStaende } from './stand';
import type { Vorschlag } from './types';

describe('Regelbasis und Normprüfung (A-38)', () => {
  test('Schlüssel aus Labels', () => {
    expect(normSchluessel('§ 14 Abs. 1 und 8 GewO')).toBe('14|GEWO');
    expect(normSchluessel('§ 2 Satz 1 Nr. 8 und 9 SGB VI')).toBe('2|SGBVI');
    expect(regelbasisNormen().has('146a|AO')).toBe(true);
  });
  test('unbekannte Normen im KI-Text werden erkannt, bekannte nicht', () => {
    expect(unbekannteNormen('Nach § 138 Abs. 1b AO und § 14 GewO.')).toEqual([]);
    expect(unbekannteNormen('Siehe § 22 UStG und § 3 Nr. 26 EStG.')).toEqual(['§ 22 UStG', '§ 3 Nr. 26 EStG']);
  });
});

describe('Fallbewertung (A-30, A-32)', () => {
  test('Auslöser werden erkannt', () => {
    expect(erkenneAusloeser('Bin ich Kleingewerbe?').map((a) => a.id)).toEqual(['status']);
    expect(erkenneAusloeser('Welche Rechtsform ist für mich richtig?').map((a) => a.id)).toContain('rechtsform');
    expect(erkenneAusloeser('Brauche ich eine Erlaubnis für den Verkauf?').map((a) => a.id)).toContain('einordnung');
    expect(erkenneAusloeser('Darf ich meinen Laden „Blütezeit e. K.“ nennen?').map((a) => a.id)).toEqual(expect.arrayContaining(['name', 'kaufmann']));
    expect(erkenneAusloeser('Ich verkaufe Fahrräder.')).toEqual([]);
  });
  test('Fallbewertung in KI-Antworten wird markiert', () => {
    expect(moeglicheFallbewertung('In deinem Fall gilt die Kleinunternehmerregelung.')).toBeTruthy();
    expect(moeglicheFallbewertung('Du bist also kein Kaufmann.')).toBeTruthy();
    expect(moeglicheFallbewertung('Maßgeblich sind die Umsatzgrenzen nach § 19 UStG.')).toBeNull();
  });
});

describe('Werkzeuge erzwingen Pflichtangaben (A-01, A-17, A-23, A-41)', () => {
  const umsatz = { art: 'umsatzposition', name: 'Reparaturen', menge: 70, preis: 45, wareneinsatz_prozent: 20 };
  test('Umsatz ohne Gegenargument, ungünstigeren Wert und Bankfrage wird abgelehnt', () => {
    expect(pruefeEingabe('planwert_vorschlagen', umsatz)).toMatch(/gegenargument.*unguenstiger_wert.*rueckfrage_bank/);
    expect(pruefeEingabe('planwert_vorschlagen', { ...umsatz, gegenargument: 'Winter', unguenstiger_wert: '50', rueckfrage_bank: 'Woher die 70?' })).toBeNull();
  });
  test('Kosten ohne Gegenargument werden abgelehnt', () => {
    expect(pruefeEingabe('planwert_vorschlagen', { art: 'kosten', name: 'Miete', betrag: 900 })).toMatch(/gegenargument/);
  });
  test('Rückmeldung mit Urteil über die Idee wird abgelehnt', () => {
    const r = { art: 'Anregung', zu: 'Menge', grundlage: 'Angaben der Person', mit_beleg: [], ohne_beleg: ['Menge'] };
    expect(pruefeEingabe('rueckmeldung_geben', r)).toBeNull();
    expect(pruefeEingabe('rueckmeldung_geben', { ...r, mit_beleg: ['Das ist eine gute Idee'] })).toMatch(/Urteil/);
  });
  test('Abschnitt braucht Herkunft und Beleg je Satz', () => {
    expect(pruefeEingabe('abschnitt_entwerfen', { kapitel: 'Gründungsperson', saetze: [{ text: 'A.', herkunft: 'Antwort' }] })).toMatch(/beleg/);
    expect(pruefeEingabe('abschnitt_entwerfen', { kapitel: 'Gründungsperson', saetze: [{ text: 'A.', herkunft: 'Vermutung', beleg: 'x' }] })).toMatch(/herkunft/);
    expect(pruefeEingabe('abschnitt_entwerfen', { kapitel: 'Gründungsperson', saetze: [{ text: 'A.', herkunft: 'Antwort', beleg: 'Antwort 1' }] })).toBeNull();
  });
  test('Rückfrage braucht eine bekannte Perspektive', () => {
    expect(pruefeEingabe('rueckfrage_stellen', { perspektive: 'nachbar', frage: 'x' })).toMatch(/perspektive/);
  });
});

describe('Fristen (A-05, A-13)', () => {
  test('Fristen aus dem Beginn', () => {
    const f = fristen('2027-03-01', { bezugAlg: true, kasseAngeschafft: '2027-02-15' });
    const d = (id: string) => f.find((x) => x.id === id)!.datum.toLocaleDateString('de-DE');
    expect(d('gew')).toBe('1.3.2027');
    expect(d('bg')).toBe('8.3.2027');
    expect(d('fse')).toBe('1.4.2027');
    expect(d('alv')).toBe('1.6.2027');
    expect(d('kasse')).toBe('15.3.2027');
    expect(f.find((x) => x.id === 'gz')!.vorher).toBe(true);
  });
  test('ohne Beginn keine Fristen', () => {
    expect(fristen('', { bezugAlg: true })).toEqual([]);
  });
  test('Tage bis zur Frist', () => {
    expect(tageBis(new Date(2027, 2, 8), new Date(2027, 2, 1))).toBe(7);
  });
  test('nahe Fristen landen in der Statusmeldung', () => {
    const s = leererZustand();
    const heute = new Date();
    const beginn = new Date(heute.getFullYear(), heute.getMonth(), heute.getDate() + 3);
    s.stammdaten.beginn = `${beginn.getFullYear()}-${String(beginn.getMonth() + 1).padStart(2, '0')}-${String(beginn.getDate()).padStart(2, '0')}`;
    expect(statusZusatz(s, 'Hallo').some((z) => z.startsWith('Frist: Gewerbeanzeige'))).toBe(true);
  });
});

describe('Veraltete Stände (A-10) und Satzherkunft (A-41)', () => {
  const v = (art: Vorschlag['art'], daten: Record<string, unknown>): Vorschlag => ({ id: 'V-1', toolUseId: 't', art, daten, entscheidung: 'offen', gemeldet: false });
  test('Planänderung nach Bestätigung der Finanzplanung wird gemeldet', () => {
    let s = leererZustand();
    s.abschnitte = s.abschnitte.map((a) => (a.kapitel === 'Finanzplanung' ? { ...a, text: 'x', status: 'bestätigt', bestaetigtAm: '2026-01-01T00:00:00.000Z' } : a));
    expect(veralteteStaende(s)).toEqual([]);
    s = wendeVorschlagAn(s, v('kosten', { art: 'kosten', name: 'Miete', betrag: 900 }), { art: 'kosten', name: 'Miete', betrag: 900 }, false, 'ungeprüft');
    expect(veralteteStaende(s)[0]).toMatch(/Finanzplanung/);
  });
  test('ungeprüfte Sätze landen in der Liste, Änderung entfernt die Satzherkunft', () => {
    const saetze = [
      { text: 'Alex ist Zweiradmechaniker.', herkunft: 'Antwort', beleg: 'Antwort zur Ausbildung' },
      { text: 'Es gibt wenig Wettbewerb.', herkunft: 'ungeprüft', beleg: 'Einschätzung der Person' },
    ];
    const daten = { kapitel: 'Gründungsperson', saetze, text: 'egal' };
    const s = wendeVorschlagAn(leererZustand(), v('abschnitt', daten), daten, false, 'geprüft');
    const a = s.abschnitte.find((x) => x.kapitel === 'Gründungsperson')!;
    expect(a.saetze).toHaveLength(2);
    expect(a.text).toContain('[ungeprüft]');
    expect(a.ungepruefteAnnahmen[0]).toMatch(/Wettbewerb/);
    const s2 = wendeVorschlagAn(leererZustand(), v('abschnitt', daten), { ...daten, text: 'Eigener Text.' }, true, 'geprüft');
    expect(s2.abschnitte.find((x) => x.kapitel === 'Gründungsperson')!.saetze).toBeUndefined();
  });
});

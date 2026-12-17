// Geführter Ablauf: zehn Schritte, die der Assistent nacheinander mit der Person durchgeht.
// Grundlage ist der Referenzablauf (P-01 bis P-21), zu handlichen Etappen gebündelt.
import type { Phase } from './regelbasis';

export interface LeitSchritt {
  id: string;
  nr: number;
  titel: string;
  kurz: string; // für den Zeitstrahl
  phase: Phase;
  ziel: string; // was am Ende des Schritts vorliegt
  themen: string[]; // was der Assistent in diesem Schritt abarbeitet
  bezug: string[]; // Schritte des Referenzablaufs
}

export const LEITFADEN: LeitSchritt[] = [
  {
    id: 'idee', nr: 1, titel: 'Idee und Angebot', kurz: 'Idee', phase: 'Orientierung',
    ziel: 'Angebot, Zielgruppe und Unternehmenszweck sind in deinen Worten beschrieben.',
    themen: ['Was genau bietest du an?', 'Für wen?', 'Was bringst du an Erfahrung mit?', 'Unternehmenszweck für die Gewerbeanzeige formulieren und bestätigen'],
    bezug: ['P-01'],
  },
  {
    id: 'rahmen', nr: 2, titel: 'Erlaubnis, Rechtsform und Name', kurz: 'Rahmen', phase: 'Orientierung',
    ziel: 'Du kennst die Kriterien zu Erlaubnis, Handwerk, Rechtsform und Name und weißt, wen du fragst.',
    themen: ['Kriterien für erlaubnispflichtige Gewerbe und Handwerk (allgemein)', 'Rechtsformen neutral erklären, Einzelunternehmen als Rahmen dieses Assistenten', 'Name und Geschäftsbezeichnung'],
    bezug: ['P-02', 'P-03', 'P-04'],
  },
  {
    id: 'markt', nr: 3, titel: 'Markt und Umsatz', kurz: 'Umsatz', phase: 'Planung und Finanzierung',
    ziel: 'Deine Umsatzpositionen mit Menge, Preis und Wareneinsatz sind begründet oder als ungeprüft markiert.',
    themen: ['Kundschaft und Wettbewerb', 'Umsatzpositionen mit Menge, Preis, Wareneinsatz', 'Saisonverlauf', 'Gegenargumente aus Sicht von Bank und Kundschaft'],
    bezug: ['P-07a'],
  },
  {
    id: 'kosten', nr: 4, titel: 'Standort, Kosten und Investitionen', kurz: 'Kosten', phase: 'Planung und Finanzierung',
    ziel: 'Laufende Kosten, Investitionen, Einmalkosten und deine Privatentnahme sind erfasst.',
    themen: ['Standort und Miete (vor Unterschrift: Finanzierung geklärt?)', 'Laufende Kosten inkl. Versicherungen und Kammerbeitrag', 'Investitionen mit Nutzungsdauer', 'Gründungskosten', 'Privatentnahme inkl. Kranken- und Altersvorsorge'],
    bezug: ['P-05', 'P-07b', 'P-13'],
  },
  {
    id: 'finanzen', nr: 5, titel: 'Finanzierung, Puffer und Szenarien', kurz: 'Finanzen', phase: 'Planung und Finanzierung',
    ziel: 'Die Rechnung ist vollständig, du hast einen Puffer und ein ungünstiges und günstiges Szenario festgelegt.',
    themen: ['Eigenmittel, Darlehen, Zuschüsse', 'Ergebnisse der Rechnung besprechen', 'Tragbarer Verlust', 'Puffer', 'Ungünstiges und günstiges Szenario (Werte legst du fest)'],
    bezug: ['P-07b'],
  },
  {
    id: 'plan', nr: 6, titel: 'Businessplan', kurz: 'Plan', phase: 'Planung und Finanzierung',
    ziel: 'Alle Kapitel des Plans sind von dir bestätigt, zuletzt die Zusammenfassung.',
    themen: ['Kapitel für Kapitel mit Leitfragen', 'Entwürfe prüfen, ändern, bestätigen', 'Zusammenfassung mit Liste der ungeprüften Annahmen'],
    bezug: ['P-06'],
  },
  {
    id: 'foerderung', nr: 7, titel: 'Förderung und Bankgespräch', kurz: 'Bank', phase: 'Planung und Finanzierung',
    ziel: 'Du weißt, welche Anträge vor dem Start liegen, und hast die typischen Bankfragen selbst beantwortet.',
    themen: ['Gründungszuschuss: Antrag vor Aufnahme der Tätigkeit (bei Arbeitslosengeld)', 'Stellungnahme der fachkundigen Stelle', 'Probefragen der Bank', 'Risiken und Maßnahmen'],
    bezug: ['P-08', 'P-09'],
  },
  {
    id: 'absicherung', nr: 8, titel: 'Persönliche Absicherung', kurz: 'Absicherung', phase: 'Formalisierung',
    ziel: 'Du kennst Fristen und Wahlmöglichkeiten bei Kranken-, Renten- und Arbeitslosenversicherung und die betrieblichen Risikofelder.',
    themen: ['Krankenversicherung (Wahlfeld)', 'Rentenversicherung', 'Freiwillige Arbeitslosenversicherung: drei Monate', 'Betriebliche Risikofelder, Klärung mit Fachleuten'],
    bezug: ['P-10', 'P-16'],
  },
  {
    id: 'anmeldung', nr: 9, titel: 'Anmeldungen', kurz: 'Anmeldung', phase: 'Formalisierung',
    ziel: 'Gewerbeanzeige und Fragebogen zur steuerlichen Erfassung sind vorbereitet, Fristen stehen im Wegweiser.',
    themen: ['Gewerbeanzeige', 'Fragebogen zur steuerlichen Erfassung (Monatsfrist), Wahlfelder selbst füllen', 'Berufsgenossenschaft (eine Woche)', 'Ggf. Handwerkskammer', 'Geschäftskonto (optional)'],
    bezug: ['P-11', 'P-12', 'P-14', 'P-15', 'P-17'],
  },
  {
    id: 'start', nr: 10, titel: 'Start', kurz: 'Start', phase: 'Start',
    ziel: 'Buchhaltung, Kasse und Website sind geklärt, das Übergabepaket liegt vor.',
    themen: ['Selbst buchen oder Steuerberatung', 'Kassenmitteilung bei elektronischer Kasse', 'Website und Impressum', 'Handelsregister bei kaufmännischem Umfang (Kriterien)', 'Übergabepaket'],
    bezug: ['P-19', 'P-20', 'P-21'],
  },
];

export const leitSchritt = (id: string) => LEITFADEN.find((s) => s.id === id) ?? LEITFADEN[0];

export function leitfadenText(): string {
  return LEITFADEN.map((s) => `${s.nr}. ${s.titel} (id: ${s.id}) – Ziel: ${s.ziel} Themen: ${s.themen.join('; ')}.`).join('\n');
}

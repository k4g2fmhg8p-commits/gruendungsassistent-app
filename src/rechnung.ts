// Deterministische Rechenwerke (A-09): Kapitalbedarf, Rentabilität, Liquidität.
// Gleiche Eingaben ergeben gleiche Ergebnisse. Die KI rechnet nicht selbst,
// sie liest die Ergebnisse über das Werkzeug `stand_abrufen`.
// Vereinfachungen: Nettobeträge ohne Umsatzsteuer, keine Ertragsteuern,
// Darlehen mit gleichbleibender Tilgung nach tilgungsfreier Zeit.

import type { Meta, Plan, Status, Szenario, SzenarioName } from './types';

export interface Monatswerte {
  monat: string; // YYYY-MM
  umsatz: number;
  wareneinsatz: number;
  rohertrag: number;
  fixkosten: number;
  abschreibung: number;
  einmalkosten: number;
  zinsen: number;
  ergebnis: number;
  entnahme: number;
  tilgung: number;
  zuschuss: number;
  saldo: number; // Zahlungsüberschuss des Monats
  kontostand: number; // Ende des Monats
}

export interface Ergebnis {
  szenario: SzenarioName;
  kapitalbedarf: { investitionen: number; einmalkosten: number; puffer: number; summe: number };
  finanzierung: { eigenmittel: number; darlehen: number; zuschussGesamt: number };
  anfangsbestand: number;
  monate: Monatswerte[];
  jahr: { umsatz: number; rohertrag: number; ergebnis: number; entnahme: number; zuschuss: number };
  tiefpunkt: { betrag: number; monat: string };
  monateImMinus: number;
  endbestand: number;
  tragfaehigkeitProzent: number | null; // Anteil der geplanten Menge, ab dem ein laufender Monat ohne Zuschuss das Konto nicht belastet
}

const r2 = (x: number) => Math.round(x * 100) / 100;

export function monatsliste(start: string, n = 12): string[] {
  const [y, m] = start.split('-').map(Number);
  const out: string[] = [];
  for (let i = 0; i < n; i++) {
    const d = new Date(Date.UTC(y, m - 1 + i, 1));
    out.push(`${d.getUTCFullYear()}-${String(d.getUTCMonth() + 1).padStart(2, '0')}`);
  }
  return out;
}

// Saisonfaktoren so skalieren, dass ihr Mittel 1 ist: Der Jahresumsatz bleibt gleich,
// nur die Verteilung über das Jahr ändert sich.
export function normierteSaison(faktoren?: number[]): number[] {
  if (!faktoren || faktoren.length !== 12 || faktoren.some((f) => !(f >= 0))) return Array(12).fill(1);
  const mittel = faktoren.reduce((a, b) => a + b, 0) / 12;
  if (mittel <= 0) return Array(12).fill(1);
  return faktoren.map((f) => f / mittel);
}

const NEUTRAL: Pick<Szenario, 'mengeProzent' | 'preisProzent' | 'kostenProzent' | 'ohneZuschuss'> = {
  mengeProzent: 100,
  preisProzent: 100,
  kostenProzent: 100,
  ohneZuschuss: false,
};

export function rechne(plan: Plan, name: SzenarioName = 'wahrscheinlich'): Ergebnis | null {
  const sz = name === 'wahrscheinlich' ? NEUTRAL : plan.szenarien[name];
  if (!sz) return null; // Szenario nicht von den Gründenden festgelegt: keine Werte erfinden (A-24)
  const fM = sz.mengeProzent / 100;
  const fP = sz.preisProzent / 100;
  const fK = sz.kostenProzent / 100;
  const saison = normierteSaison(plan.saison?.faktoren);
  const monate = monatsliste(plan.startMonat);

  const investitionen = sum(plan.investitionen.map((i) => i.betrag));
  const einmal = sum(plan.einmalkosten.map((e) => e.betrag));
  const puffer = plan.puffer?.betrag ?? 0;
  const eigen = sum(plan.finanzierung.filter((f) => f.art === 'Eigenmittel').map((f) => f.betrag));
  const darlehen = plan.finanzierung.filter((f) => f.art === 'Darlehen');
  const darlehenSumme = sum(darlehen.map((d) => d.betrag));
  const zuschuesse = sz.ohneZuschuss ? [] : plan.finanzierung.filter((f) => f.art === 'Zuschuss');
  const afaMonat = sum(plan.investitionen.map((i) => (i.nutzungsdauerJahre > 0 ? i.betrag / (i.nutzungsdauerJahre * 12) : 0)));
  const fix = sum(plan.kosten.map((k) => k.betragMonat)) * fK;
  const entnahme = plan.entnahme?.betrag ?? 0;

  // Anfangsbestand: Mittel abzüglich Investitionen. Einmalkosten fließen im ersten Monat ab.
  const anfangsbestand = eigen + darlehenSumme - investitionen;
  let konto = anfangsbestand;
  const restschuld = darlehen.map((d) => d.betrag);
  const werte: Monatswerte[] = [];

  monate.forEach((monat, i) => {
    const kalender = Number(monat.slice(5, 7)) - 1;
    const s = saison[kalender];
    let umsatz = 0;
    let waren = 0;
    for (const u of plan.umsatz) {
      const menge = u.menge * s * fM;
      umsatz += menge * u.preis * fP;
      waren += menge * u.preis * (u.wareneinsatzProzent / 100); // Material hängt an der Menge, nicht am Preis
    }
    let zinsen = 0;
    let tilgung = 0;
    darlehen.forEach((d, j) => {
      zinsen += (restschuld[j] * (d.zinsProzent ?? 0)) / 100 / 12;
      const frei = d.tilgungsfreiMonate ?? 0;
      const lz = d.laufzeitMonate ?? 0;
      if (lz > frei && i >= frei && restschuld[j] > 0) {
        const rate = Math.min(restschuld[j], d.betrag / (lz - frei));
        tilgung += rate;
        restschuld[j] -= rate;
      }
    });
    const einmalM = i === 0 ? einmal : 0;
    const rohertrag = umsatz - waren;
    const ergebnis = rohertrag - fix - afaMonat - einmalM - zinsen;
    const zuschuss = sum(zuschuesse.map((z) => (i < (z.monate ?? 0) ? z.betrag : 0)));
    const saldo = ergebnis + afaMonat - entnahme - tilgung + zuschuss;
    konto += saldo;
    werte.push({
      monat,
      umsatz: r2(umsatz),
      wareneinsatz: r2(waren),
      rohertrag: r2(rohertrag),
      fixkosten: r2(fix),
      abschreibung: r2(afaMonat),
      einmalkosten: r2(einmalM),
      zinsen: r2(zinsen),
      ergebnis: r2(ergebnis),
      entnahme: r2(entnahme),
      tilgung: r2(tilgung),
      zuschuss: r2(zuschuss),
      saldo: r2(saldo),
      kontostand: r2(konto),
    });
  });

  const tief = werte.reduce((min, w) => (w.kontostand < min.kontostand ? w : min), werte[0]);
  // Tragfähigkeit: Ab welchem Anteil der geplanten Menge deckt ein durchschnittlicher Monat
  // ohne Zuschuss Fixkosten, Zinsen, Tilgung und Entnahme?
  const rohertragJeMengeneinheitMonat = sum(
    plan.umsatz.map((u) => u.menge * u.preis * (fP - u.wareneinsatzProzent / 100)),
  );
  const bedarf = fix + entnahme + sum(werte.map((w) => w.zinsen + w.tilgung)) / 12;
  const tragfaehigkeit = rohertragJeMengeneinheitMonat > 0 ? (bedarf / rohertragJeMengeneinheitMonat) * 100 : null;

  return {
    szenario: name,
    kapitalbedarf: { investitionen, einmalkosten: einmal, puffer, summe: investitionen + einmal + puffer },
    finanzierung: {
      eigenmittel: eigen,
      darlehen: darlehenSumme,
      zuschussGesamt: sum(zuschuesse.map((z) => z.betrag * Math.min(12, z.monate ?? 0))),
    },
    anfangsbestand: r2(anfangsbestand),
    monate: werte,
    jahr: {
      umsatz: r2(sum(werte.map((w) => w.umsatz))),
      rohertrag: r2(sum(werte.map((w) => w.rohertrag))),
      ergebnis: r2(sum(werte.map((w) => w.ergebnis))),
      entnahme: r2(sum(werte.map((w) => w.entnahme))),
      zuschuss: r2(sum(werte.map((w) => w.zuschuss))),
    },
    tiefpunkt: { betrag: tief?.kontostand ?? anfangsbestand, monat: tief?.monat ?? plan.startMonat },
    monateImMinus: werte.filter((w) => w.kontostand < 0).length,
    endbestand: werte.length ? werte[werte.length - 1].kontostand : anfangsbestand,
    tragfaehigkeitProzent: tragfaehigkeit === null ? null : Math.round(tragfaehigkeit),
  };
}

// Hinweise auf fehlende Posten und Widersprüche (A-09). Das System ergänzt nichts,
// es benennt nur, was fehlt oder sich widerspricht.
export function hinweise(plan: Plan, e: Ergebnis | null): string[] {
  const h: string[] = [];
  if (plan.umsatz.length === 0) h.push('Es ist noch keine Umsatzposition festgelegt.');
  if (!plan.entnahme)
    h.push('Die Privatentnahme fehlt. Sie deckt Lebenshaltung, Kranken- und Pflegeversicherung sowie Altersvorsorge, sofern diese nicht als Kosten geführt werden.');
  if (!plan.puffer) h.push('Es ist kein Puffer (Reserve) festgelegt.');
  if (!plan.tragbarerVerlust) h.push('Der Betrag, den du im ungünstigen Fall verlieren könntest, ist noch nicht beziffert oder als „nicht angegeben“ vermerkt (A-19).');
  if (!plan.kosten.some((k) => /kammer|ihk|hwk|beitrag/i.test(k.name)))
    h.push('Kein Kammerbeitrag (IHK bzw. HWK) unter den Kosten. Prüfe, ob er anfällt (§ 2 Abs. 1 IHKG, § 90 Abs. 2 HwO).');
  if (!plan.kosten.some((k) => /versicherung/i.test(k.name)))
    h.push('Keine betriebliche Versicherung unter den Kosten. Ob und welche du brauchst, klärst du mit Fachleuten (A-21).');
  plan.umsatz
    .filter((u) => u.wareneinsatzProzent > 100 || u.wareneinsatzProzent < 0)
    .forEach((u) => h.push(`Wareneinsatz von „${u.name}“ liegt außerhalb von 0–100 %.`));
  plan.finanzierung
    .filter((f) => f.art === 'Darlehen' && !f.laufzeitMonate)
    .forEach((f) => h.push(`Darlehen „${f.name}“ hat keine Laufzeit, daher wird keine Tilgung gerechnet.`));
  plan.finanzierung
    .filter((f) => f.art === 'Zuschuss' && !f.monate)
    .forEach((f) => h.push(`Zuschuss „${f.name}“ hat keine Monatsanzahl und wird nicht gerechnet.`));
  if (e) {
    const mittel = e.finanzierung.eigenmittel + e.finanzierung.darlehen;
    if (mittel < e.kapitalbedarf.investitionen + e.kapitalbedarf.einmalkosten)
      h.push('Eigenmittel und Darlehen decken Investitionen und Einmalkosten nicht.');
    if (e.tiefpunkt.betrag < 0)
      h.push(`Das Konto sinkt im Szenario „${e.szenario}“ auf ${eur(e.tiefpunkt.betrag)} (${monatName(e.tiefpunkt.monat)}).`);
    if (e.jahr.ergebnis > 0)
      h.push('Steuervorauszahlungen sind nicht gerechnet. Das Finanzamt setzt sie anhand der Angaben im Fragebogen zur steuerlichen Erfassung fest. Kläre die Höhe mit der Steuerberatung.');
  }
  if (plan.saison && plan.saison.faktoren.length !== 12) h.push('Saisonfaktoren brauchen genau 12 Werte.');
  return h;
}

export function annahmenListe(plan: Plan) {
  const liste: { id: string; bereich: string; name: string; wert: string; status: Status; herkunft: string; begruendung?: string; quelle?: string; gegenargument?: string; unguenstigerWert?: string }[] = [];
  const push = (bereich: string, name: string, wert: string, m: Meta) =>
    liste.push({ id: m.id, bereich, name, wert, status: m.status, herkunft: m.herkunft, begruendung: m.begruendung, quelle: m.quelle, gegenargument: m.gegenargument, unguenstigerWert: m.unguenstigerWert });
  plan.umsatz.forEach((u) => push('Umsatz', u.name, `${u.menge} × ${eur(u.preis)}, Wareneinsatz ${u.wareneinsatzProzent} %`, u));
  plan.kosten.forEach((k) => push('Kosten', k.name, `${eur(k.betragMonat)} / Monat`, k));
  plan.investitionen.forEach((i) => push('Investition', i.name, `${eur(i.betrag)}, ${i.nutzungsdauerJahre} Jahre`, i));
  plan.einmalkosten.forEach((i) => push('Einmalkosten', i.name, eur(i.betrag), i));
  plan.finanzierung.forEach((f) =>
    push('Finanzierung', `${f.art}: ${f.name}`, f.art === 'Zuschuss' ? `${eur(f.betrag)} × ${f.monate ?? 0} Monate` : eur(f.betrag), f),
  );
  if (plan.entnahme) push('Privat', 'Privatentnahme', `${eur(plan.entnahme.betrag)} / Monat`, plan.entnahme);
  if (plan.puffer) push('Reserve', 'Puffer', eur(plan.puffer.betrag), plan.puffer);
  if (plan.tragbarerVerlust)
    push('Reserve', 'Tragbarer Verlust', plan.tragbarerVerlust.nichtAngegeben ? 'nicht angegeben' : eur(plan.tragbarerVerlust.betrag), plan.tragbarerVerlust);
  if (plan.saison) push('Umsatz', 'Saisonfaktoren', plan.saison.faktoren.join(' · '), plan.saison);
  (['ungünstig', 'günstig'] as const).forEach((n) => {
    const s = plan.szenarien[n];
    if (s) push('Szenario', n, `Menge ${s.mengeProzent} %, Preis ${s.preisProzent} %, Kosten ${s.kostenProzent} %${s.ohneZuschuss ? ', ohne Zuschuss' : ''}`, s);
  });
  return liste;
}

export function sum(xs: number[]) {
  return xs.reduce((a, b) => a + b, 0);
}

export function eur(x: number) {
  return x.toLocaleString('de-DE', { style: 'currency', currency: 'EUR', maximumFractionDigits: 0 });
}

const MONATE = ['Jan.', 'Feb.', 'März', 'Apr.', 'Mai', 'Juni', 'Juli', 'Aug.', 'Sep.', 'Okt.', 'Nov.', 'Dez.'];
export function monatName(ym: string) {
  return `${MONATE[Number(ym.slice(5, 7)) - 1]} ${ym.slice(0, 4)}`;
}

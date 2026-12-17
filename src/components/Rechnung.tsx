import { useState } from 'react';
import { annahmenListe, eur, hinweise, monatName, rechne, type Ergebnis } from '../rechnung';
import type { Plan, SzenarioName } from '../types';

interface Props {
  plan: Plan;
  aendere: (id: string, aktion: 'status' | 'loeschen') => void;
  setzeStart: (monat: string) => void;
}

const SZ: SzenarioName[] = ['wahrscheinlich', 'ungünstig', 'günstig'];
const FARBEN: Record<SzenarioName, string> = { wahrscheinlich: 'var(--akzent)', ungünstig: 'var(--rot)', günstig: 'var(--blau)' };

export function Rechnung({ plan, aendere, setzeStart }: Props) {
  const [sz, setSz] = useState<SzenarioName>('wahrscheinlich');
  const ergebnisse = Object.fromEntries(SZ.map((n) => [n, rechne(plan, n)])) as Record<SzenarioName, Ergebnis | null>;
  const e = ergebnisse[sz];
  const liste = annahmenListe(plan);
  const ungeprueft = liste.filter((a) => a.status === 'ungeprüft').length;
  const h = hinweise(plan, ergebnisse.wahrscheinlich);

  return (
    <div className="tab-inhalt">
      <div className="zeile">
        <h2>Planungsrechnung</h2>
        <label className="klein">
          Start{' '}
          <input type="month" value={plan.startMonat} onChange={(ev) => ev.target.value && setzeStart(ev.target.value)} />
        </label>
      </div>
      <p className="klein">Die App rechnet deterministisch aus den Annahmen, die du übernommen hast. Netto ohne Umsatzsteuer und ohne Ertragsteuern. Die KI rechnet nicht selbst.</p>

      <div className="segment" role="tablist">
        {SZ.map((n) => (
          <button key={n} className={n === sz ? 'aktiv' : ''} onClick={() => setSz(n)} role="tab" aria-selected={n === sz}>
            {n}
            {!ergebnisse[n] && ' (offen)'}
          </button>
        ))}
      </div>

      {!e ? (
        <p className="hinweisbox">Das Szenario „{sz}“ ist noch nicht festgelegt. Du bestimmst selbst, um wie viel Menge, Preis oder Kosten abweichen. Sag es dem Assistenten im Dialog.</p>
      ) : (
        <>
          <div className="kacheln">
            <Kachel titel="Kapitalbedarf" wert={eur(e.kapitalbedarf.summe)} unter={`Investitionen ${eur(e.kapitalbedarf.investitionen)}, Einmalkosten ${eur(e.kapitalbedarf.einmalkosten)}, Puffer ${eur(e.kapitalbedarf.puffer)}`} />
            <Kachel titel="Ergebnis Jahr 1" wert={eur(e.jahr.ergebnis)} unter={`Umsatz ${eur(e.jahr.umsatz)}`} />
            <Kachel titel="Tiefster Kontostand" wert={eur(e.tiefpunkt.betrag)} unter={monatName(e.tiefpunkt.monat)} warn={e.tiefpunkt.betrag < 0} />
            <Kachel titel="Monate im Minus" wert={String(e.monateImMinus)} warn={e.monateImMinus > 0} />
            <Kachel titel="Kontostand Ende Jahr 1" wert={eur(e.endbestand)} unter={`davon Zuschuss ${eur(e.jahr.zuschuss)}`} />
            <Kachel
              titel="Laufender Monat trägt sich ab"
              wert={e.tragfaehigkeitProzent === null ? '–' : `${e.tragfaehigkeitProzent} %`}
              unter="der geplanten Menge, ohne Zuschuss"
              warn={(e.tragfaehigkeitProzent ?? 0) > 100}
            />
          </div>

          <Verlaufsgrafik ergebnisse={ergebnisse} />

          <div className="tabelle-scroll">
            <table className="zahlen">
              <thead>
                <tr>
                  <th>Monat</th><th>Umsatz</th><th>Rohertrag</th><th>Kosten</th><th>Ergebnis</th><th>Entnahme</th><th>Zuschuss</th><th>Saldo</th><th>Konto</th>
                </tr>
              </thead>
              <tbody>
                {e.monate.map((m) => (
                  <tr key={m.monat}>
                    <td>{monatName(m.monat)}</td>
                    <td>{eur(m.umsatz)}</td>
                    <td>{eur(m.rohertrag)}</td>
                    <td>{eur(m.fixkosten + m.abschreibung + m.einmalkosten + m.zinsen)}</td>
                    <td className={m.ergebnis < 0 ? 'neg' : ''}>{eur(m.ergebnis)}</td>
                    <td>{eur(m.entnahme)}</td>
                    <td>{eur(m.zuschuss)}</td>
                    <td className={m.saldo < 0 ? 'neg' : ''}>{eur(m.saldo)}</td>
                    <td className={m.kontostand < 0 ? 'neg' : ''}>{eur(m.kontostand)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </>
      )}

      {h.length > 0 && (
        <>
          <h3>Hinweise</h3>
          <ul className="hinweise">{h.map((x, i) => <li key={i}>{x}</li>)}</ul>
        </>
      )}

      <h3>
        Annahmen <span className="klein">({liste.length}, davon {ungeprueft} ungeprüft{liste.length ? `, ${Math.round((ungeprueft / liste.length) * 100)} %` : ''})</span>
      </h3>
      {liste.length === 0 ? (
        <p className="klein">Noch keine Annahmen. Sie entstehen im Dialog und gelten erst, wenn du einen Vorschlag übernimmst.</p>
      ) : (
        <div className="tabelle-scroll">
          <table className="annahmen">
            <thead>
              <tr><th>Bereich</th><th>Annahme</th><th>Wert</th><th>Herkunft</th><th>Status</th><th></th></tr>
            </thead>
            <tbody>
              {liste.map((a) => (
                <tr key={a.id}>
                  <td>{a.bereich}</td>
                  <td>
                    {a.name}
                    {(a.begruendung || a.quelle) && <div className="klein">{[a.begruendung, a.quelle && `Quelle: ${a.quelle}`].filter(Boolean).join(' · ')}</div>}
                    {a.gegenargument && <div className="klein kursiv">Gegenargument (KI): {a.gegenargument}</div>}
                  </td>
                  <td>{a.wert}</td>
                  <td className="klein">{a.herkunft}</td>
                  <td>
                    <button className={`badge ${a.status === 'geprüft' ? 'gruen' : 'gelb'}`} onClick={() => aendere(a.id, 'status')} title="Status umschalten">
                      {a.status}
                    </button>
                  </td>
                  <td>
                    <button className="leise" onClick={() => aendere(a.id, 'loeschen')} aria-label={`${a.name} löschen`}>✕</button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}

function Kachel({ titel, wert, unter, warn }: { titel: string; wert: string; unter?: string; warn?: boolean }) {
  return (
    <div className={`kachel ${warn ? 'warn' : ''}`}>
      <div className="klein">{titel}</div>
      <div className="wert">{wert}</div>
      {unter && <div className="klein">{unter}</div>}
    </div>
  );
}

function Verlaufsgrafik({ ergebnisse }: { ergebnisse: Record<SzenarioName, Ergebnis | null> }) {
  const reihen = SZ.filter((n) => ergebnisse[n]).map((n) => ({ n, werte: ergebnisse[n]!.monate.map((m) => m.kontostand), monate: ergebnisse[n]!.monate.map((m) => m.monat) }));
  if (!reihen.length) return null;
  const alle = reihen.flatMap((r) => r.werte).concat(0);
  const min = Math.min(...alle);
  const max = Math.max(...alle);
  const B = 600, H = 180, R = 8, L = 56;
  const x = (i: number) => L + (i * (B - L - R)) / 11;
  const y = (v: number) => R + ((max - v) * (H - 2 * R)) / (max - min || 1);
  return (
    <figure className="grafik">
      <svg viewBox={`0 0 ${B} ${H + 18}`} role="img" aria-label="Kontostand je Monat und Szenario">
        <line x1={L} x2={B - R} y1={y(0)} y2={y(0)} className="nulllinie" />
        <text x={L - 6} y={y(max) + 4} className="achse" textAnchor="end">{eur(max)}</text>
        <text x={L - 6} y={y(min) + 4} className="achse" textAnchor="end">{eur(min)}</text>
        {reihen.map((r) => (
          <polyline key={r.n} fill="none" stroke={FARBEN[r.n]} strokeWidth={2} points={r.werte.map((v, i) => `${x(i)},${y(v)}`).join(' ')} />
        ))}
        {reihen[0].monate.map((m, i) => (i % 2 === 0 ? <text key={m} x={x(i)} y={H + 14} className="achse" textAnchor="middle">{monatName(m).split(' ')[0]}</text> : null))}
      </svg>
      <figcaption className="klein">
        Kontostand am Monatsende:{' '}
        {reihen.map((r) => (
          <span key={r.n} className="legende"><i style={{ background: FARBEN[r.n] }} />{r.n}</span>
        ))}
      </figcaption>
    </figure>
  );
}

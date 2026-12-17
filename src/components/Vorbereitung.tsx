import { NormLinks } from './NormLinks';
import {
  AUSLOESER,
  BANKFRAGEN,
  BUCHHALTUNG_KRITERIEN,
  KONTO_MERKMALE,
  RECHTSFORMEN,
  RISIKOFELDER,
  RISIKO_FACHLEUTE,
  VERTRAEGE,
} from '../vorbereitung';
import type { Buchhaltung, Raster, Vorbereitung as V } from '../types';

// Fragen aus Sicht der fachkundigen Stelle (A-15) und der Kundschaft (A-16), fest in der App.
export const STELLEFRAGEN = [
  { id: 's1', frage: 'Wie hoch sind deine monatlichen Lebenshaltungskosten, einschließlich Kranken- und Altersvorsorge?' },
  { id: 's2', frage: 'Wovon lebst du in der Anlaufphase, bis der Betrieb die Entnahme trägt?' },
  { id: 's3', frage: 'Wie lange dauert die Anlaufphase nach deiner Planung, und woran machst du das fest?' },
  { id: 's4', frage: 'Welche fachliche und kaufmännische Qualifikation bringst du mit?' },
];
export const KUNDENFRAGEN = [
  { id: 'k1', frage: 'Welchen Nutzen hat eine Kundin konkret von deinem Angebot?' },
  { id: 'k2', frage: 'Welchen Preis würde sie zahlen, und womit vergleicht sie ihn?' },
  { id: 'k3', frage: 'Aus welchem Anlass kauft sie, und wie oft?' },
  { id: 'k4', frage: 'Wie erfährt sie von dir, und wie erreicht sie dich?' },
];

interface Props {
  v: V;
  setze: (f: (v: V) => V, protokoll?: string) => void;
}

export function Vorbereitung({ v, setze }: Props) {
  const antwort = (bereich: 'bankAntworten' | 'stelleAntworten' | 'kundenAntworten', id: string, wert: string) =>
    setze((x) => ({ ...x, [bereich]: { ...x[bereich], [id]: wert } }));
  const offenBank = BANKFRAGEN.filter((b) => !v.bankAntworten[b.id]?.trim()).length;
  const offenRisiko = RISIKOFELDER.filter((r) => !v.risiken[r]?.trim()).length;

  return (
    <div className="tab-inhalt">
      <h2>Vorbereitung</h2>
      <p className="klein">
        Feste Fragen, Raster und Prüfpunkte der App. Du antwortest und entscheidest selbst. Die App bewertet deine Antworten nicht und gibt kein Ergebnis aus.
      </p>

      <h3>Bankgespräch: Probefragen</h3>
      <p className="klein">Typische Fragen der Hausbank. Beantworte sie vor dem Termin in eigenen Worten. Offen: {offenBank} von {BANKFRAGEN.length}.</p>
      {BANKFRAGEN.map((b) => (
        <Frage key={b.id} frage={b.frage} wert={v.bankAntworten[b.id] ?? ''} setze={(w) => antwort('bankAntworten', b.id, w)} />
      ))}

      <h3>Risiken und Maßnahmen</h3>
      <p className="klein">{RISIKO_FACHLEUTE} Trage je Risikofeld deine Maßnahme ein oder lass es offen. Offen: {offenRisiko} von {RISIKOFELDER.length}.</p>
      <div className="tabelle-scroll">
        <table className="vorschau">
          <thead><tr><th>Risikofeld</th><th>Deine Maßnahme</th></tr></thead>
          <tbody>
            {RISIKOFELDER.map((r) => (
              <tr key={r}>
                <td>{r}</td>
                <td>
                  <input aria-label={`Maßnahme ${r}`} placeholder="offen" value={v.risiken[r] ?? ''} onChange={(e) => setze((x) => ({ ...x, risiken: { ...x.risiken, [r]: e.target.value } }))} />
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      <h3>Fragen aus Sicht der fachkundigen Stelle</h3>
      <p className="hinweisbox klein">Diese Fragen ersetzen nicht die Stellungnahme der fachkundigen Stelle. Sie helfen dir, dich darauf vorzubereiten.</p>
      {STELLEFRAGEN.map((b) => (
        <Frage key={b.id} frage={b.frage} wert={v.stelleAntworten[b.id] ?? ''} setze={(w) => antwort('stelleAntworten', b.id, w)} />
      ))}

      <h3>Fragen aus Sicht der Kundschaft</h3>
      <p className="hinweisbox klein">Denkanstoß, kein Marktbeleg. Deine Antworten sind Vermutungen, bis echte Kundinnen und Kunden sie bestätigen. Die App speichert sie nicht als Beleg einer Annahme.</p>
      {KUNDENFRAGEN.map((b) => (
        <Frage key={b.id} frage={b.frage} wert={v.kundenAntworten[b.id] ?? ''} setze={(w) => antwort('kundenAntworten', b.id, w)} />
      ))}

      <h3>Standort: deine Gewichtung</h3>
      <RasterEditor r={v.standort} setze={(r) => setze((x) => ({ ...x, standort: r }))} optionLabel="Standort" />
      <h3>Name: deine Gewichtung</h3>
      <RasterEditor r={v.name} setze={(r) => setze((x) => ({ ...x, name: r }))} optionLabel="Name" />

      <h3>Rechtsformen: allgemeine Kriterien</h3>
      <p className="klein">Übersicht ohne Ergebnis und ohne Empfehlung. Die Wahl triffst du im Tab „Formulare“.</p>
      <div className="tabelle-scroll">
        <table className="vorschau">
          <thead>
            <tr><th>Kriterium</th>{RECHTSFORMEN.formen.map((f) => <th key={f.name}>{f.name}</th>)}</tr>
          </thead>
          <tbody>
            {RECHTSFORMEN.kriterien.map((k, i) => (
              <tr key={k}><td>{k}</td>{RECHTSFORMEN.formen.map((f) => <td key={f.name} className="klein">{f.werte[i]}</td>)}</tr>
            ))}
          </tbody>
        </table>
      </div>
      <p className="klein">{RECHTSFORMEN.hinweis}</p>

      <h3>Buchhaltung: selbst buchen oder Steuerberatung?</h3>
      <BuchhaltungEditor b={v.buchhaltung} setze={(b, p) => setze((x) => ({ ...x, buchhaltung: b }), p)} />

      <h3>Vor Vertragsabschluss</h3>
      {VERTRAEGE.map((t) => (
        <details key={t.titel} className="wahlfeld">
          <summary><strong>{t.titel}</strong></summary>
          <div className="klein">Vorher erledigt?</div>
          <ul className="hinweise">{t.vorher.map((x) => <li key={x}>{x}</li>)}</ul>
          <div className="klein">Vor Abschluss klären:</div>
          <ul className="hinweise">{t.punkte.map((x) => <li key={x}>{x}</li>)}</ul>
        </details>
      ))}

      <h3>Geschäftskonto: vergleichbare Merkmale</h3>
      <p className="klein">Ein eigenes Geschäftskonto ist für Einzelunternehmen nicht vorgeschrieben. Die App nennt keine Anbieter.</p>
      <ul className="hinweise">{KONTO_MERKMALE.map((x) => <li key={x}>{x}</li>)}</ul>

      <h3>Fragen zu deinem Einzelfall</h3>
      <p className="klein">Bei diesen Fragen gibt die App Kriterien, Unterlagen und die zuständige Stelle an, aber keine Bewertung deines Falls. Die Karten erscheinen auch im Dialog, wenn du so eine Frage stellst.</p>
      {AUSLOESER.map((a) => <AusloeserInhalt key={a.id} id={a.id} />)}
    </div>
  );
}

function Frage({ frage, wert, setze }: { frage: string; wert: string; setze: (w: string) => void }) {
  return (
    <label className="feldzeile frage">
      <span>{frage}</span>
      <textarea rows={2} value={wert} placeholder="offen" onChange={(e) => setze(e.target.value)} />
    </label>
  );
}

function RasterEditor({ r, setze, optionLabel }: { r: Raster; setze: (r: Raster) => void; optionLabel: string }) {
  const neueOption = () => {
    const n = prompt(`${optionLabel}, den du vergleichen willst:`);
    if (n?.trim()) setze({ ...r, optionen: [...r.optionen, n.trim()] });
  };
  const neuesKriterium = () => {
    const n = prompt('Weiteres Kriterium:');
    if (n?.trim()) setze({ ...r, kriterien: [...r.kriterien, { name: n.trim(), gewicht: 0 }] });
  };
  return (
    <>
      <p className="klein">Gewichte (0 bis 5) und Notizen stammen von dir. Die App bildet keine Summe und kein Ergebnis.</p>
      <div className="tabelle-scroll">
        <table className="vorschau raster">
          <thead>
            <tr>
              <th>Kriterium</th>
              <th>Gewicht</th>
              {r.optionen.map((o) => <th key={o}>{o}</th>)}
            </tr>
          </thead>
          <tbody>
            {r.kriterien.map((k, i) => (
              <tr key={k.name}>
                <td>{k.name}</td>
                <td>
                  <select aria-label={`Gewicht ${k.name}`} value={k.gewicht} onChange={(e) => setze({ ...r, kriterien: r.kriterien.map((x, j) => (j === i ? { ...x, gewicht: Number(e.target.value) } : x)) })}>
                    {[0, 1, 2, 3, 4, 5].map((n) => <option key={n} value={n}>{n || '–'}</option>)}
                  </select>
                </td>
                {r.optionen.map((o) => (
                  <td key={o}>
                    <input aria-label={`${k.name} ${o}`} value={r.notizen[`${k.name}|${o}`] ?? ''} onChange={(e) => setze({ ...r, notizen: { ...r.notizen, [`${k.name}|${o}`]: e.target.value } })} />
                  </td>
                ))}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <div className="knoepfe">
        <button onClick={neueOption}>{optionLabel} hinzufügen</button>
        <button className="leise" onClick={neuesKriterium}>Kriterium hinzufügen</button>
      </div>
    </>
  );
}

function BuchhaltungEditor({ b, setze }: { b: Buchhaltung; setze: (b: Buchhaltung, protokoll?: string) => void }) {
  return (
    <>
      <p className="klein">Halte zu jedem Kriterium deine Einschätzung fest und entscheide dann mit eigener Begründung.</p>
      {BUCHHALTUNG_KRITERIEN.map((k) => (
        <label key={k.key} className="feldzeile frage">
          <span><strong>{k.titel}:</strong> {k.frage}</span>
          <textarea rows={2} value={b[k.key]} placeholder="offen" onChange={(e) => setze({ ...b, [k.key]: e.target.value })} />
        </label>
      ))}
      <label className="feldzeile">
        <span>Deine Entscheidung</span>
        <select
          value={b.entscheidung}
          onChange={(e) => {
            const w = e.target.value as Buchhaltung['entscheidung'];
            setze({ ...b, entscheidung: w, entschiedenAm: w ? new Date().toISOString() : undefined }, w ? `Buchhaltung: Entscheidung der Person „${w}“` : 'Buchhaltung: Entscheidung zurückgenommen');
          }}
        >
          <option value="">– offen –</option>
          <option>selbst buchen</option>
          <option>Steuerberatung beauftragen</option>
          <option>gemischt</option>
        </select>
      </label>
      <label className="feldzeile frage">
        <span>Deine Begründung</span>
        <textarea rows={2} value={b.begruendung} placeholder="offen" onChange={(e) => setze({ ...b, begruendung: e.target.value })} />
      </label>
      {b.entscheidung && !b.begruendung.trim() && <p className="warnbox klein">Die Entscheidung ist erst mit deiner Begründung dokumentiert.</p>}
    </>
  );
}

export function AusloeserInhalt({ id, kompakt }: { id: string; kompakt?: boolean }) {
  const a = AUSLOESER.find((x) => x.id === id);
  if (!a) return null;
  return (
    <div className={`karte ausloeser ${kompakt ? 'kompakt' : ''}`} data-testid="ausloeser">
      <div className="karte-kopf">
        <span className="badge grau">Feste Information der App</span>
        <strong>{a.titel}</strong>
      </div>
      <div className="klein">Allgemeine Kriterien (keine Bewertung deines Falls):</div>
      <ul className="hinweise">{a.kriterien.map((k) => <li key={k}>{k}</li>)}</ul>
      <div className="klein"><strong>Unterlagen:</strong> {a.unterlagen.join(', ')}</div>
      <div className="klein"><strong>Zuständig:</strong> {a.stelle}</div>
      <NormLinks normen={a.normen} />
    </div>
  );
}

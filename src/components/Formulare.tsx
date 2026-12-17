import { eur, rechne } from '../rechnung';
import { WAHLFELDER } from '../regelbasis';
import type { Plan, Stammdaten, Wahlfelder } from '../types';

interface Props {
  stammdaten: Stammdaten;
  wahlfelder: Wahlfelder;
  plan: Plan;
  bestaetigt: Record<string, string>;
  setzeStammdaten: (feld: keyof Stammdaten, wert: string | boolean) => void;
  setzeWahlfeld: (feld: keyof Wahlfelder, wert: string) => void;
  bestaetige: (feld: string, wert: string) => void;
  uebergabepaket: () => void;
}

const FELDER: { key: keyof Stammdaten; label: string; typ?: string }[] = [
  { key: 'name', label: 'Vor- und Nachname' },
  { key: 'geschaeftsbezeichnung', label: 'Geschäftsbezeichnung' },
  { key: 'anschriftBetrieb', label: 'Anschrift der Betriebsstätte' },
  { key: 'anschriftWohnung', label: 'Wohnanschrift' },
  { key: 'email', label: 'E-Mail (Impressum)' },
  { key: 'beginn', label: 'Beginn der Tätigkeit', typ: 'date' },
];

const SCHALTER: { key: keyof Stammdaten; label: string }[] = [
  { key: 'bezugAlg', label: 'Ich beziehe Arbeitslosengeld' },
  { key: 'handwerk', label: 'Tätigkeit ist (möglicherweise) Handwerk' },
  { key: 'elektronischeKasse', label: 'Ich nutze eine elektronische Kasse' },
  { key: 'website', label: 'Ich plane eine Website' },
];

export function Formulare(p: Props) {
  const sd = p.stammdaten;
  const e = rechne(p.plan);
  const umsatz = e ? String(Math.round(e.jahr.umsatz)) : '';
  const gewinn = e ? String(Math.round(e.jahr.ergebnis)) : '';
  const rechenwert = (feld: string, wert: string, label: string) => {
    const best = p.bestaetigt[feld];
    const aktuell = best === wert;
    return (
      <tr>
        <td>{label}</td>
        <td>{wert ? eur(Number(wert)) : '–'}</td>
        <td className="klein">Rechnung (Szenario wahrscheinlich)</td>
        <td>
          {!wert ? (
            '–'
          ) : aktuell ? (
            <span className="badge gruen">bestätigt</span>
          ) : (
            <button className="primaer klein-knopf" onClick={() => p.bestaetige(feld, wert)}>
              {best ? 'geändert – erneut bestätigen' : 'Bestätigen'}
            </button>
          )}
        </td>
      </tr>
    );
  };

  return (
    <div className="tab-inhalt">
      <div className="zeile">
        <h2>Formulare vorbereiten</h2>
        <button onClick={p.uebergabepaket}>Übergabepaket herunterladen</button>
      </div>
      <p className="klein">
        Jede Angabe wird einmal erfasst und in alle Formulare übernommen. Die App sendet nichts ab. Absenden und Unterschrift bleiben bei dir (Gewerbeanzeige über das Landesportal, Fragebogen über ELSTER).
      </p>

      <h3>Deine Angaben</h3>
      <div className="formular">
        {FELDER.map((f) => (
          <label key={f.key} className="feldzeile">
            <span>{f.label}</span>
            <input type={f.typ ?? 'text'} value={String(sd[f.key] ?? '')} onChange={(ev) => p.setzeStammdaten(f.key, ev.target.value)} />
          </label>
        ))}
        <label className="feldzeile">
          <span>Tätigkeit (Unternehmenszweck)</span>
          <textarea rows={2} value={sd.taetigkeit} onChange={(ev) => p.setzeStammdaten('taetigkeit', ev.target.value)} />
        </label>
        {sd.taetigkeit && (
          <label className="feldzeile">
            <span />
            <span>
              <input type="checkbox" checked={sd.taetigkeitBestaetigt} onChange={(ev) => p.setzeStammdaten('taetigkeitBestaetigt', ev.target.checked)} /> Ich bestätige diese Formulierung für die Gewerbeanzeige
            </span>
          </label>
        )}
        {SCHALTER.map((f) => (
          <label key={f.key} className="feldzeile">
            <span />
            <span>
              <input type="checkbox" checked={Boolean(sd[f.key])} onChange={(ev) => p.setzeStammdaten(f.key, ev.target.checked)} /> {f.label}
            </span>
          </label>
        ))}
      </div>

      <h3>Gewerbeanzeige (Vorschau)</h3>
      <p className="klein">Zuständig: Gewerbeamt, meist über das Landesportal. Frist: mit Beginn (§ 14 Abs. 1 GewO).</p>
      {sd.bezugAlg && <p className="warnbox">Du beziehst Arbeitslosengeld: Den Antrag auf Gründungszuschuss vor Aufnahme der Tätigkeit stellen (§ 324 Abs. 1 SGB III), also vor der Gewerbeanzeige.</p>}
      <table className="vorschau">
        <tbody>
          <Zeile label="Name" wert={sd.name} />
          <Zeile label="Betriebsstätte" wert={sd.anschriftBetrieb} />
          <Zeile label="Beginn" wert={sd.beginn} />
          <Zeile label="Tätigkeit" wert={sd.taetigkeitBestaetigt ? sd.taetigkeit : ''} leer={sd.taetigkeit && !sd.taetigkeitBestaetigt ? 'noch nicht bestätigt' : undefined} />
          <Zeile label="Rechtsform" wert={p.wahlfelder.rechtsform} leer="Wahlfeld – füllst du selbst" />
        </tbody>
      </table>

      <h3>Fragebogen zur steuerlichen Erfassung (Vorschau)</h3>
      <p className="klein">Zuständig: Finanzamt, über ELSTER. Frist: binnen eines Monats nach Eröffnung (§ 138 Abs. 1b AO).</p>
      <table className="vorschau">
        <tbody>
          <Zeile label="Name" wert={sd.name} />
          <Zeile label="Wohnanschrift" wert={sd.anschriftWohnung} />
          <Zeile label="Betriebsstätte" wert={sd.anschriftBetrieb} />
          <Zeile label="Beginn" wert={sd.beginn} />
          <Zeile label="Tätigkeit" wert={sd.taetigkeitBestaetigt ? sd.taetigkeit : ''} />
        </tbody>
      </table>
      <p className="klein">Werte aus der Rechnung bestimmen Vorauszahlungen und müssen von dir bestätigt werden, bevor sie ins Formular gehen.</p>
      <table className="vorschau">
        <tbody>
          {rechenwert('umsatzJahr1', umsatz, 'Voraussichtlicher Umsatz im Eröffnungsjahr')}
          {rechenwert('gewinnJahr1', gewinn, 'Voraussichtlicher Gewinn im Eröffnungsjahr')}
        </tbody>
      </table>

      <h3>Wahlfelder mit Rechtsfolge</h3>
      <p className="klein">Diese Felder bleiben leer, bis du sie selbst füllst. Die App und die KI geben keine Empfehlung.</p>
      {WAHLFELDER.map((w) => (
        <div key={w.key} className="wahlfeld">
          <label className="feldzeile">
            <span>{w.label}</span>
            <select value={p.wahlfelder[w.key]} onChange={(ev) => p.setzeWahlfeld(w.key, ev.target.value)}>
              <option value="">– leer –</option>
              {w.optionen.map((o) => <option key={o}>{o}</option>)}
            </select>
          </label>
          <div className="klein">
            {w.erlaeuterung} Zuständig: {w.stelle}.{' '}
            {w.normen.map((n) => <a key={n.url} href={n.url} target="_blank" rel="noreferrer">{n.label}</a>).reduce<React.ReactNode[]>((acc, el, i) => (i ? [...acc, ', ', el] : [el]), [])}
          </div>
        </div>
      ))}

      {sd.website && (
        <>
          <h3>Impressum (Vorschau)</h3>
          <p className="klein">Pflichtangaben nach § 5 Abs. 1 DDG, u. a. Nr. 1 und 2. Freischaltung erst nach der Gewerbeanzeige.</p>
          <pre className="impressum">{[sd.geschaeftsbezeichnung, sd.name, sd.anschriftBetrieb, sd.email && `E-Mail: ${sd.email}`].filter(Boolean).join('\n') || '–'}</pre>
        </>
      )}
    </div>
  );
}

function Zeile({ label, wert, leer }: { label: string; wert: string; leer?: string }) {
  return (
    <tr>
      <td>{label}</td>
      <td>{wert || <span className="klein grau">{leer ?? 'fehlt'}</span>}</td>
    </tr>
  );
}

import { eur, rechne } from '../rechnung';
import { WAHLFELDER, g } from '../regelbasis';
import type { Kasse, Plan, Stammdaten, Wahlfelder } from '../types';
import { HANDWERK_UNTERLAGEN, fristen } from '../vorbereitung';
import { NormLinks } from './NormLinks';

interface Props {
  stammdaten: Stammdaten;
  wahlfelder: Wahlfelder;
  plan: Plan;
  kasse: Kasse;
  setzeKasse: (k: Kasse) => void;
  erledigt: Record<string, boolean>;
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
  { key: 'ustIdNr', label: 'USt-IdNr. (falls vorhanden)' },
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

      {sd.handwerk && (
        <>
          <h3>Handwerkskammer</h3>
          <p className="klein">
            Allgemein gibt es zwei Wege. Zulassungspflichtige Handwerke (Anlage A der Handwerksordnung) werden in die Handwerksrolle eingetragen (§ 7 HwO). Zulassungsfreie und handwerksähnliche Gewerbe (Anlage B) sind der Handwerkskammer unverzüglich anzuzeigen (§ 18 HwO). Die App ordnet deine Tätigkeit nicht zu. Das klärst du mit der Handwerkskammer.
          </p>
          <p className="klein"><strong>Unterlagen für das Gespräch:</strong> {HANDWERK_UNTERLAGEN.join(', ')}. Deine Tätigkeit laut Angaben: {sd.taetigkeit || 'noch offen'}.</p>
        </>
      )}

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
          <pre className="impressum">{impressum(sd) || '–'}</pre>
          <p className="klein">
            Nr. 1: Name und Anschrift. Nr. 2: schnelle elektronische Kontaktaufnahme einschließlich E-Mail{!sd.email && ' (E-Mail fehlt noch)'}. Nr. 6: USt-IdNr., falls vorhanden. Bei erlaubnispflichtiger Tätigkeit kommt die Aufsichtsbehörde dazu (Nr. 3), bei Registereintrag das Register (Nr. 4). Ob das für dich zutrifft, klärst du selbst.
          </p>
        </>
      )}

      {sd.elektronischeKasse && <Kassenmitteilung k={p.kasse} setze={p.setzeKasse} name={sd.name} erledigt={Boolean(p.erledigt['P-19'])} />}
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

export const impressum = (sd: Stammdaten) =>
  [sd.geschaeftsbezeichnung, sd.name, sd.anschriftBetrieb, sd.email && `E-Mail: ${sd.email}`, sd.ustIdNr && `USt-IdNr.: ${sd.ustIdNr}`].filter(Boolean).join('\n');

// A-13: Entwurf der Mitteilung nach § 146a Abs. 4 AO. Die Steuernummer trägt die Person selbst ein.
const KASSENFELDER: { key: keyof Kasse; label: string; typ?: string; platzhalter?: string }[] = [
  { key: 'tseArt', label: 'Art der zertifizierten technischen Sicherheitseinrichtung', platzhalter: 'z. B. laut Hersteller' },
  { key: 'systemArt', label: 'Art des elektronischen Aufzeichnungssystems', platzhalter: 'z. B. Registrierkasse, App-Kasse' },
  { key: 'anzahl', label: 'Anzahl der Aufzeichnungssysteme' },
  { key: 'seriennummer', label: 'Seriennummer' },
  { key: 'anschaffung', label: 'Datum der Anschaffung', typ: 'date' },
  { key: 'ausserbetrieb', label: 'Datum der Außerbetriebnahme (falls zutreffend)', typ: 'date' },
];

function Kassenmitteilung({ k, setze, name, erledigt }: { k: Kasse; setze: (k: Kasse) => void; name: string; erledigt: boolean }) {
  const frist = fristen('', { bezugAlg: false, kasseAngeschafft: k.anschaffung })[0];
  return (
    <>
      <h3>Mitteilung des elektronischen Aufzeichnungssystems (Entwurf)</h3>
      <p className="klein">
        Mitteilung an das Finanzamt nach amtlich vorgeschriebenem Datensatz über Datenfernübertragung, innerhalb eines Monats nach Anschaffung oder Außerbetriebnahme (§ 146a Abs. 4 AO). Die App übermittelt nichts.
        {frist && <> Frist laut deinem Anschaffungsdatum: <strong>{frist.datum.toLocaleDateString('de-DE')}</strong>{erledigt && ' (Schritt P-19 erledigt)'}.</>}
      </p>
      <div className="formular">
        {KASSENFELDER.map((f) => (
          <label key={f.key} className="feldzeile">
            <span>{f.label}</span>
            <input type={f.typ ?? 'text'} placeholder={f.platzhalter} value={k[f.key]} onChange={(e) => setze({ ...k, [f.key]: e.target.value })} />
          </label>
        ))}
      </div>
      <table className="vorschau">
        <tbody>
          <Zeile label="1. Name" wert={name} />
          <Zeile label="2. Steuernummer" wert="" leer="trägst du selbst ein" />
          <Zeile label="3. Art der Sicherheitseinrichtung" wert={k.tseArt} />
          <Zeile label="4. Art des Aufzeichnungssystems" wert={k.systemArt} />
          <Zeile label="5. Anzahl" wert={k.anzahl} />
          <Zeile label="6. Seriennummer" wert={k.seriennummer} />
          <Zeile label="7. Anschaffung" wert={k.anschaffung} />
          <Zeile label="8. Außerbetriebnahme" wert={k.ausserbetrieb} leer="–" />
        </tbody>
      </table>
      <NormLinks normen={[g('ao_1977', '146a', '§ 146a Abs. 4 AO')]} />
    </>
  );
}

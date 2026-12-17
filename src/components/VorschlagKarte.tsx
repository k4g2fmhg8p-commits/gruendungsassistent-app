import { useState } from 'react';
import type { Satz, Status, Vorschlag } from '../types';
import { Markdown } from './Markdown';

const TITEL: Record<string, string> = {
  umsatzposition: 'Umsatzposition',
  kosten: 'Laufende Kosten',
  investition: 'Investition',
  einmalkosten: 'Einmalkosten',
  finanzierung: 'Finanzierung',
  entnahme: 'Privatentnahme',
  puffer: 'Puffer',
  tragbarer_verlust: 'Tragbarer Verlust',
  saison: 'Saisonfaktoren',
  szenario: 'Szenario',
  stammdaten: 'Angabe für Formulare',
  abschnitt: 'Entwurf Businessplan-Abschnitt',
};

const LABEL: Record<string, string> = {
  name: 'Bezeichnung',
  menge: 'Menge je Monat',
  preis: 'Preis netto (€)',
  wareneinsatz_prozent: 'Wareneinsatz (% vom Preis)',
  betrag: 'Betrag (€)',
  nutzungsdauer_jahre: 'Nutzungsdauer (Jahre)',
  finanzierungsart: 'Art',
  monate: 'Monate',
  zins_prozent: 'Zins (% p. a.)',
  laufzeit_monate: 'Laufzeit (Monate)',
  tilgungsfrei_monate: 'Tilgungsfrei (Monate)',
  faktoren: 'Faktoren Jan–Dez',
  szenario: 'Szenario',
  menge_prozent: 'Menge (% vom Plan)',
  preis_prozent: 'Preis (% vom Plan)',
  kosten_prozent: 'Kosten (% vom Plan)',
  ohne_zuschuss: 'ohne Zuschuss',
  nicht_angegeben: 'nicht angegeben',
  feld: 'Feld',
  wert: 'Wert',
  kapitel: 'Kapitel',
  text: 'Text',
  ungepruefte_annahmen: 'Ungeprüfte Annahmen',
};

const META = ['art', 'begruendung', 'quelle', 'gegenargument', 'unguenstiger_wert', 'ersetzt_id', 'rueckfrage_bank', 'saetze'];

const HERKUNFT_TEXT: Record<Satz['herkunft'], string> = {
  Antwort: 'deine Antwort',
  Regelbasis: 'Regelbasis',
  Rechnung: 'Rechnung der App',
  ungeprüft: 'ungeprüft',
};

export function SatzListe({ saetze }: { saetze: Satz[] }) {
  return (
    <ol className="saetze">
      {saetze.map((x, i) => (
        <li key={i} className={x.herkunft === 'ungeprüft' ? 'ungeprueft' : ''}>
          {x.text}{' '}
          <span className={`badge ${x.herkunft === 'ungeprüft' ? 'gelb' : 'grau'}`} title={x.beleg}>
            {HERKUNFT_TEXT[x.herkunft]}
          </span>
          <span className="klein grau"> {x.beleg}</span>
        </li>
      ))}
    </ol>
  );
}

interface Props {
  v: Vorschlag;
  entscheide: (v: Vorschlag, entscheidung: 'übernommen' | 'geändert' | 'verworfen', daten: Record<string, unknown>, status: Status) => void;
}

export function VorschlagKarte({ v, entscheide }: Props) {
  const [bearbeiten, setBearbeiten] = useState(false);
  const [daten, setDaten] = useState<Record<string, unknown>>(v.daten);
  const felder = Object.keys(v.daten).filter((k) => !META.includes(k));
  const offen = v.entscheidung === 'offen';
  const istPlan = v.art !== 'stammdaten' && v.art !== 'abschnitt';
  const geaendert = JSON.stringify(daten) !== JSON.stringify(v.daten);
  // A-01: Umsatz- und Kostenannahmen ohne Begründung der Person nur als „ungeprüft“.
  const ohneBegruendung = (v.art === 'umsatzposition' || v.art === 'kosten') && !v.begruendung?.trim();

  const setze = (k: string, roh: string | boolean) => {
    const alt = v.daten[k];
    let wert: unknown = roh;
    if (typeof alt === 'number') wert = roh === '' ? '' : Number(String(roh).replace(',', '.'));
    if (Array.isArray(alt)) wert = String(roh).split(/[;\n]|,\s/).map((x) => x.trim()).filter(Boolean).map((x) => (typeof alt[0] === 'number' ? Number(x.replace(',', '.')) : x));
    setDaten({ ...daten, [k]: wert });
  };

  const anzeigen = (x: unknown) => (Array.isArray(x) ? x.join(typeof x[0] === 'number' ? ', ' : '; ') : typeof x === 'boolean' ? (x ? 'ja' : 'nein') : String(x ?? ''));

  const uebernehmen = (status: Status) => entscheide(v, geaendert ? 'geändert' : 'übernommen', daten, status);

  return (
    <div className={`karte ${offen ? 'offen' : 'erledigt'}`} data-testid="vorschlag">
      <div className="karte-kopf">
        <span className="badge ki">KI-Vorschlag {v.id}</span>
        <strong>{TITEL[v.art] ?? v.art}</strong>
        {!offen && <span className={`badge ${v.entscheidung === 'verworfen' ? 'grau' : 'gruen'}`}>{v.entscheidung}</span>}
      </div>

      {v.art === 'abschnitt' && !bearbeiten ? (
        <>
          <div className="feldzeile"><span>Kapitel</span><b>{String(daten.kapitel)}</b></div>
          {Array.isArray(daten.saetze) ? (
            <div className="entwurf"><SatzListe saetze={daten.saetze as Satz[]} /></div>
          ) : (
            <div className="entwurf"><Markdown text={String(daten.text)} /></div>
          )}
          {Array.isArray(daten.ungepruefte_annahmen) && daten.ungepruefte_annahmen.length > 0 && (
            <div className="klein">Ungeprüft: {(daten.ungepruefte_annahmen as string[]).join('; ')}</div>
          )}
        </>
      ) : (
        <div className="felder">
          {felder.map((k) => (
            <label key={k} className="feldzeile">
              <span>{LABEL[k] ?? k}</span>
              {bearbeiten && offen && k !== 'art' && k !== 'feld' && k !== 'kapitel' ? (
                typeof v.daten[k] === 'boolean' ? (
                  <input type="checkbox" checked={Boolean(daten[k])} onChange={(e) => setze(k, e.target.checked)} />
                ) : k === 'text' ? (
                  <textarea rows={8} value={String(daten[k] ?? '')} onChange={(e) => setze(k, e.target.value)} />
                ) : (
                  <input value={anzeigen(daten[k])} onChange={(e) => setze(k, e.target.value)} />
                )
              ) : (
                <b>{anzeigen(daten[k])}</b>
              )}
            </label>
          ))}
        </div>
      )}

      {(v.begruendung || v.quelle) && (
        <div className="klein">
          {v.begruendung && <div>Begründung: {v.begruendung}</div>}
          {v.quelle && <div>Quelle: {v.quelle}</div>}
        </div>
      )}
      {typeof v.daten.rueckfrage_bank === 'string' && (
        <div className="advocatus">
          <span className="badge ki">KI-Rückfrage aus Sicht der Hausbank</span>
          <div>{v.daten.rueckfrage_bank}</div>
        </div>
      )}
      {(v.gegenargument || v.unguenstigerWert) && (
        <div className="advocatus">
          <span className="badge ki">KI-Anregung · Advocatus Diaboli</span>
          {v.gegenargument && <div>{v.gegenargument}</div>}
          {v.unguenstigerWert && <div>Ungünstigerer Wert: {v.unguenstigerWert}</div>}
        </div>
      )}

      {offen && (
        <div className="knoepfe">
          {istPlan ? (
            <>
              <button className="primaer" onClick={() => uebernehmen('ungeprüft')}>Übernehmen (ungeprüft)</button>
              <button
                onClick={() => uebernehmen('geprüft')}
                disabled={ohneBegruendung}
                title={ohneBegruendung ? 'Ohne deine Begründung bleibt die Annahme ungeprüft' : 'Nur wählen, wenn du einen Beleg hast, z. B. ein Angebot'}
              >
                Übernehmen (geprüft)
              </button>
            </>
          ) : (
            <button className="primaer" onClick={() => uebernehmen('geprüft')}>{v.art === 'abschnitt' ? 'Bestätigen' : 'Bestätigen'}</button>
          )}
          <button onClick={() => setBearbeiten(!bearbeiten)}>{bearbeiten ? 'Fertig' : 'Ändern'}</button>
          <button className="leise" onClick={() => entscheide(v, 'verworfen', v.daten, 'ungeprüft')}>Verwerfen</button>
          {geaendert && <span className="klein">geändert</span>}
          {ohneBegruendung && <span className="klein">Keine Begründung angegeben: nur „ungeprüft“ möglich.</span>}
          {v.art === 'abschnitt' && bearbeiten && <span className="klein">Nach einer Änderung gilt der Text als von dir geschrieben.</span>}
        </div>
      )}
    </div>
  );
}

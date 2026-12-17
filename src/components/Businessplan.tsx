import { useState } from 'react';
import { annahmenListe } from '../rechnung';
import { GLIEDERUNG } from '../regelbasis';
import type { Abschnitt, Plan } from '../types';
import { Markdown } from './Markdown';
import { SatzListe } from './VorschlagKarte';

interface Props {
  abschnitte: Abschnitt[];
  plan: Plan;
  setzeAbschnitt: (kapitel: string, text: string, status: Abschnitt['status']) => void;
  frageKI: (text: string) => void;
  kiBereit: boolean;
  exportiere: () => void;
  veraltet: string[];
  bankunterlagen: { label: string; ok: boolean; hinweis?: string }[];
}

export function Businessplan({ abschnitte, plan, setzeAbschnitt, frageKI, kiBereit, exportiere, veraltet, bankunterlagen }: Props) {
  const [bearbeite, setBearbeite] = useState<string | null>(null);
  const [text, setText] = useState('');
  const ungeprueft = [
    ...annahmenListe(plan).filter((a) => a.status === 'ungeprüft').map((a) => `${a.bereich}: ${a.name} (${a.wert})`),
    ...abschnitte.flatMap((a) => a.ungepruefteAnnahmen.map((u) => `${a.kapitel}: ${u}`)),
  ];
  const ohneZusammenfassung = abschnitte.filter((a) => a.kapitel !== 'Zusammenfassung');
  const fertig = ohneZusammenfassung.filter((a) => a.status === 'bestätigt').length;

  return (
    <div className="tab-inhalt">
      <div className="zeile">
        <h2>Businessplan</h2>
        <button onClick={exportiere}>Als Markdown herunterladen</button>
      </div>
      <p className="klein">
        Jeder Abschnitt entsteht als Entwurf aus deinen Antworten und gilt erst, wenn du ihn bestätigst. Stand: {fertig} von {ohneZusammenfassung.length} Kapiteln bestätigt.
      </p>

      {veraltet.map((v) => (
        <p key={v} className="warnbox klein" data-testid="veraltet">{v}</p>
      ))}

      <h3>Checkliste Pflichtteile</h3>
      <ul className="checkliste">
        {abschnitte.map((a) => (
          <li key={a.kapitel} className={a.status === 'bestätigt' ? 'ok' : a.status === 'Entwurf' ? 'halb' : 'fehlt'}>
            {a.kapitel}: {a.status === 'leer' ? 'fehlt' : a.status}
          </li>
        ))}
      </ul>

      <h3>Unterlagen für die Bank</h3>
      <p className="klein">Die App prüft nur, ob etwas vorliegt, nicht den Inhalt. Sie ergänzt nichts.</p>
      <ul className="checkliste">
        {bankunterlagen.map((b) => (
          <li key={b.label} className={b.ok ? 'ok' : 'fehlt'}>
            {b.label}: {b.ok ? 'liegt vor' : b.hinweis ?? 'fehlt'}
          </li>
        ))}
      </ul>

      {abschnitte.map((a) => {
        const g = GLIEDERUNG.find((x) => x.kapitel === a.kapitel);
        const istZusammenfassung = a.kapitel === 'Zusammenfassung';
        return (
          <article key={a.kapitel} className="abschnitt">
            <div className="zeile">
              <h3>{a.kapitel}</h3>
              <span className={`badge ${a.status === 'bestätigt' ? 'gruen' : a.status === 'Entwurf' ? 'gelb' : 'grau'}`}>{a.status}</span>
            </div>
            {g && <div className="klein">Leitfragen: {g.leitfragen.join(' ')}</div>}
            {bearbeite === a.kapitel ? (
              <>
                <textarea rows={8} value={text} onChange={(e) => setText(e.target.value)} />
                <div className="knoepfe">
                  <button className="primaer" onClick={() => { setzeAbschnitt(a.kapitel, text, 'bestätigt'); setBearbeite(null); }}>Speichern und bestätigen</button>
                  <button onClick={() => { setzeAbschnitt(a.kapitel, text, 'Entwurf'); setBearbeite(null); }}>Als Entwurf speichern</button>
                  <button className="leise" onClick={() => setBearbeite(null)}>Abbrechen</button>
                </div>
              </>
            ) : (
              <>
                {a.saetze ? (
                  <details className="entwurf">
                    <summary><Markdown text={a.text} /></summary>
                    <div className="klein">Herkunft je Satz:</div>
                    <SatzListe saetze={a.saetze} />
                  </details>
                ) : a.text ? (
                  <div className="entwurf"><Markdown text={a.text} /></div>
                ) : (
                  <p className="klein">Noch kein Text.</p>
                )}
                {a.ungepruefteAnnahmen.length > 0 && <div className="klein">Ungeprüft: {a.ungepruefteAnnahmen.join('; ')}</div>}
                <div className="knoepfe">
                  <button onClick={() => { setBearbeite(a.kapitel); setText(a.text); }}>{a.text ? 'Bearbeiten' : 'Selbst schreiben'}</button>
                  {a.status === 'Entwurf' && <button className="primaer" onClick={() => setzeAbschnitt(a.kapitel, a.text, 'bestätigt')}>Bestätigen</button>}
                  {kiBereit && !istZusammenfassung && (
                    <button onClick={() => frageKI(`Lass uns das Kapitel „${a.kapitel}“ des Businessplans erarbeiten. Stell mir die Leitfragen dazu.`)}>Mit KI erarbeiten</button>
                  )}
                  {kiBereit && istZusammenfassung && (
                    <button
                      disabled={fertig < ohneZusammenfassung.length}
                      title={fertig < ohneZusammenfassung.length ? 'Erst alle anderen Kapitel bestätigen' : ''}
                      onClick={() => frageKI('Bitte entwirf jetzt die Zusammenfassung aus den bestätigten Abschnitten, mit der Liste der ungeprüften Annahmen.')}
                    >
                      Zusammenfassung entwerfen lassen
                    </button>
                  )}
                </div>
              </>
            )}
          </article>
        );
      })}

      <h3>Ungeprüfte Annahmen ({ungeprueft.length})</h3>
      <p className="klein">Diese Liste gehört vor jeder Weitergabe des Plans dazu.</p>
      {ungeprueft.length ? <ul className="hinweise">{ungeprueft.map((u, i) => <li key={i}>{u}</li>)}</ul> : <p className="klein">Keine.</p>}
    </div>
  );
}

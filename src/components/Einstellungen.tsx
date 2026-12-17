import { useState } from 'react';
import type { Einstellungen as E, Weitergabe } from '../types';

interface Props {
  e: E;
  speichern: (e: E) => void;
  schliessen: () => void;
  beispiel: () => void;
  zuruecksetzen: () => void;
  sichern: () => void;
  laden: (datei: File) => void;
  nutzung: { input: number; output: number; cacheRead: number; anfragen: number };
  einwilligung?: string;
  weitergaben: Weitergabe[];
  widerrufen: () => void;
}

export function Einstellungen(p: Props) {
  const [e, setE] = useState<E>(p.e);
  const kosten = (p.nutzung.input * 4 + p.nutzung.cacheRead * 0.2 + p.nutzung.output * 20) / 1e6;

  return (
    <div className="overlay" role="dialog" aria-modal="true" aria-label="Einstellungen">
      <div className="dialog">
        <div className="zeile">
          <h2>Einstellungen</h2>
          <button className="leise" onClick={p.schliessen} aria-label="Schließen">✕</button>
        </div>

        <h3>Claude API</h3>
        <label className="feldzeile">
          <span>API-Schlüssel</span>
          <input type="password" autoComplete="off" placeholder="sk-ant-…" value={e.apiKey} onChange={(ev) => setE({ ...e, apiKey: ev.target.value.trim() })} />
        </label>
        <p className="klein">
          Den Schlüssel legst du in der Claude Console unter „API Keys“ an. Er wird nur in diesem Browser gespeichert (localStorage) und nur an api.anthropic.com gesendet. Die Kosten laufen über dein Console-Konto. Lege am besten einen eigenen Schlüssel mit Ausgabenlimit für diese App an.
        </p>
        <label className="feldzeile">
          <span>Modell</span>
          <input value={e.modell} onChange={(ev) => setE({ ...e, modell: ev.target.value.trim() })} />
        </label>
        <label className="feldzeile">
          <span>Denktiefe (effort)</span>
          <select value={e.effort} onChange={(ev) => setE({ ...e, effort: ev.target.value as E['effort'] })}>
            <option value="low">niedrig</option>
            <option value="medium">mittel</option>
            <option value="high">hoch</option>
            <option value="xhigh">sehr hoch</option>
          </select>
        </label>
        <label className="feldzeile">
          <span>Intensität der Rückfragen</span>
          <select value={e.intensitaet} onChange={(ev) => setE({ ...e, intensitaet: ev.target.value as E['intensitaet'] })}>
            <option value="knapp">knapp</option>
            <option value="normal">normal</option>
            <option value="gründlich">gründlich</option>
          </select>
        </label>
        <label className="feldzeile">
          <span>Denkweg anzeigen</span>
          <input type="checkbox" checked={e.denkwegZeigen} onChange={(ev) => setE({ ...e, denkwegZeigen: ev.target.checked })} />
        </label>
        <label className="feldzeile">
          <span>Antworten automatisch vorlesen</span>
          <input type="checkbox" checked={e.vorlesen} onChange={(ev) => setE({ ...e, vorlesen: ev.target.checked })} />
        </label>
        <p className="klein">Spracheingabe und Vorlesen nutzen die Sprachfunktionen deines Browsers bzw. Geräts (bei Safari: Apple). Die Spracheingabe gibt es nicht in jedem Browser.</p>
        <div className="knoepfe">
          <button className="primaer" onClick={() => { p.speichern(e); p.schliessen(); }}>Speichern</button>
        </div>

        <h3>Datenschutz</h3>
        <p className="klein">
          Dein Arbeitsstand bleibt in diesem Browser. Die Dialoginhalte gehen zur Verarbeitung an die Anthropic API (USA). Gib bitte keine Steuer-ID, Bankverbindung oder Gesundheitsdaten ein. Zum Ausprobieren eignen sich fiktive Angaben.
        </p>

        <h3>Einwilligung und Weitergabeprotokoll</h3>
        <p className="klein">
          {p.einwilligung ? (
            <>
              Einwilligung in die Übermittlung erteilt am {new Date(p.einwilligung).toLocaleString('de-DE')}.{' '}
              <button className="link" onClick={p.widerrufen}>Widerrufen</button>
            </>
          ) : (
            'Keine Einwilligung erteilt. Vor der ersten Nachricht fragt die App danach.'
          )}
        </p>
        {p.weitergaben.length > 0 ? (
          <details>
            <summary className="klein">{p.weitergaben.length} Übermittlungen protokolliert</summary>
            <ul className="hinweise klein">
              {p.weitergaben.map((w) => (
                <li key={w.zeit}>
                  {new Date(w.zeit).toLocaleString('de-DE')}: an {w.empfaenger}, Modell {w.modell}, {w.anfragen} Anfrage(n), {w.eingabeToken.toLocaleString('de-DE')} Eingabe-Token. Grundlage: {w.rechtsgrundlage}
                </li>
              ))}
            </ul>
          </details>
        ) : (
          <p className="klein">Noch keine Übermittlung.</p>
        )}

        <h3>Arbeitsstand</h3>
        <div className="knoepfe">
          <button onClick={() => { p.beispiel(); p.schliessen(); }}>Fiktives Beispiel laden</button>
          <button onClick={p.sichern}>Stand sichern (JSON)</button>
          <label className="knopf">
            Stand laden
            <input type="file" accept="application/json" hidden onChange={(ev) => ev.target.files?.[0] && p.laden(ev.target.files[0])} />
          </label>
          <button className="gefahr" onClick={() => { if (confirm('Gesamten Arbeitsstand und Dialog löschen?')) { p.zuruecksetzen(); p.schliessen(); } }}>Alles löschen</button>
        </div>

        <h3>Verbrauch dieser Sitzung</h3>
        <p className="klein">
          {p.nutzung.anfragen} Anfragen · {p.nutzung.input.toLocaleString('de-DE')} Eingabe-Token · {p.nutzung.cacheRead.toLocaleString('de-DE')} aus dem Cache · {p.nutzung.output.toLocaleString('de-DE')} Ausgabe-Token · grob geschätzt {kosten.toLocaleString('de-DE', { style: 'currency', currency: 'USD' })} (Listenpreis Claude Opus 5.5, ohne Gewähr)
        </p>
      </div>
    </div>
  );
}

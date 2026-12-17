import type { BetaMessageParam } from '@anthropic-ai/sdk/resources/beta/messages/messages';
import { useEffect, useRef, useState } from 'react';
import { BEGRUESSUNG } from '../prompt';
import { neueErkennung, spracheingabeVerfuegbar, vorlesen } from '../sprache';
import { erkenneAusloeser } from '../vorbereitung';
import { moeglicheFallbewertung, unbekannteNormen } from '../pruefung';
import type { Rueckfrage, Rueckmeldung, Status, Vorschlag } from '../types';
import { RueckfrageKarte, RueckmeldungKarte } from './Karten';
import { AusloeserInhalt } from './Vorbereitung';
import { Markdown } from './Markdown';
import { VorschlagKarte } from './VorschlagKarte';

export const STATUS_PRAEFIX = '[Statusmeldung der App]';

const WERKZEUG_TEXT: Record<string, string> = {
  stand_abrufen: 'liest den Stand der App',
  schritt_wechseln: 'aktualisiert den Zeitstrahl',
  planwert_vorschlagen: 'bereitet einen Planwert vor',
  angabe_vorschlagen: 'bereitet eine Angabe vor',
  abschnitt_entwerfen: 'entwirft einen Abschnitt',
  rueckfrage_stellen: 'formuliert eine Rückfrage',
  rueckmeldung_geben: 'formuliert eine Rückmeldung',
};

interface Props {
  verlauf: BetaMessageParam[];
  vorschlaege: Vorschlag[];
  rueckfragen: Rueckfrage[];
  rueckmeldungen: Rueckmeldung[];
  laeuft: boolean;
  liveText: string;
  liveDenken: string;
  liveWerkzeug: string;
  fehler: string;
  denkwegZeigen: boolean;
  hatSchluessel: boolean;
  senden: (text: string) => void;
  abbrechen: () => void;
  entscheide: (v: Vorschlag, e: 'übernommen' | 'geändert' | 'verworfen', daten: Record<string, unknown>, status: Status) => void;
  oeffneEinstellungen: () => void;
}

export function Chat(p: Props) {
  const [eingabe, setEingabe] = useState('');
  const [hoert, setHoert] = useState(false);
  const [micFehler, setMicFehler] = useState('');
  const erkennung = useRef<ReturnType<typeof neueErkennung>>(null);
  const ende = useRef<HTMLDivElement>(null);
  const mikrofon = spracheingabeVerfuegbar();

  const hoerenStart = () => {
    const r = neueErkennung();
    if (!r) return;
    setMicFehler('');
    const basis = eingabe.trim() ? eingabe.trim() + ' ' : '';
    r.lang = 'de-DE';
    r.continuous = true;
    r.interimResults = true;
    r.onresult = (e) => {
      let t = '';
      for (let i = 0; i < e.results.length; i++) t += e.results[i][0].transcript;
      setEingabe(basis + t);
    };
    r.onend = () => setHoert(false);
    r.onerror = (e) => {
      setHoert(false);
      if (e.error === 'not-allowed' || e.error === 'service-not-allowed') setMicFehler('Kein Zugriff aufs Mikrofon. Erlaube ihn in den Browser-Einstellungen.');
      else if (e.error !== 'no-speech' && e.error !== 'aborted') setMicFehler(`Spracheingabe: ${e.error}`);
    };
    erkennung.current = r;
    r.start();
    setHoert(true);
  };
  const hoerenStopp = () => {
    erkennung.current?.stop();
    setHoert(false);
  };
  const offen = p.vorschlaege.filter((v) => v.entscheidung === 'offen').length;

  useEffect(() => {
    ende.current?.scrollIntoView({ behavior: 'smooth', block: 'end' });
  }, [p.verlauf.length, p.liveText, p.vorschlaege.length]);

  const abschicken = () => {
    const t = eingabe.trim();
    if (!t || p.laeuft) return;
    if (hoert) hoerenStopp();
    p.senden(t);
    setEingabe('');
  };

  return (
    <section className="chat" aria-label="Dialog">
      <div className="verlauf">
        <div className="nachricht ki">
          <span className="badge ki">KI-Assistent</span>
          <Markdown text={BEGRUESSUNG} />
        </div>
        {p.verlauf.map((m, i) => (
          <Nachricht key={i} m={m} {...p} />
        ))}
        {p.laeuft && (
          <div className="nachricht ki live">
            <span className="badge ki">KI-Assistent</span>
            {p.denkwegZeigen && p.liveDenken && (
              <details className="denkweg" open>
                <summary>Denkweg (Zusammenfassung)</summary>
                <div className="klein">{p.liveDenken}</div>
              </details>
            )}
            {p.liveText ? <Markdown text={p.liveText} /> : <div className="klein puls">{p.liveWerkzeug ? `… ${WERKZEUG_TEXT[p.liveWerkzeug] ?? p.liveWerkzeug}` : '… denkt nach'}</div>}
          </div>
        )}
        {p.fehler && <div className="fehler" role="alert">{p.fehler}</div>}
        <div ref={ende} />
      </div>

      {!p.hatSchluessel && (
        <div className="hinweisbox">
          Für den Dialog brauchst du einen eigenen API-Schlüssel der Claude Console.{' '}
          <button className="link" onClick={p.oeffneEinstellungen}>Einstellungen öffnen</button>. Ohne Schlüssel kannst du im Arbeitsbereich das fiktive Beispiel durchrechnen.
        </div>
      )}
      {hoert && <div className="hinweisbox klein">Ich höre zu … Tippe auf ■, wenn du fertig bist, und dann auf Senden.</div>}
      {micFehler && <div className="hinweisbox klein">{micFehler}</div>}
      {offen > 0 && <div className="hinweisbox klein">{offen} Vorschlag/Vorschläge warten auf deine Entscheidung. Sie gelten erst, wenn du sie übernimmst.</div>}

      <div className="eingabe">
        <textarea
          rows={3}
          placeholder="Deine Nachricht … (Enter sendet, Umschalt+Enter für neue Zeile)"
          value={eingabe}
          onChange={(e) => setEingabe(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === 'Enter' && !e.shiftKey) {
              e.preventDefault();
              abschicken();
            }
          }}
          disabled={!p.hatSchluessel}
          aria-label="Nachricht"
        />
        {mikrofon && (
          <button
            className={hoert ? 'mikro an' : 'mikro'}
            onClick={hoert ? hoerenStopp : hoerenStart}
            disabled={!p.hatSchluessel}
            aria-label={hoert ? 'Spracheingabe beenden' : 'Spracheingabe starten'}
            title={hoert ? 'Spracheingabe beenden' : 'Sprechen statt tippen'}
          >
            {hoert ? '■' : '🎤'}
          </button>
        )}
        {p.laeuft ? (
          <button onClick={p.abbrechen}>Stopp</button>
        ) : (
          <button className="primaer" onClick={abschicken} disabled={!p.hatSchluessel || !eingabe.trim()}>Senden</button>
        )}
      </div>
    </section>
  );
}

function Nachricht({ m, vorschlaege, rueckfragen, rueckmeldungen, entscheide, denkwegZeigen }: { m: BetaMessageParam } & Props) {
  const bloecke = typeof m.content === 'string' ? [{ type: 'text' as const, text: m.content }] : (m.content ?? []);
  if (m.role === 'user') {
    const texte = bloecke.filter((b) => b.type === 'text') as { type: 'text'; text: string }[];
    if (!texte.length) return null; // reine Werkzeugergebnisse nicht anzeigen
    return (
      <>
        {texte.map((b, i) =>
          b.text.startsWith(STATUS_PRAEFIX) ? (
            <details key={i} className="status klein">
              <summary>Meldung der App an die KI</summary>
              {b.text.replace(STATUS_PRAEFIX, '').trim()}
            </details>
          ) : (
            <div key={i}>
              <div className="nachricht du">
                <span className="badge du">Du</span>
                <Markdown text={b.text} />
              </div>
              {erkenneAusloeser(b.text).map((a) => (
                <AusloeserInhalt key={a.id} id={a.id} kompakt />
              ))}
            </div>
          ),
        )}
      </>
    );
  }
  const sprechtext = bloecke.filter((b) => b.type === 'text').map((b) => (b as { text: string }).text).join('\n');
  const fremdeNormen = unbekannteNormen(sprechtext);
  const fall = moeglicheFallbewertung(sprechtext);
  return (
    <div className="nachricht ki">
      <span className="badge ki">KI-Assistent</span>
      {sprechtext && (
        <button className="leise vorlesen" onClick={() => vorlesen(sprechtext)} aria-label="Vorlesen" title="Vorlesen">🔊</button>
      )}
      {bloecke.map((b, i) => {
        if (b.type === 'thinking')
          return denkwegZeigen && b.thinking ? (
            <details key={i} className="denkweg">
              <summary>Denkweg (Zusammenfassung)</summary>
              <div className="klein">{b.thinking}</div>
            </details>
          ) : null;
        if (b.type === 'text') return <Markdown key={i} text={b.text} />;
        if (b.type === 'tool_use') {
          const v = vorschlaege.find((x) => x.toolUseId === b.id);
          if (v) return <VorschlagKarte key={b.id} v={v} entscheide={entscheide} />;
          const rf = rueckfragen.find((x) => x.toolUseId === b.id);
          if (rf) return <RueckfrageKarte key={b.id} r={rf} />;
          const rm = rueckmeldungen.find((x) => x.toolUseId === b.id);
          if (rm) return <RueckmeldungKarte key={b.id} r={rm} />;
          return (
            <div key={i} className="klein werkzeug">
              ⟳ {WERKZEUG_TEXT[b.name] ?? b.name}
            </div>
          );
        }
        return null;
      })}
      {fremdeNormen.length > 0 && (
        <div className="pruefhinweis klein" data-testid="normhinweis">
          Prüfhinweis der App: {fremdeNormen.join(', ')} steht nicht in der Regelbasis der App. Prüfe die Angabe selbst auf gesetze-im-internet.de.
        </div>
      )}
      {fall && (
        <div className="pruefhinweis klein" data-testid="fallhinweis">
          Prüfhinweis der App: „{fall}“ klingt nach einer Bewertung deines Einzelfalls. Die App bewertet keine Einzelfälle. Kläre das mit der zuständigen Stelle oder Fachleuten.
        </div>
      )}
    </div>
  );
}

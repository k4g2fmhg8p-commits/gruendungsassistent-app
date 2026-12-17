import type { BetaMessageParam } from '@anthropic-ai/sdk/resources/beta/messages/messages';
import { useEffect, useRef, useState } from 'react';
import { BEGRUESSUNG } from '../prompt';
import type { Status, Vorschlag } from '../types';
import { Markdown } from './Markdown';
import { VorschlagKarte } from './VorschlagKarte';

export const STATUS_PRAEFIX = '[Statusmeldung der App]';

const WERKZEUG_TEXT: Record<string, string> = {
  stand_abrufen: 'liest den Stand der App',
  planwert_vorschlagen: 'bereitet einen Planwert vor',
  angabe_vorschlagen: 'bereitet eine Angabe vor',
  abschnitt_entwerfen: 'entwirft einen Abschnitt',
};

interface Props {
  verlauf: BetaMessageParam[];
  vorschlaege: Vorschlag[];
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
  const ende = useRef<HTMLDivElement>(null);
  const offen = p.vorschlaege.filter((v) => v.entscheidung === 'offen').length;

  useEffect(() => {
    ende.current?.scrollIntoView({ behavior: 'smooth', block: 'end' });
  }, [p.verlauf.length, p.liveText, p.vorschlaege.length]);

  const abschicken = () => {
    const t = eingabe.trim();
    if (!t || p.laeuft) return;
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
        {p.laeuft ? (
          <button onClick={p.abbrechen}>Stopp</button>
        ) : (
          <button className="primaer" onClick={abschicken} disabled={!p.hatSchluessel || !eingabe.trim()}>Senden</button>
        )}
      </div>
    </section>
  );
}

function Nachricht({ m, vorschlaege, entscheide, denkwegZeigen }: { m: BetaMessageParam } & Props) {
  const bloecke = typeof m.content === 'string' ? [{ type: 'text' as const, text: m.content }] : (m.content ?? []);
  if (m.role === 'user') {
    const texte = bloecke.filter((b) => b.type === 'text') as { type: 'text'; text: string }[];
    if (!texte.length) return null; // reine Werkzeugergebnisse nicht anzeigen
    return (
      <>
        {texte.map((b, i) =>
          b.text.startsWith(STATUS_PRAEFIX) ? (
            <div key={i} className="status klein">{b.text.replace(STATUS_PRAEFIX, 'App an KI:')}</div>
          ) : (
            <div key={i} className="nachricht du">
              <span className="badge du">Du</span>
              <Markdown text={b.text} />
            </div>
          ),
        )}
      </>
    );
  }
  return (
    <div className="nachricht ki">
      <span className="badge ki">KI-Assistent</span>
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
          return (
            <div key={i} className="klein werkzeug">
              ⟳ {WERKZEUG_TEXT[b.name] ?? b.name}
            </div>
          );
        }
        return null;
      })}
    </div>
  );
}

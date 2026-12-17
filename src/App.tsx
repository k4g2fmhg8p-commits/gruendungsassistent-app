import type { BetaContentBlockParam } from '@anthropic-ai/sdk/resources/beta/messages/messages';
import { useCallback, useEffect, useRef, useState } from 'react';
import { beispielZustand } from './beispiel';
import { dialogRunde, fehlerText } from './claude';
import { Businessplan } from './components/Businessplan';
import { Chat, STATUS_PRAEFIX } from './components/Chat';
import { Einstellungen } from './components/Einstellungen';
import { Formulare } from './components/Formulare';
import { Rechnung } from './components/Rechnung';
import { Wegweiser } from './components/Wegweiser';
import { Zeitstrahl } from './components/Zeitstrahl';
import { leitSchritt } from './leitfaden';
import { vorlesen, vorlesenStopp } from './sprache';
import { businessplanMarkdown, herunterladen, uebergabeMarkdown } from './export';
import { standFuerKI, vorschlagMeldung } from './stand';
import {
  aendereAnnahme,
  jetzt,
  ladeEinstellungen,
  ladeZustand,
  leererZustand,
  protokolliere,
  speichereEinstellungen,
  speichereZustand,
  wendeVorschlagAn,
  type AppState,
} from './store';
import type { Abschnitt, Einstellungen as EinstellungenT, Stammdaten, Status, Vorschlag, Wahlfelder } from './types';
import { pruefeEingabe, vorschlagArt } from './werkzeuge';

type Tab = 'rechnung' | 'plan' | 'formulare' | 'wegweiser';
const TABS: { id: Tab; label: string }[] = [
  { id: 'rechnung', label: 'Rechnung' },
  { id: 'plan', label: 'Businessplan' },
  { id: 'formulare', label: 'Formulare' },
  { id: 'wegweiser', label: 'Wegweiser' },
];

// Neue Meldung an die KI; ersetzt eine ältere Meldung mit demselben Schlüssel.
const melde = (s: AppState, schluessel: string, text: string): AppState => ({
  ...s,
  offeneMeldungen: [...s.offeneMeldungen.filter((m) => !m.startsWith(schluessel)), `${schluessel} ${text}`],
});

export function App() {
  const [state, setStateRoh] = useState<AppState>(ladeZustand);
  const [einst, setEinst] = useState<EinstellungenT>(ladeEinstellungen);
  const [tab, setTab] = useState<Tab>('rechnung');
  const [ansicht, setAnsicht] = useState<'dialog' | 'arbeit'>('dialog');
  const [zeigeEinst, setZeigeEinst] = useState(false);
  const [laeuft, setLaeuft] = useState(false);
  const [liveText, setLiveText] = useState('');
  const [liveDenken, setLiveDenken] = useState('');
  const [liveWerkzeug, setLiveWerkzeug] = useState('');
  const [fehler, setFehler] = useState('');
  const stateRef = useRef(state);
  const abbruch = useRef<AbortController | null>(null);

  // Zustand immer synchron im Ref halten, damit Werkzeuge während einer Runde den aktuellen Stand sehen.
  const setState = useCallback((f: (s: AppState) => AppState) => {
    const neu = f(stateRef.current);
    stateRef.current = neu;
    setStateRoh(neu);
  }, []);

  useEffect(() => speichereZustand(state), [state]);

  const fuehreAus = useCallback(
    (name: string, input: Record<string, unknown>, id: string) => {
      const fehlerMeldung = pruefeEingabe(name, input);
      if (fehlerMeldung) return { text: `Ungültige Eingabe: ${fehlerMeldung} Bitte korrigiert erneut aufrufen.`, fehler: true };
      if (name === 'stand_abrufen') return { text: standFuerKI(stateRef.current, input.bereiche as string[] | undefined) };
      if (name === 'schritt_wechseln') {
        const fertig = input.abgeschlossen as string | undefined;
        const naechster = input.naechster as string;
        setState((s) =>
          protokolliere(
            {
              ...s,
              leitfaden: {
                aktuell: naechster,
                erledigt: fertig && !s.leitfaden.erledigt.includes(fertig) ? [...s.leitfaden.erledigt, fertig] : s.leitfaden.erledigt,
              },
            },
            `Zeitstrahl: ${fertig ? `${leitSchritt(fertig).titel} abgeschlossen, ` : ''}weiter mit ${leitSchritt(naechster).titel}`,
          ),
        );
        return { text: `Zeitstrahl aktualisiert. Aktueller Schritt: ${leitSchritt(naechster).nr} von 10, ${leitSchritt(naechster).titel}.` };
      }
      const nr = stateRef.current.vorschlaege.length + 1;
      const { begruendung, quelle, gegenargument, unguenstiger_wert, ...daten } = input as Record<string, string | undefined>;
      const v: Vorschlag = {
        id: `V-${nr}`,
        toolUseId: id,
        art: vorschlagArt(name, input),
        daten: { ...daten } as Record<string, unknown>,
        begruendung,
        quelle,
        gegenargument,
        unguenstigerWert: unguenstiger_wert,
        entscheidung: 'offen',
        gemeldet: false,
      };
      setState((s) => ({ ...s, vorschlaege: [...s.vorschlaege, v] }));
      return { text: `Vorschlag ${v.id} wird der Person als Karte angezeigt. Er gilt erst, wenn sie ihn übernimmt, ändert oder verwirft. Du erfährst die Entscheidung mit ihrer nächsten Nachricht.` };
    },
    [setState],
  );

  const senden = useCallback(
    async (text: string) => {
      if (!einst.apiKey) {
        setZeigeEinst(true);
        return;
      }
      setFehler('');
      vorlesenStopp();
      const s = stateRef.current;
      const meldungen = [
        ...s.vorschlaege.filter((v) => v.entscheidung !== 'offen' && !v.gemeldet).map((v) => vorschlagMeldung(v)),
        ...s.offeneMeldungen,
      ];
      const offen = s.vorschlaege.filter((v) => v.entscheidung === 'offen').map((v) => v.id);
      if (offen.length) meldungen.push(`Noch nicht entschieden: ${offen.join(', ')}.`);
      const akt = leitSchritt(s.leitfaden.aktuell);
      meldungen.push(`Aktueller Schritt im Zeitstrahl: ${akt.nr} von 10, ${akt.titel} (id ${akt.id}). Erledigt: ${s.leitfaden.erledigt.map((x) => leitSchritt(x).nr).join(', ') || 'noch keiner'}.`);
      const inhalt: BetaContentBlockParam[] = [];
      if (meldungen.length) inhalt.push({ type: 'text', text: `${STATUS_PRAEFIX}\n${meldungen.map((m) => `- ${m}`).join('\n')}` });
      inhalt.push({ type: 'text', text });

      // Endet der Verlauf mit einer Nutzernachricht (z. B. Werkzeugergebnisse nach einem Abbruch), anhängen statt doppeln.
      let basis = s.verlauf;
      let letzte = basis[basis.length - 1];
      // Wurde eine Runde nach einem Werkzeugaufruf abgebrochen, fehlen die Werkzeugergebnisse: nachreichen.
      if (letzte && letzte.role === 'assistant' && Array.isArray(letzte.content)) {
        const offeneAufrufe = letzte.content.filter((b) => b.type === 'tool_use') as { id: string }[];
        if (offeneAufrufe.length) {
          basis = [
            ...basis,
            {
              role: 'user',
              content: offeneAufrufe.map((b) => ({
                type: 'tool_result' as const,
                tool_use_id: b.id,
                content: s.vorschlaege.some((v) => v.toolUseId === b.id) ? 'Vorschlag wurde der Person angezeigt.' : 'Die Runde wurde abgebrochen.',
              })),
            },
          ];
          letzte = basis[basis.length - 1];
        }
      }
      if (letzte && letzte.role === 'user') {
        const alt = typeof letzte.content === 'string' ? [{ type: 'text' as const, text: letzte.content }] : letzte.content;
        inhalt.unshift(...(alt as BetaContentBlockParam[]));
        basis = basis.slice(0, -1);
      }

      setState((x) => ({
        ...x,
        vorschlaege: x.vorschlaege.map((v) => (v.entscheidung !== 'offen' ? { ...v, gemeldet: true } : v)),
        offeneMeldungen: [],
        verlauf: [...basis, { role: 'user', content: inhalt }],
      }));
      setLaeuft(true);
      setLiveText('');
      setLiveDenken('');
      setLiveWerkzeug('');
      const ctrl = new AbortController();
      abbruch.current = ctrl;
      try {
        const r = await dialogRunde(
          einst,
          basis,
          inhalt,
          fuehreAus,
          {
            text: setLiveText,
            denken: setLiveDenken,
            werkzeug: setLiveWerkzeug,
            nachricht: (verlauf) => {
              setState((x) => ({ ...x, verlauf: [...verlauf] }));
              setLiveText('');
              setLiveDenken('');
            },
          },
          ctrl.signal,
        );
        setState((x) => ({
          ...x,
          verlauf: r.verlauf,
          nutzung: {
            input: x.nutzung.input + r.nutzung.input,
            output: x.nutzung.output + r.nutzung.output,
            cacheRead: x.nutzung.cacheRead + r.nutzung.cacheRead,
            anfragen: x.nutzung.anfragen + r.nutzung.anfragen,
          },
        }));
        if (r.hinweis) setFehler(r.hinweis);
        if (einst.vorlesen) {
          const letzte = r.verlauf[r.verlauf.length - 1];
          if (letzte?.role === 'assistant' && Array.isArray(letzte.content)) {
            const t = letzte.content.filter((b) => b.type === 'text').map((b) => (b as { text: string }).text).join('\n');
            if (t) vorlesen(t);
          }
        }
        if (r.modell && r.modell !== einst.modell) setFehler((f) => `${f ? f + ' ' : ''}Diese Antwort kam vom Ausweichmodell ${r.modell}.`);
      } catch (err) {
        setFehler(fehlerText(err));
      } finally {
        setLaeuft(false);
        setLiveText('');
        setLiveDenken('');
        setLiveWerkzeug('');
        abbruch.current = null;
      }
    },
    [einst, fuehreAus, setState],
  );

  const entscheide = useCallback(
    (v: Vorschlag, e: 'übernommen' | 'geändert' | 'verworfen', daten: Record<string, unknown>, status: Status) => {
      setState((s) => {
        let neu = e === 'verworfen' ? s : wendeVorschlagAn(s, v, daten, e === 'geändert', status);
        neu = {
          ...neu,
          vorschlaege: neu.vorschlaege.map((x) => (x.id === v.id ? { ...x, entscheidung: e, entschiedenAm: jetzt(), daten, gemeldet: false } : x)),
        };
        return protokolliere(neu, `${v.id} (${v.art}) ${e}${e !== 'verworfen' ? `, Status ${status}` : ''}: ${JSON.stringify(daten)}`);
      });
    },
    [setState],
  );

  const setzeStammdaten = (feld: keyof Stammdaten, wert: string | boolean) =>
    setState((s) => {
      let n: AppState = { ...s, stammdaten: { ...s.stammdaten, [feld]: wert } };
      if (feld === 'taetigkeit') n.stammdaten.taetigkeitBestaetigt = false; // geänderter Text braucht neue Bestätigung
      n = melde(n, `Angabe ${feld} von der Person gesetzt:`, JSON.stringify(wert));
      return typeof wert === 'boolean' ? protokolliere(n, `Angabe ${feld}: ${wert ? 'ja' : 'nein'}`) : n;
    });

  const setzeWahlfeld = (feld: keyof Wahlfelder, wert: string) =>
    setState((s) =>
      protokolliere(
        melde({ ...s, wahlfelder: { ...s.wahlfelder, [feld]: wert } }, `Wahlfeld ${feld} von der Person`, wert ? `gefüllt: ${wert}` : 'geleert'),
        `Wahlfeld ${feld} von der Person ${wert ? `gefüllt: ${wert}` : 'geleert'}`,
      ),
    );

  const setzeAbschnitt = (kapitel: string, text: string, status: Abschnitt['status']) =>
    setState((s) =>
      protokolliere(
        melde(
          { ...s, abschnitte: s.abschnitte.map((a) => (a.kapitel === kapitel ? { ...a, text, status, bestaetigtAm: status === 'bestätigt' ? jetzt() : undefined } : a)) },
          `Abschnitt ${kapitel} von der Person`,
          `bearbeitet, Status ${status}. Text: ${text}`,
        ),
        `Abschnitt ${kapitel}: ${status}`,
      ),
    );

  const ladeDatei = async (datei: File) => {
    try {
      const s = JSON.parse(await datei.text()) as AppState;
      if (s.version !== 1 || !Array.isArray(s.verlauf)) throw new Error('Unbekanntes Format');
      setState(() => ({ ...leererZustand(), ...s }));
      setZeigeEinst(false);
    } catch (e) {
      alert(`Datei konnte nicht geladen werden: ${(e as Error).message}`);
    }
  };

  const kiBereit = Boolean(einst.apiKey) && !laeuft;
  const frageKI = (t: string) => {
    setAnsicht('dialog');
    void senden(t);
  };

  return (
    <div className="app">
      <header className="kopf">
        <div>
          <h1>Gründungsassistent <span className="badge grau">Prototyp</span></h1>
          <div className="klein">Für gewerbliche Einzelunternehmen in Deutschland · KI-gestützt, ersetzt keine Beratung</div>
        </div>
        <div className="kopf-rechts">
          <div className="segment schmal" role="tablist" aria-label="Ansicht">
            <button className={ansicht === 'dialog' ? 'aktiv' : ''} onClick={() => setAnsicht('dialog')}>Dialog</button>
            <button className={ansicht === 'arbeit' ? 'aktiv' : ''} onClick={() => setAnsicht('arbeit')}>Arbeitsbereich</button>
          </div>
          <button onClick={() => setZeigeEinst(true)}>Einstellungen</button>
        </div>
      </header>

      <Zeitstrahl
        aktuell={state.leitfaden.aktuell}
        erledigt={state.leitfaden.erledigt}
        waehle={(id) => {
          if (id === stateRef.current.leitfaden.aktuell) return;
          setState((s) => ({ ...s, leitfaden: { ...s.leitfaden, aktuell: id } }));
          if (kiBereit) frageKI(`Ich möchte mit Schritt ${leitSchritt(id).nr} weitermachen: ${leitSchritt(id).titel}.`);
        }}
        weiter={kiBereit ? () => frageKI('Ich bin mit diesem Schritt fertig. Fass bitte kurz zusammen, was festgelegt und was offen ist, und lass uns zum nächsten Schritt gehen.') : undefined}
      />

      <main className={`haupt zeige-${ansicht}`}>
        <Chat
          verlauf={state.verlauf}
          vorschlaege={state.vorschlaege}
          laeuft={laeuft}
          liveText={liveText}
          liveDenken={liveDenken}
          liveWerkzeug={liveWerkzeug}
          fehler={fehler}
          denkwegZeigen={einst.denkwegZeigen}
          hatSchluessel={Boolean(einst.apiKey)}
          senden={senden}
          abbrechen={() => abbruch.current?.abort()}
          entscheide={entscheide}
          oeffneEinstellungen={() => setZeigeEinst(true)}
        />
        <section className="arbeit" aria-label="Arbeitsbereich">
          <nav className="tabs" role="tablist">
            {TABS.map((t) => (
              <button key={t.id} role="tab" aria-selected={tab === t.id} className={tab === t.id ? 'aktiv' : ''} onClick={() => setTab(t.id)}>
                {t.label}
              </button>
            ))}
          </nav>
          {tab === 'rechnung' && (
            <Rechnung
              plan={state.plan}
              aendere={(id, a) => setState((s) => aendereAnnahme(s, id, a))}
              setzeStart={(m) => setState((s) => melde({ ...s, plan: { ...s.plan, startMonat: m } }, 'Startmonat von der Person gesetzt:', m))}
            />
          )}
          {tab === 'plan' && (
            <Businessplan
              abschnitte={state.abschnitte}
              plan={state.plan}
              setzeAbschnitt={setzeAbschnitt}
              frageKI={frageKI}
              kiBereit={kiBereit}
              exportiere={() => herunterladen('Businessplan.md', businessplanMarkdown(stateRef.current))}
            />
          )}
          {tab === 'formulare' && (
            <Formulare
              stammdaten={state.stammdaten}
              wahlfelder={state.wahlfelder}
              plan={state.plan}
              bestaetigt={state.bestaetigtFormular}
              setzeStammdaten={setzeStammdaten}
              setzeWahlfeld={setzeWahlfeld}
              bestaetige={(feld, wert) =>
                setState((s) =>
                  protokolliere(
                    melde({ ...s, bestaetigtFormular: { ...s.bestaetigtFormular, [feld]: wert } }, `Formularwert ${feld} von der Person bestätigt:`, wert),
                    `Formularwert ${feld} bestätigt: ${wert} €`,
                  ),
                )
              }
              uebergabepaket={() => herunterladen('Uebergabepaket.md', uebergabeMarkdown(stateRef.current))}
            />
          )}
          {tab === 'wegweiser' && (
            <Wegweiser
              stammdaten={state.stammdaten}
              erledigt={state.erledigt}
              setzeErledigt={(id, w) =>
                setState((s) => protokolliere(melde({ ...s, erledigt: { ...s.erledigt, [id]: w } }, `Schritt ${id}`, w ? 'von der Person als erledigt markiert.' : 'wieder offen.'), `Schritt ${id} ${w ? 'erledigt' : 'offen'}`))
              }
            />
          )}
        </section>
      </main>

      {zeigeEinst && (
        <Einstellungen
          e={einst}
          nutzung={state.nutzung}
          speichern={(e) => {
            setEinst(e);
            speichereEinstellungen(e);
          }}
          schliessen={() => setZeigeEinst(false)}
          beispiel={() => {
            setState(() => beispielZustand());
            setAnsicht('arbeit');
            setTab('rechnung');
          }}
          zuruecksetzen={() => setState(() => leererZustand())}
          sichern={() => herunterladen('Gruendungsassistent_Stand.json', JSON.stringify(stateRef.current, null, 2), 'application/json')}
          laden={ladeDatei}
        />
      )}
    </div>
  );
}

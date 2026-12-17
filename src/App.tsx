import type { BetaContentBlockParam } from '@anthropic-ai/sdk/resources/beta/messages/messages';
import { useCallback, useEffect, useRef, useState } from 'react';
import { beispielZustand } from './beispiel';
import { dialogRunde, fehlerText } from './claude';
import { Businessplan } from './components/Businessplan';
import { Chat, STATUS_PRAEFIX } from './components/Chat';
import { Einstellungen } from './components/Einstellungen';
import { EMPFAENGER, Einwilligung, RECHTSGRUNDLAGE } from './components/Einwilligung';
import { Vorbereitung } from './components/Vorbereitung';
import { Formulare } from './components/Formulare';
import { Rechnung } from './components/Rechnung';
import { Wegweiser } from './components/Wegweiser';
import { Zeitstrahl } from './components/Zeitstrahl';
import { leitSchritt } from './leitfaden';
import { vorlesen, vorlesenStopp } from './sprache';
import { businessplanMarkdown, herunterladen, uebergabeMarkdown } from './export';
import { naheFristen, standFuerKI, statusZusatz, veralteteStaende, vorschlagMeldung } from './stand';
import { rechne } from './rechnung';
import { BANKFRAGEN, RISIKOFELDER } from './vorbereitung';
import {
  aendereAnnahme,
  ergaenze,
  jetzt,
  neueId,
  saetzeText,
  ladeEinstellungen,
  ladeZustand,
  leererZustand,
  protokolliere,
  speichereEinstellungen,
  speichereZustand,
  wendeVorschlagAn,
  type AppState,
} from './store';
import type { Abschnitt, Einstellungen as EinstellungenT, Perspektive, Satz, Stammdaten, Status, Vorschlag, Wahlfelder } from './types';
import { pruefeEingabe, vorschlagArt } from './werkzeuge';

type Tab = 'rechnung' | 'plan' | 'vorbereitung' | 'formulare' | 'wegweiser';
const TABS: { id: Tab; label: string }[] = [
  { id: 'rechnung', label: 'Rechnung' },
  { id: 'plan', label: 'Businessplan' },
  { id: 'vorbereitung', label: 'Vorbereitung' },
  { id: 'formulare', label: 'Formulare' },
  { id: 'wegweiser', label: 'Wegweiser' },
];

// Neue Meldung an die KI; ersetzt eine ältere Meldung mit demselben Schlüssel.
const melde = (s: AppState, schluessel: string, text: string): AppState => ({
  ...s,
  offeneMeldungen: [...s.offeneMeldungen.filter((m) => !m.startsWith(schluessel)), `${schluessel} ${text}`],
});

// A-10: Unterlagen für die Bank auf Vorliegen prüfen, ohne Inhalte zu ergänzen.
function bankunterlagen(s: AppState) {
  const e = rechne(s.plan);
  const kap = (k: string) => s.abschnitte.find((a) => a.kapitel === k)?.status === 'bestätigt';
  const offenBank = BANKFRAGEN.filter((b) => !s.vorbereitung.bankAntworten[b.id]?.trim()).length;
  const offenRisiko = RISIKOFELDER.filter((r) => !s.vorbereitung.risiken[r]?.trim()).length;
  return [
    { label: 'Businessplan, alle Kapitel bestätigt', ok: s.abschnitte.every((a) => a.status === 'bestätigt'), hinweis: `${s.abschnitte.filter((a) => a.status !== 'bestätigt').length} Kapitel offen` },
    { label: 'Kapitalbedarf und Finanzierung', ok: Boolean(e && e.kapitalbedarf.summe > 0 && s.plan.finanzierung.length) },
    { label: 'Rentabilität und Liquidität (Rechnung)', ok: Boolean(e && s.plan.umsatz.length && s.plan.kosten.length) },
    { label: 'Szenarien ungünstig und günstig', ok: Boolean(s.plan.szenarien.ungünstig && s.plan.szenarien.günstig), hinweis: 'von dir noch nicht festgelegt' },
    { label: 'Finanzplanung im Text auf aktuellem Stand', ok: kap('Finanzplanung') && !veralteteStaende(s).some((v) => v.includes('Finanzplanung')), hinweis: 'nicht bestätigt oder veraltet' },
    { label: 'Probefragen der Bank beantwortet', ok: offenBank === 0, hinweis: `${offenBank} offen` },
    { label: 'Risiken mit Maßnahme oder als offen markiert', ok: offenRisiko === 0, hinweis: `${offenRisiko} Risikofelder ohne Eintrag` },
    { label: 'Lebenslauf und Nachweise', ok: false, hinweis: 'legst du selbst bei, die App erfasst sie nicht' },
  ];
}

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
  const [wartet, setWartet] = useState<string | null>(null); // Nachricht, die auf die Einwilligung wartet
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
    (name: string, eingabe: Record<string, unknown>, id: string) => {
      let input = eingabe;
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
      if (name === 'rueckfrage_stellen') {
        const r = {
          id: neueId('R'),
          toolUseId: id,
          perspektive: input.perspektive as Perspektive,
          frage: String(input.frage),
          bezug: input.bezug as string | undefined,
          schritt: stateRef.current.leitfaden.aktuell,
          zeit: jetzt(),
        };
        setState((s) => ({ ...s, rueckfragen: [...s.rueckfragen, r] }));
        return { text: 'Die Rückfrage wird der Person mit fester Kennzeichnung angezeigt. Warte auf ihre Antwort und bewerte sie nicht.' };
      }
      if (name === 'rueckmeldung_geben') {
        const r = {
          id: neueId('M'),
          toolUseId: id,
          art: input.art as 'Erklärung' | 'Anregung',
          zu: String(input.zu),
          grundlage: String(input.grundlage),
          mitBeleg: (input.mit_beleg as string[]).map(String),
          ohneBeleg: (input.ohne_beleg as string[]).map(String),
          zeit: jetzt(),
        };
        setState((s) => ({ ...s, rueckmeldungen: [...s.rueckmeldungen, r] }));
        return { text: 'Die Rückmeldung wird der Person angezeigt.' };
      }
      if (name === 'abschnitt_entwerfen') input = { ...input, text: saetzeText(input.saetze as Satz[]) };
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
      setState((s) => ({
        ...s,
        vorschlaege: [...s.vorschlaege, v],
        // Die Rückfrage aus Bankensicht im Umsatzvorschlag zählt als gestellte Rückfrage (A-01).
        rueckfragen:
          typeof input.rueckfrage_bank === 'string'
            ? [...s.rueckfragen, { id: neueId('R'), toolUseId: `${id}-bank`, perspektive: 'hausbank' as const, frage: input.rueckfrage_bank, bezug: String(input.name ?? ''), schritt: s.leitfaden.aktuell, zeit: jetzt() }]
            : s.rueckfragen,
      }));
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
      // A-37: ohne Einwilligung keine Übermittlung.
      if (!stateRef.current.einwilligung) {
        setWartet(text);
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
      meldungen.push(...statusZusatz(s, text));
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
      // A-37: Weitergabe protokollieren, bevor gesendet wird.
      const zeitpunkt = jetzt();
      setState((x) => ({
        ...x,
        weitergaben: [
          ...x.weitergaben,
          { zeit: zeitpunkt, empfaenger: EMPFAENGER, modell: einst.modell, anfragen: 0, eingabeToken: 0, rechtsgrundlage: `${RECHTSGRUNDLAGE}, erteilt am ${new Date(x.einwilligung!).toLocaleString('de-DE')}` },
        ],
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
          weitergaben: x.weitergaben.map((w) =>
            w.zeit === zeitpunkt ? { ...w, modell: r.modell ?? w.modell, anfragen: r.nutzung.anfragen, eingabeToken: r.nutzung.input + r.nutzung.cacheRead } : w,
          ),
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
      setState(() => ergaenze(s));
      setZeigeEinst(false);
    } catch (e) {
      alert(`Datei konnte nicht geladen werden: ${(e as Error).message}`);
    }
  };

  const kiBereit = Boolean(einst.apiKey) && !laeuft;
  const fristen = naheFristen(state);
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

      {fristen.length > 0 && (
        <div className="fristband" role="status" data-testid="fristband">
          {fristen.map((f) => (
            <div key={f.id}>
              <strong>{f.tage < 0 ? `Seit ${-f.tage} Tagen überschritten` : f.tage === 0 ? 'Heute' : `In ${f.tage} Tagen`}:</strong> {f.titel}, {f.vorher ? 'spätestens vor dem' : 'bis'} {f.datum.toLocaleDateString('de-DE')} ({f.norm.label}).{' '}
              <button className="link" onClick={() => { setAnsicht('arbeit'); setTab('wegweiser'); }}>Wegweiser</button>
            </div>
          ))}
        </div>
      )}

      <main className={`haupt zeige-${ansicht}`}>
        <Chat
          verlauf={state.verlauf}
          vorschlaege={state.vorschlaege}
          rueckfragen={state.rueckfragen}
          rueckmeldungen={state.rueckmeldungen}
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
              veraltet={veralteteStaende(state)}
              bankunterlagen={bankunterlagen(state)}
            />
          )}
          {tab === 'vorbereitung' && (
            <Vorbereitung
              v={state.vorbereitung}
              setze={(f, text) =>
                setState((s) => {
                  const n = { ...s, vorbereitung: f(s.vorbereitung) };
                  return text ? protokolliere(melde(n, `Vorbereitung:`, text), text) : n;
                })
              }
            />
          )}
          {tab === 'formulare' && (
            <Formulare
              stammdaten={state.stammdaten}
              wahlfelder={state.wahlfelder}
              plan={state.plan}
              kasse={state.vorbereitung.kasse}
              setzeKasse={(k) => setState((s) => ({ ...s, vorbereitung: { ...s.vorbereitung, kasse: k } }))}
              erledigt={state.erledigt}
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
              kasseAngeschafft={state.vorbereitung.kasse.anschaffung}
              erledigt={state.erledigt}
              setzeErledigt={(id, w) =>
                setState((s) => protokolliere(melde({ ...s, erledigt: { ...s.erledigt, [id]: w } }, `Schritt ${id}`, w ? 'von der Person als erledigt markiert.' : 'wieder offen.'), `Schritt ${id} ${w ? 'erledigt' : 'offen'}`))
              }
            />
          )}
        </section>
      </main>

      {wartet !== null && (
        <Einwilligung
          zustimmen={() => {
            const t = wartet;
            setState((s) => protokolliere({ ...s, einwilligung: jetzt() }, `Einwilligung in die Übermittlung an ${EMPFAENGER} erteilt. Grundlage: ${RECHTSGRUNDLAGE}.`));
            setWartet(null);
            void senden(t);
          }}
          ablehnen={() => setWartet(null)}
        />
      )}

      {zeigeEinst && (
        <Einstellungen
          e={einst}
          nutzung={state.nutzung}
          einwilligung={state.einwilligung}
          weitergaben={state.weitergaben}
          widerrufen={() => setState((s) => protokolliere({ ...s, einwilligung: undefined }, 'Einwilligung in die Übermittlung widerrufen.'))}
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

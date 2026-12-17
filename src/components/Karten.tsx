import type { Rueckfrage, Rueckmeldung } from '../types';

const SICHT: Record<Rueckfrage['perspektive'], string> = { hausbank: 'der Hausbank', fachkundige_stelle: 'der fachkundigen Stelle', kundschaft: 'der Kundschaft' };

// A-01, A-15, A-16: feste Kennzeichnung je Perspektive, unabhängig vom Text der KI.
const ZUSATZ: Record<Rueckfrage['perspektive'], string> = {
  hausbank: 'So oder ähnlich kann die Hausbank fragen. Beantworte die Frage selbst. Ohne Beleg bleibt die Annahme „ungeprüft“.',
  fachkundige_stelle: 'Diese Frage ersetzt nicht die Stellungnahme der fachkundigen Stelle.',
  kundschaft: 'Denkanstoß, kein Marktbeleg. Erst Antworten echter Kundinnen und Kunden belegen eine Annahme.',
};

export function RueckfrageKarte({ r }: { r: Rueckfrage }) {
  return (
    <div className={`karte rueckfrage ${r.perspektive}`} data-testid="rueckfrage">
      <div className="karte-kopf">
        <span className="badge ki">KI-Rückfrage</span>
        <strong>aus Sicht {SICHT[r.perspektive]}</strong>
      </div>
      <div>{r.frage}</div>
      {r.bezug && <div className="klein">Bezug: {r.bezug}</div>}
      <div className="klein grau">{ZUSATZ[r.perspektive]}</div>
    </div>
  );
}

// A-23: Rückmeldung mit Grundlage und Kennzeichnung als Erklärung oder Anregung.
export function RueckmeldungKarte({ r }: { r: Rueckmeldung }) {
  return (
    <div className="karte rueckmeldung" data-testid="rueckmeldung">
      <div className="karte-kopf">
        <span className="badge ki">KI-{r.art}</span>
        <strong>Rückmeldung zu: {r.zu}</strong>
      </div>
      {r.mitBeleg.length > 0 && (
        <div className="klein"><strong>Nachvollziehbar belegt:</strong> {r.mitBeleg.join(' · ')}</div>
      )}
      <div className="klein"><strong>Noch ohne Beleg:</strong> {r.ohneBeleg.length ? r.ohneBeleg.join(' · ') : 'nichts genannt'}</div>
      <div className="klein grau">Grundlage: {r.grundlage}. Kein Urteil über deine Idee.</div>
    </div>
  );
}

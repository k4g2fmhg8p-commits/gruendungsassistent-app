import { LEITFADEN } from '../leitfaden';

interface Props {
  aktuell: string;
  erledigt: string[];
  waehle: (id: string) => void;
  weiter?: () => void; // „Schritt abschließen“ über die KI
}

export function Zeitstrahl({ aktuell, erledigt, waehle, weiter }: Props) {
  const akt = LEITFADEN.find((s) => s.id === aktuell) ?? LEITFADEN[0];
  const fertig = erledigt.length;
  return (
    <nav className="zeitstrahl" aria-label="Fortschritt">
      <div className="zs-kopf">
        <div>
          <span className="klein">Schritt {akt.nr} von {LEITFADEN.length} · {fertig} erledigt</span>
          <div className="zs-titel">{akt.titel}</div>
          <div className="klein">Ziel: {akt.ziel}</div>
        </div>
        {weiter && (
          <button className="primaer" onClick={weiter} title="Der Assistent fasst den Schritt zusammen und geht zum nächsten">
            Schritt abschließen →
          </button>
        )}
      </div>
      <ol className="zs-leiste">
        {LEITFADEN.map((s) => {
          const ist = s.id === akt.id ? 'aktuell' : erledigt.includes(s.id) ? 'fertig' : 'offen';
          return (
            <li key={s.id} className={ist}>
              <button onClick={() => waehle(s.id)} aria-current={ist === 'aktuell' ? 'step' : undefined} title={`${s.nr}. ${s.titel}`}>
                <span className="zs-punkt">{ist === 'fertig' ? '✓' : s.nr}</span>
                <span className="zs-name">{s.kurz}</span>
              </button>
            </li>
          );
        })}
      </ol>
    </nav>
  );
}

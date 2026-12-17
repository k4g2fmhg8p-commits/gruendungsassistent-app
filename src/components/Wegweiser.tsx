import { PHASEN, REGELBASIS_STAND, SCHRITTE } from '../regelbasis';
import type { Stammdaten } from '../types';

interface Props {
  stammdaten: Stammdaten;
  erledigt: Record<string, boolean>;
  setzeErledigt: (id: string, wert: boolean) => void;
}

const BEDINGUNG: Record<string, string> = {
  bezugAlg: 'nur bei Bezug von Arbeitslosengeld',
  handwerk: 'nur bei Handwerk',
  elektronischeKasse: 'nur bei elektronischer Kasse',
  website: 'nur mit Website',
};

export function Wegweiser({ stammdaten, erledigt, setzeErledigt }: Props) {
  return (
    <div className="tab-inhalt">
      <h2>Wegweiser</h2>
      <p className="klein">
        Schritte der Gründung eines gewerblichen Einzelunternehmens mit Stelle, Frist und Norm. Die Hinweise sind allgemein und bewerten deinen Fall nicht. Stand der Regelbasis: {REGELBASIS_STAND}. Prüfe den Wortlaut über die verlinkten Normen.
      </p>
      {PHASEN.map((phase) => (
        <section key={phase}>
          <h3>{phase}</h3>
          <ol className="schritte">
            {SCHRITTE.filter((s) => s.phase === phase).map((s) => {
              const relevant = !s.bedingung || Boolean(stammdaten[s.bedingung]);
              const vorrang = s.id === 'P-11' && stammdaten.bezugAlg && !erledigt['P-08'];
              return (
                <li key={s.id} className={`${relevant ? '' : 'blass'} ${erledigt[s.id] ? 'fertig' : ''}`}>
                  <label className="schritt-kopf">
                    <input type="checkbox" checked={Boolean(erledigt[s.id])} onChange={(e) => setzeErledigt(s.id, e.target.checked)} />
                    <span className="klein grau">{s.id}</span> <strong>{s.titel}</strong>
                    {s.bedingung && <span className="badge grau">{BEDINGUNG[s.bedingung]}</span>}
                  </label>
                  <div className="klein">Stelle: {s.stelle}</div>
                  {s.frist && <div className="klein frist">Frist: {s.frist}</div>}
                  {s.hinweis && <div className="klein">{s.hinweis}</div>}
                  {vorrang && <div className="warnbox klein">Vorher: Antrag auf Gründungszuschuss (P-08) stellen.</div>}
                  {s.normen.length > 0 && (
                    <div className="klein">
                      {s.normen.map((n, i) => (
                        <span key={n.url + i}>
                          {i > 0 && ', '}
                          <a href={n.url} target="_blank" rel="noreferrer">{n.label}</a>
                        </span>
                      ))}
                    </div>
                  )}
                </li>
              );
            })}
          </ol>
        </section>
      ))}
    </div>
  );
}

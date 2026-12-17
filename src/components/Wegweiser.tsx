import { NORMEN_ABGERUFEN, PHASEN, REGELBASIS_STAND, SCHRITTE } from '../regelbasis';
import type { Stammdaten } from '../types';
import { HANDWERK_UNTERLAGEN, fristen, tageBis } from '../vorbereitung';
import { NormLinks } from './NormLinks';

interface Props {
  stammdaten: Stammdaten;
  kasseAngeschafft: string;
  erledigt: Record<string, boolean>;
  setzeErledigt: (id: string, wert: boolean) => void;
}

const BEDINGUNG: Record<string, string> = {
  bezugAlg: 'nur bei Bezug von Arbeitslosengeld',
  handwerk: 'nur bei Handwerk',
  elektronischeKasse: 'nur bei elektronischer Kasse',
  website: 'nur mit Website',
};

export function Wegweiser({ stammdaten, kasseAngeschafft, erledigt, setzeErledigt }: Props) {
  const termine = fristen(stammdaten.beginn, { bezugAlg: stammdaten.bezugAlg, kasseAngeschafft: stammdaten.elektronischeKasse ? kasseAngeschafft : '' });
  return (
    <div className="tab-inhalt">
      <h2>Wegweiser</h2>
      <p className="klein">
        Schritte der Gründung eines gewerblichen Einzelunternehmens mit Stelle, Frist und Norm. Die Hinweise sind allgemein und bewerten deinen Fall nicht. Stand der Regelbasis: {REGELBASIS_STAND}. Fundstellen auf gesetze-im-internet.de, abgerufen am {NORMEN_ABGERUFEN}. Prüfe den Wortlaut über die verlinkten Normen.
      </p>

      <h3>Deine Fristen</h3>
      {termine.length === 0 ? (
        <p className="klein">Trag im Tab „Formulare“ den Beginn deiner Tätigkeit ein. Dann rechnet die App die Fristen als Datum aus.</p>
      ) : (
        <div className="tabelle-scroll">
          <table className="vorschau" data-testid="fristen">
            <tbody>
              {termine.map((f) => {
                const t = tageBis(f.datum);
                const fertig = Boolean(erledigt[f.schritt]);
                return (
                  <tr key={f.id} className={fertig ? 'blass' : t < 0 ? 'neg' : ''}>
                    <td>{f.vorher ? 'vor ' : 'bis '}{f.datum.toLocaleDateString('de-DE')}</td>
                    <td>{f.titel}</td>
                    <td className="klein">{fertig ? 'erledigt' : t < 0 ? `${-t} Tage überschritten` : `in ${t} Tagen`}</td>
                    <td className="klein"><a href={f.norm.url} target="_blank" rel="noreferrer">{f.norm.label}</a></td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}
      <p className="klein">Die Daten folgen allgemein aus den Normen und deinen Angaben. Ob eine Frist für dich gilt, klärst du mit der jeweiligen Stelle.</p>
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
                  {s.id === 'P-12' && relevant && <div className="klein">Unterlagen für die Handwerkskammer: {HANDWERK_UNTERLAGEN.join(', ')}.</div>}
                  <NormLinks normen={s.normen} />
                </li>
              );
            })}
          </ol>
        </section>
      ))}
    </div>
  );
}

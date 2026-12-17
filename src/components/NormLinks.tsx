import type { Norm } from '../regelbasis';

// Normen mit Primärquelle und Abrufdatum (A-38).
export function NormLinks({ normen }: { normen: Norm[] }) {
  if (!normen.length) return null;
  const datum = normen[0].abgerufen;
  return (
    <div className="klein">
      {normen.map((n, i) => (
        <span key={n.url + i}>
          {i > 0 && ', '}
          <a href={n.url} target="_blank" rel="noreferrer" title={n.abgerufen ? `gesetze-im-internet.de, abgerufen am ${n.abgerufen}` : undefined}>{n.label}</a>
        </span>
      ))}
      {datum && normen.every((n) => n.abgerufen === datum) && <span className="grau"> (gesetze-im-internet.de, abgerufen am {datum})</span>}
    </div>
  );
}

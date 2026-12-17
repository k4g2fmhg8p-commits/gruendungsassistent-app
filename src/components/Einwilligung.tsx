// A-37: Einwilligung vor der ersten Übermittlung an den Modellanbieter.
export const EMPFAENGER = 'Anthropic PBC (Claude API), USA';
export const RECHTSGRUNDLAGE = 'Einwilligung (Art. 6 Abs. 1 Buchst. a DSGVO, für das Drittland Art. 49 Abs. 1 Buchst. a DSGVO)';

interface Props {
  zustimmen: () => void;
  ablehnen: () => void;
}

export function Einwilligung({ zustimmen, ablehnen }: Props) {
  return (
    <div className="overlay" role="dialog" aria-modal="true" aria-label="Einwilligung">
      <div className="dialog">
        <h2>Bevor die erste Nachricht rausgeht</h2>
        <p>Für den Dialog übermittelt die App Daten an einen KI-Anbieter. Das geschieht nur mit deiner Einwilligung.</p>
        <ul className="hinweise">
          <li><strong>Was:</strong> deine Nachrichten, die Statusmeldungen der App und, wenn die KI ihn abruft, dein Arbeitsstand (Angaben, Planzahlen, Texte).</li>
          <li><strong>An wen:</strong> {EMPFAENGER}, über deinen eigenen API-Schlüssel.</li>
          <li><strong>Wozu:</strong> nur zur Vorbereitung deiner Gründung im Dialog. Die App sendet nichts an Behörden, Banken oder Versicherer.</li>
          <li><strong>Grundlage:</strong> {RECHTSGRUNDLAGE}. Die USA sind ein Drittland. Dort kann das Datenschutzniveau von der EU abweichen, etwa beim Zugriff von Behörden.</li>
          <li><strong>Widerruf:</strong> jederzeit in den Einstellungen. Danach sendet die App nichts mehr. Bereits übermittelte Daten bleiben davon unberührt.</li>
          <li><strong>Protokoll:</strong> Jede Übermittlung wird mit Zeitpunkt, Empfänger und Grundlage protokolliert (Einstellungen, Übergabepaket).</li>
        </ul>
        <p className="klein">
          Offen für einen Einsatz über diesen Prototyp hinaus: Ein Vertrag zur Auftragsverarbeitung mit dem Modellanbieter ist organisatorisch zu regeln. Im Prototyp gelten die Bedingungen deines Console-Kontos. Der Text ist rechtlich nicht geprüft. Nutze zum Ausprobieren am besten fiktive Angaben und gib keine Steuer-ID, Bankverbindung oder Gesundheitsdaten ein.
        </p>
        <div className="knoepfe">
          <button className="primaer" onClick={zustimmen}>Ich willige ein</button>
          <button onClick={ablehnen}>Nicht jetzt</button>
        </div>
      </div>
    </div>
  );
}

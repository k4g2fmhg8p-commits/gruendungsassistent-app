# Gründungsassistent (Prototyp)

Ein KI-gestützter Assistent, der eine Person bei der Gründung eines **gewerblichen Einzelunternehmens in Deutschland** begleitet, von der Idee bis zum Start. Der Prototyp setzt das Anforderungsmodell einer Masterarbeit um (Hochschule Wismar, WINGS). Er dient zum Ausprobieren und um Verbesserungspotenzial zu erkennen.

**Kein Ersatz für Rechts-, Steuer- oder Versicherungsberatung.** Bitte nur fiktive Daten oder Daten eingeben, die du an die Anthropic API übermitteln willst.

## Was die App kann

| Bereich | Inhalt | Anforderungen |
|---|---|---|
| Geführter Ablauf | Fahrplan mit zehn Schritten zu Beginn, Zeitstrahl oben, Zusammenfassung und Vorschlag für den nächsten Schritt am Ende jedes Schritts | A-05, A-20, A-22 |
| Sprache | Spracheingabe per Mikrofon und Vorlesen der Antworten über die Sprachfunktionen des Browsers | – |
| Dialog | Claude führt durch die vier Phasen, fragt nach Begründungen, legt als Advocatus Diaboli Gegenargumente und ungünstigere Werte vor. Rückfragen aus Sicht von Hausbank, fachkundiger Stelle und Kundschaft sowie Rückmeldungen zu Begründungen erscheinen als Karten mit fester Kennzeichnung | A-01, A-15–A-17, A-20, A-23, A-34 |
| Prüfungen der App | Feste Auslöserliste für Fragen zum Einzelfall (Karte mit Kriterien, Unterlagen, Stelle). Markierung von KI-Antworten, die nach Fallbewertung klingen oder Normen außerhalb der Regelbasis nennen. Pflichtfelder in den Werkzeugen (Gegenargument, ungünstigerer Wert, Bankfrage, Satzherkunft) | A-01, A-06, A-17, A-30, A-32, A-38, A-41 |
| Vorbereitung | Probefragen der Bank, Risikofelder mit eigenen Maßnahmen, Fragen der fachkundigen Stelle und der Kundschaft, Gewichtungsraster für Standort und Name ohne Summe, Kriterien der Rechtsformen, Raster zur Buchhaltung mit eigener Entscheidung, Prüfpunkte vor Miet-, Kredit- und Versicherungsverträgen, Merkmale eines Geschäftskontos | A-06, A-15, A-16, A-21, A-25–A-27, A-31, A-39 |
| Datenschutz | Einwilligung vor der ersten Übermittlung, Widerruf, Weitergabeprotokoll je Übermittlung. Ein Vertrag zur Auftragsverarbeitung ist für einen Einsatz über den Prototyp hinaus offen | A-37 |
| Vorschlagskarten | Jede Zahl, Angabe und jeder Planabschnitt der KI erscheint als Karte. Sie gilt erst, wenn du sie übernimmst, änderst oder verwirfst | A-17, A-22, A-36, A-41 |
| Rechnung | Deterministische Rechenwerke im Browser: Kapitalbedarf, Rentabilität, monatliche Liquidität, drei Szenarien, Hinweise auf fehlende Posten, Annahmenliste mit Status | A-09, A-18, A-19, A-24 |
| Businessplan | Gliederung mit Leitfragen, Entwürfe Satz für Satz mit Herkunft, Bestätigung je Abschnitt, Liste der ungeprüften Annahmen, Hinweis auf veraltete Zahlen, Checkliste der Bankunterlagen, Markdown-Export | A-10, A-22, A-41 |
| Formulare | Gewerbeanzeige, Fragebogen zur steuerlichen Erfassung, Impressum mit USt-IdNr. und Entwurf der Kassenmitteilung nach § 146a Abs. 4 AO als Vorschau, Unterlagen für die Handwerkskammer. Wahlfelder (Rechtsform, Kleinunternehmerregelung, Gewinnermittlung, Krankenversicherung) bleiben leer, bis du sie füllst. Übergabepaket mit Prüfprotokoll | A-02, A-03, A-07, A-08, A-12–A-14, A-29, A-36 |
| Wegweiser | Referenzablauf P-01 bis P-21 mit Stelle, Frist und verlinkter Norm samt Abrufdatum. Fristen als Datum aus dem Beginn der Tätigkeit, Hinweisband ab 14 Tagen vor Ablauf | A-05, A-11, A-12, A-38 |

Bewusst **nicht** enthalten: Absenden an Behörden, Produkt- oder Anbieterempfehlungen, Vergleichsportale, Darlehens- oder Versicherungsvermittlung, Bonitätsurteile (A-04, A-21, A-29, A-33, A-35).

## Nutzung

1. App öffnen: https://k4g2fmhg8p-commits.github.io/gruendungsassistent-app/
2. In der [Claude Console](https://console.anthropic.com/) einen API-Schlüssel anlegen, am besten einen eigenen mit Ausgabenlimit.
3. In der App unter **Einstellungen** den Schlüssel eintragen. Er bleibt nur in deinem Browser (localStorage) und geht nur an `api.anthropic.com`.
4. Losschreiben, zum Beispiel: „Ich will eine kleine Fahrradwerkstatt eröffnen.“

Ohne Schlüssel lässt sich unter **Einstellungen → Fiktives Beispiel laden** die Rechnung ausprobieren.

## Technik

- Vite, React, TypeScript, keine eigene Serverkomponente
- Claude API direkt aus dem Browser mit `@anthropic-ai/sdk` (`dangerouslyAllowBrowser`), Modell `claude-opus-5-5`, adaptives Denken, Streaming, Prompt-Caching
- Serverseitige Ausweichmodelle (`fallbacks: "default"`), falls eine Anfrage vom Sicherheitsfilter abgelehnt wird
- Sieben Werkzeuge: `stand_abrufen`, `schritt_wechseln`, `planwert_vorschlagen`, `angabe_vorschlagen`, `abschnitt_entwerfen`, `rueckfrage_stellen`, `rueckmeldung_geben`
- Deployment über GitHub Actions auf GitHub Pages

```bash
npm install
npm run dev
```

```bash
npm test
```

## Wichtige Dateien

- `src/prompt.ts`: Systemprompt mit Zonenmodell und festen Regeln
- `src/werkzeuge.ts`: Werkzeugdefinitionen und Prüfung der Eingaben
- `src/rechnung.ts`: Rechenwerke und Hinweise
- `src/vorbereitung.ts`: Auslöserliste, Bankfragen, Risikofelder, Raster, Vertragsprüfpunkte, Fristberechnung
- `src/pruefung.ts`: Prüfung der KI-Antworten auf Normen außerhalb der Regelbasis und mögliche Fallbewertung
- `src/regelbasis.ts`: Schritte, Fristen, Normen, Wahlfelder, Gliederung (Stand 12/2026, nicht laufend gepflegt)

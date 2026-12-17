# Hinweise für Claude

- Prototyp zur Masterarbeit „Anforderungen an einen KI-gestützten Gründungsassistenten für Einzelunternehmen in Deutschland“. Anforderungs-IDs (A-xx) verweisen auf Anhang E der Arbeit.
- Öffentliches Repository: niemals API-Schlüssel, echte Personendaten oder Daten des Praxisfalls der Arbeit committen. Beispiele sind fiktiv (`src/beispiel.ts`).
- Die KI rechnet nicht selbst. Alle Planzahlen kommen aus `src/rechnung.ts`. Änderungen dort mit Tests in `src/*.test.ts` absichern.
- Vorschläge der KI ändern den Zustand nie direkt, nur nach Entscheidung der Person (Vorschlagskarte).
- Vor dem Commit: `npm test` und `npm run build`.

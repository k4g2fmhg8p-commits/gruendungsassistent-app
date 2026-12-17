// Anbindung an die Claude API direkt aus dem Browser.
// Der API-Schlüssel liegt nur im localStorage dieses Browsers und wird nur an api.anthropic.com gesendet.

import Anthropic from '@anthropic-ai/sdk';
import type {
  BetaContentBlock,
  BetaContentBlockParam,
  BetaMessage,
  BetaMessageParam,
  BetaToolResultBlockParam,
} from '@anthropic-ai/sdk/resources/beta/messages/messages';
import { systemPrompt } from './prompt';
import type { Einstellungen } from './types';
import { WERKZEUGE } from './werkzeuge';

export interface Ereignisse {
  text: (snapshot: string) => void;
  denken: (snapshot: string) => void;
  werkzeug: (name: string) => void;
  nachricht: (verlauf: BetaMessageParam[]) => void; // nach jeder vollständigen Antwort
}

export type WerkzeugAusfuehrung = (name: string, input: Record<string, unknown>, id: string) => { text: string; fehler?: boolean };

export interface RundenErgebnis {
  verlauf: BetaMessageParam[];
  hinweis?: string; // z. B. Ablehnung oder Abbruch wegen Länge
  nutzung: { input: number; output: number; cacheRead: number; anfragen: number };
  modell?: string;
}

const MAX_SCHRITTE = 10;

export async function dialogRunde(
  e: Einstellungen,
  verlauf: BetaMessageParam[],
  nachricht: BetaContentBlockParam[],
  fuehreAus: WerkzeugAusfuehrung,
  ev: Ereignisse,
  signal?: AbortSignal,
): Promise<RundenErgebnis> {
  const client = new Anthropic({ apiKey: e.apiKey, dangerouslyAllowBrowser: true, maxRetries: 2 });
  const sp = systemPrompt(e.intensitaet);
  const messages: BetaMessageParam[] = [...verlauf, { role: 'user', content: nachricht }];
  const nutzung = { input: 0, output: 0, cacheRead: 0, anfragen: 0 };
  let modell: string | undefined;

  for (let schritt = 0; schritt < MAX_SCHRITTE; schritt++) {
    const stream = client.beta.messages.stream(
      {
        model: e.modell,
        max_tokens: 64000,
        system: [
          { type: 'text', text: sp.basis },
          { type: 'text', text: sp.intensitaet },
        ],
        tools: WERKZEUGE,
        thinking: { type: 'adaptive', display: e.denkwegZeigen ? 'summarized' : 'omitted' },
        output_config: { effort: e.effort },
        cache_control: { type: 'ephemeral' },
        // Serverseitige Ausweichmodelle, falls eine Anfrage vom Sicherheitsfilter abgelehnt wird
        betas: ['server-side-fallback-2026-07-01'],
        fallbacks: 'default',
        messages,
      },
      { signal },
    );
    stream.on('text', (_d, snap) => ev.text(snap));
    stream.on('thinking', (_d, snap) => ev.denken(snap));
    stream.on('contentBlock', (b) => {
      if (b.type === 'tool_use') ev.werkzeug(b.name);
    });

    const antwort: BetaMessage = await stream.finalMessage();
    modell = antwort.model;
    nutzung.anfragen++;
    nutzung.input += antwort.usage.input_tokens + (antwort.usage.cache_creation_input_tokens ?? 0);
    nutzung.cacheRead += antwort.usage.cache_read_input_tokens ?? 0;
    nutzung.output += antwort.usage.output_tokens;

    if (antwort.stop_reason === 'refusal') {
      // Abgelehnte Runde nicht in den Verlauf übernehmen, damit das Gespräch weitergehen kann
      return {
        verlauf,
        nutzung,
        modell,
        hinweis: 'Die Anfrage wurde vom Sicherheitsfilter des Modells abgelehnt. Formuliere sie bitte anders.',
      };
    }

    if (antwort.stop_reason === 'max_tokens') {
      const inhalt = antwort.content.filter((b) => b.type !== 'tool_use');
      if (inhalt.length) messages.push({ role: 'assistant', content: inhalt as BetaContentBlockParam[] });
      ev.nachricht(messages);
      return { verlauf: messages, nutzung, modell, hinweis: 'Die Antwort wurde wegen ihrer Länge abgeschnitten.' };
    }

    messages.push({ role: 'assistant', content: antwort.content as BetaContentBlockParam[] });
    ev.nachricht(messages);

    if (antwort.stop_reason !== 'tool_use') break;

    const ergebnisse: BetaToolResultBlockParam[] = antwort.content
      .filter((b): b is Extract<BetaContentBlock, { type: 'tool_use' }> => b.type === 'tool_use')
      .map((b) => {
        const r = fuehreAus(b.name, (b.input ?? {}) as Record<string, unknown>, b.id);
        return { type: 'tool_result', tool_use_id: b.id, content: r.text, is_error: r.fehler || undefined };
      });
    messages.push({ role: 'user', content: ergebnisse });
    ev.text('');
    ev.denken('');
  }
  return { verlauf: messages, nutzung, modell };
}

export function fehlerText(err: unknown): string {
  if (err instanceof Anthropic.AuthenticationError) return 'Der API-Schlüssel wurde abgelehnt. Prüfe ihn in den Einstellungen.';
  if (err instanceof Anthropic.PermissionDeniedError) return 'Keine Berechtigung für dieses Modell oder diesen Schlüssel.';
  if (err instanceof Anthropic.RateLimitError) return 'Zu viele Anfragen in kurzer Zeit. Bitte kurz warten.';
  if (err instanceof Anthropic.BadRequestError) return `Die Anfrage war ungültig: ${err.message}`;
  if (err instanceof Anthropic.APIUserAbortError) return 'Abgebrochen.';
  if (err instanceof Anthropic.APIConnectionError) return 'Keine Verbindung zur Claude API.';
  if (err instanceof Anthropic.APIError) return `Fehler der Claude API (${err.status ?? '?'}): ${err.message}`;
  return err instanceof Error ? err.message : String(err);
}

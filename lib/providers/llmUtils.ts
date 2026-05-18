import type { DefinitionResult } from './IDefinitionProvider';
import { ValidationError } from './errors';

/**
 * Construye el prompt estándar para definiciones usando cualquier LLM.
 * Instruye al modelo a responder SOLO con JSON para facilitar el parsing.
 */
export function buildDefinitionPrompt(text: string, contextSentence?: string): string {
  const contextPart = contextSentence
    ? `\nContext where the word/phrase appears: "${contextSentence}"`
    : '';

  return `Define the following word or phrase concisely.${contextPart}

Word/phrase: "${text}"

Respond with ONLY a valid JSON object (no extra text before or after):
{
  "definition": "A clear definition in 1-2 sentences.",
  "partOfSpeech": "noun | verb | adjective | adverb | phrase | etc. (or null if not applicable)",
  "detectedLanguage": "ISO 639-1 code of the input language (e.g. 'en', 'es', 'fr')"
}`;
}

interface ParsedDefinition {
  definition?: unknown;
  partOfSpeech?: unknown;
  detectedLanguage?: unknown;
}

/**
 * Extrae un `DefinitionResult` del texto que devuelve un LLM.
 * Tolera texto extra alrededor del JSON (algunos modelos lo agregan).
 *
 * @throws {ValidationError} si no se puede extraer ninguna definición.
 */
export function parseDefinitionResponse(
  content: string,
  providerId: string,
  query: string
): DefinitionResult {
  const jsonMatch = content.match(/\{[\s\S]*\}/);

  if (jsonMatch) {
    try {
      const parsed = JSON.parse(jsonMatch[0]) as ParsedDefinition;
      const definition = typeof parsed.definition === 'string' ? parsed.definition.trim() : '';

      if (definition) {
        return {
          query,
          definition,
          partOfSpeech:
            typeof parsed.partOfSpeech === 'string' && parsed.partOfSpeech !== 'null'
              ? parsed.partOfSpeech
              : undefined,
          detectedLanguage:
            typeof parsed.detectedLanguage === 'string' ? parsed.detectedLanguage : undefined,
          providerId,
        };
      }
    } catch {
      // Fall through to plain text fallback
    }
  }

  const plain = content.trim();
  if (!plain) {
    throw new ValidationError(providerId, 'Empty response from provider');
  }

  return { query, definition: plain, providerId };
}

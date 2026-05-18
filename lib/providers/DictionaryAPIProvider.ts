import type {
  IDefinitionProvider,
  DefinitionResult,
  DefinitionRequestOptions,
} from './IDefinitionProvider';
import { NetworkError, ValidationError } from './errors';
import { createLogger } from '../logger';

const log = createLogger('provider:dictionary');

const API_BASE = 'https://api.dictionaryapi.dev/api/v2/entries/en';
const PROVIDER_ID = 'dictionary';

interface DictionaryApiMeaning {
  partOfSpeech: string;
  definitions: Array<{ definition: string }>;
}

interface DictionaryApiEntry {
  word: string;
  meanings: DictionaryApiMeaning[];
}

interface DictionaryApiErrorResponse {
  title: string;
  message: string;
}

function isErrorResponse(data: unknown): data is DictionaryApiErrorResponse {
  return typeof data === 'object' && data !== null && 'title' in data;
}

/**
 * Proveedor basado en la Free Dictionary API (dictionaryapi.dev).
 * No requiere API key. Solo soporta palabras en inglés.
 * Ideal como proveedor por defecto para probar sin configuración.
 */
export class DictionaryAPIProvider implements IDefinitionProvider {
  readonly id = PROVIDER_ID;
  readonly displayName = 'Free Dictionary (English)';
  readonly requiresApiKey = false;

  async getDefinition(
    text: string,
    options?: DefinitionRequestOptions
  ): Promise<DefinitionResult> {
    const word = text.trim().split(/\s+/)[0];
    log.debug('Fetching definition for:', word);

    let response: Response;
    try {
      response = await fetch(`${API_BASE}/${encodeURIComponent(word)}`, {
        signal: options?.signal,
      });
    } catch (cause) {
      throw new NetworkError(PROVIDER_ID, cause);
    }

    if (response.status === 404) {
      throw new ValidationError(PROVIDER_ID, `No definition found for "${text}"`);
    }

    if (!response.ok) {
      throw new NetworkError(PROVIDER_ID, `HTTP ${response.status}`);
    }

    const data: unknown = await response.json();

    if (isErrorResponse(data)) {
      throw new ValidationError(PROVIDER_ID, data.message || data.title);
    }

    if (!Array.isArray(data) || data.length === 0) {
      throw new ValidationError(PROVIDER_ID, 'Unexpected response format');
    }

    const entry = data[0] as DictionaryApiEntry;
    const firstMeaning = entry.meanings?.[0];
    const definition = firstMeaning?.definitions?.[0]?.definition ?? '';

    if (!definition) {
      throw new ValidationError(PROVIDER_ID, `No definition content for "${text}"`);
    }

    log.debug('Definition fetched successfully');
    return {
      query: text,
      definition,
      partOfSpeech: firstMeaning?.partOfSpeech,
      detectedLanguage: 'en',
      providerId: PROVIDER_ID,
    };
  }

  async validateApiKey(_apiKey: string): Promise<boolean> {
    return true;
  }
}

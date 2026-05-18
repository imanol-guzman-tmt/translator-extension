import type {
  IDefinitionProvider,
  DefinitionResult,
  DefinitionRequestOptions,
} from './IDefinitionProvider';
import {
  NetworkError,
  RateLimitError,
  AuthenticationError,
  ValidationError,
  ApiKeyMissingError,
} from './errors';
import { getApiKey } from '../storage';
import { createLogger } from '../logger';
import { buildDefinitionPrompt, parseDefinitionResponse } from './llmUtils';

const log = createLogger('provider:gemini');

const PROVIDER_ID = 'gemini';
const MODEL = 'gemini-1.5-flash';
const API_BASE = 'https://generativelanguage.googleapis.com/v1beta/models';

interface GeminiResponse {
  candidates?: Array<{
    content?: { parts?: Array<{ text?: string }> };
  }>;
  error?: { code: number; message: string };
}

/**
 * Proveedor basado en Google Generative Language API (Gemini).
 * Usa gemini-1.5-flash para latencia baja y costo reducido.
 * Requiere API key de ai.google.dev.
 */
export class GeminiProvider implements IDefinitionProvider {
  readonly id = PROVIDER_ID;
  readonly displayName = 'Gemini (Google)';
  readonly requiresApiKey = true;

  async getDefinition(
    text: string,
    options?: DefinitionRequestOptions
  ): Promise<DefinitionResult> {
    const apiKey = await getApiKey(PROVIDER_ID);
    if (!apiKey) throw new ApiKeyMissingError(PROVIDER_ID);

    return this.fetchDefinition(text, apiKey, options);
  }

  async validateApiKey(apiKey: string): Promise<boolean> {
    try {
      await this.fetchDefinition('hello', apiKey, {
        signal: AbortSignal.timeout(15_000),
      });
      return true;
    } catch {
      return false;
    }
  }

  private async fetchDefinition(
    text: string,
    apiKey: string,
    options?: DefinitionRequestOptions
  ): Promise<DefinitionResult> {
    log.debug('Fetching definition for:', text);
    const url = `${API_BASE}/${MODEL}:generateContent?key=${encodeURIComponent(apiKey)}`;

    let response: Response;
    try {
      response = await fetch(url, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          contents: [
            { parts: [{ text: buildDefinitionPrompt(text, options?.contextSentence) }] },
          ],
          generationConfig: { maxOutputTokens: 256, temperature: 0.3 },
        }),
        signal: options?.signal,
      });
    } catch (cause) {
      throw new NetworkError(PROVIDER_ID, cause);
    }

    if (response.status === 400 || response.status === 401 || response.status === 403) {
      const data = (await response.json().catch(() => ({}))) as GeminiResponse;
      if (data.error?.code === 400 && data.error.message.includes('API_KEY')) {
        throw new AuthenticationError(PROVIDER_ID);
      }
      throw new AuthenticationError(PROVIDER_ID);
    }

    if (response.status === 429) {
      throw new RateLimitError(PROVIDER_ID);
    }

    if (!response.ok) {
      throw new NetworkError(PROVIDER_ID, `HTTP ${response.status}`);
    }

    const data = (await response.json()) as GeminiResponse;
    const content = data.candidates?.[0]?.content?.parts?.[0]?.text;

    if (!content) {
      throw new ValidationError(PROVIDER_ID, 'Empty response from Gemini');
    }

    log.debug('Definition fetched successfully');
    return parseDefinitionResponse(content, PROVIDER_ID, text);
  }
}

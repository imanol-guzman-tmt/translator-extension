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

const log = createLogger('provider:openai');

const PROVIDER_ID = 'openai';
const API_URL = 'https://api.openai.com/v1/chat/completions';
const MODEL = 'gpt-4o-mini';

interface OpenAIResponse {
  choices?: Array<{ message?: { content?: string } }>;
  error?: { message: string };
}

/**
 * Proveedor basado en la OpenAI Chat Completions API.
 * Usa gpt-4o-mini como balance de costo/calidad para definiciones.
 * Requiere API key de platform.openai.com.
 */
export class OpenAIProvider implements IDefinitionProvider {
  readonly id = PROVIDER_ID;
  readonly displayName = 'OpenAI (GPT-4o mini)';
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

    let response: Response;
    try {
      response = await fetch(API_URL, {
        method: 'POST',
        headers: {
          Authorization: `Bearer ${apiKey}`,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          model: MODEL,
          messages: [
            { role: 'user', content: buildDefinitionPrompt(text, options?.contextSentence) },
          ],
          max_tokens: 256,
          temperature: 0.3,
        }),
        signal: options?.signal,
      });
    } catch (cause) {
      throw new NetworkError(PROVIDER_ID, cause);
    }

    if (response.status === 401 || response.status === 403) {
      throw new AuthenticationError(PROVIDER_ID);
    }

    if (response.status === 429) {
      const retryAfter = response.headers.get('retry-after');
      throw new RateLimitError(
        PROVIDER_ID,
        retryAfter ? parseInt(retryAfter, 10) * 1000 : undefined
      );
    }

    if (!response.ok) {
      const data = (await response.json().catch(() => ({}))) as OpenAIResponse;
      throw new NetworkError(
        PROVIDER_ID,
        `HTTP ${response.status}: ${data.error?.message ?? 'Unknown error'}`
      );
    }

    const data = (await response.json()) as OpenAIResponse;
    const content = data.choices?.[0]?.message?.content;

    if (!content) {
      throw new ValidationError(PROVIDER_ID, 'Empty response from OpenAI');
    }

    log.debug('Definition fetched successfully');
    return parseDefinitionResponse(content, PROVIDER_ID, text);
  }
}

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

const log = createLogger('provider:claude');

const PROVIDER_ID = 'claude';
const API_URL = 'https://api.anthropic.com/v1/messages';
const MODEL = 'claude-haiku-4-5-20251001';
const ANTHROPIC_VERSION = '2023-06-01';

interface AnthropicResponse {
  content?: Array<{ type: string; text?: string }>;
  error?: { type: string; message: string };
}

/**
 * Proveedor basado en la API de Anthropic (Claude).
 * Usa el modelo más económico (Haiku) para minimizar costos en definiciones.
 * Requiere API key de console.anthropic.com.
 */
export class ClaudeProvider implements IDefinitionProvider {
  readonly id = PROVIDER_ID;
  readonly displayName = 'Claude (Anthropic)';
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
          'x-api-key': apiKey,
          'anthropic-version': ANTHROPIC_VERSION,
          'content-type': 'application/json',
        },
        body: JSON.stringify({
          model: MODEL,
          max_tokens: 256,
          messages: [
            { role: 'user', content: buildDefinitionPrompt(text, options?.contextSentence) },
          ],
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
      const data = (await response.json().catch(() => ({}))) as AnthropicResponse;
      throw new NetworkError(
        PROVIDER_ID,
        `HTTP ${response.status}: ${data.error?.message ?? 'Unknown error'}`
      );
    }

    const data = (await response.json()) as AnthropicResponse;
    const textBlock = data.content?.find((b) => b.type === 'text');
    const content = textBlock?.text;

    if (!content) {
      throw new ValidationError(PROVIDER_ID, 'Empty response from Claude');
    }

    log.debug('Definition fetched successfully');
    return parseDefinitionResponse(content, PROVIDER_ID, text);
  }
}

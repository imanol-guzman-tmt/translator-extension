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

const log = createLogger('provider:huggingface');

const PROVIDER_ID = 'huggingface';
const DEFAULT_MODEL = 'mistralai/Mistral-7B-Instruct-v0.3';
const API_BASE = 'https://api-inference.huggingface.co/models';

interface HFChatResponse {
  choices?: Array<{ message?: { content?: string } }>;
  error?: string;
  estimated_time?: number;
}

/**
 * Proveedor basado en la Hugging Face Serverless Inference API.
 * Usa el endpoint compatible con OpenAI (chat completions).
 * Requiere una API key de HF (free tier disponible en hf.co/settings/tokens).
 *
 * @example
 * // Modelo por defecto: mistralai/Mistral-7B-Instruct-v0.3
 * // Cambiar modelo: configurar 'huggingface:model' en storage (Fase futura).
 */
export class HuggingFaceProvider implements IDefinitionProvider {
  readonly id = PROVIDER_ID;
  readonly displayName = 'Hugging Face (Open Source)';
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
    const url = `${API_BASE}/${DEFAULT_MODEL}/v1/chat/completions`;

    let response: Response;
    try {
      response = await fetch(url, {
        method: 'POST',
        headers: {
          Authorization: `Bearer ${apiKey}`,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          model: DEFAULT_MODEL,
          messages: [{ role: 'user', content: buildDefinitionPrompt(text, options?.contextSentence) }],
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
      const retryAfter = response.headers.get('Retry-After');
      throw new RateLimitError(
        PROVIDER_ID,
        retryAfter ? parseInt(retryAfter, 10) * 1000 : undefined
      );
    }

    if (response.status === 503) {
      // Model is loading (cold start)
      const data = (await response.json()) as HFChatResponse;
      const eta = data.estimated_time ? `~${Math.ceil(data.estimated_time)}s` : 'a moment';
      throw new ValidationError(PROVIDER_ID, `Model is loading, please retry in ${eta}`);
    }

    if (!response.ok) {
      throw new NetworkError(PROVIDER_ID, `HTTP ${response.status}`);
    }

    const data = (await response.json()) as HFChatResponse;
    const content = data.choices?.[0]?.message?.content;

    if (!content) {
      throw new ValidationError(PROVIDER_ID, 'Empty response from model');
    }

    log.debug('Definition fetched successfully');
    return parseDefinitionResponse(content, PROVIDER_ID, text);
  }
}

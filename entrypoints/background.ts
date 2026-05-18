import { DefinitionService } from '../lib/services/DefinitionService';
import { getActiveProvider } from '../lib/providers/registry';
import { createLogger } from '../lib/logger';
import { apiKeysItem, activeProviderIdItem } from '../lib/storage';
import { ENV_API_KEYS, ENV_ACTIVE_PROVIDER } from '../lib/envConfig';
import type {
  ExtensionMessage,
  DefinitionResponse,
  ValidateApiKeyResponse,
} from '../lib/types';
import {
  ProviderError,
  UnknownProviderError,
} from '../lib/providers/errors';

const log = createLogger('bg');
const definitionService = new DefinitionService();

/**
 * Sincroniza las keys del .env con chrome.storage.local al arrancar el SW.
 * El .env siempre tiene precedencia sobre lo que hubiera guardado antes.
 */
async function syncEnvKeysToStorage(): Promise<void> {
  const hasEnvKeys = Object.keys(ENV_API_KEYS).length > 0;
  if (!hasEnvKeys && !ENV_ACTIVE_PROVIDER) return;

  if (hasEnvKeys) {
    const stored = await apiKeysItem.getValue();
    await apiKeysItem.setValue({ ...stored, ...ENV_API_KEYS });
    log.debug('Synced env keys to storage:', Object.keys(ENV_API_KEYS));
  }

  if (ENV_ACTIVE_PROVIDER) {
    await activeProviderIdItem.setValue(ENV_ACTIVE_PROVIDER);
    log.debug('Active provider set from env:', ENV_ACTIVE_PROVIDER);
  }
}

export default defineBackground(() => {
  log.log('Background worker started');
  syncEnvKeysToStorage();

  browser.runtime.onMessage.addListener(
    (message: unknown, _sender, sendResponse) => {
      if (!isExtensionMessage(message)) return false;

      if (message.type === 'GET_DEFINITION') {
        handleGetDefinition(message.text, message.contextSentence, sendResponse);
        return true; // Keep channel open for async response
      }

      if (message.type === 'VALIDATE_API_KEY') {
        handleValidateApiKey(message.providerId, message.apiKey, sendResponse);
        return true;
      }

      return false;
    }
  );
});

function isExtensionMessage(msg: unknown): msg is ExtensionMessage {
  return typeof msg === 'object' && msg !== null && 'type' in msg;
}

async function handleGetDefinition(
  text: string,
  contextSentence: string | undefined,
  sendResponse: (response: DefinitionResponse) => void
): Promise<void> {
  try {
    const result = await definitionService.getDefinition(text, { contextSentence });
    sendResponse({ success: true, result });
  } catch (error) {
    log.error('Definition fetch failed:', error);
    sendResponse({
      success: false,
      errorMessage: toUserMessage(error),
      errorType: error instanceof Error ? error.constructor.name : 'UnknownError',
    });
  }
}

async function handleValidateApiKey(
  providerId: string,
  apiKey: string,
  sendResponse: (response: ValidateApiKeyResponse) => void
): Promise<void> {
  try {
    const provider = getActiveProvider(providerId);
    const isValid = await provider.validateApiKey(apiKey);
    sendResponse({ success: true, isValid });
  } catch (error) {
    log.error('API key validation failed:', error);
    sendResponse({
      success: false,
      errorMessage: toUserMessage(error),
    });
  }
}

function toUserMessage(error: unknown): string {
  if (error instanceof ProviderError) return error.message;
  if (error instanceof UnknownProviderError) return error.message;
  if (error instanceof Error) return error.message;
  return 'An unexpected error occurred';
}

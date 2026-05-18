import { LRUCache } from '../cache';
import { getActiveProvider } from '../providers/registry';
import { activeProviderIdItem } from '../storage';
import type { DefinitionResult, DefinitionRequestOptions } from '../providers/IDefinitionProvider';
import { createLogger } from '../logger';

const log = createLogger('bg');
const CACHE_MAX_ENTRIES = 200;

/**
 * Servicio principal para obtener definiciones de texto.
 * Agnóstico al proveedor: usa el que esté configurado en storage.
 * Los resultados se cachean en memoria (se pierden si el service worker duerme).
 *
 * @example
 * const service = new DefinitionService();
 * const result = await service.getDefinition('ephemeral');
 */
export class DefinitionService {
  private readonly cache = new LRUCache<DefinitionResult>(CACHE_MAX_ENTRIES);

  /**
   * Obtiene la definición usando el proveedor activo. Resultados se cachean.
   *
   * @throws {ProviderError}            si el proveedor activo falla.
   * @throws {ApiKeyMissingError}       si el proveedor requiere key y no está configurada.
   * @throws {UnknownProviderError}     si el ID guardado en storage no existe en el registry.
   */
  async getDefinition(
    text: string,
    options?: DefinitionRequestOptions
  ): Promise<DefinitionResult> {
    const cacheKey = text.toLowerCase().trim();
    const cached = this.cache.get(cacheKey);

    if (cached) {
      log.debug('Cache hit:', cacheKey);
      return cached;
    }

    const providerId = await activeProviderIdItem.getValue();
    log.debug('Using provider:', providerId, 'for text:', text.slice(0, 30));

    const provider = getActiveProvider(providerId);
    const result = await provider.getDefinition(text, options);

    this.cache.set(cacheKey, result);
    return result;
  }
}

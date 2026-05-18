import { storage } from 'wxt/utils/storage';

/** ID del proveedor activo. Por defecto: 'dictionary' (sin API key). */
export const activeProviderIdItem = storage.defineItem<string>(
  'local:activeProviderId',
  { fallback: 'dictionary' }
);

/** Mapa de providerId → apiKey. Guardado en local (NUNCA sync). */
export const apiKeysItem = storage.defineItem<Record<string, string>>(
  'local:apiKeys',
  { fallback: {} }
);

/**
 * Recupera la API key de un proveedor, o `undefined` si no está guardada.
 *
 * @param providerId - El ID del proveedor (e.g. 'claude', 'openai').
 */
export async function getApiKey(providerId: string): Promise<string | undefined> {
  const keys = await apiKeysItem.getValue();
  return keys[providerId];
}

/**
 * Guarda la API key de un proveedor sin sobrescribir otras keys.
 *
 * @param providerId - El ID del proveedor.
 * @param apiKey     - La key a guardar.
 */
export async function setApiKey(providerId: string, apiKey: string): Promise<void> {
  const keys = await apiKeysItem.getValue();
  await apiKeysItem.setValue({ ...keys, [providerId]: apiKey });
}

/**
 * Elimina la API key de un proveedor de storage.
 *
 * @param providerId - El ID del proveedor.
 */
export async function removeApiKey(providerId: string): Promise<void> {
  const keys = await apiKeysItem.getValue();
  const { [providerId]: _removed, ...rest } = keys;
  await apiKeysItem.setValue(rest);
}

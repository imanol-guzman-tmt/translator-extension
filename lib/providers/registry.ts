import type { IDefinitionProvider } from './IDefinitionProvider';
import { UnknownProviderError } from './errors';
import { DictionaryAPIProvider } from './DictionaryAPIProvider';
import { HuggingFaceProvider } from './HuggingFaceProvider';
import { ClaudeProvider } from './ClaudeProvider';
import { OpenAIProvider } from './OpenAIProvider';
import { GeminiProvider } from './GeminiProvider';

/**
 * Registro central de proveedores disponibles.
 * Cada entrada es una factory que crea una instancia fresca del proveedor.
 *
 * Para agregar un proveedor nuevo:
 * 1. Crear el archivo en `lib/providers/`.
 * 2. Agregar una entrada aquí.
 * Nada más cambia.
 */
export const providerRegistry: Readonly<Record<string, () => IDefinitionProvider>> = {
  dictionary: () => new DictionaryAPIProvider(),
  huggingface: () => new HuggingFaceProvider(),
  claude: () => new ClaudeProvider(),
  openai: () => new OpenAIProvider(),
  gemini: () => new GeminiProvider(),
};

/**
 * Devuelve una instancia del proveedor con el ID dado.
 *
 * @throws {UnknownProviderError} si el ID no está registrado.
 */
export function getActiveProvider(id: string): IDefinitionProvider {
  const factory = providerRegistry[id];
  if (!factory) throw new UnknownProviderError(id);
  return factory();
}

/** Lista de todos los proveedores con sus metadatos. Usada en la UI de Options. */
export function getAllProviders(): IDefinitionProvider[] {
  return Object.values(providerRegistry).map((factory) => factory());
}

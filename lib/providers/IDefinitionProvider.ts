/**
 * Resultado estándar de cualquier proveedor de definiciones.
 * Estable aunque el proveedor concreto cambie.
 */
export interface DefinitionResult {
  /** Texto consultado, tal cual lo seleccionó el usuario. */
  query: string;
  /** Definición principal en lenguaje natural. */
  definition: string;
  /** Categoría gramatical si está disponible (noun, verb, etc.). */
  partOfSpeech?: string;
  /** Idioma detectado del query (ISO 639-1, e.g. "en", "es"). */
  detectedLanguage?: string;
  /** Identificador del proveedor que generó la respuesta. */
  providerId: string;
}

export interface DefinitionRequestOptions {
  /** Oración completa donde apareció el texto (para mejor contexto). */
  contextSentence?: string;
  /** Permite abortar la request si el usuario selecciona otro texto. */
  signal?: AbortSignal;
}

/**
 * Contrato que todo proveedor de definiciones debe cumplir.
 * Para agregar un proveedor nuevo: implementar esta interfaz
 * y registrarlo en `providerRegistry`. Nada más.
 */
export interface IDefinitionProvider {
  /** ID estable usado para guardar la selección en storage. */
  readonly id: string;
  /** Nombre legible para el dropdown de Options. */
  readonly displayName: string;
  /** Si requiere que el usuario configure una API key. */
  readonly requiresApiKey: boolean;

  /**
   * Obtiene la definición del texto. Resultados son cacheados por DefinitionService.
   *
   * @throws {ProviderError} si el proveedor falla (red, auth, parsing).
   * @throws {ApiKeyMissingError} si `requiresApiKey` es true y la key no está configurada.
   */
  getDefinition(
    text: string,
    options?: DefinitionRequestOptions
  ): Promise<DefinitionResult>;

  /**
   * Valida una API key con una llamada de prueba mínima.
   * Se llama desde la página de Options antes de guardar la key.
   *
   * @param apiKey - La key a validar (aún no guardada en storage).
   * @returns `true` si la key es válida, `false` si es rechazada por el proveedor.
   */
  validateApiKey(apiKey: string): Promise<boolean>;
}

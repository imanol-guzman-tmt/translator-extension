/**
 * Error base para todos los fallos de proveedor.
 * Todos los errores concretos heredan de este.
 */
export class ProviderError extends Error {
  readonly providerId: string;

  constructor(providerId: string, message: string, options?: ErrorOptions) {
    super(message, options);
    this.name = 'ProviderError';
    this.providerId = providerId;
  }
}

/** El request de red falló (timeout, offline, CORS, etc.). */
export class NetworkError extends ProviderError {
  constructor(providerId: string, cause?: unknown) {
    super(providerId, 'Network request failed', { cause });
    this.name = 'NetworkError';
  }
}

/** El proveedor respondió con HTTP 429 o similar. */
export class RateLimitError extends ProviderError {
  readonly retryAfterMs?: number;

  constructor(providerId: string, retryAfterMs?: number) {
    super(providerId, 'Rate limit exceeded');
    this.name = 'RateLimitError';
    this.retryAfterMs = retryAfterMs;
  }
}

/** Error de autenticación (401/403) o API key inválida. */
export class AuthenticationError extends ProviderError {
  constructor(providerId: string) {
    super(providerId, 'Authentication failed — check your API key in Options');
    this.name = 'AuthenticationError';
  }
}

/** El proveedor devolvió datos con formato inesperado. */
export class ValidationError extends ProviderError {
  constructor(providerId: string, message: string) {
    super(providerId, message);
    this.name = 'ValidationError';
  }
}

/** Se intentó usar un provider no registrado en el registry. */
export class UnknownProviderError extends Error {
  readonly providerId: string;

  constructor(providerId: string) {
    super(`Unknown provider: "${providerId}"`);
    this.name = 'UnknownProviderError';
    this.providerId = providerId;
  }
}

/** No hay proveedor configurado en storage. */
export class NoProviderConfiguredError extends Error {
  constructor() {
    super('No provider configured. Please select a provider in Options.');
    this.name = 'NoProviderConfiguredError';
  }
}

/** El proveedor requiere una API key que no está guardada en storage. */
export class ApiKeyMissingError extends ProviderError {
  constructor(providerId: string) {
    super(providerId, `API key required for "${providerId}". Please add it in Options.`);
    this.name = 'ApiKeyMissingError';
  }
}

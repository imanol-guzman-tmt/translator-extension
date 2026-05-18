/** Context identifier for structured log prefixes. */
export type LogContext =
  | 'content'
  | 'bg'
  | 'popup'
  | 'options'
  | `provider:${string}`;

export interface Logger {
  log(...args: unknown[]): void;
  warn(...args: unknown[]): void;
  error(...args: unknown[]): void;
  debug(...args: unknown[]): void;
}

/**
 * Creates a logger with a fixed context prefix.
 * Every output line is prefixed with `[context]` for easy filtering.
 *
 * @example
 * const log = createLogger('bg');
 * log.debug('Fetching definition for:', text);
 * // → [bg] Fetching definition for: ...
 */
export function createLogger(context: LogContext): Logger {
  const prefix = `[${context}]`;
  return {
    log: (...args) => console.log(prefix, ...args),
    warn: (...args) => console.warn(prefix, ...args),
    error: (...args) => console.error(prefix, ...args),
    debug: (...args) => console.debug(prefix, ...args),
  };
}

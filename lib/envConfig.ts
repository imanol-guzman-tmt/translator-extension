/**
 * Keys de API leídas del .env en build time por Vite.
 * IMPORTANTE: estos valores quedan embebidos en el bundle compilado.
 * Solo usar para desarrollo/uso personal. Nunca distribuir con keys reales.
 */

type ProviderId = 'openai' | 'claude' | 'gemini' | 'huggingface';

function pickDefined(entries: Array<[ProviderId, string | undefined]>): Partial<Record<ProviderId, string>> {
  const result: Partial<Record<ProviderId, string>> = {};
  for (const [id, val] of entries) {
    if (val) result[id] = val;
  }
  return result;
}

export const ENV_API_KEYS: Partial<Record<ProviderId, string>> = pickDefined([
  ['openai',       import.meta.env.VITE_OPENAI_API_KEY],
  ['claude',       import.meta.env.VITE_CLAUDE_API_KEY],
  ['gemini',       import.meta.env.VITE_GEMINI_API_KEY],
  ['huggingface',  import.meta.env.VITE_HUGGINGFACE_API_KEY],
]);

export const ENV_ACTIVE_PROVIDER: string | undefined =
  import.meta.env.VITE_ACTIVE_PROVIDER;

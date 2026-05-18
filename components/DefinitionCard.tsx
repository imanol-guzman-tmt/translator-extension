import type { DefinitionResult } from '../lib/providers/IDefinitionProvider';

interface DefinitionCardProps {
  result: DefinitionResult;
}

/** Renderiza el resultado de una definición dentro de la burbuja flotante. */
export function DefinitionCard({ result }: DefinitionCardProps) {
  return (
    <div className="p-4 space-y-2">
      <div className="flex items-baseline gap-2 flex-wrap">
        <span className="font-semibold text-gray-900 dark:text-gray-100">
          {result.query}
        </span>
        {result.partOfSpeech && (
          <span className="text-xs text-gray-400 dark:text-gray-500 italic">
            {result.partOfSpeech}
          </span>
        )}
      </div>
      <p className="text-sm text-gray-700 dark:text-gray-300 leading-relaxed">
        {result.definition}
      </p>
      <div className="flex items-center justify-between pt-1">
        {result.detectedLanguage && (
          <span className="text-xs text-gray-400 dark:text-gray-500 uppercase">
            {result.detectedLanguage}
          </span>
        )}
        <span className="text-xs text-gray-300 dark:text-gray-600 ml-auto">
          {result.providerId}
        </span>
      </div>
    </div>
  );
}

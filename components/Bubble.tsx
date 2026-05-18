import { useEffect, useRef } from 'react';
import type { BubblePlacement } from '../lib/positioning';
import type { DefinitionResult } from '../lib/providers/IDefinitionProvider';
import { DefinitionCard } from './DefinitionCard';
import { LoadingSkeleton } from './LoadingSkeleton';
import { ErrorState } from './ErrorState';

interface BubbleProps {
  isVisible: boolean;
  isLoading: boolean;
  placement: BubblePlacement;
  x: number;
  y: number;
  result: DefinitionResult | null;
  errorMessage: string | null;
  onClose: () => void;
}

/**
 * Burbuja flotante raíz de la extensión.
 * Se posiciona en coordenadas viewport (dentro de un host fixed 100vw×100vh).
 * Animación: fade-in + slide de 150ms.
 *
 * La burbuja usa `translateY(-100%)` cuando `placement === 'above'`
 * para anclarse al borde superior de la selección sin conocer su altura real.
 */
export function Bubble({
  isVisible,
  isLoading,
  placement,
  x,
  y,
  result,
  errorMessage,
  onClose,
}: BubbleProps) {
  const ref = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!isVisible) return;

    function handleKeyDown(e: KeyboardEvent) {
      if (e.key === 'Escape') onClose();
    }

    document.addEventListener('keydown', handleKeyDown);
    return () => document.removeEventListener('keydown', handleKeyDown);
  }, [isVisible, onClose]);

  if (!isVisible) return null;

  const translateY = placement === 'above' ? '-100%' : '0%';

  return (
    // Outer div: handles placement position only (no animation here)
    <div
      style={{
        position: 'absolute',
        left: x,
        top: y,
        transform: `translateY(${translateY})`,
        width: 320,
        zIndex: 2147483647,
        pointerEvents: 'auto',
      }}
    >
    {/* Inner div: handles fade-in animation */}
    <div
      ref={ref}
      role="dialog"
      aria-modal="false"
      aria-label="Word definition"
      style={{ animation: 'translator-fadein 150ms ease-out' }}
      className="
        bg-white dark:bg-gray-800
        border border-gray-200 dark:border-gray-700
        rounded-xl shadow-xl
        overflow-hidden
      "
    >
      <div className="flex items-center justify-between px-4 py-2 border-b border-gray-100 dark:border-gray-700">
        <span className="text-xs font-medium text-gray-400 dark:text-gray-500 select-none">
          Definition
        </span>
        <button
          onClick={onClose}
          aria-label="Close"
          className="
            text-gray-300 dark:text-gray-500 hover:text-gray-600 dark:hover:text-gray-300
            transition-colors rounded p-0.5 -mr-1
          "
        >
          ✕
        </button>
      </div>

      {isLoading && <LoadingSkeleton />}
      {!isLoading && errorMessage && <ErrorState message={errorMessage} />}
      {!isLoading && result && <DefinitionCard result={result} />}
    </div>
    </div>
  );
}

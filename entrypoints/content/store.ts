import { create } from 'zustand';
import type { DefinitionResult } from '../../lib/providers/IDefinitionProvider';
import type { BubblePosition, IconPosition } from '../../lib/positioning';

/**
 * Fases del flujo de la extensión:
 * idle → icon (selección detectada) → loading (click en icono) → result | error
 */
export type Phase = 'idle' | 'icon' | 'loading' | 'result' | 'error';

interface State {
  phase: Phase;
  iconPosition: IconPosition;
  bubblePosition: BubblePosition;
  /** Texto que el usuario seleccionó. Se usa al hacer click en el icono. */
  selectedText: string;
  contextSentence: string;
  result: DefinitionResult | null;
  errorMessage: string | null;
  abortController: AbortController | null;
}

interface Actions {
  /** Llamado cuando el usuario termina de seleccionar texto. */
  showIcon(
    iconPos: IconPosition,
    bubblePos: BubblePosition,
    text: string,
    context: string,
  ): void;
  /** Llamado cuando el usuario hace click en el icono. */
  showLoading(controller: AbortController): void;
  showResult(result: DefinitionResult): void;
  showError(message: string): void;
  hide(): void;
}

const DEFAULT_ICON_POS: IconPosition = { x: 0, y: 0 };
const DEFAULT_BUBBLE_POS: BubblePosition = { x: 0, y: 0, placement: 'above' };

/**
 * Store central del content script.
 * Sigue el flujo: idle → icon → loading → result | error → idle.
 */
export const useBubbleStore = create<State & Actions>((set, get) => ({
  phase: 'idle',
  iconPosition: DEFAULT_ICON_POS,
  bubblePosition: DEFAULT_BUBBLE_POS,
  selectedText: '',
  contextSentence: '',
  result: null,
  errorMessage: null,
  abortController: null,

  showIcon(iconPos, bubblePos, text, context) {
    get().abortController?.abort();
    set({
      phase: 'icon',
      iconPosition: iconPos,
      bubblePosition: bubblePos,
      selectedText: text,
      contextSentence: context,
      result: null,
      errorMessage: null,
      abortController: null,
    });
  },

  showLoading(controller) {
    set({ phase: 'loading', abortController: controller });
  },

  showResult(result) {
    set({ phase: 'result', result, errorMessage: null, abortController: null });
  },

  showError(message) {
    set({ phase: 'error', errorMessage: message, result: null, abortController: null });
  },

  hide() {
    get().abortController?.abort();
    set({
      phase: 'idle',
      selectedText: '',
      result: null,
      errorMessage: null,
      abortController: null,
    });
  },
}));

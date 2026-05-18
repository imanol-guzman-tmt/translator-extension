const IGNORED_TAG_NAMES = new Set(['INPUT', 'TEXTAREA', 'SELECT', 'BUTTON']);
const MIN_TEXT_LENGTH = 1;
const MAX_TEXT_LENGTH = 500;

export interface SelectionInfo {
  text: string;
  rect: DOMRect;
  contextSentence: string;
}

/**
 * Devuelve información sobre la selección de texto actual del usuario.
 * Retorna `null` si:
 * - No hay selección activa.
 * - El texto seleccionado está en un input, textarea o contenteditable.
 * - El texto está vacío o excede el máximo permitido.
 */
export function getSelectionInfo(): SelectionInfo | null {
  const selection = window.getSelection();
  if (!selection || selection.rangeCount === 0) return null;

  const text = selection.toString().trim();
  if (text.length < MIN_TEXT_LENGTH || text.length > MAX_TEXT_LENGTH) return null;

  if (isSelectionInIgnoredElement(selection)) return null;

  const range = selection.getRangeAt(0);
  const rect = range.getBoundingClientRect();

  // Ignore zero-size rects (programmatic selections)
  if (rect.width === 0 && rect.height === 0) return null;

  return {
    text,
    rect,
    contextSentence: extractContextSentence(selection),
  };
}

function isSelectionInIgnoredElement(selection: Selection): boolean {
  const node = selection.anchorNode;
  if (!node) return false;

  const el = node.nodeType === Node.ELEMENT_NODE
    ? (node as Element)
    : node.parentElement;

  if (!el) return false;

  if (IGNORED_TAG_NAMES.has(el.tagName)) return true;
  if (el instanceof HTMLElement && el.isContentEditable) return true;
  if (el.closest('[contenteditable="true"]')) return true;

  return false;
}

function extractContextSentence(selection: Selection): string {
  const text = selection.anchorNode?.textContent ?? '';
  return text.slice(0, 300);
}

/**
 * Crea una función debounced que retrasa la ejecución de `fn` hasta que
 * no se haya invocado durante `delayMs` milisegundos.
 */
export function debounce<T extends unknown[]>(
  fn: (...args: T) => void,
  delayMs: number
): (...args: T) => void {
  let timer: ReturnType<typeof setTimeout> | undefined;

  return (...args: T) => {
    clearTimeout(timer);
    timer = setTimeout(() => fn(...args), delayMs);
  };
}

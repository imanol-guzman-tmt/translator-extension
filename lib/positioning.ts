const BUBBLE_MAX_WIDTH = 320;
const BUBBLE_MIN_HEIGHT_ESTIMATE = 120;
const GAP = 8;
const EDGE_MARGIN = 12;
const ICON_SIZE = 32;

export type BubblePlacement = 'above' | 'below';

export interface BubblePosition {
  x: number;
  y: number;
  placement: BubblePlacement;
}

export interface IconPosition {
  x: number;
  y: number;
}

/**
 * Calcula dónde colocar la burbuja flotante relativo al viewport.
 * Estrategia: preferir "above"; cambiar a "below" si no hay espacio.
 * El componente usa `translateY(-100%)` para "above" sin conocer su altura real.
 *
 * @param selectionRect - DOMRect de `Range.getBoundingClientRect()`.
 */
export function calculateBubblePosition(selectionRect: DOMRect): BubblePosition {
  const viewportWidth = window.innerWidth;
  const viewportHeight = window.innerHeight;

  const spaceAbove = selectionRect.top;
  const spaceBelow = viewportHeight - selectionRect.bottom;

  const placement: BubblePlacement =
    spaceAbove >= BUBBLE_MIN_HEIGHT_ESTIMATE || spaceBelow < BUBBLE_MIN_HEIGHT_ESTIMATE
      ? 'above'
      : 'below';

  const rawX = selectionRect.left;
  const x = Math.max(
    EDGE_MARGIN,
    Math.min(rawX, viewportWidth - BUBBLE_MAX_WIDTH - EDGE_MARGIN)
  );

  const y =
    placement === 'above'
      ? selectionRect.top - GAP
      : selectionRect.bottom + GAP;

  return { x, y, placement };
}

/**
 * Calcula la posición del icono flotante que aparece al seleccionar texto.
 * Se ubica en la esquina inferior-derecha de la selección con un pequeño offset.
 * Se clampea para no salir del viewport.
 *
 * @param selectionRect - DOMRect de `Range.getBoundingClientRect()`.
 */
export function calculateIconPosition(selectionRect: DOMRect): IconPosition {
  const viewportWidth = window.innerWidth;
  const viewportHeight = window.innerHeight;

  const rawX = selectionRect.right + GAP;
  const rawY = selectionRect.bottom + GAP;

  return {
    x: Math.min(rawX, viewportWidth - ICON_SIZE - EDGE_MARGIN),
    y: Math.min(rawY, viewportHeight - ICON_SIZE - EDGE_MARGIN),
  };
}

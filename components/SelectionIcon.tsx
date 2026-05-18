interface SelectionIconProps {
  iconUrl: string;
  isVisible: boolean;
  x: number;
  y: number;
  onFetch: () => void;
}

/**
 * Botón flotante que aparece junto al texto seleccionado.
 * Componente puramente presentacional — sin acceso directo al store.
 * La lógica de fetch vive en BubbleApp (content script).
 */
export function SelectionIcon({ iconUrl, isVisible, x, y, onFetch }: SelectionIconProps) {
  if (!isVisible) return null;

  return (
    <button
      onClick={onFetch}
      aria-label="Get definition"
      title="Get definition"
      style={{
        position: 'absolute',
        left: x,
        top: y,
        width: 36,
        height: 36,
        pointerEvents: 'auto',
        cursor: 'pointer',
        padding: 0,
        border: 'none',
        background: 'transparent',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        transition: 'transform 120ms ease, filter 120ms ease',
        filter: 'drop-shadow(0 2px 6px rgba(0,0,0,0.35))',
        animation: 'translator-fadein 120ms ease-out',
      }}
      onMouseEnter={(e) => {
        (e.currentTarget as HTMLButtonElement).style.transform = 'scale(1.15)';
        (e.currentTarget as HTMLButtonElement).style.filter =
          'drop-shadow(0 3px 10px rgba(0,0,0,0.45))';
      }}
      onMouseLeave={(e) => {
        (e.currentTarget as HTMLButtonElement).style.transform = 'scale(1)';
        (e.currentTarget as HTMLButtonElement).style.filter =
          'drop-shadow(0 2px 6px rgba(0,0,0,0.35))';
      }}
      onMouseDown={(e) => e.stopPropagation()}
    >
      <img
        src={iconUrl}
        alt=""
        aria-hidden="true"
        width={36}
        height={36}
        style={{ display: 'block', pointerEvents: 'none' }}
      />
    </button>
  );
}

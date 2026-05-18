import ReactDOM from 'react-dom/client';
import { Bubble } from '../../components/Bubble';
import { SelectionIcon } from '../../components/SelectionIcon';
import { useBubbleStore } from './store';
import { getSelectionInfo, debounce } from '../../lib/selection';
import { calculateBubblePosition, calculateIconPosition } from '../../lib/positioning';
import { createLogger } from '../../lib/logger';

import './style.css';

const log = createLogger('content');

const SELECTION_DEBOUNCE_MS = 200;

export default defineContentScript({
  matches: ['<all_urls>'],
  cssInjectionMode: 'ui',

  async main(ctx) {
    log.log('Content script loaded');

    // Resolvemos la URL del icono aquí (context del content script = extensión)
    const iconUrl = browser.runtime.getURL('/translator-subject-svgrepo-com.svg');

    const ui = await createShadowRootUi(ctx, {
      name: 'smart-translator-root',
      position: 'overlay',
      zIndex: 2147483647,
      onMount(container) {
        const root = ReactDOM.createRoot(container);
        root.render(<BubbleApp iconUrl={iconUrl} />);
        return root;
      },
      onRemove(root) {
        root?.unmount();
      },
    });

    ui.mount();
    setupSelectionListener();
    setupDismissListener();
  },
});

/** Raíz React del content script: renderiza icono + burbuja según la fase actual. */
function BubbleApp({ iconUrl }: { iconUrl: string }) {
  const { phase, iconPosition, bubblePosition, selectedText, contextSentence, result, errorMessage, hide } =
    useBubbleStore();

  const isDefinitionVisible = phase === 'loading' || phase === 'result' || phase === 'error';

  const handleFetch = async () => {
    const controller = new AbortController();
    useBubbleStore.getState().showLoading(controller);

    try {
      const response = await browser.runtime.sendMessage({
        type: 'GET_DEFINITION',
        text: selectedText,
        contextSentence: contextSentence || undefined,
      });

      if (controller.signal.aborted) return;

      if (response.success) {
        useBubbleStore.getState().showResult(response.result);
      } else {
        useBubbleStore.getState().showError(response.errorMessage ?? 'Unknown error');
      }
    } catch (err) {
      if (controller.signal.aborted) return;
      useBubbleStore.getState().showError(err instanceof Error ? err.message : 'Unknown error');
    }
  };

  return (
    <>
      <SelectionIcon
        iconUrl={iconUrl}
        isVisible={phase === 'icon'}
        x={iconPosition.x}
        y={iconPosition.y}
        onFetch={handleFetch}
      />
      <Bubble
        isVisible={isDefinitionVisible}
        isLoading={phase === 'loading'}
        placement={bubblePosition.placement}
        x={bubblePosition.x}
        y={bubblePosition.y}
        result={result}
        errorMessage={errorMessage}
        onClose={hide}
      />
    </>
  );
}

const handleMouseUp = debounce(() => {
  const { phase, hide } = useBubbleStore.getState();

  // No interrumpir un fetch en curso ni una burbuja con resultado
  if (phase === 'loading' || phase === 'result' || phase === 'error') return;

  const info = getSelectionInfo();
  if (!info) {
    if (phase === 'icon') hide();
    return;
  }

  log.debug('Selection:', info.text.slice(0, 40));

  const iconPos = calculateIconPosition(info.rect);
  const bubblePos = calculateBubblePosition(info.rect);

  useBubbleStore.getState().showIcon(iconPos, bubblePos, info.text, info.contextSentence);
}, SELECTION_DEBOUNCE_MS);

function setupSelectionListener() {
  document.addEventListener('mouseup', handleMouseUp);
}

function setupDismissListener() {
  document.addEventListener('mousedown', (e) => {
    const { phase, hide } = useBubbleStore.getState();
    if (phase === 'idle') return;

    const target = e.target;
    const el = target instanceof Element ? target : null;
    const isInsideExtension = el?.closest('smart-translator-root') != null;

    if (!isInsideExtension) hide();
  });
}

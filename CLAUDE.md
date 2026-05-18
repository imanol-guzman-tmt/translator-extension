# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## Commands

```bash
pnpm dev              # Dev mode (Chrome, HMR)
pnpm dev:firefox      # Dev mode targeting Firefox
pnpm build            # Production build for Chrome
pnpm build:firefox    # Production build for Firefox
pnpm zip              # Build + package as .zip for Chrome Web Store
pnpm compile          # TypeScript type check (no emit)
```

After `pnpm build`, load the unpacked extension from `.output/chrome-mv3/` in Chrome's extension manager.

## Environment / API Keys

Copy `.env.example` to `.env` and fill in keys before running. Keys are read by `lib/envConfig.ts` and embedded in the bundle at build time via Vite's `import.meta.env`. On service worker startup, `background.ts` syncs any `.env` keys into `chrome.storage.local` (overriding previously stored values).

```
VITE_OPENAI_API_KEY=
VITE_CLAUDE_API_KEY=
VITE_GEMINI_API_KEY=
VITE_HUGGINGFACE_API_KEY=
VITE_ACTIVE_PROVIDER=dictionary   # default; no key needed
```

Keys embedded in the bundle are readable by anyone who unpacks the extension — only use `.env` for personal/local builds.

## Architecture

This is a [WXT](https://wxt.dev/) + React browser extension. WXT wraps Vite and handles manifest generation, entrypoint discovery, and cross-browser compatibility.

### Entrypoints (`entrypoints/`)

| Entrypoint | Description |
|---|---|
| `background.ts` | Service worker. Owns `DefinitionService`, handles messages `GET_DEFINITION` and `VALIDATE_API_KEY`, syncs `.env` keys to storage on startup. |
| `content/index.tsx` | Content script injected on all URLs. Renders a Shadow DOM UI with React (via `createShadowRootUi`). Listens to `mouseup`/`mousedown` to detect selections and dismissals. |
| `content/store.ts` | Zustand store for the content script. Manages the bubble state machine: `idle → icon → loading → result | error`. |
| `popup/App.tsx` | Extension popup. Shows the active provider and links to Options. |
| `options/App.tsx` | Options page. Provider selector — writes to `chrome.storage.local` immediately on change. |

### Provider system (`lib/providers/`)

`IDefinitionProvider` is the contract all providers implement:

```ts
interface IDefinitionProvider {
  id: string;
  displayName: string;
  requiresApiKey: boolean;
  getDefinition(text, options?): Promise<DefinitionResult>;
  validateApiKey(apiKey): Promise<boolean>;
}
```

`registry.ts` maps provider IDs to factory functions. **To add a new provider**: implement `IDefinitionProvider`, add a factory entry to `providerRegistry` in `registry.ts`. Nothing else needs to change.

LLM-based providers (Claude, OpenAI, Gemini, HuggingFace) share prompt construction and response parsing via `lib/providers/llmUtils.ts`. The prompt instructs the model to return a JSON object with `definition`, `partOfSpeech`, and `detectedLanguage`. The parser tolerates extra text around the JSON.

### Data flow

1. User selects text on a page → content script detects `mouseup` (debounced 200ms)
2. Selection icon appears → user clicks it → content script sends `GET_DEFINITION` to background
3. Background's `DefinitionService` checks its in-memory LRU cache (200 entries), then calls the active provider
4. Result or error is sent back and rendered in the floating `Bubble` component

### Key utilities

- `lib/storage.ts` — typed wrappers around `@wxt-dev/storage` for `activeProviderId` and `apiKeys` (both in `local:` scope, never `sync:`)
- `lib/positioning.ts` — viewport-aware placement for the bubble (prefers above selection, falls back to below) and the selection icon
- `lib/selection.ts` — filters out selections in inputs/textareas/contenteditable; extracts context sentence for LLM providers
- `lib/cache.ts` — LRU cache used by `DefinitionService`
- `lib/logger.ts` — namespaced logger (e.g. `createLogger('bg')`)

### Components (`components/`)

All are pure presentational React components:
- `Bubble` — floating container; handles Escape key, placement (above/below), fade-in animation
- `SelectionIcon` — the clickable icon that appears after text selection
- `DefinitionCard`, `LoadingSkeleton`, `ErrorState` — content states inside the bubble

### Styling

Tailwind CSS v3 processed via PostCSS in `wxt.config.ts`. The content script's Shadow DOM receives styles via `cssInjectionMode: 'ui'` and the `content/style.css` import. The bubble's fade-in uses a custom keyframe (`translator-fadein`) defined in that CSS file.

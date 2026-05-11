# Lumen Browser

A lightweight, modern desktop web browser built with Electron + TypeScript. No UI frameworks, no CSS frameworks — just pure HTML, CSS, and TypeScript with Web Components.

## Features

- **Multi-tab browsing** — new tab, close, switch, drag-to-reorder
- **Omnibox** — URL detection vs search query, configurable search engine, local history suggestions
- **Navigation** — back, forward, reload, stop, home
- **History** — persisted, searchable, clearable, date-grouped
- **Bookmarks** — add, remove, rename
- **Downloads** — list, open in folder, cancel
- **Find in page** — Ctrl/Cmd+F
- **Settings** — theme (light/dark/system), search engine, homepage, session restore, clear data
- **Keyboard shortcuts** — full keyboard navigation
- **Session restore** — optional, behind a setting

## Setup

```bash
# Install dependencies
npm install

# Development (build + launch)
npm run dev

# Build only
npm run build

# Type check
npm run typecheck

# Lint
npm run lint

# Format
npm run format

# Package for distribution
npm run package
```

## Architecture

See [ARCHITECTURE.md](./ARCHITECTURE.md) for detailed process/IPC diagrams.

**Three Electron processes:**

1. **Main** (`src/main/`) — app lifecycle, window management, IPC handlers, persistence, OS services
2. **Preload** (`src/preload/`) — typed contextBridge, no logic
3. **Renderer** (`src/renderer/`) — UI layer with Web Components

**Key design decisions:**

- **Web Components** (Custom Elements + Shadow DOM) for UI encapsulation
- **Reactive store** — ~30 LOC pub/sub Store class, no external state library
- **JSON persistence** — zero native dependencies, atomic writes, append-only with cap
- **Feature-first structure** — each feature is self-contained
- **Typed IPC contracts** — single source of truth in `src/types/ipc.ts`

## Scripts

| Script | Description |
|--------|-------------|
| `dev` | Build and launch Electron |
| `build` | Bundle main + preload + renderer + static assets |
| `typecheck` | Run TypeScript strict mode check |
| `lint` | ESLint with zero warnings policy |
| `format` | Prettier formatting |
| `package` | electron-builder for distribution |
| `clean` | Remove dist/ |

## How to Add a Feature

1. Create a feature directory under `src/renderer/features/<name>/`
2. Add `ui/` (Web Component), `logic/` (pure TS), `state/` (store), `styles/` (scoped CSS)
3. If the feature needs main process support, add IPC channels to `src/types/ipc.ts`
4. Implement the handler in `src/main/ipc/handlers.ts`
5. Register the Web Component in `src/renderer/index.ts`

## Performance Notes

- Renderer bundle: ~12KB gzipped (well under 150KB budget)
- Cold start target: <1.5s
- All animations use `transform`/`opacity` only (GPU-composited)
- `prefers-reduced-motion` disables all animations
- Omnibox suggestions debounced at 80ms, capped at 8 results
- History capped at 10,000 entries with automatic pruning
- No polling loops — event-driven architecture throughout
- Lazy-loadable panels (sidebar, settings) via dynamic import pattern

## Keyboard Shortcuts

| Shortcut | Action |
|----------|--------|
| Ctrl/Cmd+T | New tab |
| Ctrl/Cmd+W | Close tab |
| Ctrl/Cmd+L | Focus address bar |
| Ctrl/Cmd+R | Reload |
| Ctrl/Cmd+F | Find in page |
| Ctrl+Tab | Next tab |
| Ctrl+Shift+Tab | Previous tab |
| Ctrl/Cmd+Shift+H | History panel |
| Ctrl/Cmd+Shift+B | Bookmarks panel |
| Ctrl/Cmd+Shift+J | Downloads panel |
| Ctrl/Cmd+, | Settings |

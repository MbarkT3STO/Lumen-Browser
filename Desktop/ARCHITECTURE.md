# Architecture

## Process Model

```
┌─────────────────────────────────────────────────────────────────┐
│                        MAIN PROCESS                              │
│                                                                  │
│  ┌──────────┐  ┌──────────────┐  ┌────────────────────────┐    │
│  │   App    │  │  IPC Handlers│  │     Persistence        │    │
│  │Lifecycle │  │  (typed,     │  │  ┌────────────────┐    │    │
│  │  Window  │  │  whitelisted)│  │  │ JSON Data Store│    │    │
│  └──────────┘  └──────┬───────┘  │  └────────────────┘    │    │
│                        │          │  ┌────────────────┐    │    │
│  ┌──────────────────┐  │          │  │ History Repo   │    │    │
│  │  Tab Manager     │◄─┤          │  │ Bookmark Repo  │    │    │
│  │  Download Manager│◄─┤          │  │ Settings Repo  │    │    │
│  └──────────────────┘  │          │  │ Session Repo   │    │    │
│                        │          │  └────────────────┘    │    │
└────────────────────────┼──────────┴────────────────────────┘    │
                         │                                         │
                    IPC (invoke/handle)                             │
                    + Events (send)                                 │
                         │                                         │
┌────────────────────────┼─────────────────────────────────────────┘
│                  PRELOAD                                          │
│  ┌─────────────────────────────────────────┐                     │
│  │  contextBridge.exposeInMainWorld        │                     │
│  │  - invoke(channel, ...args)             │                     │
│  │  - on(channel, callback)                │                     │
│  │  - platform                             │                     │
│  │                                         │                     │
│  │  Channel whitelist validation           │                     │
│  └─────────────────────────────────────────┘                     │
└──────────────────────────────────────────────────────────────────┘
                         │
                    window.lumen API
                         │
┌────────────────────────┼─────────────────────────────────────────┐
│                  RENDERER PROCESS                                 │
│                                                                   │
│  ┌─────────────────────────────────────────────────────────────┐ │
│  │                    Web Components                            │ │
│  │                                                             │ │
│  │  ┌──────────┐ ┌──────────┐ ┌──────────┐ ┌──────────────┐  │ │
│  │  │ Titlebar │ │ Toolbar  │ │ Tab Strip│ │   Omnibox    │  │ │
│  │  └──────────┘ └──────────┘ └──────────┘ └──────────────┘  │ │
│  │                                                             │ │
│  │  ┌──────────────┐ ┌──────────┐ ┌──────────┐ ┌──────────┐ │ │
│  │  │   Webview    │ │ Sidebar  │ │ Find Bar │ │ Settings │ │ │
│  │  │  Container   │ │          │ │          │ │  Panel   │ │ │
│  │  └──────────────┘ └──────────┘ └──────────┘ └──────────┘ │ │
│  └─────────────────────────────────────────────────────────────┘ │
│                                                                   │
│  ┌─────────────────────────────────────────────────────────────┐ │
│  │                    State Layer                               │ │
│  │  ┌──────────┐  ┌──────────────┐                            │ │
│  │  │ Tab Store│  │ Omnibox Store│  (Pub/Sub Store ~30 LOC)   │ │
│  │  └──────────┘  └──────────────┘                            │ │
│  └─────────────────────────────────────────────────────────────┘ │
└───────────────────────────────────────────────────────────────────┘
```

## IPC Flow

```
Renderer                    Preload                     Main
   │                           │                          │
   │  window.lumen.invoke()    │                          │
   │──────────────────────────>│                          │
   │                           │  validate channel        │
   │                           │  ipcRenderer.invoke()    │
   │                           │─────────────────────────>│
   │                           │                          │  handle + return Result<T,E>
   │                           │  Promise<Result>         │
   │                           │<─────────────────────────│
   │  Result<T, E>             │                          │
   │<──────────────────────────│                          │
   │                           │                          │
   │                           │                          │
   │  window.lumen.on()        │                          │
   │──────────────────────────>│  ipcRenderer.on()        │
   │                           │─────────────────────────>│
   │                           │                          │
   │                           │  webContents.send()      │
   │                           │<─────────────────────────│
   │  callback(data)           │                          │
   │<──────────────────────────│                          │
```

## Security Model

- `contextIsolation: true` — renderer cannot access Node.js
- `nodeIntegration: false` — no require() in renderer
- `sandbox: true` — OS-level sandboxing
- Channel whitelist — only declared channels pass through preload
- Result types — no throwing across IPC boundaries
- CSP — restricts script/style sources in the chrome UI

## File Structure

```
src/
  main/                      # Electron main process
    app/                     # App lifecycle, window creation
    ipc/                     # IPC handlers (typed, whitelisted)
    services/                # Tab manager, download manager
    persistence/             # JSON-based repositories
  preload/                   # contextBridge, channel validation
  renderer/                  # UI layer (pure HTML/CSS/TS)
    features/                # Feature slices
      tabs/                  # Tab strip, tab state
      titlebar/              # Custom frameless titlebar
      omnibox/               # Address/search bar
      navigation/            # Toolbar with nav controls
      webview/               # Webview container
      sidebar/               # History, bookmarks, downloads panels
      find/                  # Find in page bar
      settings/              # Settings modal
    shared/
      icons/                 # Inlined SVG icon module
      state/                 # Reactive Store class
      styles/                # Design tokens, base, layout
      utils/                 # DOM helpers, debounce, uid
  domain/                    # Pure domain entities (Tab, History, etc.)
  types/                     # IPC contracts, global declarations
```

## Design Patterns

| Pattern | Where | Why |
|---------|-------|-----|
| Repository | Persistence layer | Swap JSON for SQLite without touching handlers |
| Observer | Store class | Reactive UI updates without framework |
| Command | Navigation actions via IPC | Decouple UI from implementation |
| Strategy | Search engine selection | Configurable without conditionals |
| Adapter | Electron APIs in services | Isolate platform specifics |

## Data Flow

1. User interacts with Web Component
2. Component calls `window.lumen.invoke(channel, ...args)`
3. Preload validates channel against whitelist
4. Main process handler executes logic
5. Handler returns `Result<T, E>` (never throws)
6. For state changes, main sends event via `webContents.send()`
7. Preload forwards to registered `on()` callbacks
8. Store updates, subscribers re-render

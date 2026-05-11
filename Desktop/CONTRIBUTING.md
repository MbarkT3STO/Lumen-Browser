# Contributing to Lumen

## Coding Conventions

### TypeScript

- **Strict mode** — `strict: true`, `noUncheckedIndexedAccess: true`, `exactOptionalPropertyTypes: true`
- **No `any`** — use `unknown` and narrow with type guards
- **No `@ts-ignore`** — unless accompanied by a comment explaining why
- **Explicit return types** on exported functions
- **Readonly** by default for interfaces and function parameters
- **Result types** for error handling across IPC — never throw across process boundaries

### Naming

- Files: `kebab-case.ts`
- Classes: `PascalCase`
- Functions/variables: `camelCase`
- Constants: `UPPER_SNAKE_CASE` for true constants, `camelCase` for derived values
- Custom elements: `lumen-<name>` prefix
- IPC channels: `domain:action` format (e.g., `tab:create`, `history:search`)

### CSS

- Use CSS custom properties from `tokens.css` — never hardcode colors
- Scoped styles via Shadow DOM
- Modern CSS features: nesting, custom properties, container queries
- Animations: `transform` and `opacity` only (GPU-composited)
- Always respect `prefers-reduced-motion`
- Spacing: use the 4px scale (`--space-1` through `--space-8`)

### Architecture

- **Feature-first** — each feature is self-contained in its own directory
- **Web Components** — Custom Elements with Shadow DOM for encapsulation
- **No cross-feature imports** — communicate through shared state or DOM events
- **IPC contracts** — single source of truth in `src/types/ipc.ts`
- **Repository pattern** — persistence is behind interfaces

### Commit Messages

Follow [Conventional Commits](https://www.conventionalcommits.org/):

```
feat: add bookmark folder support
fix: omnibox suggestions not clearing on blur
refactor: extract URL detection to pure function
perf: debounce history search at 80ms
chore: update electron to v34
```

### Before Submitting

1. `npm run typecheck` — zero errors
2. `npm run lint` — zero errors, zero warnings
3. `npm run build` — builds successfully
4. Manual smoke test of affected feature
5. Verify keyboard accessibility (tab order, focus rings)
6. Check both light and dark themes

### Adding a New Feature

1. Create `src/renderer/features/<name>/` with:
   - `ui/` — Web Component(s)
   - `logic/` — Pure TypeScript (no DOM)
   - `state/` — Feature store (if needed)
   - `styles/` — Scoped CSS (if not in Shadow DOM)
2. Add IPC channels to `src/types/ipc.ts` (if main process needed)
3. Add handler in `src/main/ipc/handlers.ts`
4. Register component in `src/renderer/index.ts`
5. Add keyboard shortcut if applicable

### Performance Guidelines

- No `setInterval` without documented justification
- Debounce user input (80ms for search, 150ms for resize)
- Cap list renders (8 suggestions, virtualize at 200+ items)
- Lazy-load non-essential panels via dynamic `import()`
- No blocking operations in the renderer
- Profile before optimizing — measure, don't guess

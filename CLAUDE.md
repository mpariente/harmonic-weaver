# Harmony Weaver

A local-first React PWA for generating jazz chord progressions.

## Stack

- **React 18** + **Vite 6** — single-page app, no router needed
- **Tailwind CSS 3** + **shadcn/ui** primitives (in `src/components/ui/`)
- **Framer Motion** — animations
- **idb** — IndexedDB wrapper for local persistence
- **vite-plugin-pwa** — PWA / service worker
- **pnpm** — package manager

## Key design decisions

- **Local-first**: all data lives in IndexedDB via `src/api/entities.js`. The API surface (`.list()`, `.create()`, `.update()`, `.delete()`) intentionally mirrors the original Base44 cloud SDK so a future cloud adapter can drop in without touching UI code.
- **Single page**: one route (`/`), one page component (`src/pages/ChordGenerator.jsx`).
- **Music theory logic** is isolated in `src/lib/musicTheory.js` — constants and pure generation functions live there, not in components.

## Source layout

```
src/
  api/entities.js          — IndexedDB persistence layer
  lib/
    musicTheory.js         — NOTES, CHORD_GROUPS, SUB_PROGRESSIONS, generation functions
    sharing.js             — URL hash encode/decode, JSON export/import
    utils.js               — cn() (clsx + tailwind-merge)
  hooks/
    useIsMobile.js         — responsive breakpoint hook
  pages/
    ChordGenerator.jsx     — page component (state orchestration + layout)
  components/
    chord-generator/       — feature components
    ui/                    — shadcn-compatible primitives
```

## Path alias

`@/` maps to `src/` (configured in `vite.config.js` and `jsconfig.json`).

## Commands

```bash
pnpm dev      # start dev server
pnpm build    # production build
pnpm preview  # preview production build
pnpm lint     # ESLint
```

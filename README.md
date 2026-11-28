# tinyengine

A tiny, dependency-free game engine in TypeScript. The same game code runs in the terminal (Node.js) and in the browser (HTML canvas).

Every game draws into a **grid of cells**. A cell is a character, a foreground color, and a background color. Game logic writes the grid. A renderer displays it. The game does not know which renderer is running.

```
Game logic -> Cell buffer -> Renderer
                              |- TerminalRenderer (ANSI, Node)
                              |- CanvasRenderer   (glyphs on <canvas>)
```

This repository is the scaffold only. The engine itself is not written yet.

## Setup

Requires Node.js 22 or newer.

```sh
npm install
npm test
npm run lint
npm run build
```

| Command | What it does |
| --- | --- |
| `npm test` | Run Vitest once |
| `npm run test:watch` | Re-run tests when files change |
| `npm run lint` | Typecheck `src/` and `tests/` (`tsc --noEmit`) |
| `npm run build` | Compile `src/` to `dist/` |
| `npm run dev` | Terminal demo. Not written yet |
| `npm run dev:web` | Browser demo. Not written yet |

`lint` is the TypeScript compiler, not a separate linter. That keeps the toolchain small until a style linter is actually needed.

Vite is not installed yet. It is the bundler for the browser demo, and it gets added with the canvas renderer. Adding it now would be a dependency with nothing to bundle.

## Where code goes

```
src/
  core/           game loop, scenes, entities, input, cell buffer
  renderers/      terminal (Node) and canvas (browser)
  index.ts        the only import path game code should use
examples/
  snake/          later
  dodge/          later
tests/            Vitest tests
```

`src/core/` must stay free of platform APIs. No `node:*` imports, no `process`, no `window`, no `document`. Those belong in `src/renderers/` and in input adapters. The TypeScript config omits the DOM library so a stray `window` in core fails the typecheck. `@types/node` is also not installed yet, for the same reason.

## Conventions you will hit immediately

**Named exports.** Game code does not use `export default`. Config files such as `vitest.config.ts` do, because the tool requires it.

**`.js` extensions on local imports.** The project compiles to ES modules for Node. Write:

```ts
import { createBuffer } from "./buffer.js";
```

even though the file on disk is `buffer.ts`. TypeScript does not rewrite that path. Node loads the compiled `.js` file.

**Tests do not use real timers.** When the game loop exists, drive it with a fake clock so a test finishes in one tick instead of waiting on `setTimeout`.

## What to build first

Roadmap step 1, in this order:

1. **Cell buffer** (`src/core/buffer.ts`). Create a grid, set a cell, get it back, clear the grid, resize it. Test those in `tests/`.
2. **Terminal renderer** (`src/renderers/terminal.ts`). Turn a buffer into ANSI text, and always restore the terminal on exit (cursor, colors, alternate screen), including on Ctrl+C.
3. **Fixed-timestep game loop** (`src/core/engine.ts`). Update logic at a steady rate. Draw whenever the display is ready. Test the loop with a fake clock.
4. **A moving `@` demo** so `npm run dev` shows something on screen.

Scenes, entities, keyboard input, and the canvas renderer come after that. Snake and dodge come after both renderers exist.

Design rules and the longer roadmap live in [AGENTS.md](AGENTS.md).

## License

[MIT](LICENSE)

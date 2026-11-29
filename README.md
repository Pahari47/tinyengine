# tinyengine

A tiny, dependency-free game engine in TypeScript. The same game code runs in the terminal (Node.js) and in the browser (HTML canvas).

Every game draws into a **grid of cells**. A cell is a character, a foreground color, and a background color. Game logic writes the grid. A renderer displays it. The game does not know which renderer is running.

```
Game logic -> Cell buffer -> Renderer
                              |- TerminalRenderer (ANSI, Node)
                              |- CanvasRenderer   (glyphs on <canvas>)
```

Game code imports from `src/index.ts`. The terminal renderer and the keyboard reader stay outside that entry, because they are the Node-specific pieces.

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
| `npm run dev` | Title screen, then steer `@`. The red X ends the game |
| `npm run keys` | Print the name of each key. Ctrl+C exits |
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

**Tests do not use real timers.** The game loop takes a clock. Tests move that clock forward and run the frame callback themselves.

## What is built

1. **Cell buffer** (`src/core/buffer.ts`). Create a grid, set a cell, get it back, clear the grid, resize it.
2. **Terminal renderer** (`src/renderers/terminal.ts`). Turn a buffer into ANSI text, redraw only the cells that changed, and restore the terminal on exit, including on Ctrl+C.
3. **Fixed-timestep game loop** (`src/core/engine.ts`). `update` runs at a steady rate. `draw` runs once per displayed frame. Tests use a fake clock.
4. **Menu, play, and game over.** `npm run dev`. Space starts the room. Arrow keys or WASD move `@`. Touching a moving `e` or the red `X` ends the game, and space returns to the title.
5. **Terminal keyboard input.** Raw keypresses become an `InputEvent`. `npm run keys` prints `up`, `w`, `space`, `escape`, `ctrl-c`.

Entities and the canvas renderer come after that. Snake and dodge come after both renderers exist.

Design rules and the longer roadmap live in [AGENTS.md](AGENTS.md).

## License

[MIT](LICENSE)

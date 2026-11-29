# AGENTS.md

Context for LLM coding agents (Claude Code, Cursor, Copilot, etc.) working in this repo. Read this first.

## Project

**tinyengine** (working name) is a tiny, dependency-free game engine written in TypeScript. The same game code runs in the **terminal** (Node.js) and the **browser** (HTML canvas).

- License: MIT
- Goal 1: be a good open source project others can use.
- Goal 2: be a learning project for the author. Prefer clear, readable code over clever code, and explain non-obvious decisions in comments.

## Core idea

Everything is drawn to a **grid of cells**. Each cell holds a character, a foreground color, and a background color. Game logic writes to the grid, and a renderer displays it.

```
Game logic -> Cell buffer -> Renderer
                              |- TerminalRenderer (ANSI escape codes, Node)
                              |- CanvasRenderer   (glyphs drawn on <canvas>)
```

Game code must never know which renderer is in use.

## Tech stack

- TypeScript (strict mode), ES modules
- Node.js (current LTS) for terminal runtime and tooling
- Vitest for tests
- esbuild or Vite for the browser demo bundle
- No runtime dependencies in the core package. Dev dependencies are fine.

## Planned structure

```
src/
  core/
    engine.ts     # game loop with fixed timestep
    scene.ts      # scene lifecycle: enter, update, draw, exit
    entity.ts     # simple entities: position, glyph, color
    input.ts      # unified input events (keys, optional mouse)
    buffer.ts     # cell grid: set, get, clear, resize
  renderers/
    terminal.ts   # ANSI output, hides cursor, restores terminal on exit
    canvas.ts     # browser canvas rendering
  index.ts        # public API exports
examples/
  snake/
  dodge/
tests/
README.md
AGENTS.md
```

## Design rules

1. **Renderer-agnostic core.** Nothing in `src/core/` may import `node:*` modules, `process`, `window`, or `document`. Platform code lives only in `src/renderers/` and platform input adapters.
2. **Tiny on purpose.** Keep the core small (target under about 2,000 lines). Do not add features "just in case." If something is not needed by an example game, ask before adding it.
3. **Zero runtime dependencies** in the published package.
4. **Fixed timestep game loop.** Update logic runs at a fixed rate, and rendering is decoupled from it.
5. **Simple public API.** A beginner should be able to write a game in about 10 minutes from the README. Favor small functions and plain objects over deep class hierarchies.
6. **Terminal safety.** The terminal renderer must always restore the terminal (show cursor, leave alternate screen, reset colors) on exit, including on Ctrl+C and uncaught errors.
7. **Deterministic where possible.** Use a seedable RNG utility so games and tests are reproducible.

## Code style

- TypeScript `strict: true`. Avoid `any`; prefer `unknown` plus narrowing.
- Named exports, no default exports.
- Small files with one clear responsibility.
- Do not add unnecessary comments. Comment only when the code would mislead without it: a hidden constraint, a bug the obvious version would have, or a platform quirk. Do not restate the code, narrate a function, or add a doc comment that repeats the name. Explain concepts in the chat, not in the source.
- Keep functions short and pure where possible. Isolate side effects (I/O, timers) at the edges.

## Testing

- Unit test the cell buffer, collision helpers, scene transitions, input mapping, and RNG.
- Test the game loop with a fake clock, never real timers.
- Renderers can be tested by capturing output (for example, the ANSI string produced for a known buffer).
- Run tests with `npm test` before considering a task done.

## Commands (once scaffolded)

```
npm install
npm run dev       # run the terminal demo
npm run dev:web   # run the browser demo
npm test          # run Vitest
npm run build     # build the package
npm run lint      # lint and typecheck
```

## Roadmap

1. Cell buffer, terminal renderer, game loop, and a moving `@` demo
2. Scenes, entities, unified input, canvas renderer
3. Example games: Snake and a dodge or roguelike demo, running in both terminal and browser
4. Docs, README with GIF, 10-minute tutorial, npm publish, hosted browser demo

## Possible differentiators (ideas, not commitments)

- One game, two renderers (core feature)
- Great beginner docs and tutorial
- Good Unicode and Indic script (Bengali, Hindi) rendering support in terminal games
- Optional multiplayer over SSH

## How agents should work here

- Make small, focused changes. Explain what changed and why.
- Before adding a dependency or a new top-level module, stop and ask.
- When the author is learning, briefly explain the concept behind the code you write (game loop, ANSI codes, and so on).
- Keep README and examples in sync with API changes.
- If a request conflicts with the design rules above, point out the conflict instead of silently breaking a rule.
- Do not invent APIs or file contents that are not in the repo. Check the existing code first.

## Out of scope (for now)

3D graphics, physics engines, ECS frameworks, asset pipelines, networking, and a GUI editor. These may come later, but do not build them unprompted.
/**
 * Public API.
 *
 * Games import from this file only. They never import a renderer, and they
 * never touch `node:*`, `process`, `window`, or `document`. Both the terminal
 * and the browser draw the same grid of cells; only the renderer changes.
 */
export { createBuffer } from "./core/buffer.js";
export type { Cell, CellBuffer } from "./core/buffer.js";
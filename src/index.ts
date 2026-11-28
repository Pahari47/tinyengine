/**
 * Public API.
 *
 * Games import from this file only. They never import a renderer, and they
 * never touch `node:*`, `process`, `window`, or `document`. Both the terminal
 * and the browser draw the same grid of cells; only the renderer changes.
 *
 * Nothing is exported yet. The first piece to add is the cell buffer.
 */
export {};

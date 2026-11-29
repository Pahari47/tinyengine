import process from "node:process";
import { createBuffer } from "../../src/core/buffer.js";
import { createTerminalRenderer } from "../../src/renderers/terminal.js";

const columns = process.stdout.columns || 80;
const rows = process.stdout.rows || 24;
const width = Math.max(2, Math.min(40, columns));
const height = Math.max(2, Math.min(12, rows));

const buffer = createBuffer(width, height);

for (let y = 0; y < height; y++) {
    for (let x = 0; x < width; x++) {
        const edge = x === 0 || y === 0 || x === width - 1 || y === height - 1;
        buffer.set(x, y, {
            char: edge ? "#" : " ",
            fg: "white",
            bg: edge ? "blue" : "cyan",
        });
    }
}

const terminal = createTerminalRenderer();
terminal.start();
terminal.draw(buffer);

// resume() keeps Node running until SIGINT. The renderer restores the terminal.
process.stdin.resume();
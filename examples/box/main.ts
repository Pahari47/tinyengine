import process from "node:process";
import { createBuffer, createEngine } from "../../src/index.js";
import { createTerminalRenderer } from "../../src/renderers/terminal.js";

const columns = process.stdout.columns || 80;
const rows = process.stdout.rows || 24;
const width = Math.max(8, Math.min(40, columns));
const height = Math.max(6, Math.min(12, rows));

const buffer = createBuffer(width, height);
const border = { char: "#", fg: "white", bg: "blue" };
const interior = { char: " ", fg: "white", bg: "cyan" };
const player = { char: "@", fg: "black", bg: "yellow" };

for (let y = 0; y < height; y++) {
    for (let x = 0; x < width; x++) {
        const edge = x === 0 || y === 0 || x === width - 1 || y === height - 1;
        buffer.set(x, y, edge ? border : interior);
    }
}

let x = 1;
let y = 1;
buffer.set(x, y, player);

const terminal = createTerminalRenderer();
terminal.start();

let moveMs = 0;
const engine = createEngine({
    update(dt) {
        moveMs += dt;
        if (moveMs < 80) {
            return;
        }
        moveMs -= 80;
        buffer.set(x, y, interior);
        x += 1;
        if (x > width - 2) {
            x = 1;
            y += 1;
            if (y > height - 2) {
                y = 1;
            }
        }
        buffer.set(x, y, player);
    },
    draw() {
        terminal.draw(buffer);
    },
});
engine.start();

// resume() keeps Node running until SIGINT. The renderer restores the terminal.
process.stdin.resume();

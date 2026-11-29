import process from "node:process";
import { createBuffer, createEngine } from "../../src/index.js";
import { createTerminalInput } from "../../src/renderers/terminal-input.js";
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

const directions: Record<string, [number, number]> = {
    up: [0, -1],
    down: [0, 1],
    left: [-1, 0],
    right: [1, 0],
    w: [0, -1],
    s: [0, 1],
    a: [-1, 0],
    d: [1, 0],
};

const moves: Array<[number, number]> = [];
const terminal = createTerminalRenderer();
const input = createTerminalInput({
    onEvent(event) {
        if (event.ctrl && event.key === "c") {
            input.stop();
            terminal.end();
            process.exit(0);
        }
        const step = event.ctrl ? undefined : directions[event.key];
        if (step) {
            moves.push(step);
        }
    },
});

terminal.start();
input.start();

const engine = createEngine({
    update() {
        const step = moves.shift();
        if (!step) {
            return;
        }
        const nextX = x + step[0];
        const nextY = y + step[1];
        if (nextX < 1 || nextX > width - 2 || nextY < 1 || nextY > height - 2) {
            return;
        }
        buffer.set(x, y, interior);
        x = nextX;
        y = nextY;
        buffer.set(x, y, player);
    },
    draw() {
        terminal.draw(buffer);
    },
});
engine.start();

import process from "node:process";
import { createBuffer, createEngine, createEntities, SceneManager, type Cell, type Entity, type InputEvent, type Scene } from "../../src/index.js";
import { createTerminalInput } from "../../src/renderers/terminal-input.js";
import { createTerminalRenderer } from "../../src/renderers/terminal.js";

const columns = process.stdout.columns || 80;
const rows = process.stdout.rows || 24;
const width = Math.max(8, Math.min(40, columns));
const height = Math.max(6, Math.min(12, rows));

const buffer = createBuffer(width, height);
const border: Cell = { char: "#", fg: "white", bg: "blue" };
const interior: Cell = { char: " ", fg: "white", bg: "cyan" };
const playerLook: Cell = { char: "@", fg: "black", bg: "yellow" };
const hazardCell: Cell = { char: "X", fg: "white", bg: "red" };
const ink: Cell = { char: " ", fg: "white", bg: "black" };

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

const keys: InputEvent[] = [];
const entities = createEntities();
const hazardX = width - 2;
const hazardY = height - 2;

const player: Entity = {
    x: 1,
    y: 1,
    glyph: playerLook.char,
    fg: playerLook.fg,
    bg: playerLook.bg,
    z: 1,
    update() {
        while (keys.length > 0) {
            const event = keys.shift();
            const step = event && !event.ctrl ? directions[event.key] : undefined;
            if (!step) {
                continue;
            }
            const nextX = player.x + step[0];
            const nextY = player.y + step[1];
            if (nextX < 1 || nextX > width - 2 || nextY < 1 || nextY > height - 2) {
                return;
            }
            player.x = nextX;
            player.y = nextY;
            return;
        }
    },
};

function patrol(x: number, y: number): Entity {
    let direction = 1;
    let wait = 0;
    const enemy: Entity = {
        x,
        y,
        glyph: "e",
        fg: "black",
        bg: "magenta",
        update(dt) {
            wait += dt;
            if (wait < 250) {
                return;
            }
            wait -= 250;
            const nextX = enemy.x + direction;
            if (nextX < 1 || nextX > width - 2) {
                direction = -direction;
                return;
            }
            enemy.x = nextX;
        },
    };
    return enemy;
}

function fill(cell: Cell): void {
    for (let row = 0; row < buffer.height; row++) {
        for (let column = 0; column < buffer.width; column++) {
            buffer.set(column, row, cell);
        }
    }
}

function writeLine(row: number, text: string): void {
    const start = Math.max(0, Math.floor((buffer.width - text.length) / 2));
    for (let i = 0; i < text.length && start + i < buffer.width; i++) {
        buffer.set(start + i, row, { char: text[i] ?? " ", fg: ink.fg, bg: ink.bg });
    }
}

function hasKey(name: string): boolean {
    return keys.some((event) => !event.ctrl && event.key === name);
}

const menu: Scene = {
    enter() {
        fill(ink);
        writeLine(1, "TINY");
        writeLine(3, "SPACE");
    },
    update() {
        return hasKey("space") ? "play" : undefined;
    },
    draw() {
        terminal.draw(buffer);
    },
    exit() {
        keys.length = 0;
    },
};

function paintRoom(): void {
    for (let row = 0; row < height; row++) {
        for (let column = 0; column < width; column++) {
            const edge = column === 0 || row === 0 || column === width - 1 || row === height - 1;
            buffer.set(column, row, edge ? border : interior);
        }
    }
}

const play: Scene = {
    enter() {
        player.x = 1;
        player.y = 1;
        entities.clear();
        entities.add({
            x: hazardX,
            y: hazardY,
            glyph: hazardCell.char,
            fg: hazardCell.fg,
            bg: hazardCell.bg,
        });
        entities.add(patrol(3, 1));
        entities.add(patrol(Math.max(1, width - 3), 2));
        entities.add(patrol(2, height - 2));
        entities.add(player);
    },
    update(dt) {
        entities.update(dt);
        const hit = entities.items().some((entity) => {
            return entity !== player && entity.x === player.x && entity.y === player.y;
        });
        return hit ? "over" : undefined;
    },
    draw() {
        paintRoom();
        entities.draw(buffer);
        terminal.draw(buffer);
    },
    exit() {
        entities.clear();
        keys.length = 0;
    },
};

const over: Scene = {
    enter() {
        fill(ink);
        writeLine(1, "OVER");
        writeLine(3, "SPACE");
    },
    update() {
        return hasKey("space") ? "menu" : undefined;
    },
    draw() {
        terminal.draw(buffer);
    },
    exit() {
        keys.length = 0;
    },
};

const terminal = createTerminalRenderer();
const input = createTerminalInput({
    onEvent(event) {
        if (event.ctrl && event.key === "c") {
            input.stop();
            terminal.end();
            process.exit(0);
        }
        keys.push(event);
    },
});
const scenes = new SceneManager({ menu, play, over }, "menu");

terminal.start();
input.start();
createEngine({
    update(dt) {
        scenes.update(dt);
    },
    draw() {
        scenes.draw();
    },
}).start();

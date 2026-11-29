import process from "node:process";
import type { Cell, CellBuffer } from "../core/buffer.js";

// Enter the alternate screen, where vim and less draw.
export const ENTER_ALT_SCREEN = "\x1b[?1049h";

// Return to the main screen and the user's shell scrollback.
export const LEAVE_ALT_SCREEN = "\x1b[?1049l";
export const HIDE_CURSOR = "\x1b[?25l";
export const SHOW_CURSOR = "\x1b[?25h";

// Clear, then put the cursor in the top-left.
export const CLEAR_SCREEN = "\x1b[2J\x1b[H";
export const RESET_STYLE = "\x1b[0m";

const NAMED_FG: Record<string, number> = {
    black: 30,
    red: 31,
    green: 32,
    yellow: 33,
    blue: 34,
    magenta: 35,
    cyan: 36,
    white: 37,
    "bright-black": 90,
    "bright-red": 91,
    "bright-green": 92,
    "bright-yellow": 93,
    "bright-blue": 94,
    "bright-magenta": 95,
    "bright-cyan": 96,
    "bright-white": 97,
}

export interface TerminalRenderer {
    start(): void;
    draw(buffer: CellBuffer): void;
    end(): void;
}

// Renderer customization options.
export interface TerminalRendererOptions {
    write?: (chunk: string) => void;
    exit?: (code?: number) => void;
    signals?: boolean;
}

function foreground(color: string): string {
    return paint(color, "fg")
}


function background(color: string): string {
    return paint(color, "bg");
}

function paint(color: string, kind: "fg" | "bg"): string {
    if (color === "") {
        return "";
    }

    const named = NAMED_FG[color.toLocaleLowerCase()];
    if (named !== undefined) {
        const code = kind === "fg" ? named : named + 10;
        return `\x1b[${code}m`;
    }

    const indexed = /^256:(\d{1,3})$/.exec(color);
    const indexText = indexed?.[1];
    if (indexText != undefined) {
        const index = Number(indexText);
        if (index >= 0 && index <= 255) {
            const channel = kind === "fg" ? 38 : 48;
            return `\x1b[${channel};5;${index}m`;
        }
    }

    const hex = /^#([0-9a-f]{6})$/i.exec(color);
    const rgb = hex?.[1];
    if (rgb !== undefined) {
        const r = Number.parseInt(rgb.slice(0, 2), 16);
        const g = Number.parseInt(rgb.slice(2, 4), 16);
        const b = Number.parseInt(rgb.slice(4, 6), 16);

        const channel = kind === "fg" ? 38 : 48;
        return `\x1b[${channel};2;${r};${g};${b}m`;
    }

    return "";
}

export function renderFrame(buffer: CellBuffer): string {
    const parts: string[] = [];
    let fg: string | null = null;
    let bg: string | null = null;

    for (let y = 0; y < buffer.height; y++) {
        parts.push(`\x1b[${y + 1};1H`);
        for (let x = 0; x < buffer.width; x++) {
            const cell = cellAt(buffer, x, y);
            if (cell.fg !== fg || cell.bg !== bg) {
                parts.push(RESET_STYLE, foreground(cell.fg), background(cell.bg));
                fg = cell.fg;
                bg = cell.bg;
            }
            parts.push(cell.char === "" ? " " : cell.char)
        }
    }

    parts.push(RESET_STYLE);
    return parts.join("");
}

function cellAt(buffer: CellBuffer, x: number, y: number): Cell {
    return buffer.get(x, y) ?? { char: " ", fg: "", bg: "" };
}

function attachSignals(restore: () => void, exit: (code: number) => void): () => void {
    const onStop = () => {
        restore();
        exit(0);
    };
    const onCrash = (error: unknown): void => {
        restore();
        console.error(error);
        exit(1);
    };
    const onExit = (): void => {
        restore();
    };

    process.on("SIGINT", onStop);
    process.on("SIGTERM", onStop);
    process.on("uncaughtException", onCrash);
    process.on("exit", onExit);

    return () => {
        process.off("SIGINT", onStop);
        process.off("SIGTERM", onStop);
        process.off("uncaughtException", onCrash);
        process.off("exit", onExit);
    };
}

export function createTerminalRenderer(options: TerminalRendererOptions = {}): TerminalRenderer {
    const write = options.write ?? ((chunk: string) => {
        process.stdout.write(chunk);
    });
    const exit = options.exit ?? ((code: number) => {
        process.exit(code);
    })
    const signals = options.signals ?? true;

    let running = false;
    let detach = (): void => {};

    function restore(): void {
        if (!running) {
            return;
        }
        running = false;
        write(RESET_STYLE  + SHOW_CURSOR + LEAVE_ALT_SCREEN);
        detach();
        detach = () => {};
    }

    return {
        start() {
            if (running) {
                return;
            }
            running = true;
            write(ENTER_ALT_SCREEN + CLEAR_SCREEN + HIDE_CURSOR);
            if (signals) {
                detach = attachSignals(restore, exit);
            }
        },
        draw(buffer) {
            // One string, one write for terminal can paint between writes.
            write(renderFrame(buffer));
        },
        end() {
            restore();
        }
    }
}
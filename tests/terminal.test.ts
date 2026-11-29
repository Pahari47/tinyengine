import { describe, expect, it } from "vitest";
import { createBuffer } from "../src/core/buffer.js";
import {
    CLEAR_SCREEN,
    ENTER_ALT_SCREEN,
    HIDE_CURSOR,
    LEAVE_ALT_SCREEN,
    RESET_STYLE,
    SHOW_CURSOR,
    createTerminalRenderer,
    renderFrame,
} from "../src/renderers/terminal.js";

describe("renderFrame", () => {
    it("places each row with a cursor move", () => {
        const buffer = createBuffer(2, 2);
        buffer.set(0, 0, { char: "A", fg: "", bg: "" });
        buffer.set(1, 0, { char: "B", fg: "", bg: "" });
        buffer.set(0, 1, { char: "C", fg: "", bg: "" });
        buffer.set(1, 1, { char: "D", fg: "", bg: "" });

        expect(renderFrame(buffer)).toBe(
            `\x1b[1;1H${RESET_STYLE}AB\x1b[2;1HCD${RESET_STYLE}`,
        );
    });

    it("uses 16-color codes and keeps a run of the same color together", () => {
        const buffer = createBuffer(2, 1);
        buffer.set(0, 0, { char: "@", fg: "green", bg: "black" });
        buffer.set(1, 0, { char: "x", fg: "green", bg: "black" });

        expect(renderFrame(buffer)).toBe(
            `\x1b[1;1H${RESET_STYLE}\x1b[32m\x1b[40m@x${RESET_STYLE}`,
        );
    });

    it("uses a 256-color index", () => {
        const buffer = createBuffer(1, 1);
        buffer.set(0, 0, { char: "*", fg: "256:196", bg: "" });

        expect(renderFrame(buffer)).toContain("\x1b[38;5;196m*");
    });

    it("uses truecolor for a hex color", () => {
        const buffer = createBuffer(1, 1);
        buffer.set(0, 0, { char: "*", fg: "#ff8800", bg: "" });

        expect(renderFrame(buffer)).toContain("\x1b[38;2;255;136;0m*");
    });
});

describe("terminal lifecycle", () => {
    it("enters the alternate screen and hides the cursor", () => {
        const writes: string[] = [];
        const term = createTerminalRenderer({
            write(chunk) {
                writes.push(chunk);
            },
            signals: false,
        });

        term.start();

        expect(writes.join("")).toBe(ENTER_ALT_SCREEN + CLEAR_SCREEN + HIDE_CURSOR);
    });

    it("restores the cursor and the main screen once", () => {
        const writes: string[] = [];
        const term = createTerminalRenderer({
            write(chunk) {
                writes.push(chunk);
            },
            signals: false,
        });

        term.start();
        writes.length = 0;
        term.end();
        term.end();

        expect(writes.join("")).toBe(RESET_STYLE + SHOW_CURSOR + LEAVE_ALT_SCREEN);
    });

    it("restores the terminal on SIGINT without exiting the test runner", () => {
        const writes: string[] = [];
        let code: number | undefined;
        const term = createTerminalRenderer({
            write(chunk) {
                writes.push(chunk);
            },
            exit(next) {
                code = next;
            },
        });

        term.start();
        writes.length = 0;
        process.emit("SIGINT");

        expect(writes.join("")).toBe(RESET_STYLE + SHOW_CURSOR + LEAVE_ALT_SCREEN);
        expect(code).toBe(0);
        term.end();
    });
});

describe("frame diff", () => {
    it("writes the full frame once, then nothing when the buffer is unchanged", () => {
        const writes: string[] = [];
        const buffer = createBuffer(2, 1);
        buffer.set(0, 0, { char: "A", fg: "", bg: "" });
        buffer.set(1, 0, { char: "B", fg: "", bg: "" });
        const term = createTerminalRenderer({
            write(chunk) {
                writes.push(chunk);
            },
            signals: false,
        });

        term.start();
        writes.length = 0;
        term.draw(buffer);
        term.draw(buffer);

        expect(writes).toEqual([renderFrame(buffer)]);
    });

    it("writes one string for the single cell that changed", () => {
        const writes: string[] = [];
        const buffer = createBuffer(2, 1);
        buffer.set(0, 0, { char: "A", fg: "green", bg: "black" });
        buffer.set(1, 0, { char: "B", fg: "green", bg: "black" });
        const term = createTerminalRenderer({
            write(chunk) {
                writes.push(chunk);
            },
            signals: false,
        });

        term.start();
        term.draw(buffer);
        writes.length = 0;
        buffer.set(1, 0, { char: "@", fg: "yellow", bg: "black" });
        term.draw(buffer);

        expect(writes).toEqual([
            `\x1b[1;2H${RESET_STYLE}\x1b[33m\x1b[40m@${RESET_STYLE}`,
        ]);
    });

    it("repaints the screen when the buffer size changes", () => {
        const writes: string[] = [];
        const buffer = createBuffer(2, 1);
        buffer.set(0, 0, { char: "A", fg: "", bg: "" });
        const term = createTerminalRenderer({
            write(chunk) {
                writes.push(chunk);
            },
            signals: false,
        });

        term.start();
        term.draw(buffer);
        writes.length = 0;
        buffer.resize(2, 2);
        term.draw(buffer);

        expect(writes).toEqual([CLEAR_SCREEN + renderFrame(buffer)]);
    });
});
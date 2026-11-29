import { describe, expect, it } from "vitest";
import type { InputEvent } from "../src/core/input.js";
import { createTerminalInput, parseKeys, type InputSource } from "../src/renderers/terminal-input.js";

function key(name: string, ctrl = false): InputEvent {
    return { type: "key", key: name, ctrl };
}

describe("parseKeys", () => {
    it("names arrow keys from both escape sequences", () => {
        expect(parseKeys("\x1b[A\x1b[B\x1b[C\x1b[D").events).toEqual([
            key("up"),
            key("down"),
            key("right"),
            key("left"),
        ]);
        expect(parseKeys("\x1bOA").events).toEqual([key("up")]);
    });

    it("names WASD, space, and Ctrl+C", () => {
        expect(parseKeys("WwAaSsDd \x03").events).toEqual([
            key("w"),
            key("w"),
            key("a"),
            key("a"),
            key("s"),
            key("s"),
            key("d"),
            key("d"),
            key("space"),
            key("c", true),
        ]);
    });

    it("keeps an unfinished escape sequence for the next chunk", () => {
        const partial = parseKeys("\x1b[");
        expect(partial.events).toEqual([]);
        expect(partial.rest).toBe("\x1b[");
        expect(parseKeys(`${partial.rest}D`).events).toEqual([key("left")]);
    });
});

describe("terminal input", () => {
    it("emits parsed keys from a raw source and leaves raw mode on stop", () => {
        const events: InputEvent[] = [];
        let raw = false;
        let listener: ((chunk: string | Uint8Array) => void) | undefined;
        const source: InputSource = {
            isTTY: true,
            setRawMode(mode) {
                raw = mode;
            },
            resume() {},
            pause() {},
            on(_event, next) {
                listener = next;
            },
            off() {
                listener = undefined;
            },
        };
        const input = createTerminalInput({
            source,
            onEvent(event) {
                events.push(event);
            },
            schedule() {
                return () => {};
            },
        });

        input.start();
        expect(raw).toBe(true);
        listener?.("\x1b[A");
        listener?.("w");
        input.stop();

        expect(events).toEqual([key("up"), key("w")]);
        expect(raw).toBe(false);
        expect(listener).toBeUndefined();
    });

    it("treats a lone escape byte as Escape only after the wait", () => {
        const events: InputEvent[] = [];
        let waiting: (() => void) | undefined;
        let listener: ((chunk: string | Uint8Array) => void) | undefined;
        const source: InputSource = {
            isTTY: true,
            setRawMode() {},
            resume() {},
            pause() {},
            on(_event, next) {
                listener = next;
            },
            off() {},
        };
        const input = createTerminalInput({
            source,
            onEvent(event) {
                events.push(event);
            },
            schedule(callback) {
                waiting = callback;
                return () => {
                    waiting = undefined;
                };
            },
        });

        input.start();
        listener?.("\x1b");
        expect(events).toEqual([]);
        waiting?.();
        expect(events).toEqual([key("escape")]);

        listener?.("\x1b");
        listener?.("[B");
        waiting?.();
        expect(events).toEqual([key("escape"), key("down")]);
        input.stop();
    });
});

import process from "node:process";
import type { InputEvent } from "../core/input.js";

const ARROWS: Record<string, string> = {
    A: "up",
    B: "down",
    C: "right",
    D: "left",
};

export interface InputSource {
    isTTY?: boolean;
    setRawMode?(mode: boolean): void;
    setEncoding?(encoding: "utf8"): void;
    resume(): void;
    pause(): void;
    on(event: "data", listener: (chunk: string | Uint8Array) => void): void;
    off(event: "data", listener: (chunk: string | Uint8Array) => void): void;
}

export interface TerminalInput {
    start(): void;
    stop(): void;
}

export interface TerminalInputOptions {
    onEvent(event: InputEvent): void;
    source?: InputSource;
    schedule?: (callback: () => void, ms: number) => () => void;
}

interface EscapeRead {
    event?: InputEvent;
    next: number;
}

export function parseKeys(input: string): { events: InputEvent[]; rest: string } {
    const events: InputEvent[] = [];
    let index = 0;

    while (index < input.length) {
        const ch = input[index] ?? "";
        if (ch === "\x03") {
            events.push({ type: "key", key: "c", ctrl: true });
            index += 1;
            continue;
        }
        if (ch === "\x1b") {
            const read = readEscape(input, index);
            if (read === undefined) {
                return { events, rest: input.slice(index) };
            }
            if (read.event) {
                events.push(read.event);
            }
            index = read.next;
            continue;
        }
        if (ch === " " || ch === "\r" || ch === "\n") {
            if (ch === " ") {
                events.push({ type: "key", key: "space", ctrl: false });
            }
            index += 1;
            continue;
        }

        const code = input.charCodeAt(index);
        if (code >= 1 && code <= 26) {
            events.push({ type: "key", key: String.fromCharCode(code + 96), ctrl: true });
            index += 1;
            continue;
        }
        if (code >= 32 && code <= 126) {
            events.push({ type: "key", key: ch.toLowerCase(), ctrl: false });
            index += 1;
            continue;
        }
        index += 1;
    }

    return { events, rest: "" };
}

function readEscape(input: string, at: number): EscapeRead | undefined {
    const intro = input[at + 1];
    if (intro === undefined) {
        return undefined;
    }
    if (intro !== "[" && intro !== "O") {
        return { event: { type: "key", key: "escape", ctrl: false }, next: at + 1 };
    }
    if (intro === "O") {
        const final = input[at + 2];
        if (final === undefined) {
            return undefined;
        }
        const key = ARROWS[final];
        return key === undefined
            ? { next: at + 3 }
            : { event: { type: "key", key, ctrl: false }, next: at + 3 };
    }

    let cursor = at + 2;
    while (cursor < input.length) {
        const code = input.charCodeAt(cursor);
        const final = input[cursor] ?? "";
        if (code >= 0x40 && code <= 0x7e) {
            const key = ARROWS[final];
            return key === undefined
                ? { next: cursor + 1 }
                : { event: { type: "key", key, ctrl: false }, next: cursor + 1 };
        }
        cursor += 1;
    }
    return undefined;
}

export function createTerminalInput(options: TerminalInputOptions): TerminalInput {
    const source = options.source ?? process.stdin;
    const schedule = options.schedule ?? defaultSchedule;
    let pending = "";
    let running = false;
    let cancelWait = (): void => {};

    function emitPending(): void {
        const parsed = parseKeys(pending);
        pending = parsed.rest;
        for (const event of parsed.events) {
            options.onEvent(event);
        }
        // A lone ESC may be the Escape key, or the first byte of an arrow key
        // that has not arrived yet. Wait briefly before deciding.
        if (pending === "\x1b") {
            cancelWait = schedule(() => {
                if (pending !== "\x1b") {
                    return;
                }
                pending = "";
                options.onEvent({ type: "key", key: "escape", ctrl: false });
            }, 20);
        }
    }

    function onData(chunk: string | Uint8Array): void {
        cancelWait();
        cancelWait = () => {};
        pending += typeof chunk === "string" ? chunk : new TextDecoder().decode(chunk);
        emitPending();
    }

    function restore(): void {
        if (source.isTTY === true) {
            source.setRawMode?.(false);
        }
    }

    return {
        start() {
            if (running) {
                return;
            }
            if (source.isTTY !== true) {
                throw new Error("Terminal input needs a TTY.");
            }
            running = true;
            source.setRawMode?.(true);
            source.setEncoding?.("utf8");
            source.on("data", onData);
            source.resume();
            process.on("exit", restore);
        },
        stop() {
            if (!running) {
                return;
            }
            running = false;
            cancelWait();
            cancelWait = () => {};
            pending = "";
            source.off("data", onData);
            source.pause();
            restore();
            process.off("exit", restore);
        },
    };
}

function defaultSchedule(callback: () => void, ms: number): () => void {
    const host = globalThis as {
        setTimeout?: (fn: () => void, ms: number) => unknown;
        clearTimeout?: (handle: unknown) => void;
    };
    if (!host.setTimeout || !host.clearTimeout) {
        throw new Error("No timer available. Pass schedule to createTerminalInput.");
    }
    const handle = host.setTimeout(callback, ms);
    return () => {
        host.clearTimeout?.(handle);
    };
}

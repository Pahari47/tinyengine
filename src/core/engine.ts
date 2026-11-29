export interface Game {
    update(dt: number): void;
    draw(): void;
}

export interface Clock {
    now(): number;
}

export type Schedule = (frame: () => void) => () => void;

export interface Engine {
    start(): void;
    stop(): void;
}

export interface EngineOptions {
    tickRate?: number;
    clock?: Clock;
    schedule?: Schedule;
    maxFrameMs?: number;
}

const DEFAULT_TICK_RATE = 60;
const DEFAULT_MAX_FRAME_MS = 250;
// Subtracting the step repeatedly leaves a tiny remainder. Without this,
// a 100ms frame at 30Hz can miss its third update.
const STEP_EPSILON_MS = 1e-6;

interface TimerHost {
    performance?: { now(): number };
    setTimeout?: (callback: () => void, ms: number) => unknown;
    clearTimeout?: (handle: unknown) => void;
}

export function createEngine(game: Game, options: EngineOptions = {}): Engine {
    const tickRate = options.tickRate ?? DEFAULT_TICK_RATE;
    if (!Number.isFinite(tickRate) || tickRate <= 0) {
        throw new Error(`tickRate must be a positive number, got ${tickRate}`);
    }

    const stepMs = 1000 / tickRate;
    const maxFrameMs = options.maxFrameMs ?? DEFAULT_MAX_FRAME_MS;
    const clock = options.clock ?? { now: systemNow };
    const schedule = options.schedule ?? systemSchedule;

    let running = false;
    let cancel = (): void => {};
    let last = 0;
    let accumulator = 0;

    function frame(): void {
        if (!running) {
            return;
        }

        const now = clock.now();
        let frameMs = now - last;
        last = now;
        if (frameMs < 0) {
            frameMs = 0;
        }
        if (frameMs > maxFrameMs) {
            frameMs = maxFrameMs;
        }

        accumulator += frameMs;
        while (running && accumulator + STEP_EPSILON_MS >= stepMs) {
            game.update(stepMs);
            accumulator -= stepMs;
        }
        if (accumulator < 0) {
            accumulator = 0;
        }
        if (!running) {
            return;
        }

        game.draw();
        if (!running) {
            return;
        }
        cancel = schedule(frame);
    }

    return {
        start() {
            if (running) {
                return;
            }
            running = true;
            last = clock.now();
            accumulator = 0;
            cancel = schedule(frame);
        },
        stop() {
            if (!running) {
                return;
            }
            running = false;
            cancel();
            cancel = () => {};
        },
    };
}

function systemNow(): number {
    const host = globalThis as TimerHost;
    // performance.now() is fractional milliseconds. Date.now() jumps in whole milliseconds.
    if (host.performance) {
        return host.performance.now();
    }
    return Date.now();
}

function systemSchedule(frame: () => void): () => void {
    const host = globalThis as TimerHost;
    if (!host.setTimeout || !host.clearTimeout) {
        throw new Error("No timer on this platform. Pass schedule to createEngine.");
    }
    // 0 yields to the event loop and comes back as soon as it can.
    // The accumulator, not this delay, decides how many updates run.
    const handle = host.setTimeout(frame, 0);
    return () => {
        host.clearTimeout?.(handle);
    };
}

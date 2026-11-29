import { describe, expect, it } from "vitest";
import { createEngine, type Schedule } from "../src/core/engine.js";

interface Harness {
    start(): void;
    stop(): void;
    at(ms: number): void;
    updates: number[];
    draws: number;
    schedules: number;
    cancels: number;
}

function harness(tickRate: number, onUpdate?: () => void): Harness {
    let time = 0;
    let queued: (() => void) | null = null;
    let schedules = 0;
    let cancels = 0;
    let draws = 0;
    const updates: number[] = [];

    const schedule: Schedule = (frame) => {
        schedules += 1;
        queued = frame;
        return () => {
            cancels += 1;
            if (queued === frame) {
                queued = null;
            }
        };
    };

    const engine = createEngine(
        {
            update(dt) {
                updates.push(dt);
                onUpdate?.();
            },
            draw() {
                draws += 1;
            },
        },
        {
            tickRate,
            clock: { now: () => time },
            schedule,
        },
    );

    return {
        start: () => engine.start(),
        stop: () => engine.stop(),
        at(ms) {
            time = ms;
            const frame = queued;
            queued = null;
            frame?.();
        },
        updates,
        get draws() {
            return draws;
        },
        get schedules() {
            return schedules;
        },
        get cancels() {
            return cancels;
        },
    };
}

describe("fixed timestep", () => {
    it("updates a counter once per tick over one second", () => {
        let count = 0;
        const loop = harness(30, () => {
            count += 1;
        });

        loop.start();
        for (let ms = 100; ms <= 1000; ms += 100) {
            loop.at(ms);
        }

        expect(count).toBe(30);
    });

    it("passes the fixed step, then draws once", () => {
        const loop = harness(10);
        loop.start();
        loop.at(250);

        expect(loop.updates).toEqual([100, 100]);
        expect(loop.draws).toBe(1);
    });

    it("keeps a leftover partial step for the next frame", () => {
        const loop = harness(10);
        loop.start();
        loop.at(50);
        expect(loop.updates).toEqual([]);
        expect(loop.draws).toBe(1);

        loop.at(100);
        expect(loop.updates).toEqual([100]);
        expect(loop.draws).toBe(2);
    });

    it("refuses to catch up more than maxFrameMs after a long pause", () => {
        const loop = harness(10);
        loop.start();
        loop.at(5000);

        expect(loop.updates).toHaveLength(2);
        expect(loop.draws).toBe(1);
    });

    it("does not schedule a second loop when start is called twice", () => {
        const loop = harness(10);
        loop.start();
        loop.start();

        expect(loop.schedules).toBe(1);
    });

    it("stop cancels the pending frame", () => {
        const loop = harness(10);
        loop.start();
        loop.stop();
        loop.at(500);

        expect(loop.cancels).toBe(1);
        expect(loop.updates).toEqual([]);
        expect(loop.draws).toBe(0);
    });

    it("stops immediately when update asks it to", () => {
        let engineStop = (): void => {};
        const loop = harness(10, () => {
            engineStop();
        });
        engineStop = loop.stop;
        loop.start();
        loop.at(250);

        expect(loop.updates).toEqual([100]);
        expect(loop.draws).toBe(0);
    });

    it("rejects a tick rate that is not a positive number", () => {
        expect(() => createEngine({ update() {}, draw() {} }, { tickRate: 0 })).toThrow(Error);
    });
});

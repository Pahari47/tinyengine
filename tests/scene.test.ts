import { describe, expect, it } from "vitest";
import { SceneManager, type Scene } from "../src/core/scene.js";

function fake(log: string[], name: string, next?: string): Scene {
    return {
        enter() {
            log.push(`${name}:enter`);
        },
        update() {
            log.push(`${name}:update`);
            return next;
        },
        draw() {
            log.push(`${name}:draw`);
        },
        exit() {
            log.push(`${name}:exit`);
        },
    };
}

describe("scene manager", () => {
    it("enters the first scene and runs only that scene", () => {
        const log: string[] = [];
        const manager = new SceneManager(
            {
                menu: fake(log, "menu"),
                play: fake(log, "play"),
            },
            "menu",
        );

        manager.update(16);
        manager.draw();

        expect(manager.name).toBe("menu");
        expect(log).toEqual(["menu:enter", "menu:update", "menu:draw"]);
    });

    it("exits the current scene and enters the next one", () => {
        const log: string[] = [];
        const play = fake(log, "play");
        const manager = new SceneManager(
            {
                menu: fake(log, "menu", "play"),
                play,
            },
            "menu",
        );

        manager.update(16);

        expect(manager.name).toBe("play");
        expect(log).toEqual(["menu:enter", "menu:update", "menu:exit", "play:enter"]);
        expect(log.includes("play:update")).toBe(false);
    });

    it("rejects an unknown scene", () => {
        const log: string[] = [];
        const manager = new SceneManager({ menu: fake(log, "menu") }, "menu");

        expect(() => manager.goto("missing")).toThrow(Error);
        expect(manager.name).toBe("menu");
    });
});

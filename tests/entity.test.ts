import { describe, expect, it } from "vitest";
import { createBuffer } from "../src/core/buffer.js";
import { createEntities, type Entity } from "../src/core/entity.js";

function entity(glyph: string, patch: Partial<Entity> = {}): Entity {
    return { x: 0, y: 0, glyph, fg: "white", bg: "black", ...patch };
}

describe("entities", () => {
    it("draws higher z on top", () => {
        const buffer = createBuffer(1, 1);
        const list = createEntities();
        list.add(entity("a", { z: 0 }));
        list.add(entity("b", { z: 2 }));
        list.add(entity("c", { z: 1 }));

        list.draw(buffer);

        expect(buffer.get(0, 0)?.char).toBe("b");
    });

    it("skips entities removed during update", () => {
        const list = createEntities();
        const seen: string[] = [];
        const first = entity("a", {
            update() {
                seen.push("a");
                list.remove(second);
                list.remove(third);
            },
        });
        const second = entity("b", {
            update() {
                seen.push("b");
            },
        });
        const third = entity("c", {
            update() {
                seen.push("c");
            },
        });
        list.add(first);
        list.add(second);
        list.add(third);

        list.update(16);

        expect(seen).toEqual(["a"]);
        expect(list.items().map((item) => item.glyph)).toEqual(["a"]);
    });

    it("does not update an entity added during this pass", () => {
        const list = createEntities();
        const seen: string[] = [];
        const extra = entity("b", {
            update() {
                seen.push("b");
            },
        });
        list.add(entity("a", {
            update() {
                seen.push("a");
                list.add(extra);
            },
        }));

        list.update(16);
        expect(seen).toEqual(["a"]);
        expect(list.items().map((item) => item.glyph)).toEqual(["a", "b"]);

        list.update(16);
        expect(seen).toEqual(["a", "a", "b"]);
    });
});

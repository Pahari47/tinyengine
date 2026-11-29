import type { CellBuffer } from "./buffer.js";

export interface Entity {
    x: number;
    y: number;
    glyph: string;
    fg: string;
    bg: string;
    /** Higher values are drawn later, so they cover lower ones. */
    z?: number;
    update?(dt: number): void;
}

export interface Entities {
    add(entity: Entity): void;
    remove(entity: Entity): void;
    clear(): void;
    update(dt: number): void;
    draw(buffer: CellBuffer): void;
    items(): readonly Entity[];
}

export function createEntities(): Entities {
    let items: Entity[] = [];
    const removed = new Set<Entity>();

    function alive(): Entity[] {
        return removed.size === 0 ? items : items.filter((entity) => !removed.has(entity));
    }

    return {
        add(entity) {
            items.push(entity);
        },
        remove(entity) {
            removed.add(entity);
        },
        clear() {
            items = [];
            removed.clear();
        },
        update(dt) {
            // Copy first. remove() during update must not skip the next entity.
            const snapshot = items.slice();
            for (const entity of snapshot) {
                if (removed.has(entity)) {
                    continue;
                }
                entity.update?.(dt);
            }
            if (removed.size > 0) {
                items = alive();
                removed.clear();
            }
        },
        draw(buffer) {
            const ordered = alive().slice();
            ordered.sort((a, b) => (a.z ?? 0) - (b.z ?? 0));
            for (const entity of ordered) {
                buffer.set(entity.x, entity.y, {
                    char: entity.glyph,
                    fg: entity.fg,
                    bg: entity.bg,
                });
            }
        },
        items() {
            return alive();
        },
    };
}

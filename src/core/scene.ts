export interface Scene {
    enter(): void;
    /** Return the name of the next scene, or nothing to stay. */
    update(dt: number): string | undefined;
    draw(): void;
    exit(): void;
}

/**
 * Holds scene objects and runs only the current one.
 * Scenes do not extend this class. They are passed in.
 */
export class SceneManager {
    private current: Scene | undefined;
    private currentName: string | undefined;

    constructor(
        private readonly scenes: Readonly<Record<string, Scene>>,
        initial: string,
    ) {
        this.goto(initial);
    }

    get name(): string | undefined {
        return this.currentName;
    }

    goto(name: string): void {
        const next = this.scenes[name];
        if (next === undefined) {
            throw new Error(`Unknown scene "${name}"`);
        }
        if (name === this.currentName) {
            return;
        }
        this.current?.exit();
        this.current = next;
        this.currentName = name;
        next.enter();
    }

    update(dt: number): void {
        const next = this.current?.update(dt);
        if (next !== undefined && next !== this.currentName) {
            this.goto(next);
        }
    }

    draw(): void {
        this.current?.draw();
    }
}

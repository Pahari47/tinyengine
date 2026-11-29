/**
 * One drawable cell. with colour strings as renderer decide
 */

export interface Cell {
    char: string;
    fg: string;
    bg: string;
}

export interface CellBuffer {
    readonly width: number;
    readonly height: number;
    set(x: number, y: number, cell: Cell): void;
    get(x: number, y: number): Cell | undefined;
    clear(): void;
    resize(width: number, height: number): void;
}

function blankCell(): Cell {
    return { char: " ", fg: "", bg: "" };
}

function copyCell(cell: Cell): Cell {
    return { char: cell.char, fg: cell.fg, bg: cell.bg };
}

function assertSize(width: number, height: number): void {
    if (!Number.isInteger(width) || !Number.isInteger(height) || width < 1 || height < 1) {
        throw new Error(`Buffer size must be positive integer, got ${width}x${height}`);
    }
}

function inBounds(x: number, y: number, width: number, height: number): boolean {
    return Number.isInteger(x) && Number.isInteger(y) && x >= 0 && x < width && y >= 0 && y < height;
}

// Buffer creation
export function createBuffer(width: number, height: number): CellBuffer {
    assertSize(width, height);

    let cells = Array.from({length: width * height}, () => blankCell());

    return {
        get width() {
            return width;
        },
        get height() {
            return height;
        },

        set(x, y, cell) {
            if (!inBounds(x, y, width, height)) {
                return;
            }
            cells[y * width + x] = copyCell(cell);
        },

        get(x, y) {
            if (!inBounds(x, y, width, height)) {
                return undefined;
            }
            return cells[y * width + x];
        },

        clear() {
            cells = Array.from({length: width * height}, () => blankCell());
        },

        resize(newWidth, newHeight) {
            assertSize(newWidth, newHeight);
            const next = Array.from({length: newWidth * newHeight}, () => blankCell());
            const copywidth = Math.min(width, newWidth);
            const copyHeight = Math.min(height, newHeight);

            for (let y = 0; y < copyHeight; y++) {
                for (let x = 0; x < copywidth; x++) {
                    const previous = cells[y * width + x];
                    if (previous) {
                        next[y  * newWidth + x] = copyCell(previous);
                    }
                }
            }

            cells = next;
            width = newWidth;
            height = newHeight;
        },
    };
}
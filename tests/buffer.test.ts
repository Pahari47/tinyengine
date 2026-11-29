import { describe, expect, it } from "vitest";
import { createBuffer } from "../src/core/buffer.js";

const at = { char: "@", fg: "green", bg: "black" };

describe("cell buffer", () => {
  it("starts filled with blank cells", () => {
    const buffer = createBuffer(3, 2);
    expect(buffer.width).toBe(3);
    expect(buffer.height).toBe(2);
    expect(buffer.get(0, 0)).toEqual({ char: " ", fg: "", bg: "" });
  });

  it("returns the cell that was set", () => {
    const buffer = createBuffer(3, 2);
    buffer.set(1, 0, at);
    expect(buffer.get(1, 0)).toEqual(at);
  });

  it("leaves other cells blank", () => {
    const buffer = createBuffer(3, 2);
    buffer.set(1, 0, at);
    expect(buffer.get(0, 0)?.char).toBe(" ");
  });

  it("ignores out-of-bounds writes", () => {
    const buffer = createBuffer(3, 2);
    buffer.set(-1, 0, at);
    buffer.set(99, 99, at);
    expect(buffer.get(0, 0)?.char).toBe(" ");
  });

  it("returns undefined for out-of-bounds reads", () => {
    const buffer = createBuffer(3, 2);
    expect(buffer.get(-1, 0)).toBeUndefined();
    expect(buffer.get(3, 0)).toBeUndefined();
  });

  it("clears every cell back to blank", () => {
    const buffer = createBuffer(3, 2);
    buffer.set(1, 0, at);
    buffer.clear();
    expect(buffer.get(1, 0)).toEqual({ char: " ", fg: "", bg: "" });
  });

  it("keeps the overlap when resized larger", () => {
    const buffer = createBuffer(2, 2);
    buffer.set(1, 0, { char: "A", fg: "white", bg: "" });
    buffer.resize(3, 2);
    expect(buffer.width).toBe(3);
    expect(buffer.get(1, 0)?.char).toBe("A");
    expect(buffer.get(2, 0)?.char).toBe(" ");
  });

  it("drops cells that fall outside a smaller size", () => {
    const buffer = createBuffer(2, 2);
    buffer.set(0, 0, { char: "B", fg: "white", bg: "" });
    buffer.set(1, 0, { char: "C", fg: "white", bg: "" });
    buffer.resize(1, 2);
    expect(buffer.get(0, 0)?.char).toBe("B");
    expect(buffer.get(1, 0)).toBeUndefined();
  });

  it("rejects a size below 1", () => {
    expect(() => createBuffer(0, 5)).toThrow(Error);
  });
});
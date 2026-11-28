import { describe, expect, it } from "vitest";

describe("project scaffold", () => {
  it("loads the public entry as an ES module", async () => {
    // The ".js" suffix is required: TypeScript with NodeNext keeps the path
    // you write, and Node loads the compiled .js file, not the .ts source.
    const api = await import("../src/index.js");
    expect(api).toBeTypeOf("object");
  });
});

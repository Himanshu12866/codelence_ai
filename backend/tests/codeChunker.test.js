import {
  describe,
  it,
  expect,
} from "vitest";

import {
  chunkCode,
} from "../src/utils/codeChunker.js";

describe("Code chunker", () => {
  it("returns no chunks for empty content", () => {
    expect(chunkCode("")).toEqual([]);
  });

  it("creates one chunk for small content", () => {
    const chunks = chunkCode(
      "const value = 10;"
    );

    expect(chunks.length).toBe(1);
    expect(chunks[0].startLine).toBe(1);
    expect(chunks[0].endLine).toBe(1);
  });

  it("splits large source code", () => {
    const content = "const value = 10;\n".repeat(500);

    const chunks = chunkCode(content, {
      chunkSize: 200,
      overlap: 30,
    });

    expect(chunks.length).toBeGreaterThan(1);

    chunks.forEach((chunk) => {
      expect(chunk.content.length)
        .toBeLessThanOrEqual(200);

      expect(chunk.startLine)
        .toBeLessThanOrEqual(chunk.endLine);
    });
  });

  it("handles long individual lines", () => {
    const chunks = chunkCode(
      "a".repeat(5000),
      {
        chunkSize: 1000,
        overlap: 100,
      }
    );

    expect(chunks.length).toBeGreaterThan(1);
  });

  it("preserves overlapping content", () => {
    const chunks = chunkCode(
      "abcdefghijklmnopqrstuvwxyz".repeat(20),
      {
        chunkSize: 100,
        overlap: 20,
      }
    );

    expect(chunks[0].content.slice(-20))
      .toBe(chunks[1].content.slice(0, 20));
  });

  it("rejects invalid overlap", () => {
    expect(() =>
      chunkCode("test", {
        chunkSize: 100,
        overlap: 100,
      })
    ).toThrow();
  });
});
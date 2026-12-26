import {
  describe,
  it,
  expect,
} from "vitest";

import {
  validateSourceContent,
} from "../src/utils/contentFilter.js";

describe("Source content filter", () => {
  it("accepts normal JavaScript", () => {
    expect(
      validateSourceContent("const value = 10;").valid
    ).toBe(true);
  });

  it("rejects empty content", () => {
    expect(
      validateSourceContent("").valid
    ).toBe(false);
  });

  it("rejects private keys", () => {
    expect(
      validateSourceContent(
        "-----BEGIN RSA PRIVATE KEY-----"
      ).valid
    ).toBe(false);
  });

  it("rejects binary content", () => {
    expect(
      validateSourceContent("abc\u0000def").valid
    ).toBe(false);
  });

  it("rejects database credentials", () => {
    expect(
      validateSourceContent(
        "postgresql://test:fake-password@example.com/db"
      ).valid
    ).toBe(false);
  });
});
import {
  describe,
  it,
  expect,
} from "vitest";

import {
  mapWithConcurrency,
} from "../src/utils/concurrency.js";

describe("Concurrency utility", () => {
  it("preserves result order", async () => {
    const results = await mapWithConcurrency(
      [1, 2, 3, 4, 5],
      2,
      async (value) => value * 2
    );

    expect(results.map((item) => item.value))
      .toEqual([2, 4, 6, 8, 10]);
  });

  it("respects concurrency limits", async () => {
    let active = 0;
    let maxActive = 0;

    await mapWithConcurrency(
      [1, 2, 3, 4, 5, 6],
      2,
      async (value) => {
        active++;

        maxActive = Math.max(maxActive, active);

        await new Promise((resolve) =>
          setTimeout(resolve, 20)
        );

        active--;

        return value;
      }
    );

    expect(maxActive).toBeLessThanOrEqual(2);
  });

  it("captures individual failures", async () => {
    const results = await mapWithConcurrency(
      [1, 2, 3],
      2,
      async (value) => {
        if (value === 2) {
          throw new Error("Test failure");
        }

        return value;
      }
    );

    expect(results[0].status).toBe("fulfilled");
    expect(results[1].status).toBe("rejected");
    expect(results[2].status).toBe("fulfilled");
  });
});
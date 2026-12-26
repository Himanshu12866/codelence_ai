export const mapWithConcurrency = async (
  items,
  limit,
  mapper
) => {
  if (!Number.isInteger(limit) || limit < 1) {
    throw new Error("Concurrency must be positive");
  }

  const results = new Array(items.length);

  let nextIndex = 0;

  const worker = async () => {
    while (true) {
      const currentIndex = nextIndex++;

      if (currentIndex >= items.length) {
        return;
      }

      try {
        const value = await mapper(
          items[currentIndex],
          currentIndex
        );

        results[currentIndex] = {
          status: "fulfilled",
          value,
        };
      } catch (error) {
        results[currentIndex] = {
          status: "rejected",
          reason: error,
        };
      }
    }
  };

  const workers = Array.from(
    {
      length: Math.min(limit, items.length),
    },
    () => worker()
  );

  await Promise.all(workers);

  return results;
};
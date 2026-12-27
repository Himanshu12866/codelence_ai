
import {
  describe,
  it,
  expect,
  vi,
  beforeEach,
  afterEach,
} from "vitest";

// Mock external dependencies.
const mocks = vi.hoisted(() => ({
  withTransaction: vi.fn(),
  findUnembeddedChunks: vi.fn(),
  updateCodeChunkEmbeddings: vi.fn(),
  updateRepositoryEmbeddingStatus: vi.fn(),
  generateCodeEmbedding: vi.fn(),
}));

vi.mock("../src/config/db.js", () => ({
  withTransaction: mocks.withTransaction,
}));

vi.mock("../src/repositories/embedding.repository.js", () => ({
  findUnembeddedChunks: mocks.findUnembeddedChunks,
  updateCodeChunkEmbeddings: mocks.updateCodeChunkEmbeddings,
}));

vi.mock("../src/repositories/repository.repository.js", () => ({
  updateRepositoryEmbeddingStatus:
    mocks.updateRepositoryEmbeddingStatus,
}));

vi.mock("../src/services/embedding.service.js", () => ({
  generateCodeEmbedding: mocks.generateCodeEmbedding,
}));

import {
  embedRepositoryChunks,
} from "../src/services/repositoryEmbedding.service.js";


const sampleChunk = {
  chunk_id: "chunk-uuid-1",
  content: "const add = (a, b) => a + b;",
  chunk_index: 0,
  file_path: "src/utils/math.js",
};


describe("Repository Embedding Pipeline", () => {
  beforeEach(() => {
    vi.resetAllMocks();

    mocks.withTransaction.mockImplementation(
      async (callback) => {
        const client = {
          query: vi.fn(),
        };

        return callback(client);
      }
    );

    mocks.updateRepositoryEmbeddingStatus
      .mockResolvedValue({});

    mocks.updateCodeChunkEmbeddings
      .mockResolvedValue(1);
  });

  afterEach(() => {
    vi.useRealTimers();
  });


  it("should generate and save embeddings successfully", async () => {
    mocks.findUnembeddedChunks
      .mockResolvedValueOnce([sampleChunk])
      .mockResolvedValueOnce([]);

    mocks.generateCodeEmbedding
      .mockResolvedValue([0.1, 0.2, 0.3]);

    const result = await embedRepositoryChunks("repo-1");

    expect(mocks.generateCodeEmbedding)
      .toHaveBeenCalledTimes(1);

    expect(mocks.updateCodeChunkEmbeddings)
      .toHaveBeenCalledTimes(1);

    expect(result.status).toBe("completed");
    expect(result.processedChunks).toBe(1);
    expect(result.embeddedChunks).toBe(1);
    expect(result.failedChunks).toBe(0);
  });


  it("should retry when Gemini returns a 429 quota error", async () => {
    vi.useFakeTimers();

    const quotaError = Object.assign(
      new Error("retry in 0s"),
      { status: 429 }
    );

    mocks.findUnembeddedChunks
      .mockResolvedValueOnce([sampleChunk])
      .mockResolvedValueOnce([]);

    mocks.generateCodeEmbedding
      .mockRejectedValueOnce(quotaError)
      .mockResolvedValueOnce([0.1, 0.2, 0.3]);

    const promise = embedRepositoryChunks("repo-1");

    // Retry delay is 1 second plus the safety margin.
    await vi.advanceTimersByTimeAsync(1500);

    const result = await promise;

    expect(mocks.generateCodeEmbedding)
      .toHaveBeenCalledTimes(2);

    expect(result.status).toBe("completed");
    expect(result.embeddedChunks).toBe(1);
    expect(result.failedChunks).toBe(0);
  });


  it("should record non-retryable chunk failures", async () => {
    mocks.findUnembeddedChunks
      .mockResolvedValueOnce([sampleChunk])
      .mockResolvedValueOnce([]);

    const invalidError = Object.assign(
      new Error("Invalid embedding input"),
      { status: 400 }
    );

    mocks.generateCodeEmbedding
      .mockRejectedValue(invalidError);

    const result = await embedRepositoryChunks("repo-1");

    expect(mocks.generateCodeEmbedding)
      .toHaveBeenCalledTimes(1);

    expect(result.status).toBe("failed");
    expect(result.processedChunks).toBe(1);
    expect(result.embeddedChunks).toBe(0);
    expect(result.failedChunks).toBe(1);

    expect(mocks.updateRepositoryEmbeddingStatus)
      .toHaveBeenLastCalledWith(
        expect.anything(),
        "repo-1",
        "failed",
        "1 code chunks failed embedding generation"
      );
  });



it("should stop after repeated quota failures", async () => {
  vi.useFakeTimers();

  const quotaError = Object.assign(
    new Error("retry in 0s"),
    { status: 429 }
  );

  mocks.findUnembeddedChunks
    .mockResolvedValueOnce([sampleChunk]);

  mocks.generateCodeEmbedding
    .mockRejectedValue(quotaError);

  const promise = embedRepositoryChunks("repo-1");

  // Attach the rejection handler immediately.
  const rejectionExpectation = expect(
    promise
  ).rejects.toThrow(
    "Gemini embedding quota exceeded"
  );

  // Allow the two retry delays to complete.
  await vi.advanceTimersByTimeAsync(5000);

  await rejectionExpectation;

  // Initial request + two retries.
  expect(mocks.generateCodeEmbedding)
    .toHaveBeenCalledTimes(3);

  expect(mocks.updateRepositoryEmbeddingStatus)
    .toHaveBeenLastCalledWith(
      expect.anything(),
      "repo-1",
      "failed",
      quotaError.message
    );
});

});

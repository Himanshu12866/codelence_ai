import { withTransaction } from "../config/db.js";

import {
  findUnembeddedChunks,
  updateCodeChunkEmbeddings,
} from "../repositories/embedding.repository.js";

import { updateRepositoryEmbeddingStatus } from "../repositories/repository.repository.js";

import { generateCodeEmbedding } from "./embedding.service.js";

import { ApiError } from "../utils/ApiError.js";

const BATCH_SIZE = 50;

// Start conservatively to avoid request bursts.
const MAX_RETRIES = 3;

// Gemini free-tier quota is 30,000 tokens/minute.
// Use a conservative estimated budget.
const TOKEN_BUDGET_PER_MINUTE = 20000;
const TOKEN_WINDOW_MS = 60 * 1000;

// Shared by embedding runs in this Node.js process.
const tokenReservations = [];

const delay = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

// Extract HTTP status from different Google SDK error shapes.
const getErrorStatus = (error) => {
  return (
    Number(error?.status) ||
    Number(error?.code) ||
    Number(error?.response?.status) ||
    Number(error?.error?.code) ||
    0
  );
};

// Identify quota errors.
const isQuotaError = (error) => {
  const message = String(error?.message || "").toLowerCase();

  return (
    getErrorStatus(error) === 429 ||
    message.includes("resource_exhausted") ||
    message.includes("quota exceeded") ||
    message.includes("tokens per minute limit exceeded")
  );
};

// Extract Gemini retry delay.
const getRetryDelay = (error) => {
  const message = String(error?.message || "");

  // SDK may expose retry information directly.
  const directDelay = error?.details?.find?.(
    (detail) => detail?.retryDelay,
  )?.retryDelay;

  const retryDelay =
    directDelay ||
    error?.error?.details?.find?.((detail) => detail?.retryDelay)?.retryDelay;

  if (retryDelay) {
    const seconds = parseFloat(retryDelay);

    if (Number.isFinite(seconds)) {
      return Math.ceil(seconds * 1000);
    }
  }

  // Fallback: parse retry information from error message.
  const match =
    message.match(/retryDelay"\s*:\s*"(\d+(?:\.\d+)?)s"/i) ||
    message.match(/retry in (\d+(?:\.\d+)?)s/i);

  if (match) {
    return Math.ceil(Number(match[1]) * 1000);
  }

  return 60000;
};

// Estimate input tokens conservatively.
// This is an approximation, not Google's exact tokenizer.
const estimateTokens = (content) => {
  return Math.ceil(content.length / 3) + 64;
};

// Keep estimated token usage below our internal budget.
const waitForTokenCapacity = async (content) => {
  const estimatedTokens = estimateTokens(content);

  if (estimatedTokens > TOKEN_BUDGET_PER_MINUTE) {
    throw new Error("Chunk exceeds the configured embedding token budget");
  }

  while (true) {
    const now = Date.now();

    // Remove expired reservations.
    while (
      tokenReservations.length > 0 &&
      now - tokenReservations[0].timestamp >= TOKEN_WINDOW_MS
    ) {
      tokenReservations.shift();
    }

    const usedTokens = tokenReservations.reduce(
      (total, reservation) => total + reservation.tokens,
      0,
    );

    if (usedTokens + estimatedTokens <= TOKEN_BUDGET_PER_MINUTE) {
      tokenReservations.push({
        timestamp: Date.now(),
        tokens: estimatedTokens,
      });

      return;
    }

    const oldest = tokenReservations[0];

    const waitTime = oldest.timestamp + TOKEN_WINDOW_MS - now + 500;

    console.log(
      `Embedding token budget reached. Waiting ${Math.ceil(waitTime / 1000)} seconds...`,
    );

    await delay(Math.max(waitTime, 1000));
  }
};

// Retry embedding generation with quota awareness.
const generateWithRetry = async (chunk) => {
  let lastError;

  for (let attempt = 1; attempt <= MAX_RETRIES; attempt++) {
    try {
      // Reserve estimated token capacity before each API call.
      await waitForTokenCapacity(chunk.content);

      return await generateCodeEmbedding({
        content: chunk.content,
        filePath: chunk.file_path,
      });
    } catch (error) {
      lastError = error;

      const quotaError = isQuotaError(error);

      const status = getErrorStatus(error);

      const retryable =
        quotaError || [408, 500, 502, 503, 504].includes(status);

      console.error(
        `Embedding attempt ${attempt}/${MAX_RETRIES} failed for ${chunk.file_path}:`,
        error.message,
      );

      if (!retryable || attempt === MAX_RETRIES) {
        if (quotaError) {
          error.stopPipeline = true;
        }

        throw error;
      }

      let waitTime;

      if (quotaError) {
        waitTime = getRetryDelay(error) + 1000;

        console.log(
          `Gemini quota limit reached. Waiting ${Math.ceil(waitTime / 1000)} seconds before retrying...`,
        );
      } else {
        waitTime = 1000 * 2 ** (attempt - 1);
      }

      await delay(waitTime);
    }
  }

  throw lastError;
};

// Complete repository embedding pipeline.
export const embedRepositoryChunks = async (repositoryId) => {
  const startedAt = Date.now();

  let embeddedChunks = 0;
  let processedChunks = 0;

  const failedChunkIds = [];
  const failedChunks = [];

  try {
    // 1. Mark repository as indexing.
    await withTransaction(async (client) => {
      await updateRepositoryEmbeddingStatus(client, repositoryId, "indexing");
    });

    // 2. Process unembedded chunks in batches.
    while (true) {
      const chunks = await findUnembeddedChunks(
        repositoryId,
        BATCH_SIZE,
        failedChunkIds,
      );

      if (chunks.length === 0) {
        break;
      }

      console.log(`Generating embeddings for ${chunks.length} chunks...`);

      const successfulEmbeddings = [];

      let quotaFailure = null;

      // 3. Process sequentially to avoid API request bursts.

      for (const chunk of chunks) {
        try {
          const embedding = await generateWithRetry(chunk);

          successfulEmbeddings.push({
            chunkId: chunk.chunk_id,
            embedding,
          });
        } catch (error) {
          failedChunkIds.push(chunk.chunk_id);

          failedChunks.push({
            chunkId: chunk.chunk_id,
            filePath: chunk.file_path,
            reason: error.message || "Unknown embedding error",
          });

          if (error.stopPipeline) {
            quotaFailure = error;
          }
        }

        // Count every attempted chunk exactly once.
        processedChunks++;

        if (quotaFailure) {
          break;
        }
      }

      // 4. Persist successful vectors.
      if (successfulEmbeddings.length > 0) {
        const updatedCount = await withTransaction(async (client) => {
          return updateCodeChunkEmbeddings(client, successfulEmbeddings);
        });

        embeddedChunks += updatedCount;
      }

      console.log(
        `Processed: ${processedChunks} | Saved: ${embeddedChunks} | Failed: ${failedChunkIds.length}`,
      );

      // Preserve successful vectors before stopping.
      if (quotaFailure) {
        throw quotaFailure;
      }
    }

    // 5. Determine final status.
    const hasFailures = failedChunkIds.length > 0;

    const errorMessage = hasFailures
      ? `${failedChunkIds.length} code chunks failed embedding generation`
      : null;

    await withTransaction(async (client) => {
      await updateRepositoryEmbeddingStatus(
        client,
        repositoryId,
        hasFailures ? "failed" : "completed",
        errorMessage,
      );
    });

    return {
      repositoryId,
      status: hasFailures ? "failed" : "completed",
      processedChunks,
      embeddedChunks,
      failedChunks: failedChunks.length,
      failures: failedChunks,
      processingTimeMs: Date.now() - startedAt,
    };
  } catch (error) {
    console.error("Repository embedding pipeline failed:", error.message);

    await withTransaction(async (client) => {
      await updateRepositoryEmbeddingStatus(
        client,
        repositoryId,
        "failed",
        error.message,
      );
    });

    if (isQuotaError(error)) {
      throw new ApiError(
        429,
        "Gemini embedding quota exceeded. Please wait before retrying.",
      );
    }

    throw new ApiError(502, "Repository embedding pipeline failed");
  }
};

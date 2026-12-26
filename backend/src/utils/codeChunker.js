import { env } from "../config/env.js";

export const chunkCode = (
  content,
  {
    chunkSize = env.CHUNK_SIZE,
    overlap = env.CHUNK_OVERLAP,
  } = {}
) => {
  if (
    !Number.isInteger(chunkSize) ||
    !Number.isInteger(overlap) ||
    chunkSize <= 0 ||
    overlap < 0 ||
    overlap >= chunkSize
  ) {
    throw new Error("Invalid chunk configuration");
  }

  if (!content?.trim()) {
    return [];
  }

  const normalized = content.replace(/\r\n?/g, "\n");

  const chunks = [];

  const lineOffsets = [0];

  for (let i = 0; i < normalized.length; i++) {
    if (normalized[i] === "\n") {
      lineOffsets.push(i + 1);
    }
  }

  const getLineNumber = (offset) => {
    let low = 0;
    let high = lineOffsets.length - 1;

    while (low <= high) {
      const mid = Math.floor((low + high) / 2);

      if (lineOffsets[mid] <= offset) {
        low = mid + 1;
      } else {
        high = mid - 1;
      }
    }

    return high + 1;
  };

  let start = 0;

  while (start < normalized.length) {
    let end = Math.min(
      start + chunkSize,
      normalized.length
    );

    // Prefer ending at a complete line.
    if (end < normalized.length) {
      const lastNewline = normalized.lastIndexOf(
        "\n",
        end - 1
      );

      if (
        lastNewline > start + chunkSize * 0.6 &&
        lastNewline + 1 - start > overlap
      ) {
        end = lastNewline + 1;
      }
    }

    const chunkContent = normalized.slice(start, end);

    if (chunkContent.trim()) {
      chunks.push({
        chunkIndex: chunks.length,

        content: chunkContent,

        startLine: getLineNumber(start),

        endLine: getLineNumber(
          end - (chunkContent.endsWith("\n") ? 2 : 1)
        ),

        characterCount: chunkContent.length,
      });
    }

    if (end >= normalized.length) {
      break;
    }

    // Ensure forward progress even with long lines.
    start = Math.max(start + 1, end - overlap);
  }

  return chunks;
};

import { gemini } from "../config/gemini.js";
import { env } from "../config/env.js";
import { ApiError } from "../utils/ApiError.js";

export const generateCodeEmbedding = async ({
  content,
  filePath = "unknown",
}) => {
  if (!content || !content.trim()) {
    throw new ApiError(
      400,
      "Cannot generate embedding for empty content"
    );
  }

  const preparedContent = [
    "task: code retrieval",
    `title: ${filePath}`,
    `text: ${content}`,
  ].join("\n");

  try {
    const response = await gemini.models.embedContent({
      model: env.GEMINI_EMBEDDING_MODEL,
      contents: preparedContent,
      config: {
        outputDimensionality:
          env.GEMINI_EMBEDDING_DIMENSIONS,
      },
    });

    const embedding = response.embeddings?.[0]?.values;

    if (!Array.isArray(embedding)) {
      throw new Error(
        "Gemini returned an invalid embedding"
      );
    }

    if (
      embedding.length !==
      env.GEMINI_EMBEDDING_DIMENSIONS
    ) {
      throw new Error(
        `Expected ${env.GEMINI_EMBEDDING_DIMENSIONS} dimensions, received ${embedding.length}`
      );
    }

    if (
      !embedding.every(Number.isFinite)
    ) {
      throw new Error(
        "Embedding contains invalid numerical values"
      );
    }

    return embedding;

  } catch (error) {
    console.error(
      "Gemini embedding error:",
      error.message
    );

    // Preserve the original Google SDK error.
    // The calling service needs its status and retry details.
    throw error;
  }
};
export const generateQueryEmbedding = async (question) => {
  if (!question || !question.trim()) {
    throw new ApiError(400, "Search question is required");
  }

  try {
    const response = await gemini.models.embedContent({
      model: env.GEMINI_EMBEDDING_MODEL,
      contents: [
        "task: code retrieval",
        `query: ${question.trim()}`,
      ].join("\n"),
      config: {
        outputDimensionality:
          env.GEMINI_EMBEDDING_DIMENSIONS,
      },
    });

    const embedding = response.embeddings?.[0]?.values;

    if (
      !Array.isArray(embedding) ||
      embedding.length !== env.GEMINI_EMBEDDING_DIMENSIONS ||
      !embedding.every(Number.isFinite)
    ) {
      throw new Error("Invalid query embedding returned by Gemini");
    }

    return embedding;
  } catch (error) {
    console.error("Query embedding failed:", error.message);

    if (error instanceof ApiError) throw error;

    throw new ApiError(
      502,
      "Unable to generate search embedding"
    );
  }
};
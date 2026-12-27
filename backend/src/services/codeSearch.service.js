import {
  generateQueryEmbedding,
} from "./embedding.service.js";

import {
  searchCodeChunks,
} from "../repositories/codeSearch.repository.js";

import {
  findUserRepositoryById,
} from "../repositories/repository.repository.js";

import { ApiError } from "../utils/ApiError.js";

export const searchRepositoryCode = async ({
  userId,
  repositoryId,
  question,
  limit = 8,
}) => {
  const repository = await findUserRepositoryById(
    userId,
    repositoryId
  );

  if (!repository) {
    throw new ApiError(404, "Repository not found");
  }

  if (repository.status !== "completed") {
    throw new ApiError(
      409,
      "Repository indexing is not complete"
    );
  }

  const embedding = await generateQueryEmbedding(question);

  const results = await searchCodeChunks({
    userId,
    repositoryId,
    embedding,
    limit,
  });

  return {
    repositoryId,
    question,
    results: results.map((item) => ({
      chunkId: item.chunk_id,
      fileId: item.file_id,
      filePath: item.file_path,
      language: item.language,
      chunkIndex: item.chunk_index,
      startLine: item.start_line,
      endLine: item.end_line,
      content: item.content,
      similarity: Number(item.similarity),
    })),
    totalResults: results.length,
  };
};
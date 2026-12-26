import {
  findUserRepositories,
  findUserRepositoryById,
  findRepositoryFiles,
  findRepositoryFileById,
  getRepositoryStatistics,
  unlinkUserRepository,
} from "../repositories/repository.repository.js";

import { ApiError } from "../utils/ApiError.js";

export const getUserRepositories = async (
  userId
) => {
  return findUserRepositories(userId);
};

export const getRepositoryDetails = async (
  userId,
  repositoryId
) => {
  const repository = await findUserRepositoryById(
    userId,
    repositoryId
  );

  if (!repository) {
    throw new ApiError(
      404,
      "Repository not found"
    );
  }

  return repository;
};

export const getRepositoryFiles = async (
  userId,
  repositoryId
) => {
  await getRepositoryDetails(
    userId,
    repositoryId
  );

  return findRepositoryFiles(
    userId,
    repositoryId
  );
};

export const getRepositoryFile = async (
  userId,
  repositoryId,
  fileId
) => {
  const file = await findRepositoryFileById(
    userId,
    repositoryId,
    fileId
  );

  if (!file) {
    throw new ApiError(
      404,
      "Repository file not found"
    );
  }

  return file;
};

export const getRepositoryStats = async (
  userId,
  repositoryId
) => {
  const statistics = await getRepositoryStatistics(
    userId,
    repositoryId
  );

  if (!statistics) {
    throw new ApiError(
      404,
      "Repository not found"
    );
  }

  const embeddingProgress =
    statistics.total_chunks > 0
      ? Math.round(
          (
            statistics.embedded_chunks /
            statistics.total_chunks
          ) * 100
        )
      : 0;

  return {
    ...statistics,
    embeddingProgress,
    sourceIndexed: Boolean(
      statistics.source_indexed_at
    ),
  };
};

export const removeRepository = async (
  userId,
  repositoryId
) => {
  const removed = await unlinkUserRepository(
    userId,
    repositoryId
  );

  if (!removed) {
    throw new ApiError(
      404,
      "Repository not found"
    );
  }

  return {
    repositoryId,
    removed: true,
  };
};
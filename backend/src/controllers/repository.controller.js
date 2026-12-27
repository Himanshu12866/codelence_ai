import { previewRepository } from "../services/repository.service.js";

import { importRepository } from "../services/repositoryImport.service.js";

import {
  getUserRepositories,
  getRepositoryDetails,
  getRepositoryFiles,
  getRepositoryFile,
  getRepositoryStats,
  removeRepository,
} from "../services/repositoryManagement.service.js";

import { asyncHandler } from "../utils/asyncHandler.js";

import { ApiResponse } from "../utils/ApiResponse.js";
import { searchRepositoryCode } from "../services/codeSearch.service.js";
// Preview repository
export const preview = asyncHandler(async (req, res) => {
  const result = await previewRepository(req.body.repositoryUrl);

  return res
    .status(200)
    .json(
      new ApiResponse(200, result, "Repository preview generated successfully"),
    );
});

// Import repository
export const importRepo = asyncHandler(async (req, res) => {
  const result = await importRepository(req.user.id, req.body.repositoryUrl);

  const statusCode = result.cached ? 200 : 201;

  return res
    .status(statusCode)
    .json(
      new ApiResponse(
        statusCode,
        result,
        result.cached
          ? "Existing repository index reused"
          : "Repository imported successfully",
      ),
    );
});

// List repositories
export const listRepositories = asyncHandler(async (req, res) => {
  const result = await getUserRepositories(req.user.id);

  return res
    .status(200)
    .json(new ApiResponse(200, result, "Repositories retrieved successfully"));
});

// Repository details
export const getRepository = asyncHandler(async (req, res) => {
  const result = await getRepositoryDetails(req.user.id, req.params.id);

  return res
    .status(200)
    .json(new ApiResponse(200, result, "Repository retrieved successfully"));
});

// Repository files
export const listFiles = asyncHandler(async (req, res) => {
  const result = await getRepositoryFiles(req.user.id, req.params.id);

  return res
    .status(200)
    .json(
      new ApiResponse(200, result, "Repository files retrieved successfully"),
    );
});

// Individual file content
export const getFile = asyncHandler(async (req, res) => {
  const result = await getRepositoryFile(
    req.user.id,
    req.params.id,
    req.params.fileId,
  );

  return res
    .status(200)
    .json(new ApiResponse(200, result, "File retrieved successfully"));
});

// Repository statistics
export const getStats = asyncHandler(async (req, res) => {
  const result = await getRepositoryStats(req.user.id, req.params.id);

  return res
    .status(200)
    .json(
      new ApiResponse(
        200,
        result,
        "Repository statistics retrieved successfully",
      ),
    );
});

// Remove repository
export const deleteRepository = asyncHandler(async (req, res) => {
  const result = await removeRepository(req.user.id, req.params.id);

  return res
    .status(200)
    .json(new ApiResponse(200, result, "Repository removed successfully"));
});

export const searchRepository = asyncHandler(async (req, res) => {
  const result = await searchRepositoryCode({
    userId: req.user.id,
    repositoryId: req.params.id,
    question: req.body.question,
    limit: req.body.limit ?? 8,
  });

  return res
    .status(200)
    .json(new ApiResponse(200, result, "Code search completed successfully"));
});

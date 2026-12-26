import path from "node:path";

import { env } from "../config/env.js";

import {
  getFileContent,
} from "./github.service.js";

import {
  previewRepository,
} from "./repository.service.js";

import {
  chunkCode,
} from "../utils/codeChunker.js";

import {
  detectLanguage,
} from "../utils/languageDetector.js";

import {
  validateSourceContent,
} from "../utils/contentFilter.js";

import {
  mapWithConcurrency,
} from "../utils/concurrency.js";

import { ApiError } from "../utils/ApiError.js";

const FILE_CONCURRENCY = 5;

const processFile = async (
  owner,
  repo,
  file
) => {
  const downloaded = await getFileContent(
    owner,
    repo,
    file.sha
  );

  if (
    downloaded.sha !== file.sha ||
    downloaded.size !== file.size
  ) {
    throw new ApiError(
      502,
      "Downloaded file does not match repository snapshot"
    );
  }

  if (downloaded.size > env.MAX_FILE_SIZE_BYTES) {
    return {
      skipped: true,
      path: file.path,
      reason: "File size limit exceeded",
    };
  }

  const validation = validateSourceContent(
    downloaded.content
  );

  if (!validation.valid) {
    return {
      skipped: true,
      path: file.path,
      reason: validation.reason,
    };
  }

  const content = downloaded.content.replace(
    /\r\n?/g,
    "\n"
  );

  const chunks = chunkCode(content);

  if (chunks.length === 0) {
    return {
      skipped: true,
      path: file.path,
      reason: "No indexable content",
    };
  }

  return {
    skipped: false,

    path: file.path,

    filename: path.posix.basename(file.path),

    extension: path.posix.extname(file.path),

    language: detectLanguage(file.path),

    sha: file.sha,

    content,

    sizeBytes: downloaded.size,

    totalLines: content.split("\n").length,

    chunks,
  };
};

export const processRepository = async (
  repositoryUrl,
  existingPreview = null
) => {
  const preview = existingPreview ||
    await previewRepository(repositoryUrl);

  const { repository, commit, files } = preview;

  const startedAt = Date.now();

  const results = await mapWithConcurrency(
    files,
    FILE_CONCURRENCY,
    (file) =>
      processFile(
        repository.owner,
        repository.name,
        file
      )
  );

  const processedFiles = [];

  const skippedFiles = [];

  const failedFiles = [];

  results.forEach((result, index) => {
    if (result.status === "rejected") {
      failedFiles.push({
        path: files[index].path,
        reason: "Source download failed",
        statusCode: result.reason?.statusCode,
      });

      return;
    }

    if (result.value.skipped) {
      skippedFiles.push(result.value);
      return;
    }

    processedFiles.push(result.value);
  });

  // Do not cache an incomplete snapshot caused
  // by upstream download failures.
  if (failedFiles.length > 0) {
    const rateLimited = failedFiles.some(
      (file) => file.statusCode === 429
    );

    throw new ApiError(
      rateLimited ? 429 : 502,
      "Repository download incomplete. Please retry.",
      failedFiles
    );
  }

  if (processedFiles.length === 0) {
    throw new ApiError(
      422,
      "No valid source files available for indexing"
    );
  }

  const totalChunks = processedFiles.reduce(
    (sum, file) => sum + file.chunks.length,
    0
  );

  const totalSizeBytes = processedFiles.reduce(
    (sum, file) => sum + file.sizeBytes,
    0
  );

  const totalLines = processedFiles.reduce(
    (sum, file) => sum + file.totalLines,
    0
  );

  if (
    totalSizeBytes > env.MAX_REPOSITORY_SIZE_BYTES
  ) {
    throw new ApiError(
      422,
      "Repository size limit exceeded"
    );
  }

  return {
    repository,

    commit,

    files: processedFiles,

    skippedFiles,

    failedFiles,

    statistics: {
      selectedFiles: files.length,

      processedFiles: processedFiles.length,

      skippedFiles: skippedFiles.length,

      failedFiles: failedFiles.length,

      totalChunks,

      totalLines,

      totalSizeBytes,

      partialIndex:
        preview.statistics.partialIndex ||
        skippedFiles.length > 0,

      processingTimeMs: Date.now() - startedAt,
    },
  };
};
import {
  getRepositoryMetadata,
  getLatestCommit,
  getRepositoryTree,
} from "./github.service.js";

import {
  parseGithubUrl,
} from "../utils/githubUrl.js";

import {
  selectRepositoryFiles,
} from "../utils/fileFilter.js";

import { ApiError } from "../utils/ApiError.js";

export const previewRepository = async (
  repositoryUrl
) => {
  const { owner, repo } = parseGithubUrl(
    repositoryUrl
  );

  // 1. Fetch repository metadata
  const metadata = await getRepositoryMetadata(
    owner,
    repo
  );

  // 2. Fetch latest commit
  const commit = await getLatestCommit(
    metadata.owner,
    metadata.name,
    metadata.defaultBranch
  );

  // 3. Fetch repository tree
  const tree = await getRepositoryTree(
    metadata.owner,
    metadata.name,
    commit.treeSha
  );

  // 4. Filter relevant source files
  const selection = selectRepositoryFiles(tree);

  if (selection.selectedFiles === 0) {
    throw new ApiError(
      422,
      "No supported source files found in repository"
    );
  }

  // 5. Return repository preview
  return {
    repository: metadata,

    commit,

    statistics: {
      totalFiles: tree.filter(
        (file) => file.type === "blob"
      ).length,

      eligibleFiles: selection.eligibleFiles,

      selectedFiles: selection.selectedFiles,

      excludedFiles: selection.excludedFiles,

      totalSizeBytes: selection.totalSize,

      totalSizeKB: Number(
        (selection.totalSize / 1024).toFixed(2)
      ),

      partialIndex:
        selection.selectedFiles <
        selection.eligibleFiles,
    },

    files: selection.files.map((file) => ({
      path: file.path,
      size: file.size,
      sha: file.sha,
    })),
  };
};
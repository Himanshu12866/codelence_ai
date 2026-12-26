import { githubClient } from "../config/github.js";
import { ApiError } from "../utils/ApiError.js";

const handleGithubError = (error) => {
  const status = error.response?.status;

  const headers = error.response?.headers;

  if (
    status === 429 ||
    (
      status === 403 &&
      (
        headers?.["x-ratelimit-remaining"] === "0" ||
        headers?.["retry-after"] ||
        /rate limit/i.test(
          error.response?.data?.message || ""
        )
      )
    )
  ) {
    throw new ApiError(
      429,
      "GitHub API rate limit exceeded. Try again later."
    );
  }

  if (status === 404) {
    throw new ApiError(
      404,
      "Repository or requested resource not found"
    );
  }

  if (status === 401) {
    throw new ApiError(
      502,
      "GitHub API authentication failed"
    );
  }

  if (status === 403) {
    throw new ApiError(
      403,
      "GitHub API access denied"
    );
  }

  if (status === 409) {
    throw new ApiError(
      422,
      "Repository is empty or cannot be processed"
    );
  }

  if (error.code === "ECONNABORTED") {
    throw new ApiError(
      504,
      "GitHub API request timed out"
    );
  }

  throw new ApiError(
    502,
    "Unable to communicate with GitHub API"
  );
};

const githubGet = async (path, config = {}) => {
  try {
    const response = await githubClient.get(path, config);

    return response.data;
  } catch (error) {
    handleGithubError(error);
  }
};

export const getRepositoryMetadata = async (
  owner,
  repo
) => {
  const data = await githubGet(
    `/repos/${owner}/${repo}`
  );

  if (data.private) {
    throw new ApiError(
      403,
      "Private repositories are not supported"
    );
  }

  return {
    githubId: String(data.id),
    owner: data.owner.login,
    name: data.name,
    fullName: data.full_name,
    description: data.description,
    repositoryUrl: data.html_url,
    defaultBranch: data.default_branch,
    language: data.language,
    stars: data.stargazers_count,
    forks: data.forks_count,
    size: data.size,
    isPrivate: data.private,
    isArchived: data.archived,
    createdAt: data.created_at,
    updatedAt: data.updated_at,
    pushedAt: data.pushed_at,
  };
};

export const getLatestCommit = async (
  owner,
  repo,
  branch
) => {
  const data = await githubGet(
    `/repos/${owner}/${repo}/commits/${encodeURIComponent(branch)}`
  );

  return {
    sha: data.sha,
    treeSha: data.commit.tree.sha,
    message: data.commit.message,
    committedAt: data.commit.committer.date,
  };
};

export const getRepositoryTree = async (
  owner,
  repo,
  treeSha
) => {
  const data = await githubGet(
    `/repos/${owner}/${repo}/git/trees/${treeSha}`,
    {
      params: {
        recursive: 1,
      },
    }
  );

  if (data.truncated) {
    throw new ApiError(
      422,
      "Repository tree is too large for the current indexing limit"
    );
  }

  return data.tree;
};

export const getFileContent = async (
  owner,
  repo,
  blobSha
) => {
  const data = await githubGet(
    `/repos/${owner}/${repo}/git/blobs/${blobSha}`
  );

  if (data.encoding !== "base64") {
    throw new ApiError(
      422,
      "Unsupported file encoding"
    );
  }

  const buffer = Buffer.from(
    data.content,
    "base64"
  );

  return {
    content: buffer.toString("utf8"),
    size: buffer.length,
    sha: data.sha,
  };
};
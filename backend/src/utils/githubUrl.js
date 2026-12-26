import { ApiError } from "./ApiError.js";

export const parseGithubUrl = (repositoryUrl) => {
  let url;

  try {
    url = new URL(repositoryUrl.trim());
  } catch {
    throw new ApiError(400, "Invalid GitHub repository URL");
  }

  if (
    url.protocol !== "https:" ||
    url.hostname !== "github.com" ||
    url.port ||
    url.username ||
    url.password ||
    url.search ||
    url.hash
  ) {
    throw new ApiError(
      400,
      "Only HTTPS GitHub repository URLs are supported"
    );
  }

  const segments = url.pathname
    .split("/")
    .filter(Boolean);

  if (segments.length !== 2) {
    throw new ApiError(
      400,
      "URL must contain a repository owner and name"
    );
  }

  const owner = segments[0];

  const repo = segments[1].replace(/\.git$/i, "");

  const ownerPattern = /^[a-zA-Z0-9-]+$/;

  const repoPattern = /^[a-zA-Z0-9._-]+$/;

  if (
    !ownerPattern.test(owner) ||
    !repoPattern.test(repo) ||
    repo === "." ||
    repo === ".."
  ) {
    throw new ApiError(
      400,
      "Invalid repository owner or name"
    );
  }

  return {
    owner,
    repo,
    fullName: `${owner}/${repo}`,
    normalizedUrl: `https://github.com/${owner}/${repo}`,
  };
};
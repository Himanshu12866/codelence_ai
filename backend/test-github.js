import {
  getRepositoryMetadata,
  getLatestCommit,
  getRepositoryTree,
  getFileContent,
} from "./src/services/github.service.js";

import {
  selectRepositoryFiles,
} from "./src/utils/fileFilter.js";

try {
  const owner = "expressjs";
  const repo = "express";

  const metadata = await getRepositoryMetadata(
    owner,
    repo
  );

  console.log("\nRepository:");
  console.log(metadata.fullName);

  const commit = await getLatestCommit(
    owner,
    repo,
    metadata.defaultBranch
  );

  console.log("\nLatest commit:");
  console.log(commit.sha);

  const tree = await getRepositoryTree(
    owner,
    repo,
    commit.treeSha
  );

  console.log("\nTotal tree entries:", tree.length);

  const selection = selectRepositoryFiles(tree);

  console.log(
    "Eligible files:",
    selection.eligibleFiles
  );

  console.log(
    "Selected files:",
    selection.selectedFiles
  );

  const selectedFile = selection.files.find(
    (file) => file.path === "package.json"
  );

  if (!selectedFile) {
    throw new Error("package.json not found");
  }

  const file = await getFileContent(
    owner,
    repo,
    selectedFile.sha
  );

  console.log("\nExtracted file:");
  console.log(selectedFile.path);

  console.log("\nFile size:");
  console.log(file.size, "bytes");

  console.log("\nFile content preview:");
  console.log(file.content.slice(0, 500));

  console.log("\nGitHub integration test passed!");
} catch (error) {
  console.error(
    "GitHub integration test failed:",
    error.message
  );

  process.exitCode = 1;
}
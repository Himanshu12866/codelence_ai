import path from "node:path";
import { env } from "../config/env.js";

import {
  ALLOWED_EXTENSIONS,
  IGNORED_DIRECTORIES,
  IGNORED_FILES,
  IMPORTANT_FILES,
} from "../constants/repository.constants.js";

export const isAllowedFile = (file) => {
  if (file.type !== "blob") {
    return false;
  }

  // Exclude symbolic links.
  if (file.mode === "120000") {
    return false;
  }

  if (
    !Number.isFinite(file.size) ||
    file.size <= 0 ||
    file.size > env.MAX_FILE_SIZE_BYTES
  ) {
    return false;
  }

  const filePath = file.path.toLowerCase();

  const segments = filePath.split("/");

  const fileName = segments.at(-1);

  const extension = path.posix.extname(fileName);

  if (
    segments.some((segment) =>
      IGNORED_DIRECTORIES.has(segment)
    )
  ) {
    return false;
  }

  if (IGNORED_FILES.has(fileName)) {
    return false;
  }

  if (
    fileName.startsWith(".env") ||
    /secret|credential|private[-_]?key|service[-_]?account/i
      .test(filePath)
  ) {
    return false;
  }

  if (
    fileName.endsWith(".min.js") ||
    fileName.endsWith(".min.css") ||
    fileName.endsWith(".map") ||
    fileName.endsWith(".bundle.js")
  ) {
    return false;
  }

  if (IMPORTANT_FILES.has(fileName)) {
    return true;
  }

  return ALLOWED_EXTENSIONS.has(extension);
};

const getFilePriority = (file) => {
  const filePath = file.path.toLowerCase();
  const fileName = path.posix.basename(filePath);

  const segments = filePath.split("/");

  let priority = 0;

  // Important root-level project files
  if (
    segments.length === 1 &&
    IMPORTANT_FILES.has(fileName)
  ) {
    priority += 150;
  } else if (IMPORTANT_FILES.has(fileName)) {
    priority += 30;
  }

  // Core application directories
  if (
    /(^|\/)(src|lib|app|server|backend|frontend)(\/|$)/
      .test(filePath)
  ) {
    priority += 80;
  }

  // Architectural components
  if (
    /(^|\/)(controllers|services|routes|models|middleware|repositories|config)(\/|$)/
      .test(filePath)
  ) {
    priority += 40;
  }

  // Database-related files
  if (
    /(^|\/)(database|migrations|schemas)(\/|$)/
      .test(filePath)
  ) {
    priority += 30;
  }

  // Documentation
  if (fileName === "readme.md") {
    priority += 50;
  }

  // Deprioritize examples and demonstrations
  if (
    /(^|\/)(examples?|demos?|samples?|benchmarks?)(\/|$)/
      .test(filePath)
  ) {
    priority -= 150;
  }

  // Deprioritize test files
  if (
    /(^|\/)(tests?|__tests__|fixtures|spec)(\/|$)/
      .test(filePath) ||
    filePath.includes(".test.") ||
    filePath.includes(".spec.")
  ) {
    priority -= 100;
  }

  return priority;
};

export const selectRepositoryFiles = (tree) => {
  const eligibleFiles = tree
    .filter(isAllowedFile)
    .sort((a, b) => {
      return (
        getFilePriority(b) - getFilePriority(a) ||
        a.path.localeCompare(b.path)
      );
    });

  const selectedFiles = [];

  let totalSize = 0;

  for (const file of eligibleFiles) {
    if (
      selectedFiles.length >= env.MAX_REPOSITORY_FILES
    ) {
      break;
    }

    if (
      totalSize + file.size >
      env.MAX_REPOSITORY_SIZE_BYTES
    ) {
      continue;
    }

    selectedFiles.push(file);

    totalSize += file.size;
  }

  return {
    files: selectedFiles,
    eligibleFiles: eligibleFiles.length,
    selectedFiles: selectedFiles.length,
    totalSize,
    excludedFiles:
      tree.filter((file) => file.type === "blob").length -
      selectedFiles.length,
  };
};
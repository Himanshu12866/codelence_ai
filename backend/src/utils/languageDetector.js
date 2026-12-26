import path from "node:path";

const LANGUAGE_MAP = {
  ".js": "JavaScript",
  ".jsx": "JavaScript",
  ".mjs": "JavaScript",
  ".cjs": "JavaScript",
  ".ts": "TypeScript",
  ".tsx": "TypeScript",
  ".py": "Python",
  ".java": "Java",
  ".go": "Go",
  ".rs": "Rust",
  ".php": "PHP",
  ".rb": "Ruby",
  ".c": "C",
  ".cpp": "C++",
  ".h": "C/C++",
  ".cs": "C#",
  ".html": "HTML",
  ".css": "CSS",
  ".scss": "SCSS",
  ".json": "JSON",
  ".md": "Markdown",
  ".mdx": "MDX",
  ".sql": "SQL",
  ".yaml": "YAML",
  ".yml": "YAML",
  ".xml": "XML",
  ".toml": "TOML",
  ".vue": "Vue",
  ".svelte": "Svelte",
  ".sh": "Shell",
  ".graphql": "GraphQL",
  ".prisma": "Prisma",
};

export const detectLanguage = (filePath) => {
  const filename = path.posix
    .basename(filePath)
    .toLowerCase();

  if (filename === "dockerfile") {
    return "Dockerfile";
  }

  const extension = path.posix
    .extname(filePath)
    .toLowerCase();

  return LANGUAGE_MAP[extension] || "Text";
};
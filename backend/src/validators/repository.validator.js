import { z } from "zod";

export const repositoryUrlSchema = z.object({
  repositoryUrl: z
    .string()
    .trim()
    .min(1, "Repository URL is required")
    .max(500)
    .url("Invalid repository URL"),
});
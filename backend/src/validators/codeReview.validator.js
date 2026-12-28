import { z } from "zod";

export const createCodeReviewSchema = z.object({
  limitPerCategory: z.coerce.number().int().min(1).max(5).default(3),
});

export const getCodeReviewsSchema = z.object({
  category: z
    .enum([
      "bug",
      "security",
      "performance",
      "maintainability",
      "best_practice",
    ])
    .optional(),

  severity: z.enum(["critical", "high", "medium", "low", "info"]).optional(),

  limit: z.coerce.number().int().min(1).max(100).default(100),

  offset: z.coerce.number().int().min(0).default(0),
});

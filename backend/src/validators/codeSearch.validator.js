
import { z } from "zod";

export const codeSearchSchema = z.object({
  question: z
    .string()
    .trim()
    .min(3, "Question must contain at least 3 characters")
    .max(1000, "Question is too long"),

  limit: z.coerce
    .number()
    .int()
    .min(1)
    .max(20)
    .default(8),
});

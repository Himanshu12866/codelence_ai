
import { z } from "zod";

export const architectureSchema = z.object({
  refresh: z.boolean().default(false),
});

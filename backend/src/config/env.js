import dotenv from "dotenv";
import { z } from "zod";

dotenv.config();

const envSchema = z.object({
  PORT: z.coerce.number().int().positive().default(5000),

  NODE_ENV: z
    .enum(["development", "production", "test"])
    .default("development"),

  CLIENT_URL: z.string().url().default("http://localhost:3000"),

  DATABASE_URL: z.string().min(1),

  JWT_SECRET: z.string().min(32),

  JWT_EXPIRES_IN: z.string().default("7d"),

  GEMINI_API_KEY: z.string().optional(),

  GEMINI_CHAT_MODEL: z.string().min(1),

  GEMINI_EMBEDDING_MODEL: z.string().optional(),
  GEMINI_EMBEDDING_DIMENSIONS: z.coerce
  .number()
  .int()
  .min(1)
  .max(3072)
  .default(768),

  GITHUB_TOKEN: z.string().optional(),

  MAX_REPOSITORY_FILES: z.coerce.number().int().positive().default(100),

  MAX_FILE_SIZE_BYTES: z.coerce.number().int().positive().default(100000),

  MAX_REPOSITORY_SIZE_BYTES: z.coerce.number().int().positive().default(2000000),

  CHUNK_SIZE: z.coerce.number().int().positive().default(1500),

  CHUNK_OVERLAP: z.coerce.number().int().nonnegative().default(200),

  RAG_TOP_K: z.coerce.number().int().positive().default(8),
}).refine(
  (data) => data.CHUNK_OVERLAP < data.CHUNK_SIZE,
  {
    message: "CHUNK_OVERLAP must be smaller than CHUNK_SIZE",
    path: ["CHUNK_OVERLAP"],
  }
);

const result = envSchema.safeParse(process.env);

if (!result.success) {
  console.error(
    "Invalid environment variables:",
    result.error.flatten().fieldErrors
  );

  process.exit(1);
}

export const env = result.data;
import { GoogleGenAI } from "@google/genai";
import { env } from "./env.js";

if (!env.GEMINI_API_KEY) {
  throw new Error(
    "GEMINI_API_KEY is missing from environment variables"
  );
}

export const gemini = new GoogleGenAI({
  apiKey: env.GEMINI_API_KEY,
});
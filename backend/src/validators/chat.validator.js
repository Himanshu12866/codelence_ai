
import { z } from "zod";

export const createConversationSchema = z.object({
  title: z
    .string()
    .trim()
    .min(1)
    .max(150)
    .optional(),
});

export const chatMessageSchema = z.object({
  message: z
    .string()
    .trim()
    .min(2, "Message must contain at least 2 characters")
    .max(10000, "Message is too long"),

  conversationId: z
    .string()
    .uuid()
    .optional(),
});

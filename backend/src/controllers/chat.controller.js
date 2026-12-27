import { asyncHandler } from "../utils/asyncHandler.js";
import { ApiResponse } from "../utils/ApiResponse.js";

import {
  startConversation,
  getRepositoryConversations,
  getConversationHistory,
  chatWithRepository,
} from "../services/chat.service.js";

// Create conversation
export const create = asyncHandler(async (req, res) => {
  const result = await startConversation({
    userId: req.user.id,
    repositoryId: req.params.id,
    title: req.body.title,
  });

  return res
    .status(201)
    .json(new ApiResponse(201, result, "Conversation created successfully"));
});

// List repository conversations
export const list = asyncHandler(async (req, res) => {
  const result = await getRepositoryConversations({
    userId: req.user.id,
    repositoryId: req.params.id,
  });

  return res
    .status(200)
    .json(new ApiResponse(200, result, "Conversations retrieved successfully"));
});

// Get conversation messages
export const getMessages = asyncHandler(async (req, res) => {
  const result = await getConversationHistory({
    userId: req.user.id,
    repositoryId: req.params.id,
    conversationId: req.params.conversationId,
  });

  return res
    .status(200)
    .json(
      new ApiResponse(
        200,
        result,
        "Conversation messages retrieved successfully",
      ),
    );
});

// Chat with repository
export const chat = asyncHandler(async (req, res) => {
  const result = await chatWithRepository({
    userId: req.user.id,
    repositoryId: req.params.id,
    message: req.body.message,
    conversationId: req.body.conversationId,
  });

  return res
    .status(200)
    .json(
      new ApiResponse(200, result, "Repository answer generated successfully"),
    );
});

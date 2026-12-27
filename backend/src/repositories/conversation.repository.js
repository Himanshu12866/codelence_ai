
import { query } from "../config/db.js";

// Create a conversation
export const createConversation = async ({
  userId,
  repositoryId,
  title,
}) => {
  const result = await query(
    `
      INSERT INTO conversations (
        user_id,
        repository_id,
        title
      )
      VALUES ($1, $2, $3)
      RETURNING *
    `,
    [userId, repositoryId, title]
  );

  return result.rows[0];
};

// List conversations for a repository
export const findConversations = async (
  userId,
  repositoryId
) => {
  const result = await query(
    `
      SELECT *
      FROM conversations
      WHERE user_id = $1
      AND repository_id = $2
      ORDER BY updated_at DESC
    `,
    [userId, repositoryId]
  );

  return result.rows;
};

// Find a conversation belonging to the user and repository
export const findConversation = async ({
  userId,
  repositoryId,
  conversationId,
}) => {
  const result = await query(
    `
      SELECT *
      FROM conversations
      WHERE id = $1
      AND user_id = $2
      AND repository_id = $3
    `,
    [conversationId, userId, repositoryId]
  );

  return result.rows[0] || null;
};

// Get conversation messages
export const findConversationMessages = async (
  conversationId,
  limit = 50
) => {
  const result = await query(
    `
      SELECT
        id,
        conversation_id,
        role,
        content,
        sources,
        created_at
      FROM messages
      WHERE conversation_id = $1
      ORDER BY created_at ASC
      LIMIT $2
    `,
    [conversationId, limit]
  );

  return result.rows;
};

// Get recent conversation history
export const findRecentMessages = async (
  conversationId,
  limit = 10
) => {
  const result = await query(
    `
      SELECT role, content
      FROM messages
      WHERE conversation_id = $1
      ORDER BY created_at DESC
      LIMIT $2
    `,
    [conversationId, limit]
  );

  return result.rows.reverse();
};

// Save a message
export const createMessage = async ({
  conversationId,
  role,
  content,
  sources = [],
}) => {
  const result = await query(
    `
      INSERT INTO messages (
        conversation_id,
        role,
        content,
        sources
      )
      VALUES ($1, $2, $3, $4::jsonb)
      RETURNING *
    `,
    [
      conversationId,
      role,
      content,
      JSON.stringify(sources),
    ]
  );

  return result.rows[0];
};

// Update conversation activity
export const updateConversationActivity = async (
  conversationId
) => {
  await query(
    `
      UPDATE conversations
      SET updated_at = NOW()
      WHERE id = $1
    `,
    [conversationId]
  );
};

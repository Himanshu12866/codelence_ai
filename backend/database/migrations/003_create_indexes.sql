-- User repository lookup
CREATE INDEX IF NOT EXISTS idx_user_repositories_repo
ON user_repositories(repository_id);


-- Repository file lookup
CREATE INDEX IF NOT EXISTS idx_files_repository
ON repository_files(repository_id);


-- Code chunk lookup
CREATE INDEX IF NOT EXISTS idx_chunks_file
ON code_chunks(file_id);


-- Vector similarity search
CREATE INDEX IF NOT EXISTS idx_chunks_embedding
ON code_chunks
USING hnsw (embedding vector_cosine_ops);


-- Code review filtering
CREATE INDEX IF NOT EXISTS idx_reviews_repository_severity
ON code_reviews(repository_id, severity);


-- User conversations
CREATE INDEX IF NOT EXISTS idx_conversations_user_repo
ON conversations(user_id, repository_id);


-- Conversation message history
CREATE INDEX IF NOT EXISTS idx_messages_conversation_date
ON messages(conversation_id, created_at);
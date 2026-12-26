ALTER TABLE code_chunks
ALTER COLUMN embedding DROP NOT NULL;

ALTER TABLE repositories
ADD COLUMN IF NOT EXISTS source_indexed_at TIMESTAMPTZ;

ALTER TABLE repositories
ADD COLUMN IF NOT EXISTS indexing_error TEXT;

CREATE UNIQUE INDEX IF NOT EXISTS
idx_repositories_snapshot
ON repositories (github_id, commit_sha);
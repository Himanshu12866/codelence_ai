import { query } from "../config/db.js";

// Find an existing repository snapshot
export const findRepositorySnapshot = async (
  githubId,
  commitSha
) => {
  const result = await query(
    `
      SELECT *
      FROM repositories
      WHERE github_id = $1
      AND commit_sha = $2
    `,
    [githubId, commitSha]
  );

  return result.rows[0] || null;
};

// Create a repository snapshot if it doesn't exist
export const createRepositorySnapshot = async (
  client,
  repository,
  commit,
  totalFiles
) => {
  await client.query(
    `
      INSERT INTO repositories (
        github_id,
        owner,
        name,
        full_name,
        url,
        description,
        default_branch,
        commit_sha,
        language,
        stars,
        forks,
        total_files,
        status
      )
      VALUES (
        $1, $2, $3, $4, $5, $6, $7,
        $8, $9, $10, $11, $12, 'pending'
      )
      ON CONFLICT (github_id, commit_sha)
      DO NOTHING
    `,
    [
      repository.githubId,
      repository.owner,
      repository.name,
      repository.fullName,
      repository.repositoryUrl,
      repository.description,
      repository.defaultBranch,
      commit.sha,
      repository.language,
      repository.stars,
      repository.forks,
      totalFiles,
    ]
  );

  const result = await client.query(
    `
      SELECT *
      FROM repositories
      WHERE github_id = $1
      AND commit_sha = $2
      FOR UPDATE
    `,
    [
      repository.githubId,
      commit.sha,
    ]
  );

  return result.rows[0];
};

// Mark source processing as completed
export const markSourceIndexed = async (
  client,
  repositoryId,
  indexedFiles
) => {
  const result = await client.query(
    `
      UPDATE repositories
      SET
        indexed_files = $2,
        source_indexed_at = NOW(),
        status = 'pending',
        indexing_error = NULL,
        error_message = NULL,
        updated_at = NOW()
      WHERE id = $1
      RETURNING *
    `,
    [repositoryId, indexedFiles]
  );

  return result.rows[0];
};

// Get all repositories linked to a user
export const findUserRepositories = async (userId) => {
  const result = await query(
    `
      SELECT
        r.id,
        r.github_id,
        r.owner,
        r.name,
        r.full_name,
        r.url,
        r.description,
        r.default_branch,
        r.commit_sha,
        r.language,
        r.stars,
        r.forks,
        r.total_files,
        r.indexed_files,
        r.status,
        r.source_indexed_at,
        r.created_at,
        r.updated_at,
        ur.created_at AS imported_at
      FROM user_repositories ur
      INNER JOIN repositories r
        ON r.id = ur.repository_id
      WHERE ur.user_id = $1
      ORDER BY ur.created_at DESC
    `,
    [userId]
  );

  return result.rows;
};

// Get a repository only if linked to the user
export const findUserRepositoryById = async (
  userId,
  repositoryId
) => {
  const result = await query(
    `
      SELECT
        r.*,
        ur.created_at AS imported_at
      FROM repositories r
      INNER JOIN user_repositories ur
        ON ur.repository_id = r.id
      WHERE ur.user_id = $1
      AND r.id = $2
    `,
    [userId, repositoryId]
  );

  return result.rows[0] || null;
};

// Get indexed files without returning full source code
export const findRepositoryFiles = async (
  userId,
  repositoryId
) => {
  const result = await query(
    `
      SELECT
        rf.id,
        rf.path,
        rf.filename,
        rf.extension,
        rf.language,
        rf.size_bytes,
        rf.total_lines,
        rf.sha,
        rf.created_at
      FROM repository_files rf
      INNER JOIN user_repositories ur
        ON ur.repository_id = rf.repository_id
      WHERE ur.user_id = $1
      AND rf.repository_id = $2
      ORDER BY rf.path ASC
    `,
    [userId, repositoryId]
  );

  return result.rows;
};

// Get individual file with source code
export const findRepositoryFileById = async (
  userId,
  repositoryId,
  fileId
) => {
  const result = await query(
    `
      SELECT rf.*
      FROM repository_files rf
      INNER JOIN user_repositories ur
        ON ur.repository_id = rf.repository_id
      WHERE ur.user_id = $1
      AND rf.repository_id = $2
      AND rf.id = $3
    `,
    [userId, repositoryId, fileId]
  );

  return result.rows[0] || null;
};

// Get repository statistics
export const getRepositoryStatistics = async (
  userId,
  repositoryId
) => {
  const result = await query(
    `
      SELECT
        r.id AS repository_id,
        r.total_files,
        r.indexed_files,
        r.status,
        r.source_indexed_at,

        (
          SELECT COUNT(*)::INTEGER
          FROM repository_files rf
          WHERE rf.repository_id = r.id
        ) AS stored_files,

        (
          SELECT COALESCE(
            SUM(rf.total_lines), 0
          )::INTEGER
          FROM repository_files rf
          WHERE rf.repository_id = r.id
        ) AS total_lines,

        (
          SELECT COALESCE(
            SUM(rf.size_bytes), 0
          )::INTEGER
          FROM repository_files rf
          WHERE rf.repository_id = r.id
        ) AS total_size_bytes,

        (
          SELECT COUNT(*)::INTEGER
          FROM code_chunks cc
          INNER JOIN repository_files rf
            ON rf.id = cc.file_id
          WHERE rf.repository_id = r.id
        ) AS total_chunks,

        (
          SELECT COUNT(*)::INTEGER
          FROM code_chunks cc
          INNER JOIN repository_files rf
            ON rf.id = cc.file_id
          WHERE rf.repository_id = r.id
          AND cc.embedding IS NOT NULL
        ) AS embedded_chunks

      FROM repositories r
      INNER JOIN user_repositories ur
        ON ur.repository_id = r.id
      WHERE ur.user_id = $1
      AND r.id = $2
    `,
    [userId, repositoryId]
  );

  return result.rows[0] || null;
};

// Remove a repository from a user's dashboard
export const unlinkUserRepository = async (
  userId,
  repositoryId
) => {
  const result = await query(
    `
      DELETE FROM user_repositories
      WHERE user_id = $1
      AND repository_id = $2
      RETURNING repository_id
    `,
    [userId, repositoryId]
  );

  return result.rowCount > 0;
};

// Update repository embedding status
export const updateRepositoryEmbeddingStatus = async (
  client,
  repositoryId,
  status,
  errorMessage = null
) => {
  const result = await client.query(
    `
      UPDATE repositories
      SET
        status = $2,
        indexing_error = $3,
        error_message = $3,
        updated_at = NOW()
      WHERE id = $1
      RETURNING id, status, indexing_error
    `,
    [repositoryId, status, errorMessage]
  );

  return result.rows[0] || null;
};


export const findRepositorySourceFiles = async (
  userId,
  repositoryId
) => {
  const result = await query(
    `SELECT
       rf.id,
       rf.path,
       rf.filename,
       rf.extension,
       rf.language,
       rf.content,
       rf.size_bytes,
       rf.total_lines
     FROM repository_files rf
     INNER JOIN user_repositories ur
       ON ur.repository_id = rf.repository_id
     WHERE ur.user_id = $1
       AND rf.repository_id = $2
     ORDER BY rf.path ASC`,
    [userId, repositoryId]
  );

  return result.rows;
};

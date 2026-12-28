
import { query } from "../config/db.js";

export const saveRepositoryArchitecture = async ({
  repositoryId,
  summary,
  architecture,
}) => {
  const result = await query(
    `UPDATE repositories
     SET
       summary = $1,
       architecture = $2::jsonb,
       updated_at = NOW()
     WHERE id = $3
     RETURNING id, summary, architecture, updated_at`,
    [
      summary,
      JSON.stringify(architecture),
      repositoryId,
    ]
  );

  return result.rows[0] || null;
};

export const findRepositoryArchitecture = async (repositoryId) => {
  const result = await query(
    `SELECT
       id,
       summary,
       architecture,
       updated_at
     FROM repositories
     WHERE id = $1
     LIMIT 1`,
    [repositoryId]
  );

  return result.rows[0] || null;
};

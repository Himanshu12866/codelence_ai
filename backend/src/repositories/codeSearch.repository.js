import { query } from "../config/db.js";

export const searchCodeChunks = async ({
  userId,
  repositoryId,
  embedding,
  limit = 8,
}) => {
  const vector = `[${embedding.join(",")}]`;

  const result = await query(
    `
      SELECT
        cc.id AS chunk_id,
        cc.content,
        cc.chunk_index,
        cc.start_line,
        cc.end_line,
        rf.id AS file_id,
        rf.path AS file_path,
        rf.language,
        1 - (cc.embedding <=> $3::vector)
          AS similarity

      FROM code_chunks cc

      INNER JOIN repository_files rf
        ON rf.id = cc.file_id

      INNER JOIN user_repositories ur
        ON ur.repository_id = rf.repository_id

      WHERE ur.user_id = $1
        AND rf.repository_id = $2
        AND cc.embedding IS NOT NULL

      ORDER BY cc.embedding <=> $3::vector

      LIMIT $4
    `,
    [userId, repositoryId, vector, limit]
  );

  return result.rows;
};
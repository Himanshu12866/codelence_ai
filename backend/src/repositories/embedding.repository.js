import { query } from "../config/db.js";
import { env } from "../config/env.js";

// Fetch chunks that still need embeddings
export const findUnembeddedChunks = async (
  repositoryId,
  limit = 50,
  excludedChunkIds = []
) => {
  const result = await query(
    `
      SELECT
        cc.id AS chunk_id,
        cc.content,
        cc.chunk_index,
        rf.path AS file_path
      FROM code_chunks cc
      INNER JOIN repository_files rf
        ON rf.id = cc.file_id
      WHERE rf.repository_id = $1
        AND cc.embedding IS NULL
        AND NOT (cc.id = ANY($3::uuid[]))
      ORDER BY rf.path ASC, cc.chunk_index ASC
      LIMIT $2
    `,
    [repositoryId, limit, excludedChunkIds]
  );

  return result.rows;
};


// Save generated vectors in batches
export const updateCodeChunkEmbeddings = async (
  client,
  embeddings
) => {
  if (!Array.isArray(embeddings)) {
    throw new Error("Embeddings must be an array");
  }

  if (embeddings.length === 0) return 0;

  const batchSize = 100;
  let updatedCount = 0;

  for (
    let offset = 0;
    offset < embeddings.length;
    offset += batchSize
  ) {
    const batch = embeddings.slice(
      offset,
      offset + batchSize
    );

    const values = [];

    const placeholders = batch.map((item, index) => {
      const base = index * 2;

      if (
        !Array.isArray(item.embedding) ||
        item.embedding.length !==
          env.GEMINI_EMBEDDING_DIMENSIONS ||
        !item.embedding.every(Number.isFinite)
      ) {
        throw new Error(
          `Invalid embedding for chunk ${item.chunkId}`
        );
      }

      const vector = `[${item.embedding.join(",")}]`;

      values.push(item.chunkId, vector);

      return `(
        $${base + 1}::uuid,
        $${base + 2}::vector
      )`;
    });

    const result = await client.query(
      `
        UPDATE code_chunks AS target
        SET embedding = batch.embedding
        FROM (
          VALUES ${placeholders.join(",")}
        ) AS batch(id, embedding)
        WHERE target.id = batch.id
          AND target.embedding IS NULL
      `,
      values
    );

    updatedCount += result.rowCount;
  }

  return updatedCount;
};
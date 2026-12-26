export const insertRepositoryFile = async (
  client,
  repositoryId,
  file
) => {
  const result = await client.query(
    `
      INSERT INTO repository_files (
        repository_id,
        path,
        filename,
        extension,
        language,
        content,
        size_bytes,
        total_lines,
        sha
      )
      VALUES (
        $1, $2, $3, $4, $5,
        $6, $7, $8, $9
      )
      RETURNING id, path
    `,
    [
      repositoryId,
      file.path,
      file.filename,
      file.extension,
      file.language,
      file.content,
      file.sizeBytes,
      file.totalLines,
      file.sha,
    ]
  );

  return result.rows[0];
};

export const insertCodeChunks = async (
  client,
  fileId,
  chunks
) => {
  if (chunks.length === 0) {
    return 0;
  }

  const batchSize = 100;

  let insertedCount = 0;

  for (
    let offset = 0;
    offset < chunks.length;
    offset += batchSize
  ) {
    const batch = chunks.slice(
      offset,
      offset + batchSize
    );

    const values = [];

    const placeholders = batch.map(
      (chunk, index) => {
        const base = index * 5;

        values.push(
          fileId,
          chunk.chunkIndex,
          chunk.content,
          chunk.startLine,
          chunk.endLine
        );

        return `(
          $${base + 1},
          $${base + 2},
          $${base + 3},
          $${base + 4},
          $${base + 5}
        )`;
      }
    );

    const result = await client.query(
      `
        INSERT INTO code_chunks (
          file_id,
          chunk_index,
          content,
          start_line,
          end_line
        )
        VALUES ${placeholders.join(",")}
      `,
      values
    );

    insertedCount += result.rowCount;
  }

  return insertedCount;
};

export const linkRepositoryToUser = async (
  client,
  userId,
  repositoryId
) => {
  await client.query(
    `
      INSERT INTO user_repositories (
        user_id,
        repository_id
      )
      VALUES ($1, $2)
      ON CONFLICT (user_id, repository_id)
      DO NOTHING
    `,
    [userId, repositoryId]
  );
};
import { withTransaction } from "../config/db.js";

import { previewRepository } from "./repository.service.js";

import { processRepository } from "./indexing.service.js";
import { embedRepositoryChunks } from "./repositoryEmbedding.service.js";
import {
  findRepositorySnapshot,
  createRepositorySnapshot,
  markSourceIndexed,
  getRepositoryStatistics,
  findUserRepositoryById,
} from "../repositories/repository.repository.js";

import {
  insertRepositoryFile,
  insertCodeChunks,
  linkRepositoryToUser,
} from "../repositories/repositoryFile.repository.js";

export const importRepository = async (userId, repositoryUrl) => {
  // 1. Get repository metadata and latest commit
  const preview = await previewRepository(repositoryUrl);

  const { repository, commit } = preview;

  // 2. Check whether source code is already indexed
  const existing = await findRepositorySnapshot(
    repository.githubId,
    commit.sha,
  );

  if (existing?.source_indexed_at) {
    await withTransaction(async (client) => {
      await linkRepositoryToUser(client, userId, existing.id);
    });

    // Generate missing embeddings or resume failed work
    const embeddingResult = await embedRepositoryChunks(existing.id);

    const statistics = await getRepositoryStatistics(userId, existing.id);

    const updatedRepository = await findUserRepositoryById(userId, existing.id);

    return {
      repository: updatedRepository,
      statistics,
      embedding: embeddingResult,
      cached: true,
    };
  }

  // 3. Download and process source code
  // Outside the database transaction
  const processed = await processRepository(repositoryUrl, preview);

  // 4. Persist everything atomically
  const result = await withTransaction(async (client) => {
    const snapshot = await createRepositorySnapshot(
      client,
      repository,
      commit,
      preview.statistics.totalFiles,
    );

    // Another request may have completed indexing
    // while this request was downloading files.
    if (snapshot.source_indexed_at) {
      await linkRepositoryToUser(client, userId, snapshot.id);

      return {
        repository: snapshot,
        cached: true,
      };
    }

    // Remove stale source records if present.
    // Associated chunks are deleted by CASCADE.
    await client.query(
      `
          DELETE FROM repository_files
          WHERE repository_id = $1
        `,
      [snapshot.id],
    );

    // 5. Store source files and code chunks
    for (const file of processed.files) {
      const savedFile = await insertRepositoryFile(client, snapshot.id, file);

      await insertCodeChunks(client, savedFile.id, file.chunks);
    }

    // 6. Mark source processing as finished
    const updatedRepository = await markSourceIndexed(
      client,
      snapshot.id,
      processed.files.length,
    );

    // 7. Link repository to authenticated user
    await linkRepositoryToUser(client, userId, snapshot.id);

    return {
      repository: updatedRepository,
      cached: false,
    };
  });

  // 8. Retrieve persisted statistics
  // 8. Generate embeddings after source persistence
  const embeddingResult = await embedRepositoryChunks(result.repository.id);

  // 9. Retrieve updated statistics
  const statistics = await getRepositoryStatistics(
    userId,
    result.repository.id,
  );

const updatedRepository = await findUserRepositoryById(
  userId,
  result.repository.id
);

return {
  ...result,
  repository: updatedRepository,
  statistics,
  embedding: embeddingResult,
};
};

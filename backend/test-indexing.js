import {
  processRepository,
} from "./src/services/indexing.service.js";

try {
  console.log("Starting repository processing...\n");

  const result = await processRepository(
    "https://github.com/expressjs/express"
  );

  console.log(
    "Repository:",
    result.repository.fullName
  );

  console.log(
    "Commit:",
    result.commit.sha
  );

  console.log("\nProcessing statistics:");

  console.table(result.statistics);

  console.log("\nProcessed files:");

  console.table(
    result.files.slice(0, 10).map((file) => ({
      path: file.path,
      language: file.language,
      lines: file.totalLines,
      chunks: file.chunks.length,
    }))
  );

  const sampleFile = result.files[0];

  const sampleChunk = sampleFile.chunks[0];

  console.log("\nSample chunk:");

  console.log({
    path: sampleFile.path,
    chunkIndex: sampleChunk.chunkIndex,
    startLine: sampleChunk.startLine,
    endLine: sampleChunk.endLine,
    characterCount: sampleChunk.characterCount,
  });

  console.log("\nSkipped files:");

  console.table(result.skippedFiles);

  console.log("\nRepository processing test passed!");
} catch (error) {
  console.error(
    "Repository processing failed:",
    error.message
  );

  process.exitCode = 1;
}
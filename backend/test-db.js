import {
  connectDB,
  query,
  closeDB,
} from "./src/config/db.js";

try {
  await connectDB();

  const version = await query("SELECT VERSION()");

  console.log("PostgreSQL version:");
  console.log(version.rows[0].version);

  const extension = await query(`
    SELECT extname, extversion
    FROM pg_extension
    WHERE extname = 'vector'
  `);

  if (extension.rowCount === 0) {
    console.log("pgvector extension is not installed");
  } else {
    console.log("pgvector installed successfully");
    console.log("pgvector version:", extension.rows[0].extversion);
  }

  console.log("Database test passed!");
} catch (error) {
  console.error("Database test failed:", error.message);
  process.exitCode = 1;
} finally {
  await closeDB();
}
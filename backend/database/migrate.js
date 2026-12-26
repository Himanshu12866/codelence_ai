import fs from "node:fs/promises";
import path from "node:path";
import { fileURLToPath } from "node:url";

import { pool, closeDB } from "../src/config/db.js";

const __dirname = path.dirname(
  fileURLToPath(import.meta.url)
);

const migrationsDir = path.join(
  __dirname,
  "migrations"
);

const migrate = async () => {
  const client = await pool.connect();

  try {
    await client.query(`
      CREATE TABLE IF NOT EXISTS schema_migrations (
        id SERIAL PRIMARY KEY,
        filename TEXT UNIQUE NOT NULL,
        executed_at TIMESTAMPTZ DEFAULT NOW()
      )
    `);

    await client.query(`
      ALTER TABLE schema_migrations
      ENABLE ROW LEVEL SECURITY
    `);

    const files = (await fs.readdir(migrationsDir))
      .filter((file) => file.endsWith(".sql"))
      .sort();

    for (const file of files) {
      const existing = await client.query(
        `SELECT id FROM schema_migrations
         WHERE filename = $1`,
        [file]
      );

      if (existing.rowCount > 0) {
        console.log(`Skipped: ${file}`);
        continue;
      }

      const sql = await fs.readFile(
        path.join(migrationsDir, file),
        "utf8"
      );

      try {
        await client.query("BEGIN");

        await client.query(sql);

        await client.query(
          `INSERT INTO schema_migrations (filename)
           VALUES ($1)`,
          [file]
        );

        await client.query("COMMIT");

        console.log(`Executed: ${file}`);
      } catch (error) {
        await client.query("ROLLBACK");
        throw error;
      }
    }

    console.log("All migrations completed successfully");
  } finally {
    client.release();
  }
};

try {
  await migrate();
} catch (error) {
  console.error("Migration failed:", error.message);
  process.exitCode = 1;
} finally {
  await closeDB();
}
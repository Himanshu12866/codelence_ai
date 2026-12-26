import pg from "pg";
import dotenv from "dotenv";


dotenv.config();

const { Pool } = pg;

export const pool = new Pool({
  connectionString: process.env.DATABASE_URL,

  ssl: {
    rejectUnauthorized: process.env.NODE_ENV !== "development",
  },

  max: 10,
  idleTimeoutMillis: 30000,
  connectionTimeoutMillis: 10000,
});

pool.on("error", (error) => {
  console.error("PostgreSQL pool error:", error.message);
});

export const connectDB = async () => {
  try {
    const result = await pool.query(`
      SELECT
        current_database() AS database,
        NOW() AS connected_at
    `);

    console.log("PostgreSQL connected successfully");
    console.log("Database:", result.rows[0].database);

    return result.rows[0];
  } catch (error) {
    console.error("Database connection failed:", error.message);
    throw error;
  }
};

export const query = (text, params = []) => {
  return pool.query(text, params);
};

export const closeDB = async () => {
  await pool.end();
};

export const withTransaction = async (callback) => {
  const client = await pool.connect();

  try {
    await client.query("BEGIN");

    const result = await callback(client);

    await client.query("COMMIT");

    return result;
  } catch (error) {
    try {
      await client.query("ROLLBACK");
    } catch (rollbackError) {
      console.error(
        "Transaction rollback failed:",
        rollbackError.message
      );
    }

    throw error;
  } finally {
    client.release();
  }
};
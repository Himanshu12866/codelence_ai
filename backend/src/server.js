import app from "./app.js";

import { env } from "./config/env.js";

import {
  connectDB,
  closeDB,
} from "./config/db.js";

let server;

const startServer = async () => {
  try {
    await connectDB();

    server = app.listen(env.PORT, () => {
      console.log("----------------------------------");
      console.log("CodeLens AI Backend");
      console.log(`Environment: ${env.NODE_ENV}`);
      console.log(`Server: http://localhost:${env.PORT}`);
      console.log("----------------------------------");
    });

    server.on("error", (error) => {
      console.error("HTTP server error:", error.message);
      shutdown("SERVER_ERROR", 1);
    });
  } catch (error) {
    console.error("Server startup failed:", error.message);
    await closeDB();
    process.exit(1);
  }
};

let shuttingDown = false;

const shutdown = async (signal, exitCode = 0) => {
  if (shuttingDown) return;

  shuttingDown = true;

  console.log(`\n${signal} received. Shutting down...`);

  const timeout = setTimeout(() => {
    console.error("Graceful shutdown timed out");
    process.exit(1);
  }, 10000);

  timeout.unref();

  try {
    if (server) {
      await new Promise((resolve, reject) => {
        server.close((error) => {
          if (error) return reject(error);
          resolve();
        });
      });
    }

    await closeDB();

    console.log("Database connection closed");
    process.exit(exitCode);
  } catch (error) {
    console.error("Shutdown failed:", error.message);
    process.exit(1);
  }
};

process.on("SIGINT", () => shutdown("SIGINT"));
process.on("SIGTERM", () => shutdown("SIGTERM"));

startServer();
import { ApiError } from "../utils/ApiError.js";
import { env } from "../config/env.js";

export const notFoundHandler = (req, res, next) => {
  next(
    new ApiError(
      404,
      `Route not found: ${req.method} ${req.originalUrl}`
    )
  );
};

export const errorHandler = (error, req, res, next) => {
  if (res.headersSent) {
    return next(error);
  }

  let statusCode = error.statusCode || 500;
  let message = error.message || "Internal server error";

  // PostgreSQL unique constraint violation
  if (error.code === "23505") {
    statusCode = 409;
    message = "A record with these details already exists";
  }

  // PostgreSQL foreign key violation
  if (error.code === "23503") {
    statusCode = 400;
    message = "Referenced record does not exist";
  }

  if (statusCode >= 500) {
    console.error(error);
    message = "Internal server error";
  }

  return res.status(statusCode).json({
    success: false,
    statusCode,
    message,
    errors: error.errors || [],

    ...(env.NODE_ENV === "development" && {
      stack: error.stack,
    }),
  });
};
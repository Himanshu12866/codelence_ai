import { z } from "zod";
import { ApiError } from "../utils/ApiError.js";

export const validateUUIDParams = (...params) => {
  return (req, res, next) => {
    for (const param of params) {
      const result = z.string().uuid().safeParse(
        req.params[param]
      );

      if (!result.success) {
        return next(
          new ApiError(
            400,
            `Invalid ${param}`
          )
        );
      }
    }

    next();
  };
};
import { ApiError } from "../utils/ApiError.js";
import { verifyAccessToken } from "../utils/jwt.js";
import { asyncHandler } from "../utils/asyncHandler.js";

import {
  findUserById,
} from "../repositories/user.repository.js";

export const authenticate = asyncHandler(
  async (req, res, next) => {
    const authorization = req.headers.authorization;

    if (!authorization?.startsWith("Bearer ")) {
      throw new ApiError(401, "Authentication required");
    }

    const token = authorization.split(" ")[1];

    if (!token) {
      throw new ApiError(401, "Access token is missing");
    }

    let decoded;

    try {
      decoded = verifyAccessToken(token);
    } catch (error) {
      if (error.name === "TokenExpiredError") {
        throw new ApiError(401, "Access token expired");
      }

      throw new ApiError(401, "Invalid access token");
    }

    const user = await findUserById(decoded.sub);

    if (!user) {
      throw new ApiError(401, "User account no longer exists");
    }

    req.user = user;

    next();
  }
);
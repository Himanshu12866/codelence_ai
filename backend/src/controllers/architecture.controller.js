import { asyncHandler } from "../utils/asyncHandler.js";
import { ApiResponse } from "../utils/ApiResponse.js";

import {
  generateRepositoryArchitecture,
  getRepositoryArchitecture,
} from "../services/architecture.service.js";

export const createRepositoryArchitecture = asyncHandler(async (req, res) => {
  const result = await generateRepositoryArchitecture({
    userId: req.user.id,
    repositoryId: req.params.id,
    refresh: req.body.refresh,
  });

  return res
    .status(200)
    .json(
      new ApiResponse(
        200,
        result,
        result.cached
          ? "Existing repository architecture fetched successfully"
          : "Repository architecture generated successfully",
      ),
    );
});

export const getRepositoryArchitectureDetails = asyncHandler(
  async (req, res) => {
    const result = await getRepositoryArchitecture({
      userId: req.user.id,
      repositoryId: req.params.id,
    });

    return res
      .status(200)
      .json(
        new ApiResponse(
          200,
          result,
          "Repository architecture fetched successfully",
        ),
      );
  },
);

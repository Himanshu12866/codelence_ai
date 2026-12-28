import { asyncHandler } from "../utils/asyncHandler.js";
import { ApiResponse } from "../utils/ApiResponse.js";

import {
  reviewRepositoryCode,
  getRepositoryCodeReviews,
  getRepositoryCodeReviewById,
} from "../services/codeReview.service.js";

export const createRepositoryCodeReview = asyncHandler(async (req, res) => {
  const result = await reviewRepositoryCode({
    userId: req.user.id,
    repositoryId: req.params.id,
    limitPerCategory: req.body.limitPerCategory,
  });

  return res
    .status(201)
    .json(
      new ApiResponse(
        201,
        result,
        "Repository code review completed successfully",
      ),
    );
});

export const getRepositoryCodeReviewList = asyncHandler(async (req, res) => {
  const result = await getRepositoryCodeReviews({
    userId: req.user.id,
    repositoryId: req.params.id,
    filters: req.query,
  });

  return res
    .status(200)
    .json(
      new ApiResponse(
        200,
        result,
        "Repository code review findings fetched successfully",
      ),
    );
});

export const getRepositoryCodeReviewDetails = asyncHandler(async (req, res) => {
  const result = await getRepositoryCodeReviewById({
    userId: req.user.id,
    repositoryId: req.params.id,
    reviewId: req.params.reviewId,
  });

  return res
    .status(200)
    .json(
      new ApiResponse(200, result, "Code review finding fetched successfully"),
    );
});

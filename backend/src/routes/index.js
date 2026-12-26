import { Router } from "express";
import { query } from "../config/db.js";
import { asyncHandler } from "../utils/asyncHandler.js";
import { ApiResponse } from "../utils/ApiResponse.js";
import authRoutes from "./auth.routes.js";
import repositoryRoutes from "./repository.routes.js";
const router = Router();

router.get(
  "/health",
  asyncHandler(async (req, res) => {
    await query("SELECT 1");

    return res.status(200).json(
      new ApiResponse(
        200,
        {
          service: "CodeLens AI API",
          status: "healthy",
          database: "connected",
          timestamp: new Date().toISOString(),
        },
        "Server is running"
      )
    );
  })
);
router.use("/auth", authRoutes);
router.use("/repositories", repositoryRoutes);

export default router;
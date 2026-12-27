import { Router } from "express";
import rateLimit from "express-rate-limit";

import {
  preview,
  importRepo,
  listRepositories,
  getRepository,
  listFiles,
  getFile,
  getStats,
  deleteRepository,
} from "../controllers/repository.controller.js";

import { authenticate } from "../middleware/auth.middleware.js";

import { validate } from "../middleware/validate.middleware.js";

import { validateUUIDParams } from "../middleware/params.middleware.js";

import { repositoryUrlSchema } from "../validators/repository.validator.js";

import { searchRepository } from "../controllers/repository.controller.js";

import { codeSearchSchema } from "../validators/codeSearch.validator.js";
const router = Router();

const previewLimiter = rateLimit({
  windowMs: 60 * 1000,
  limit: 5,
  standardHeaders: "draft-7",
  legacyHeaders: false,

  keyGenerator: (req) => String(req.user.id),

  message: {
    success: false,
    message: "Repository preview limit exceeded",
  },
});

const importLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  limit: 5,
  standardHeaders: "draft-7",
  legacyHeaders: false,

  keyGenerator: (req) => String(req.user.id),

  message: {
    success: false,
    message: "Repository import limit exceeded",
  },
});

// All repository routes require authentication
router.use(authenticate);

router.post("/preview", previewLimiter, validate(repositoryUrlSchema), preview);

router.post(
  "/import",
  importLimiter,
  validate(repositoryUrlSchema),
  importRepo,
);

router.get("/", listRepositories);

router.get("/:id", validateUUIDParams("id"), getRepository);

router.get("/:id/files", validateUUIDParams("id"), listFiles);

router.get("/:id/files/:fileId", validateUUIDParams("id", "fileId"), getFile);

router.get("/:id/stats", validateUUIDParams("id"), getStats);

router.delete("/:id", validateUUIDParams("id"), deleteRepository);
router.post(
  "/:id/search",
  validateUUIDParams("id"),
  validate(codeSearchSchema),
  searchRepository,
);

export default router;

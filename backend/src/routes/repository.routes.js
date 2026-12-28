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
import {
  create,
  list,
  getMessages,
  chat,
} from "../controllers/chat.controller.js";

import {
  createConversationSchema,
  chatMessageSchema,
} from "../validators/chat.validator.js";

import {
  createRepositoryCodeReview,
  getRepositoryCodeReviewList,
  getRepositoryCodeReviewDetails,
} from "../controllers/codeReview.controller.js";

import {
  createCodeReviewSchema,
  getCodeReviewsSchema,
} from "../validators/codeReview.validator.js";

import {
  createRepositoryArchitecture,
  getRepositoryArchitectureDetails,
} from "../controllers/architecture.controller.js";

import { architectureSchema } from "../validators/architecture.validator.js";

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
// Conversation routes
router.post(
  "/:id/conversations",
  validateUUIDParams("id"),
  validate(createConversationSchema),
  create,
);

router.get("/:id/conversations", validateUUIDParams("id"), list);

router.get(
  "/:id/conversations/:conversationId/messages",
  validateUUIDParams("id", "conversationId"),
  getMessages,
);

// RAG chat
router.post(
  "/:id/chat",
  validateUUIDParams("id"),
  validate(chatMessageSchema),
  chat,
);

router.post(
  "/:id/reviews",
  validateUUIDParams("id"),
  validate(createCodeReviewSchema),
  createRepositoryCodeReview,
);

router.get(
  "/:id/reviews",
  validateUUIDParams("id"),
  validate(getCodeReviewsSchema, "query"),
  getRepositoryCodeReviewList,
);

router.get(
  "/:id/reviews/:reviewId",
  validateUUIDParams("id", "reviewId"),
  getRepositoryCodeReviewDetails,
);

router.post(
  "/:id/architecture",
  validateUUIDParams("id"),
  validate(architectureSchema),
  createRepositoryArchitecture,
);

router.get(
  "/:id/architecture",
  validateUUIDParams("id"),
  getRepositoryArchitectureDetails,
);

export default router;

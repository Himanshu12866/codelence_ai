import { Router } from "express";

import {
  register,
  login,
  me,
  logout,
} from "../controllers/auth.controller.js";

import {
  registerSchema,
  loginSchema,
} from "../validators/auth.validator.js";

import {
  validate,
} from "../middleware/validate.middleware.js";

import {
  authenticate,
} from "../middleware/auth.middleware.js";

import {
  authLimiter,
} from "../middleware/rateLimit.middleware.js";

const router = Router();

router.post(
  "/register",
  authLimiter,
  validate(registerSchema),
  register
);

router.post(
  "/login",
  authLimiter,
  validate(loginSchema),
  login
);

router.get(
  "/me",
  authenticate,
  me
);

router.post(
  "/logout",
  authenticate,
  logout
);

export default router;
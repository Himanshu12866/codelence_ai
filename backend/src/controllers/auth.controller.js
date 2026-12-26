import {
  registerUser,
  loginUser,
} from "../services/auth.service.js";

import { asyncHandler } from "../utils/asyncHandler.js";
import { ApiResponse } from "../utils/ApiResponse.js";

export const register = asyncHandler(async (req, res) => {
  const result = await registerUser(req.body);

  return res.status(201).json(
    new ApiResponse(
      201,
      result,
      "Registration successful"
    )
  );
});

export const login = asyncHandler(async (req, res) => {
  const result = await loginUser(req.body);

  return res.status(200).json(
    new ApiResponse(
      200,
      result,
      "Login successful"
    )
  );
});

export const me = asyncHandler(async (req, res) => {
  return res.status(200).json(
    new ApiResponse(
      200,
      req.user,
      "User retrieved successfully"
    )
  );
});

export const logout = asyncHandler(async (req, res) => {
  return res.status(200).json(
    new ApiResponse(
      200,
      null,
      "Logout successful. Discard the access token."
    )
  );
});
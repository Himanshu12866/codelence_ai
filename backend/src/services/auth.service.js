import bcrypt from "bcryptjs";

import {
  findUserByEmail,
  findUserById,
  createUser,
} from "../repositories/user.repository.js";

import { ApiError } from "../utils/ApiError.js";
import { generateAccessToken } from "../utils/jwt.js";

export const registerUser = async ({
  name,
  email,
  password,
}) => {
  const existingUser = await findUserByEmail(email);

  if (existingUser) {
    throw new ApiError(409, "Email already registered");
  }

  const passwordHash = await bcrypt.hash(password, 12);

  const user = await createUser({
    name,
    email,
    passwordHash,
  });

  const accessToken = generateAccessToken(user.id);

  return {
    user,
    accessToken,
  };
};

export const loginUser = async ({
  email,
  password,
}) => {
  const user = await findUserByEmail(email);

  if (!user) {
    throw new ApiError(401, "Invalid email or password");
  }

  const isPasswordValid = await bcrypt.compare(
    password,
    user.password_hash
  );

  if (!isPasswordValid) {
    throw new ApiError(401, "Invalid email or password");
  }

  const {
    password_hash,
    ...safeUser
  } = user;

  const accessToken = generateAccessToken(user.id);

  return {
    user: safeUser,
    accessToken,
  };
};

export const getCurrentUser = async (userId) => {
  const user = await findUserById(userId);

  if (!user) {
    throw new ApiError(404, "User not found");
  }

  return user;
};
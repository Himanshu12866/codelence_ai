import axios from "axios";
import { env } from "./env.js";

export const githubClient = axios.create({
  baseURL: "https://api.github.com",

  timeout: 20000,

  maxRedirects: 0,

  headers: {
    Accept: "application/vnd.github+json",

    "X-GitHub-Api-Version": "2022-11-28",

    "User-Agent": "CodeLens-AI",

    ...(env.GITHUB_TOKEN && {
      Authorization: `Bearer ${env.GITHUB_TOKEN}`,
    }),
  },
});
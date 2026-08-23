// lib/auth-client.ts

import { createAuthClient } from "better-auth/react";

const baseURL = process.env.BETTER_AUTH_URL?.trim().replace(/\/+$/, "");

export const authClient = createAuthClient({
  ...(baseURL ? { baseURL } : {}),
});
//lib/auth.ts
import { betterAuth } from "better-auth";
import { mongodbAdapter } from "better-auth/adapters/mongodb";
import { admin } from "better-auth/plugins";
import { MongoClient } from "mongodb";

import { sendEmail } from "@/utils/sendEmail";
import { activateEmailTemplate } from "@/utils/emails/activateEmailTemplate";
import { resetEmailTemplate } from "@/utils/emails/resetEmailTemplate";

const mongoUri = process.env.MONGODB_URI;
const baseURL = process.env.BETTER_AUTH_URL?.trim().replace(/\/+$/, "");

if (!mongoUri) {
  throw new Error("Missing MONGODB_URI environment variable.");
}

if (!baseURL) {
  throw new Error("Missing BETTER_AUTH_URL environment variable.");
}

const client = new MongoClient(mongoUri);
const dbMongo = client.db();

type WaitUntilRequest = {
  waitUntil: (promise: Promise<unknown>) => void;
};

function hasWaitUntil(request: unknown): request is WaitUntilRequest {
  return (
    typeof request === "object" &&
    request !== null &&
    "waitUntil" in request &&
    typeof request.waitUntil === "function"
  );
}

export const auth = betterAuth({
  appName: "CrowdLang",
  baseURL,

  trustedOrigins: [
    "http://localhost:3000",
    "https://ziadetailor.com",
    "https://www.ziadetailor.com",
  ],

  database: mongodbAdapter(dbMongo, { client }),

  emailVerification: {
    expiresIn: 60 * 60 * 48,

    sendVerificationEmail: async ({ user, token }, request) => {
      const verificationURL = `${baseURL}/verify/${token}`;

      const emailPromise = sendEmail(
        user.email,
        verificationURL,
        "",
        "Verify Your Email Address",
        activateEmailTemplate,
      );

      if (hasWaitUntil(request)) {
        request.waitUntil(emailPromise);
        return;
      }

      await emailPromise;
    },
  },

  emailAndPassword: {
    enabled: true,
    requireEmailVerification: true,
    resetPasswordTokenExpiresIn: 60 * 60 * 3,
    revokeSessionsOnPasswordReset: true,

    sendResetPassword: async ({ user, url }, request) => {
      const emailPromise = sendEmail(
        user.email,
        url,
        "",
        "Reset Your Password",
        resetEmailTemplate,
      );

      if (hasWaitUntil(request)) {
        request.waitUntil(emailPromise);
        return;
      }

      await emailPromise;
    },
  },

  user: {
    deleteUser: {
      enabled: true,
    },

    additionalFields: {
      role: {
        type: "string",
        defaultValue: "user",
      },

      avatar: {
        type: "json",
        defaultValue: null,
      },

      lastLogin: {
        type: "date",
      },
    },
  },

  socialProviders: {
    google: {
      clientId: process.env.GOOGLE_CLIENT_ID!,
      clientSecret: process.env.GOOGLE_CLIENT_SECRET!,
    },
  },

  plugins: [admin()],
});
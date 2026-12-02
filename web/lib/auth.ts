import { mongodbAdapter } from "@better-auth/mongo-adapter"
import { betterAuth } from "better-auth"
import { nextCookies } from "better-auth/next-js"
import { ObjectId } from "mongodb"

import { mongoClient, mongoDb } from "@/lib/mongodb"

export const auth = betterAuth({
  appName: "RailWay",
  baseURL: process.env.BETTER_AUTH_URL,
  secret: process.env.BETTER_AUTH_SECRET,
  database: mongodbAdapter(mongoDb, { client: mongoClient }),
  user: {
    modelName: "users",
    fields: {
      // The approved docs call this fullName; Better Auth keeps `name` in its API.
      name: "fullName",
    },
    additionalFields: {
      role: {
        type: ["passenger", "operator", "admin"],
        required: false,
        defaultValue: "passenger",
        // Roles are server-owned; a sign-up request must never be able to set one.
        input: false,
      },
    },
  },
  session: {
    modelName: "sessions",
  },
  emailAndPassword: {
    enabled: true,
    // Sign-up creates an unverified session so the navbar can show the new
    // passenger role immediately. Booking must still require a verified email.
    requireEmailVerification: false,
    // Better Auth defaults. The approved password policy is still pending in docs.
    minPasswordLength: 8,
    maxPasswordLength: 128,
  },
  emailVerification: {
    sendOnSignUp: true,
    autoSignInAfterVerification: false,
    sendVerificationEmail: async ({ user, url }) => {
      if (process.env.NODE_ENV === "production") {
        throw new Error(
          "Email delivery is not configured. Set up Resend before enabling production sign-up."
        )
      }

      // Dev transport only: the verification URL is printed to the server terminal.
      console.info(`[auth] Verification link for ${user.email}: ${url}`)
    },
  },
  advanced: {
    ipAddress: {
      // The approved session model does not store IP addresses.
      disableIpTracking: true,
    },
    database: {
      // Keep IDs 24-hex so they stay compatible with the documented ObjectId shape.
      generateId: () => new ObjectId().toHexString(),
    },
  },
  databaseHooks: {
    session: {
      create: {
        before: async (session) => ({
          data: {
            ...session,
            // Better Auth always writes these columns. Null them because the
            // approved session model stores no IP or user-agent data.
            ipAddress: null,
            userAgent: null,
          },
        }),
      },
    },
  },
  plugins: [nextCookies()],
})

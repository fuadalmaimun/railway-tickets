import { ObjectId } from "mongodb";
import type { NextFunction, Request, Response } from "express";

export type AuthRole = "passenger" | "operator" | "admin";

export type AuthUser = {
  id: string;
  role: AuthRole;
  email: string;
  name: string;
};

declare module "express-serve-static-core" {
  interface Request {
    user?: AuthUser;
  }
}

const webOrigin = process.env.WEB_ORIGIN ?? "http://localhost:3000";

const roles: readonly AuthRole[] = ["passenger", "operator", "admin"];

function isAuthRole(value: unknown): value is AuthRole {
  return typeof value === "string" && roles.includes(value as AuthRole);
}

type SessionResponse = {
  user?: {
    id?: unknown;
    role?: unknown;
    email?: unknown;
    name?: unknown;
  } | null;
} | null;

/**
 * Better Auth owns the session cookie in the web app. The API forwards that
 * cookie to the web session endpoint instead of duplicating the auth secret.
 */
export async function requireAuth(
  req: Request,
  res: Response,
  next: NextFunction
) {
  try {
    if (!req.headers.cookie) {
      res.status(401).json({
        error: { code: "UNAUTHENTICATED", message: "Sign in to continue." },
      });
      return;
    }

    const response = await fetch(`${webOrigin}/api/auth/get-session`, {
      headers: { cookie: req.headers.cookie ?? "" },
      signal: AbortSignal.timeout(5_000),
    });

    if (!response.ok) {
      res.status(503).json({
        error: {
          code: "AUTH_UNAVAILABLE",
          message: "Authentication is temporarily unavailable.",
        },
      });
      return;
    }

    const session = (await response.json()) as SessionResponse;
    const user = session?.user;

    if (
      !user ||
      typeof user.id !== "string" ||
      !ObjectId.isValid(user.id) ||
      !isAuthRole(user.role)
    ) {
      res.status(401).json({
        error: { code: "UNAUTHENTICATED", message: "Sign in to continue." },
      });
      return;
    }

    req.user = {
      id: user.id,
      role: user.role,
      email: typeof user.email === "string" ? user.email : "",
      name: typeof user.name === "string" ? user.name : "",
    };

    next();
  } catch {
    res.status(503).json({
      error: {
        code: "AUTH_UNAVAILABLE",
        message: "Authentication is temporarily unavailable.",
      },
    });
  }
}

export function requireRole(...allowed: AuthRole[]) {
  return (req: Request, res: Response, next: NextFunction) => {
    if (!req.user) {
      res.status(401).json({
        error: { code: "UNAUTHENTICATED", message: "Sign in to continue." },
      });
      return;
    }

    if (!allowed.includes(req.user.role)) {
      res.status(403).json({
        error: {
          code: "FORBIDDEN",
          message: "Your role cannot perform this action.",
        },
      });
      return;
    }

    next();
  };
}

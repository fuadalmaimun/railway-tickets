import { ObjectId } from "mongodb";
const webOrigin = process.env.WEB_ORIGIN ?? "http://localhost:3000";
const roles = ["passenger", "operator", "admin"];
function isAuthRole(value) {
    return typeof value === "string" && roles.includes(value);
}
/**
 * Better Auth owns the session cookie in the web app. The API forwards that
 * cookie to the web session endpoint instead of duplicating the auth secret.
 */
export async function requireAuth(req, res, next) {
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
        const session = (await response.json());
        const user = session?.user;
        if (!user ||
            typeof user.id !== "string" ||
            !ObjectId.isValid(user.id) ||
            !isAuthRole(user.role)) {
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
    }
    catch {
        res.status(503).json({
            error: {
                code: "AUTH_UNAVAILABLE",
                message: "Authentication is temporarily unavailable.",
            },
        });
    }
}
export function requireRole(...allowed) {
    return (req, res, next) => {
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

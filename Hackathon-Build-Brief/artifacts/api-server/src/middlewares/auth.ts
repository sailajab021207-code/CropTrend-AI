import jwt, { type JwtPayload } from "jsonwebtoken";
import type { RequestHandler } from "express";

export function getJwtSecret(): string {
  const secret = process.env.JWT_SECRET ?? process.env.SESSION_SECRET;
  if (!secret) {
    throw new Error("Set JWT_SECRET or SESSION_SECRET before starting the API.");
  }
  return secret;
}

export const requireAuth: RequestHandler = (req, res, next): void => {
  const authorization = req.get("authorization");
  const token = authorization?.startsWith("Bearer ")
    ? authorization.slice("Bearer ".length)
    : null;

  if (!token) {
    res.status(401).json({ error: "Sign in to continue." });
    return;
  }

  try {
    const claims = jwt.verify(token, getJwtSecret()) as JwtPayload;
    const userId = Number(claims.sub);
    if (!Number.isSafeInteger(userId) || userId <= 0) {
      res.status(401).json({ error: "Invalid or expired session." });
      return;
    }
    res.locals.userId = userId;
    next();
  } catch {
    res.status(401).json({ error: "Invalid or expired session." });
  }
};

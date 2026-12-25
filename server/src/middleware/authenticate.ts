import type { NextFunction, Request, Response } from "express";
import jwt, { type JwtPayload } from "jsonwebtoken";
import { USER_ROLES, type UserRole } from "../modules/users/user.model";

export function authenticate(request: Request, response: Response, next: NextFunction) {
  const secret = process.env.JWT_SECRET;
  if (!secret || secret.length < 32) {
    response.status(500).json({ message: "Authentication is not configured" });
    return;
  }

  const authorization = request.header("authorization");
  const token = authorization?.startsWith("Bearer ") ? authorization.slice(7) : undefined;

  if (!token) {
    response.status(401).json({ message: "A bearer token is required" });
    return;
  }

  try {
    const payload = jwt.verify(token, secret) as JwtPayload;
    const role = payload.role;
    if (typeof payload.sub !== "string" || !USER_ROLES.includes(role as UserRole)) {
      response.status(401).json({ message: "Invalid authentication token" });
      return;
    }

    request.authUser = { userId: payload.sub, role: role as UserRole };
    next();
  } catch {
    response.status(401).json({ message: "Invalid or expired authentication token" });
  }
}

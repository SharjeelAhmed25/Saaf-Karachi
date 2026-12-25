import type { NextFunction, Request, Response } from "express";
import type { UserRole } from "../modules/users/user.model";

export function authorizeRoles(...allowedRoles: UserRole[]) {
  return (request: Request, response: Response, next: NextFunction) => {
    if (!request.authUser) {
      response.status(401).json({ message: "Authentication is required" });
      return;
    }

    if (!allowedRoles.includes(request.authUser.role)) {
      response.status(403).json({ message: "You are not allowed to access this resource" });
      return;
    }

    next();
  };
}
